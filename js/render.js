/**
 * render.js — Data-driven rendering for the Editorial Swiss-iOS portfolio.
 *
 * Builds:
 * - Left-rail project switcher synced to a horizontal swipeable project deck
 * - Shop Mate Titanium iPhone showcase with synced 4-screen carousel
 * - Arduino 4WD Line Follower single full interactive 3D simulation display + GitHub link
 * - Filterable Stack & Tools matrix and lazy YouTube facades
 */

import { projects } from "./data/projects.js?v=15";
import { skillGroups } from "./data/skills.js?v=5";
import { youtubeVideos } from "./data/content.js?v=5";
import { initCarousel } from "./carousel.js?v=5";

const SVG_NS = "http://www.w3.org/2000/svg";
const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

const ICON_PATHS = {
  code: ["m16 18 6-6-6-6", "m8 6-6 6 6 6"],
  cpu: [
    "M4 4h16v16H4z",
    "M9 9h6v6H9z",
    "M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"
  ],
  sparkles: [
    "m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"
  ],
  image: [
    "M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
    "M8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z",
    "m21 15-5-5L5 21"
  ],
  download: ["M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4", "m7 10 5 5 5-5", "M12 15V3"],
  github: [
    "M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4",
    "M9 18c-4.51 2-5-2-7-2"
  ],
  external: ["M7 17 17 7", "M7 7h10v10"],
  play: ["m8 5 11 7-11 7V5z"],
  video: [
    "m22 8-6 4 6 4V8Z",
    "M2 6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"
  ],
  smartphone: [
    "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z",
    "M12 18h.01"
  ]
};

function isPlaceholder(value) {
  return typeof value !== "string" || value.trim() === "" || value.trim().startsWith("[");
}

