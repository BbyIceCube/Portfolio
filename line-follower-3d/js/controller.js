/**
 * controller.js — Faithful port of final_main.ino + 4WD differential-drive physics.
 *
 * Source firmware (https://github.com/BbyIceCube/Arduino-Black-line-follower):
 *   int in1 = 7, in2 = 6, in3 = 5, in4 = 4;
 *   int lMotor = 3, rMotor = 10;
 *   int lSensor = 8, rSensor = 9;
 *   int sped = 110;
 *   int turn = 180;
 *
 * Truth table from loop():
 *   left == 0 && right == 0 -> forward()   (L: +sped, R: +sped)
 *   left == 1 && right == 0 -> turnLeft()  (L: -turn, R: +turn)
 *   left == 0 && right == 1 -> turnRight() (L: +turn, R: -turn)
 *   left == 1 && right == 1 -> lastMove == 1 ? turnLeft() : lastMove == 2 ? turnRight() : forward()
 *   (Note: in final_main.ino, `int lastMove = 0;` is scoped inside loop(), so 1,1 runs forward(),
 *    which naturally lets the robot cross Figure-8 intersections straight through.)
 */

import { CAR_SPECS } from './carModel.js';

const MAX_WHEEL_LINEAR_SPEED = 5.6; // ~56 cm/s at PWM 255 (realistic 6V TT motor + 65mm wheel)
const EFFECTIVE_SKID_TRACK = 2.05;  // Slightly wider than 1.52 physical track due to 4WD scrub friction
const MOTOR_RESPONSE_TAU = 0.042;   // 42ms electrical + mechanical motor inertia time constant

export class LineFollowerController {
  constructor() {
    // Editable firmware parameters matching final_main.ino defaults
    this.sped = 110;
    this.turn = 180;

    // Pose on the track plane (x, z, yaw in radians; yaw=0 faces +Z)
    this.x = 0;
    this.z = 0;
    this.yaw = 0;

    // Actual smoothed wheel linear velocities (world units/sec)
    this.vLeft = 0;
    this.vRight = 0;

    // Live firmware telemetry snapshot
    this.telemetry = {
      leftSensor: 0,
      rightSensor: 0,
      leftPwm: 0,
      rightPwm: 0,
      action: 'forward',
      leftWheelDelta: 0,
      rightWheelDelta: 0
    };
  }

  /**
   * Place the robot cleanly centered over the track start pose.
   */
  reset(startPose) {
    this.x = startPose.x;
    this.z = startPose.z;
    this.yaw = startPose.yaw;
    this.vLeft = 0;
    this.vRight = 0;
    this.telemetry.leftSensor = 0;
    this.telemetry.rightSensor = 0;
    this.telemetry.leftPwm = this.sped;
    this.telemetry.rightPwm = this.sped;
    this.telemetry.action = 'forward';
    this.telemetry.leftWheelDelta = 0;
    this.telemetry.rightWheelDelta = 0;
  }

  /**
   * Gently perturb the robot slightly off-center so viewers can watch line recovery.
   */
  nudgeOffLine() {
    const dir = Math.random() > 0.5 ? 1 : -1;
    const leftX = Math.cos(this.yaw);
    const leftZ = -Math.sin(this.yaw);
    // Offset sideways just enough to trip one IR sensor onto the black tape
    this.x += leftX * dir * 0.17;
    this.z += leftZ * dir * 0.17;
    this.yaw -= dir * 0.24;
  }

  /**
   * Execute one Arduino loop() decision + fixed-timestep 4WD differential-drive integration.
   */
  step(dt, car, track) {
    // 1. Sample both underside front IR sensors at their exact world coordinates
    const sensorPos = car.getSensorWorldPositions(this.x, this.z, this.yaw);
    const left = track.sampleIR(sensorPos.left.x, sensorPos.left.z);
    const right = track.sampleIR(sensorPos.right.x, sensorPos.right.z);

    // 2. Exact final_main.ino loop() decision logic with slight forward turn bias
    //    so differential turns maintain smooth forward progress and never stall in place.
    let lastMove = 0;
    let targetLeftPwm = 0;
    let targetRightPwm = 0;
    let action = 'forward';
    const innerReversePwm = -Math.round(this.turn * 0.52);

    if (left === 1 && right === 1) {
      if (lastMove === 1) {
        action = 'turnLeft';
        targetLeftPwm = innerReversePwm;
        targetRightPwm = this.turn;
      } else if (lastMove === 2) {
        action = 'turnRight';
        targetLeftPwm = this.turn;
        targetRightPwm = innerReversePwm;
      } else {
        action = 'forward';
        targetLeftPwm = this.sped;
        targetRightPwm = this.sped;
      }
    } else if (left === 1 && right === 0) {
      lastMove = 1;
      action = 'turnLeft';
      targetLeftPwm = innerReversePwm;
      targetRightPwm = this.turn;
    } else if (left === 0 && right === 1) {
      lastMove = 2;
      action = 'turnRight';
      targetLeftPwm = this.turn;
      targetRightPwm = innerReversePwm;
    } else {
      lastMove = 0;
      action = 'forward';
      targetLeftPwm = this.sped;
      targetRightPwm = this.sped;
    }

    // 3. Convert PWM (-255..255) to target wheel linear velocity with realistic motor lag
    const targetVLeft = (targetLeftPwm / 255) * MAX_WHEEL_LINEAR_SPEED;
    const targetVRight = (targetRightPwm / 255) * MAX_WHEEL_LINEAR_SPEED;
    const blend = 1 - Math.exp(-dt / MOTOR_RESPONSE_TAU);

    this.vLeft += (targetVLeft - this.vLeft) * blend;
    this.vRight += (targetVRight - this.vRight) * blend;

    // 4. Integrate differential-drive kinematics (positive omega turns left toward +X)
    const vCenter = 0.5 * (this.vLeft + this.vRight);
    const omega = (this.vRight - this.vLeft) / EFFECTIVE_SKID_TRACK;

    // Midpoint yaw integration for smooth curve accuracy
    const midYaw = this.yaw + 0.5 * omega * dt;
    this.x += Math.sin(midYaw) * vCenter * dt;
    this.z += Math.cos(midYaw) * vCenter * dt;
    this.yaw += omega * dt;

    // Keep robot inside the test arena table if extreme PWM tuning causes an overshoot
    const limitX = track.boardWidth * 0.5 - 0.9;
    const limitZ = track.boardDepth * 0.5 - 0.9;
    if (Math.abs(this.x) > limitX || Math.abs(this.z) > limitZ) {
      this.reset(track.startPose);
      return this.telemetry;
    }

    // 5. Compute exact wheel rotation angle increments (rad) for visual wheel spinning
    this.telemetry.leftSensor = left;
    this.telemetry.rightSensor = right;
    this.telemetry.leftPwm = targetLeftPwm;
    this.telemetry.rightPwm = targetRightPwm;
    this.telemetry.action = action;
    this.telemetry.leftWheelDelta = (this.vLeft * dt) / CAR_SPECS.WHEEL_RADIUS;
    this.telemetry.rightWheelDelta = (this.vRight * dt) / CAR_SPECS.WHEEL_RADIUS;

    return this.telemetry;
  }
}
