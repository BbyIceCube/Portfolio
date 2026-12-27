/**
 * render.js — Data-driven rendering for the redesigned Apple Bento layout.
 *
 * Renders the first entry in `projects.js` as a full-width Featured Spotlight
 * card with a 9:20 phone bezel frame (supporting a swipeable screenshot
 * carousel when `project.images` is provided), extra entries in a 2-column
 * Bento grid below, and a compact horizontal strip for future additions.
 */

import { projects } from "./data/projects.js?v=2";
import { skillGroups } from "./data/skills.js";
import { youtubeVideos } from "./data/content.js";
import { initCarousel } from "./carousel.js?v=3";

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
  plus: ["M12 5v14", "M5 12h14"],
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

const SKILL_TINTS = {
  languages: "is-blue",
  "mobile-embedded": "is-teal",
  "automation-ai": "is-indigo"
};

function isPlaceholder(value) {
  return typeof value !== "string" || value.trim() === "" || value.trim().startsWith("[");
}

function isSafeUrl(value) {
  if (isPlaceholder(value)) return false;
  const trimmed = value.trim();
  // Allow only relative local paths or explicit http(s) URLs; blocks javascript:, data:, etc.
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
  if (isSafeUrl(project.downloadUrl)) {
    const link = createEl("a", "btn btn-primary", project.downloadLabel || "View Project");
    link.href = project.downloadUrl.trim();
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.prepend(createIcon("download", "btn-icon"));
    return link;
  }

  const badge = createEl("span", "placeholder-pill");
  badge.appendChild(createIcon("download", "btn-icon"));
  badge.appendChild(document.createTextNode(project.downloadUrl));
  return badge;
}