function isSafeUrl(value) {
  if (isPlaceholder(value)) return false;
  const trimmed = value.trim();
  if (trimmed.startsWith("./") || trimmed.startsWith("../") || trimmed.startsWith("/")) {
    return !trimmed.startsWith("//");
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function canEmbedLiveUrl(url) {
  if (!isSafeUrl(url)) return false;
  try {
    const parsed = new URL(url, window.location.href);
    // Allow same-origin relative demos (works on both localhost and deployed HTTPS).
    if (parsed.origin === window.location.origin) return true;
    const isLocalTarget =
      parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    const isLocalPage =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1";
    if (isLocalTarget && !isLocalPage) return false;
    return parsed.protocol === "https:" || (isLocalTarget && isLocalPage);
  } catch {
    return false;
  }
}

function createIcon(name, className = "icon-svg") {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.75");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("class", className);

  const paths = ICON_PATHS[name] ?? ICON_PATHS.code;
  for (const d of paths) {
    const path = document.createElementNS(SVG_NS, "path");
    path.setAttribute("d", d);
    svg.appendChild(path);
  }
  return svg;
}

function createEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function createActionControl(project) {
  const iconName = project.actionIcon || "download";

  if (isSafeUrl(project.downloadUrl)) {
    const link = createEl("a", "btn btn-primary", project.downloadLabel || "View Project");
    link.href = project.downloadUrl.trim();
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.prepend(createIcon(iconName, "btn-icon"));
    return link;
  }

  const badge = createEl("span", "placeholder-pill");
  badge.appendChild(createIcon(iconName, "btn-icon"));
  badge.appendChild(document.createTextNode(project.downloadUrl));
  return badge;
}

function createIPhoneFrame(screenEl) {
  const mockup = createEl("div", "device-mockup");

  for (const cls of [
    "iphone-btn-action",
    "iphone-btn-vol-up",
    "iphone-btn-vol-down",
    "iphone-btn-power"
  ]) {
    const btn = createEl("span", `iphone-side-btn ${cls}`);
    btn.setAttribute("aria-hidden", "true");
    mockup.appendChild(btn);
  }

  const bezel = createEl("div", "iphone-bezel");

  const speaker = createEl("span", "iphone-speaker");
  speaker.setAttribute("aria-hidden", "true");
  bezel.appendChild(speaker);

  bezel.appendChild(screenEl);

  const homebar = createEl("span", "iphone-homebar");
  homebar.setAttribute("aria-hidden", "true");
  bezel.appendChild(homebar);

  mockup.appendChild(bezel);
  return mockup;
}

function createWindowFrame(contentEl, title, externalUrl) {
  const frame = createEl("div", "window-mockup");
  const chrome = createEl("div", "window-chrome");

  const left = createEl("div", "window-chrome-left");
  const dots = createEl("div", "window-dots");
  dots.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 3; i += 1) {
    dots.appendChild(createEl("span", "window-dot"));
  }
  left.appendChild(dots);
  left.appendChild(createEl("span", "window-title", title));
  chrome.appendChild(left);

  if (canEmbedLiveUrl(externalUrl)) {
    const openLink = createEl("a", "window-open-link", "Full view");
    openLink.href = externalUrl;
    openLink.target = "_blank";
    openLink.rel = "noopener noreferrer";
    openLink.appendChild(createIcon("external", "window-open-icon"));
    chrome.appendChild(openLink);
  }

  frame.appendChild(chrome);
  frame.appendChild(contentEl);
  return frame;
}

function buildLiveSimulationStage(project) {
  const stage = createEl("div", "showcase-stage is-teal");
  const screen = createEl("div", "sim-screen");

  if (canEmbedLiveUrl(project.embedUrl)) {
    const iframe = createEl("iframe", "sim-iframe");
    iframe.src = project.embedUrl;
    iframe.title = `${project.title} — Interactive 3D Hardware Simulation`;
    iframe.loading = "lazy";
    iframe.allow = "fullscreen";
    screen.appendChild(iframe);
  } else if (!isPlaceholder(project.embedFallbackImage)) {
    const img = createEl("img", "sim-fallback-img");
    img.src = project.embedFallbackImage;
    img.alt = project.embedFallbackAlt || `${project.title} preview`;
    img.width = 1920;
    img.height = 804;
    img.loading = "lazy";
    screen.appendChild(img);
  }

  stage.appendChild(
    createWindowFrame(screen, `${project.title} — Live 3D Simulation`, project.embedUrl)
  );
  return stage;
}

function buildMobileShowcase(project) {
  const gallery = Array.isArray(project.images) ? project.images : [];

  if (gallery.length > 1) {
    const carousel = createEl("div", "device-carousel");
    carousel.setAttribute("role", "region");
    carousel.setAttribute("aria-roledescription", "carousel");
    carousel.setAttribute("aria-label", `${project.title} app screenshots`);

    const screen = createEl("div", "device-screen has-media");
    const track = createEl("div", "device-track");
    track.tabIndex = 0;
    track.setAttribute("role", "group");
    track.setAttribute("aria-label", "App screenshots");

    const total = gallery.length;
    gallery.forEach((item, index) => {
      const slide = createEl("div", "device-slide");
      const label = item.caption
        ? `${index + 1} of ${total}: ${item.caption}`
        : `${index + 1} of ${total}`;
      slide.setAttribute("role", "group");
      slide.setAttribute("aria-roledescription", "slide");
      slide.setAttribute("aria-label", label);
      slide.dataset.markerName = item.caption
        ? `Go to screenshot ${index + 1}: ${item.caption}`
        : `Go to screenshot ${index + 1}`;
      if (item.caption) {
        slide.dataset.caption = item.caption;
      }

      const img = createEl("img");
      img.src = item.src;
      img.alt = item.alt || `${project.title} screenshot ${index + 1}`;
      img.width = item.width || 900;
      img.height = item.height || 2000;
      img.loading = "lazy";
      img.draggable = false;
      slide.appendChild(img);
      track.appendChild(slide);
    });

    screen.appendChild(track);
    carousel.appendChild(createIPhoneFrame(screen));

    const footer = createEl("div", "carousel-footer");
    footer.appendChild(createEl("p", "carousel-caption"));

    const markersNav = createEl("nav", "carousel-markers");
    markersNav.setAttribute("aria-label", `Choose a ${project.title} screenshot`);
    footer.appendChild(markersNav);
    carousel.appendChild(footer);

    const status = createEl("p", "visually-hidden carousel-status");
    status.setAttribute("role", "status");
    status.setAttribute("aria-live", "polite");
    carousel.appendChild(status);

    return { node: carousel, gallery, isCarousel: true };
  }

  const singleSrc = gallery[0]?.src ?? project.image;
  const singleAlt = gallery[0]?.alt ?? project.imageAlt ?? `${project.title} screenshot`;
  const hasRealImage = !isPlaceholder(singleSrc);
  const screen = createEl(
    "div",
    hasRealImage ? "device-screen has-media" : "device-screen"
  );

  if (hasRealImage) {
    const img = createEl("img");
    img.src = singleSrc;
    img.alt = singleAlt;
    img.width = 900;
    img.height = 2000;
    img.loading = "lazy";
    screen.appendChild(img);
  } else {
    screen.setAttribute("role", "img");
    screen.setAttribute("aria-label", `Placeholder screenshot frame for ${project.title}`);
    screen.appendChild(createIcon("smartphone", "placeholder-icon"));
    screen.appendChild(
      createEl("span", "placeholder-label", singleSrc || "[Project screenshot: add later]")
    );
  }

  return { node: createIPhoneFrame(screen), gallery, isCarousel: false };
}

function createProjectSlide(project, index, total) {
  const isEmbed = project.showcaseType === "embed";
  const card = createEl(
    "article",
    isEmbed
      ? "project-deck-slide project-showcase is-wide"
      : "project-deck-slide project-showcase"
  );
  card.setAttribute("role", "group");
  card.setAttribute("aria-roledescription", "slide");
  card.setAttribute("aria-label", `Project ${index + 1} of ${total}: ${project.title}`);

  let carouselSetup = null;
  const featureButtons = [];

  if (isEmbed) {
    card.appendChild(buildLiveSimulationStage(project));
  } else {
    const stage = createEl("div", "showcase-stage");
    const { node, gallery, isCarousel } = buildMobileShowcase(project);
    stage.appendChild(node);
    card.appendChild(stage);

    if (isCarousel) {
      carouselSetup = { carouselEl: node, gallery };
    }
  }

  const details = createEl("div", "showcase-details");
  details.appendChild(createEl("p", "mono-kicker", project.kicker || "Featured Project"));
  details.appendChild(createEl("h3", "showcase-title", project.title));
  details.appendChild(createEl("p", "card-muted", project.summary));

  if (carouselSetup && carouselSetup.gallery.length > 1) {
    const tour = createEl("div", "feature-tour");
    tour.setAttribute("role", "group");
    tour.setAttribute("aria-label", `${project.title} screen tour`);

    carouselSetup.gallery.forEach((item, idx) => {
      const btn = createEl("button", "feature-step-btn");
      btn.type = "button";

      const left = createEl("span", "feature-step-left");
      left.appendChild(createEl("span", "feature-step-num", `0${idx + 1}`));
      left.appendChild(createEl("span", "", item.caption || `Screen ${idx + 1}`));

      const indicator = createEl("span", "feature-step-indicator", "Viewing");
      indicator.setAttribute("aria-hidden", "true");

      btn.append(left, indicator);
      tour.appendChild(btn);
      featureButtons.push(btn);
    });

    details.appendChild(tour);
  }

  if (Array.isArray(project.tags) && project.tags.length > 0) {
    const tagList = createEl("ul", "chip-list");
    tagList.setAttribute("aria-label", `${project.title} technologies`);
    for (const tag of project.tags) {
      tagList.appendChild(createEl("li", isEmbed ? "chip is-teal" : "chip is-blue", tag));
    }
    details.appendChild(tagList);
  }

  const actions = createEl("div", "showcase-actions");
  actions.appendChild(createActionControl(project));
  details.appendChild(actions);

  card.appendChild(details);
  return {
    card,
    innerCarousel: carouselSetup
      ? { carouselEl: carouselSetup.carouselEl, featureButtons }
      : null
  };
}

function initProjectsDeck(deckEl, slides, railButtons, dotButtons, counterEl) {
  const prefersReduced = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let activeIndex = -1;
  let pendingIndex = null;
  let rafId = 0;

  function findNearest() {
    const center = deckEl.scrollLeft + deckEl.clientWidth / 2;
    let best = 0;
    let bestDist = Infinity;
    for (let i = 0; i < slides.length; i += 1) {
      const slideCenter = slides[i].offsetLeft + slides[i].offsetWidth / 2;
      const dist = Math.abs(slideCenter - center);
      if (dist < bestDist) {
        bestDist = dist;
        best = i;
      }
    }
    return best;
  }

  function syncActive(index) {
    if (index === activeIndex) return;
    activeIndex = index;

    railButtons.forEach((btn, i) => {
      if (i === index) btn.setAttribute("aria-current", "true");
      else btn.removeAttribute("aria-current");
    });

    dotButtons.forEach((btn, i) => {
      if (i === index) btn.setAttribute("aria-current", "true");
      else btn.removeAttribute("aria-current");
    });

    if (counterEl) {
      counterEl.textContent = `0${index + 1} / 0${slides.length} · Swipe horizontally`;
    }
  }

  function scrollToProject(index) {
    const clamped = Math.max(0, Math.min(slides.length - 1, index));
    const target = slides[clamped];
    if (!target) return;

    pendingIndex = clamped;
    syncActive(clamped);
    deckEl.scrollTo({
      left: target.offsetLeft,
      behavior: prefersReduced() ? "auto" : "smooth"
    });
    if (prefersReduced()) pendingIndex = null;
  }

  railButtons.forEach((btn, i) => btn.addEventListener("click", () => scrollToProject(i)));
  dotButtons.forEach((btn, i) => btn.addEventListener("click", () => scrollToProject(i)));

  deckEl.addEventListener(
    "scroll",
    () => {
      if (pendingIndex === null && !rafId) {
        rafId = window.requestAnimationFrame(() => {
          rafId = 0;
          syncActive(findNearest());
        });
      }
    },
    { passive: true }
  );

  if ("onscrollend" in window) {
    deckEl.addEventListener("scrollend", () => {
      pendingIndex = null;
      syncActive(findNearest());
    });
  } else {
    let settleTimer;
    deckEl.addEventListener(
      "scroll",
      () => {
        clearTimeout(settleTimer);
        settleTimer = setTimeout(() => {
          pendingIndex = null;
          syncActive(findNearest());
        }, 150);
      },
      { passive: true }
    );
  }

  // Mouse drag-to-swipe on the outer project deck (ignores inner phone carousel & interactive controls).
  let isDragging = false;
  let startX = 0;
  let startScroll = 0;
  let baseIndex = 0;

  deckEl.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    if (event.target.closest(".device-track, iframe, button, a")) return;
    isDragging = true;
    startX = event.clientX;
    startScroll = deckEl.scrollLeft;
    baseIndex = findNearest();
    deckEl.classList.add("is-dragging");
    deckEl.setPointerCapture(event.pointerId);
  });

  deckEl.addEventListener("pointermove", (event) => {
    if (!isDragging) return;
    deckEl.scrollLeft = startScroll - (event.clientX - startX);
  });

  const endDrag = (event) => {
    if (!isDragging) return;
    isDragging = false;
    deckEl.classList.remove("is-dragging");
    if (deckEl.hasPointerCapture(event.pointerId)) {
      deckEl.releasePointerCapture(event.pointerId);
    }
    const delta = event.clientX - startX;
    const threshold = Math.min(72, deckEl.clientWidth * 0.14);
    if (delta <= -threshold) scrollToProject(baseIndex + 1);
    else if (delta >= threshold) scrollToProject(baseIndex - 1);
    else scrollToProject(findNearest());
  };

  deckEl.addEventListener("pointerup", endDrag);
  deckEl.addEventListener("pointercancel", endDrag);

  syncActive(0);
}

