/**
 * main.js — Application entry point for Wai Yan Hein's portfolio.
 *
 * Initializes theme switching, Bento data rendering, scroll animations,
 * accessible form validation, mobile menu drawer, active-section scroll-spy,
 * one-click email copying with polite toast feedback, and the footer year.
 */

import { initTheme } from "./theme.js";
import { renderPortfolio } from "./render.js?v=4";
import { initScrollAnimations } from "./animations.js";
import { initContactForm } from "./form.js";

function initMobileMenu() {
  const menuBtn = document.getElementById("menu-toggle");
  const navMenu = document.getElementById("nav-menu");
  if (!menuBtn || !navMenu) return;

  const setOpen = (isOpen) => {
    navMenu.classList.toggle("is-open", isOpen);
    menuBtn.setAttribute("aria-expanded", String(isOpen));
    menuBtn.setAttribute(
      "aria-label",
      isOpen ? "Close navigation menu" : "Open navigation menu"
    );
  };

  menuBtn.addEventListener("click", () => {
    const isExpanded = menuBtn.getAttribute("aria-expanded") === "true";
    setOpen(!isExpanded);
  });

  navMenu.addEventListener("click", (event) => {
    if (event.target.closest("a")) {
      setOpen(false);
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuBtn.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      menuBtn.focus();
    }
  });

  document.addEventListener("click", (event) => {
    if (
      menuBtn.getAttribute("aria-expanded") === "true" &&
      !event.target.closest(".site-header")
    ) {
      setOpen(false);
    }
  });
}

function initScrollSpy() {
  const navLinks = [...document.querySelectorAll(".nav-link[href^='#']")];
  if (navLinks.length === 0) return;

  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  const setActive = (id) => {
    for (const link of navLinks) {
      const matches = link.getAttribute("href") === `#${id}`;
      link.classList.toggle("is-active", matches);
      if (matches) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    }
  };

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

      if (visible[0]) {
        setActive(visible[0].target.id);
      }
    },
    {
      rootMargin: "-25% 0px -55% 0px",
      threshold: [0.1, 0.35, 0.6]
    }
  );

  for (const section of sections) {
    observer.observe(section);
  }
}

function showToast(message) {
  const toast = document.getElementById("toast");
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add("is-visible");

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 3000);
}

async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  // Fallback for older browsers or non-secure local contexts.
  const helper = document.createElement("textarea");
  helper.value = value;
  helper.setAttribute("readonly", "");
  helper.className = "visually-hidden";
  document.body.appendChild(helper);
  helper.select();
  document.execCommand("copy");
  helper.remove();
}

function initCopyEmail() {
  const btn = document.getElementById("copy-email-btn");
  if (!btn) return;

  const email = btn.dataset.email;
  if (!email) return;

  let resetTimer;
  btn.addEventListener("click", async () => {
    try {
      await copyText(email);
      btn.classList.add("is-copied");
      btn.setAttribute("aria-label", "Email address copied");
      showToast("Email copied to clipboard");

      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => {
        btn.classList.remove("is-copied");
        btn.setAttribute("aria-label", "Copy email address");
      }, 2200);
    } catch {
      showToast("Could not copy automatically. Please copy the address directly.");
    }
  });
}

function updateFooterYear() {
  const yearEl = document.getElementById("current-year");
  if (yearEl) {
    yearEl.textContent = String(new Date().getFullYear());
  }
}

initTheme();
renderPortfolio();
initScrollAnimations();
initContactForm();
initMobileMenu();
initScrollSpy();
initCopyEmail();
updateFooterYear();
