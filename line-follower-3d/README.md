# Arduino 4WD Black Line Follower — 3D WebGL Simulation

Standalone interactive 3D simulation of Wai Yan Hein's 4WD Arduino UNO line-following robot, modeled directly from the real hardware build and powered by the exact `final_main.ino` control logic from [`Arduino-Black-line-follower`](https://github.com/BbyIceCube/Arduino-Black-line-follower).

## Run Locally

Because the simulation uses standard ES Modules (`<script type="module">`), serve this folder over HTTP (do not open via `file://`):

```powershell
# Option 1: Python (built-in)
python -m http.server 8080 --directory line-follower-3d

# Option 2: Node
npx serve line-follower-3d -l 8080
```

Then open **http://localhost:8080** in your browser.

## Embed Into Your Portfolio Later

This folder is completely self-contained and has zero build step, so you can integrate it into your Portfolio in either of two ways:

1. **Direct link**: Copy `line-follower-3d/` into your static site and link to `./line-follower-3d/index.html` from a project card.
2. **Inline iframe**: Embed `<iframe src="./line-follower-3d/index.html" title="Arduino 4WD Line Follower 3D Simulation" loading="lazy"></iframe>` inside a project showcase card or modal.
