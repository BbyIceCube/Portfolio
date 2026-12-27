/**
 * animations.js — Progressive-enhancement fallback for scroll reveal animations.
 *
 * Modern browsers handle `.reveal` animations directly in CSS using View
 * Timelines (`animation-timeline: view()`). This module only activates when
 * that CSS feature is unsupported and reduced motion is not requested.
 */

export function initScrollAnimations() {
  const supportsViewTimeline = CSS.supports(
    "(animation-timeline: view()) and (animation-range: entry)"
  );
  const prefersMotion = window.matchMedia("(prefers-reduced-motion: no-preference)").matches;

  if (supportsViewTimeline || !prefersMotion) return;

  const elements = document.querySelectorAll(".reveal");
  if (elements.length === 0) return;

  for (const el of elements) {
    el.classList.add("will-reveal");
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.12 }
  );

  for (const el of elements) {
    observer.observe(el);
  }
}