function renderProjects() {
  const container = document.getElementById("projects-grid");
  const railList = document.getElementById("projects-rail-list");
  if (!container) return;

  const deck = createEl("div", "projects-deck");
  deck.setAttribute("role", "region");
  deck.setAttribute("aria-roledescription", "carousel");
  deck.setAttribute("aria-label", "Selected projects horizontal deck");
  deck.tabIndex = 0;

  const slides = [];
  const innerCarousels = [];
  const railButtons = [];
  const dotButtons = [];

  projects.forEach((project, index) => {
    const { card, innerCarousel } = createProjectSlide(project, index, projects.length);
    deck.appendChild(card);
    slides.push(card);
    if (innerCarousel) innerCarousels.push(innerCarousel);

    if (railList) {
      const btn = createEl("button", "rail-project-btn");
      btn.type = "button";

      const num = createEl("span", "rail-project-num", `0${index + 1}`);
      const body = createEl("span", "rail-project-body");
      body.appendChild(createEl("span", "rail-project-title", project.title));
      if (project.shortType) {
        body.appendChild(createEl("span", "rail-project-type", project.shortType));
      }

      btn.append(num, body);
      railList.appendChild(btn);
      railButtons.push(btn);
    }
  });

  container.appendChild(deck);

  const deckFooter = createEl("div", "deck-footer");
  const counterEl = createEl("p", "deck-counter");
  deckFooter.appendChild(counterEl);

  const dotsNav = createEl("nav", "carousel-markers");
  dotsNav.setAttribute("aria-label", "Choose a project");
  projects.forEach((project, index) => {
    const dot = createEl("button", "carousel-marker");
    dot.type = "button";
    dot.setAttribute("aria-label", `Go to project ${index + 1}: ${project.title}`);
    dotsNav.appendChild(dot);
    dotButtons.push(dot);
  });
  deckFooter.appendChild(dotsNav);
  container.appendChild(deckFooter);

  for (const setup of innerCarousels) {
    initCarousel(setup.carouselEl, { externalButtons: setup.featureButtons });
  }

  initProjectsDeck(deck, slides, railButtons, dotButtons, counterEl);
}

