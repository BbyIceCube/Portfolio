/**
 * skills.js — Categorized technical skills and tools.
 *
 * Grouping skills by domain makes it easy for recruiters and clients
 * to scan your stack in seconds. The `icon` value maps to an inline
 * SVG icon in `js/render.js` so no emoji characters are used.
 */

export const skillGroups = [
  {
    id: "languages",
    title: "Languages",
    icon: "code",
    description: "Core programming and web fundamentals.",
    items: ["C/C++", "Python (basic)", "HTML", "CSS", "JavaScript"]
  },
  {
    id: "mobile-embedded",
    title: "Mobile & Embedded",
    icon: "cpu",
    description: "Cross-platform apps and hardware prototyping.",
    items: ["Flutter", "Arduino", "ESP"]
  },
  {
    id: "automation-ai",
    title: "Automation & AI Tools",
    icon: "sparkles",
    description: "Workflow automation and agentic development.",
    items: ["n8n", "Antigravity", "Codex"]
  }
];
