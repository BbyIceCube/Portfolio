/**
 * form.js — Accessible contact form validation and Netlify Forms submission.
 *
 * Mirrors the visual `:user-invalid` state to `aria-invalid` and dynamically
 * updates `aria-describedby` only while an error is visible so screen readers
 * never announce hidden errors on page load. Includes a lightweight fallback
 * for browsers without `:user-invalid` support.
 */

function isLocalPreview() {
  const host = window.location.hostname;
  return (
    window.location.protocol === "file:" ||
    host === "localhost" ||
    host === "127.0.0.1"
  );
}

function createPoliteAnnouncer() {
  const announcer = document.createElement("div");
  announcer.setAttribute("aria-live", "polite");
  announcer.classList.add("visually-hidden");
  document.body.append(announcer);
  return announcer;
}

function spokenText(node) {
  const copy = node.cloneNode(true);
  copy.querySelectorAll('[aria-hidden="true"]').forEach((el) => el.remove());
  copy.querySelectorAll('[role="img"][aria-label]').forEach((el) => {
    el.replaceWith(`${el.getAttribute("aria-label")}: `);
  });
  return copy.textContent.replace(/\s+/g, " ").trim();
}

function linkError(el, shown) {
  const errorId = el.dataset.error;
  if (!errorId) return;
  const ids = (el.getAttribute("aria-describedby") || "")
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (shown) ids.push(errorId);
  if (ids.length > 0) {
    el.setAttribute("aria-describedby", ids.join(" "));
  } else {
    el.removeAttribute("aria-describedby");
  }
}

function setStatus(statusEl, type, message) {
  statusEl.className = `form-status is-${type}`;
  statusEl.textContent = message;
  statusEl.hidden = false;
}

export function initContactForm() {
  const form = document.getElementById("contact-form");
  const submitBtn = document.getElementById("submit-btn");
  const submitLabel = submitBtn?.querySelector(".submit-label");
  const statusEl = document.getElementById("form-status");
  if (!form || !submitBtn || !submitLabel || !statusEl) return;

  const supportsUserInvalid = CSS.supports("selector(:user-invalid)");
  const dirtyState = new WeakMap();
  const flagged = new WeakSet();
  const announced = new WeakSet();
  const announcer = createPoliteAnnouncer();
  let announceTimer;
  let announcedField;

  const announceError = (el) => {
    const errorEl = document.getElementById(el.dataset.error);
    if (!errorEl) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : "";
    clearTimeout(announceTimer);
    announcer.textContent = "";
    announcedField = el;
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(errorEl);
    }, 450);
  };

  const syncAria = (el, shouldAnnounce = false) => {
    if (!el.matches?.("input, select, textarea") || el.name === "bot-field") return;

    const valid = el.validity.valid;
    let isInvalid = false;

    if (supportsUserInvalid) {
      // Clear submit-forced fallback once the user fixes the field value.
      if (valid) {
        el.classList.remove("user-invalid-fallback");
      }
      isInvalid = el.matches(":user-invalid") || (!valid && el.classList.contains("user-invalid-fallback"));
    } else {
      const state = dirtyState.get(el);
      isInvalid = Boolean(state?.hasBlurred && state?.hasInteracted && !valid);
      el.classList.toggle("user-invalid-fallback", isInvalid);
      el.classList.toggle("user-valid-fallback", Boolean(state?.hasBlurred && valid));
    }

    if (isInvalid) {
      if (shouldAnnounce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute("aria-invalid", "true");
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute("aria-invalid") !== "true") {
      el.setAttribute("aria-invalid", "false");
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = "";
      }
    }
  };

  const controls = [...form.querySelectorAll("input, select, textarea")].filter(
    (el) => el.name !== "bot-field" && el.type !== "hidden"
  );
  controls.forEach((el) => syncAria(el));

  form.addEventListener(
    "blur",
    (event) => {
      const el = event.target;
      if (!supportsUserInvalid && el.matches?.("input, select, textarea")) {
        const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
        state.hasBlurred = true;
        dirtyState.set(el, state);
      }
      syncAria(el, true);
    },
    true
  );

  form.addEventListener("input", (event) => {
    const el = event.target;
    if (!supportsUserInvalid && el.matches?.("input, select, textarea")) {
      const state = dirtyState.get(el) || { hasInteracted: false, hasBlurred: false };
      state.hasInteracted = true;
      dirtyState.set(el, state);
    }
    if (el.hasAttribute?.("aria-invalid")) syncAria(el);
  });

  form.addEventListener("reset", () => {
    setTimeout(() => {
      controls.forEach((el) => {
        dirtyState.delete(el);
        el.classList.remove("user-invalid-fallback", "user-valid-fallback");
        syncAria(el);
      });
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    statusEl.hidden = true;

    // Trigger native constraint checks and flag every invalid field.
    const firstInvalid = controls.find((el) => !el.checkValidity());
    if (firstInvalid) {
      for (const el of controls) {
        if (!el.validity.valid) {
          // Because `novalidate` skips native submit popups, add the visual fallback
          // class so untouched required fields still display inline error text.
          el.classList.add("user-invalid-fallback");
        }
        if (!supportsUserInvalid) {
          dirtyState.set(el, { hasInteracted: true, hasBlurred: true });
        }
        announced.add(el);
        syncAria(el, false);
      }
      firstInvalid.focus();
      setStatus(statusEl, "error", "Please check the highlighted fields before sending.");
      return;
    }

    submitBtn.disabled = true;
    submitLabel.textContent = "Sending...";

    // In local previews there is no Netlify server endpoint to accept POSTs.
    if (isLocalPreview()) {
      setTimeout(() => {
        submitBtn.disabled = false;
        submitLabel.textContent = "Send Message";
        setStatus(
          statusEl,
          "info",
          "Form validation passed! Once deployed on Netlify, messages will be delivered through Netlify Forms."
        );
        form.reset();
      }, 250);
      return;
    }

    try {
      const formData = new FormData(form);
      const response = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(formData).toString()
      });

      if (!response.ok) {
        throw new Error(`Submission failed with status ${response.status}`);
      }

      form.reset();
      setStatus(
        statusEl,
        "success",
        "Thank you for reaching out. Your message has been sent!"
      );
    } catch {
      setStatus(
        statusEl,
        "error",
        "Could not send your message right now. Please email waiyanhein8140@gmail.com directly."
      );
    } finally {
      submitBtn.disabled = false;
      submitLabel.textContent = "Send Message";
    }
  });
}