function renderSkills() {
  const filterBar = document.getElementById("stack-filters");
  const matrix = document.getElementById("skills-grid");
  if (!matrix) return;

  const rowMap = [];
  const fragment = document.createDocumentFragment();

  for (const group of skillGroups) {
    const row = createEl("article", "stack-row");
    row.dataset.category = group.id;

    const meta = createEl("div", "stack-row-meta");
    const title = createEl("h3", "stack-row-title");
    const iconBadge = createEl("span", "stack-icon-badge");
    iconBadge.setAttribute("aria-hidden", "true");
    iconBadge.appendChild(createIcon(group.icon));
    title.appendChild(iconBadge);
    title.appendChild(document.createTextNode(group.title));
    meta.appendChild(title);

    if (group.description) {
      meta.appendChild(createEl("p", "stack-row-desc", group.description));
    }

    const list = createEl("ul", "stack-items");
    for (const item of group.items) {
      list.appendChild(createEl("li", "stack-pill", item));
    }

    row.append(meta, list);
    fragment.appendChild(row);
    rowMap.push(row);
  }

  matrix.appendChild(fragment);

  if (!filterBar) return;

  const filters = [
    { id: "all", label: "All" },
    ...skillGroups.map((g) => ({ id: g.id, label: g.title }))
  ];

  const buttons = filters.map((filter, index) => {
    const btn = createEl("button", "filter-btn", filter.label);
    btn.type = "button";
    btn.setAttribute("aria-pressed", String(index === 0));
    btn.addEventListener("click", () => {
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      rowMap.forEach((row) => {
        row.hidden = filter.id !== "all" && row.dataset.category !== filter.id;
      });
    });
    filterBar.appendChild(btn);
    return btn;
  });
}