function buildDeviceShowcase(project) {
  const gallery = Array.isArray(project.images) ? project.images : [];

  // Multi-screenshot swipeable carousel inside a 9:20 phone bezel.
  if (gallery.length > 1) {
    const carousel = createEl("div", "device-carousel");
    carousel.setAttribute("role", "region");
    carousel.setAttribute("aria-roledescription", "carousel");
    carousel.setAttribute("aria-label", `${project.title} app screenshots`);

    const viewport = createEl("div", "device-stage-viewport");

    const mockup = createEl("div", "device-mockup");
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
    mockup.appendChild(screen);
    viewport.appendChild(mockup);
    carousel.appendChild(viewport);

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

    return { node: carousel, isCarousel: true };
  }

  // Single screenshot or placeholder fallback.
  const singleSrc = gallery[0]?.src ?? project.image;
  const singleAlt = gallery[0]?.alt ?? project.imageAlt ?? `${project.title} screenshot`;

  const mockup = createEl("div", "device-mockup");
  const hasRealImage = !isPlaceholder(singleSrc);
  const screen = createEl(
    "div",
    hasRealImage ? "device-screen has-media" : "device-screen"
  );

  if (hasRealImage) {
    const img = createEl("img");
    img.src = singleSrc;
    img.alt = singleAlt;
    img.width = gallery[0]?.width || 900;
    img.height = gallery[0]?.height || 2000;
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

  mockup.appendChild(screen);
  return { node: mockup, isCarousel: false };
}

function createSpotlightCard(project) {
  const card = createEl("article", "bento-card project-spotlight");

  const stage = createEl("div", "spotlight-stage");
  const { node, isCarousel } = buildDeviceShowcase(project);
  stage.appendChild(node);
  card.appendChild(stage);

  const body = createEl("div", "spotlight-body");
  body.appendChild(createEl("p", "card-kicker", "Featured Project"));
  body.appendChild(createEl("h3", "spotlight-title", project.title));
  body.appendChild(createEl("p", "card-muted", project.summary));

  if (Array.isArray(project.tags) && project.tags.length > 0) {
    const tagList = createEl("ul", "chip-list");
    tagList.setAttribute("aria-label", `${project.title} technologies`);
    for (const tag of project.tags) {
      tagList.appendChild(createEl("li", "chip", tag));
    }
    body.appendChild(tagList);
  }

  if (isCarousel) {
    body.appendChild(
      createEl(
        "p",
        "spotlight-hint",
        "Swipe across the phone screen or tap the dots below to explore all 4 views."
      )
    );
  }

  const actions = createEl("div", "spotlight-actions");
  actions.appendChild(createActionControl(project));
  body.appendChild(actions);

  card.appendChild(body);
  return { card, carouselEl: isCarousel ? node : null };
}

function createSecondaryCard(project) {
  const card = createEl("article", "bento-card bento-card-interactive project-card");
  const firstImage = Array.isArray(project.images) ? project.images[0]?.src : project.image;
  const firstAlt = Array.isArray(project.images) ? project.images[0]?.alt : project.imageAlt;

  const media = createEl("div", "project-media");
  if (!isPlaceholder(firstImage)) {
    const img = createEl("img");
    img.src = firstImage;
    img.alt = firstAlt || `${project.title} screenshot`;
    img.width = 640;
    img.height = 400;
    img.loading = "lazy";
    media.appendChild(img);
  } else {
    const placeholder = createEl("div", "project-media-placeholder");
    placeholder.setAttribute("role", "img");
    placeholder.setAttribute("aria-label", `Placeholder image for ${project.title}`);
    placeholder.appendChild(createIcon("image", "placeholder-icon"));
    placeholder.appendChild(
      createEl("span", "placeholder-label", firstImage || "[Project screenshot: add later]")
    );
    media.appendChild(placeholder);
  }
  card.appendChild(media);

  const body = createEl("div", "project-body");
  body.appendChild(createEl("h3", "card-title", project.title));
  body.appendChild(createEl("p", "card-muted", project.summary));

  if (Array.isArray(project.tags) && project.tags.length > 0) {
    const tagList = createEl("ul", "chip-list");
    tagList.setAttribute("aria-label", `${project.title} technologies`);
    for (const tag of project.tags) {
      tagList.appendChild(createEl("li", "chip", tag));
    }
    body.appendChild(tagList);
  }

  const footer = createEl("div", "project-footer");
  footer.appendChild(createActionControl(project));
  body.appendChild(footer);

  card.appendChild(body);
  return card;
}

function renderProjects() {
  const container = document.getElementById("projects-grid");
  if (!container) return;

  const fragment = document.createDocumentFragment();
  const [featured, ...rest] = projects;
  let featuredCarousel = null;

  if (featured) {
    const { card, carouselEl } = createSpotlightCard(featured);
    fragment.appendChild(card);
    featuredCarousel = carouselEl;
  }

  if (rest.length > 0) {
    const subgrid = createEl("div", "projects-subgrid");
    for (const project of rest) {
      subgrid.appendChild(createSecondaryCard(project));
    }
    fragment.appendChild(subgrid);
  }

  const moreStrip = createEl("div", "projects-more-strip");
  const copy = createEl("div", "projects-more-copy");
  copy.appendChild(createIcon("plus", "btn-icon"));
  copy.appendChild(
    createEl("span", "", "More projects can be added as a single entry in js/data/projects.js.")
  );
  moreStrip.appendChild(copy);
  moreStrip.appendChild(createEl("span", "placeholder-label", "[Additional projects: add later]"));
  fragment.appendChild(moreStrip);

  container.appendChild(fragment);

  if (featuredCarousel) {
    initCarousel(featuredCarousel);
  }
}

function renderSkills() {
  const grid = document.getElementById("skills-grid");
  if (!grid) return;

  const fragment = document.createDocumentFragment();

  for (const group of skillGroups) {
    const card = createEl("article", "bento-card bento-card-interactive skill-card");

    const head = createEl("div", "skill-card-head");
    const tint = SKILL_TINTS[group.id] || "is-blue";
    const badge = createEl("span", `icon-badge ${tint}`);
    badge.setAttribute("aria-hidden", "true");
    badge.appendChild(createIcon(group.icon));
    head.appendChild(badge);
    head.appendChild(createEl("h3", "card-title", group.title));
    card.appendChild(head);

    if (group.description) {
      card.appendChild(createEl("p", "card-muted", group.description));
    }

    const list = createEl("ul", "skill-items");
    for (const item of group.items) {
      list.appendChild(createEl("li", "skill-pill", item));
    }
    card.appendChild(list);

    fragment.appendChild(card);
  }

  grid.appendChild(fragment);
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
    const card = createEl("article", "bento-card bento-card-interactive video-card");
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
