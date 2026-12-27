/**
 * content.js — YouTube videos and TikTok channel configuration.
 *
 * Storing video IDs here lets `js/render.js` display a fast,
 * click-to-load YouTube facade (no heavy iframe loaded on page start).
 * Entries with [placeholder] values render clean placeholder cards
 * until real 11-character YouTube video IDs are added.
 */

export const youtubeVideos = [
  {
    id: "video-1",
    videoId: "[YouTube video URL: add later]",
    title: "[YouTube video title: add later]",
    description: "[YouTube video description: add later]"
  },
  {
    id: "video-2",
    videoId: "[YouTube video URL: add later]",
    title: "[YouTube video title: add later]",
    description: "[YouTube video description: add later]"
  }
];

export const tiktokProfile = {
  handle: "@bbyice_cube",
  url: "https://www.tiktok.com/@bbyice_cube",
  description: "Short-form tech, coding, and AI workflow clips."
};