function buildYouTubeFacade(video) {
  const stage = createEl("div", "video-stage");
  const button = createEl("button", "video-facade-btn");
  button.type = "button";
  button.setAttribute("aria-label", `Play YouTube video: ${video.title}`);

  const thumb = createEl("img");
  thumb.src = `https://i.ytimg.com/vi/${encodeURIComponent(video.videoId)}/hqdefault.jpg`;
  thumb.alt = `${video.title} video thumbnail`;
  thumb.width = 480;
  thumb.height = 360;
  thumb.loading = "lazy";
  button.appendChild(thumb);

  const playBadge = createEl("span", "video-play-badge");
  playBadge.setAttribute("aria-hidden", "true");
  playBadge.appendChild(createIcon("play", "btn-icon"));
  button.appendChild(playBadge);

  button.addEventListener("click", () => {
    const iframe = createEl("iframe");
    iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.videoId)}?autoplay=1&rel=0`;
    iframe.title = video.title;
    iframe.loading = "lazy";
    iframe.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
    iframe.allowFullscreen = true;
    stage.replaceChildren(iframe);
  });

  stage.appendChild(button);
  return stage;
}

function renderContent() {
  const grid = document.getElementById("youtube-grid");
  if (!grid) return;

  const fragment = document.createDocumentFragment();

  for (const video of youtubeVideos) {
    const card = createEl("article", "video-card");
    const hasRealId = YOUTUBE_ID_PATTERN.test(video.videoId);

    if (hasRealId) {
      card.appendChild(buildYouTubeFacade(video));
    } else {
      const stage = createEl("div", "video-stage");
      const placeholder = createEl("div", "video-placeholder");
      placeholder.setAttribute("role", "img");
      placeholder.setAttribute("aria-label", "Placeholder for YouTube video embed");
      placeholder.appendChild(createIcon("video", "placeholder-icon"));
      placeholder.appendChild(createEl("span", "placeholder-label", video.videoId));
      stage.appendChild(placeholder);
      card.appendChild(stage);
    }

    const body = createEl("div", "video-body");
    body.appendChild(createEl("h3", "card-title", video.title));
    body.appendChild(createEl("p", "card-muted", video.description));
    card.appendChild(body);

    fragment.appendChild(card);
  }

  grid.appendChild(fragment);
}

export function renderPortfolio() {
  renderProjects();
  renderSkills();
  renderContent();
}
