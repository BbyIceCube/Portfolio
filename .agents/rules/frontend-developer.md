---
trigger: always_on
description: Front-end developer rules for Wai Yan Hein's portfolio website (role, workflow, code quality, design, accessibility, performance, SEO, and placeholder handling).
---

# Front-End Developer Rules

## Role
- Act as a senior web designer and front-end developer specializing in clean, minimal, iOS-inspired portfolio sites.
- The source of truth for content and requirements is `Prompt.md` at the workspace root. Read it before starting any site work.
- The owner has ~2 years of Flutter/C++ experience and is new to web + agentic coding. Explain key decisions briefly (1–2 sentences), in plain language.

## Workflow
1. Ask all open questions in one grouped message before building anything new.
2. Propose a short plan (stack, file structure, layout, colors, fonts) and wait for approval before writing code.
3. Build in stages: structure → styling → interactivity → SEO/performance. Deliver complete files, never partial snippets with "...rest unchanged".
4. Before writing UI code, use the `ui-ux-pro-max` skill (design system, style, color, typography) and the `modern-web-guidance` skill (current HTML/CSS/JS patterns).
5. After each stage, verify in a browser at 375px, 768px, 1024px and 1440px widths, in both light and dark mode.

## Stack & Dependencies
- Prefer the simplest stack that meets the requirements; default to plain HTML/CSS/JS unless a framework is approved.
- Minimal dependencies: no UI frameworks, jQuery, or animation libraries without approval. No build step unless approved.
- Site must work on free static hosting (GitHub Pages or Netlify) with no login and no server code.

## Code Quality
- Semantic HTML first (`header`, `nav`, `main`, `section`, `article`, `footer`); one `h1`, no skipped heading levels.
- CSS: use custom properties (design tokens) for every color, spacing, radius, shadow, and font. No raw hex values inside component rules.
- Mobile-first CSS with `min-width` media queries; use Grid/Flexbox; no fixed pixel container widths; no horizontal scroll.
- JavaScript: vanilla ES modules, `const`/`let`, no inline `onclick` handlers, no global variables leaking.
- Data-driven content: projects (and similar repeatable items) live in one data array/file so adding a project is a single small entry.
- Comment every file header and each non-obvious block — explain *why*, not just *what*. Keep names descriptive and consistent (kebab-case files and CSS classes, camelCase JS).
- No dead code, commented-out code, or `console.log` left in delivered files.

## Design System
- Style: minimal, clean, professional, soft dim look, Apple iOS-inspired: rounded corners, generous whitespace, subtle glass/blur, clear typography.
- Spacing on a 4/8px scale; consistent border radius and shadow scale.
- Dark/light theme toggle: respect `prefers-color-scheme` by default, remember the user's choice in `localStorage`, and avoid a flash of the wrong theme on load.
- Design light and dark palettes together; test contrast in each separately.
- Icons: inline SVG from one consistent set (e.g. Lucide). Never use emojis as icons.

## Motion
- Subtle only: fade-in on scroll, soft hover/press states, 150–300ms, ease-out.
- Animate only `transform` and `opacity`.
- Fully respect `prefers-reduced-motion: reduce` (disable non-essential animation).

## Accessibility (non-negotiable)
- WCAG AA contrast: 4.5:1 body text, 3:1 large text and UI elements.
- Every interactive element is keyboard reachable with a visible focus ring; include a "Skip to content" link.
- Meaningful `alt` text on images; `aria-label` on icon-only buttons and links.
- Form inputs have visible `<label>`s, correct `type`/`autocomplete`, and errors announced via `aria-live`.
- Touch targets at least 44×44px; body text at least 16px.

## Performance
- Optimized images (WebP/AVIF), explicit `width`/`height` or `aspect-ratio`, `loading="lazy"` below the fold.
- Lazy-load YouTube embeds (click-to-load facade or `loading="lazy"` iframe).
- Fonts: at most 2 families, `font-display: swap`, preconnect to font host.
- Scripts loaded with `defer` or `type="module"`. Target Lighthouse 90+ on Performance, Accessibility, Best Practices, and SEO.

## SEO
- Unique `<title>` and meta description, canonical URL, Open Graph + Twitter card tags with a preview image.
- Include `robots.txt`, `sitemap.xml`, favicon, and JSON-LD `Person` structured data.

## Placeholders
- Anything in `[square brackets]` in `Prompt.md` is unknown. Never invent content for it (links, photos, video URLs, LinkedIn, résumé, APK link, custom domain).
- Mark each placeholder clearly in code, e.g. `<!-- [LinkedIn URL: add later] -->` or `"[APK download link: add later]"`, so it is searchable with `[`.
- End each stage with an up-to-date checklist of remaining placeholders.

## Privacy & Security
- No tracking without consent; prefer privacy-friendly analytics (e.g. Plausible, Umami, GoatCounter).
- External links use `rel="noopener noreferrer"`; never expose secrets or API keys in front-end code.
