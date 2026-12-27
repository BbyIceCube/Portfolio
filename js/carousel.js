/**
 * carousel.js — Accessible horizontal scroll-snap carousel with touch & drag swiping.
 *
 * Uses native CSS Scroll Snap as the foundation so touch and trackpad swipes
 * feel instant and work even before script runs. Enhances with direct slide
 * markers, live screen captions, keyboard Left/Right navigation, polite
 * screen-reader announcements on scroll settle, and mouse drag-to-swipe.
 */

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function initCarousel(carouselEl) {
  if (!carouselEl) return;

  const track = carouselEl.querySelector(".device-track");
  const slides = track ? [...track.querySelectorAll(".device-slide")] : [];
  if (!track || slides.length < 2) return;

  const markersNav = carouselEl.querySelector(".carousel-markers");
  const captionEl = carouselEl.querySelector(".carousel-caption");
  const statusEl = carouselEl.querySelector(".carousel-status");

  const markers = slides.map((slide, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "carousel-marker";
    btn.setAttribute(
      "aria-label",
      slide.dataset.markerName || `Go to screenshot ${index + 1}`
    );
    btn.addEventListener("click", () => scrollToSlide(index));
    markersNav?.appendChild(btn);
    return btn;
  });

  let activeIndex = -1;
  let settledIndex = 0;
  let pendingIndex = null;
  let rafId = 0;
  let debounceTimer;

  function findNearestIndex() {
    const trackCenter = track.scrollLeft + track.clientWidth / 2;
    let bestIndex = 0;
    let bestDistance = Infinity;

    for (let i = 0; i < slides.length; i += 1) {
      const slide = slides[i];
      const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
      const distance = Math.abs(slideCenter - trackCenter);
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = i;
      }
    }
    return bestIndex;
  }

  function updateMarkersAndCaption(index) {
    if (index === activeIndex) return;
    activeIndex = index;

    markers.forEach((marker, i) => {
      if (i === index) {
        marker.setAttribute("aria-current", "true");
      } else {
        marker.removeAttribute("aria-current");
      }
    });

    if (captionEl) {
      const label = slides[index]?.dataset.caption || `Screen ${index + 1}`;
      captionEl.textContent = `${index + 1} / ${slides.length} · ${label}`;
    }
  }

  function handleSettle(shouldAnnounce) {
    const index = findNearestIndex();
    pendingIndex = null;
    updateMarkersAndCaption(index);

    if (shouldAnnounce && index !== settledIndex && statusEl) {
      const label = slides[index]?.dataset.caption;
      statusEl.textContent = label
        ? `Screenshot ${index + 1} of ${slides.length}: ${label}`
        : `Screenshot ${index + 1} of ${slides.length}`;
    }
    settledIndex = index;
  }

  function scrollToSlide(targetIndex) {
    const clamped = Math.max(0, Math.min(slides.length - 1, targetIndex));
    const targetSlide = slides[clamped];
    if (!targetSlide) return;

    pendingIndex = clamped;
    updateMarkersAndCaption(clamped);

    const targetLeft =
      targetSlide.offsetLeft - (track.clientWidth - targetSlide.offsetWidth) / 2;

    track.scrollTo({
      left: targetLeft,
      behavior: prefersReducedMotion() ? "auto" : "smooth"
    });

    if (prefersReducedMotion()) {
      handleSettle(true);
    }
  }

  // Live marker updates throttled to one check per animation frame.
  track.addEventListener(
    "scroll",
    () => {
      if (pendingIndex === null && !rafId) {
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          updateMarkersAndCaption(findNearestIndex());
        });
      }

      if (!("onscrollend" in window)) {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => handleSettle(true), 140);
      }
    },
    { passive: true }
  );

  if ("onscrollend" in window) {
    track.addEventListener("scrollend", () => handleSettle(true));
  }

  // Keyboard arrow navigation when the track itself has focus.
  track.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      scrollToSlide((pendingIndex ?? findNearestIndex()) - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      scrollToSlide((pendingIndex ?? findNearestIndex()) + 1);
    }
  });

  // Mouse click-and-drag swiping for desktop pointers (touch/trackpad use native scroll).
  let isDragging = false;
  let dragStartX = 0;
  let dragStartScroll = 0;
  let dragBaseIndex = 0;

  track.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    isDragging = true;
    dragStartX = event.clientX;
    dragStartScroll = track.scrollLeft;
    dragBaseIndex = findNearestIndex();
    track.classList.add("is-dragging");
    track.setPointerCapture(event.pointerId);
  });

  track.addEventListener("pointermove", (event) => {
    if (!isDragging) return;
    const deltaX = event.clientX - dragStartX;
    track.scrollLeft = dragStartScroll - deltaX;
  });

  const finishDrag = (event) => {
    if (!isDragging) return;
    isDragging = false;
    track.classList.remove("is-dragging");
    if (track.hasPointerCapture(event.pointerId)) {
      track.releasePointerCapture(event.pointerId);
    }

    const deltaX = event.clientX - dragStartX;
    const threshold = Math.min(48, track.clientWidth * 0.18);
    if (deltaX <= -threshold) {
      scrollToSlide(dragBaseIndex + 1);
    } else if (deltaX >= threshold) {
      scrollToSlide(dragBaseIndex - 1);
    } else {
      scrollToSlide(findNearestIndex());
    }
  };

  track.addEventListener("pointerup", finishDrag);
  track.addEventListener("pointercancel", finishDrag);

  // Sync initial markers silently without triggering aria-live on load.
  updateMarkersAndCaption(0);
}
