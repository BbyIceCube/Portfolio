/**
 * projects.js — Single source of truth for portfolio projects.
 *
 * Keeping projects in a data array lets you add a new project later
 * with one small object entry instead of duplicating HTML markup.
 * A project can provide `images` (an array for a swipeable gallery)
 * or a single `image` path / [placeholder].
 */

export const projects = [
  {
    id: "shop-mate",
    title: "Shop Mate",
    summary:
      "Quick bill calculator and unit converter for small shops. It saves shopkeepers from writing down every sale by hand.",
    tags: ["Flutter", "Mobile App", "Utility"],
    downloadUrl: "[Shop Mate .apk download link: add later]",
    downloadLabel: "Download APK",
    images: [
      {
        src: "./assets/projects/shop-mate/01-bill-calculator.jpg",
        width: 900,
        height: 2000,
        caption: "Quick Bill Calculator",
        alt: "Shop Mate bill calculator screen showing saved totals, paid amount, and instant change calculation"
      },
      {
        src: "./assets/projects/shop-mate/02-sales-history.jpg",
        width: 900,
        height: 2000,
        caption: "Daily Sales History",
        alt: "Shop Mate daily sales log listing six itemized transactions and the day's total"
      },
      {
        src: "./assets/projects/shop-mate/03-unit-converter.jpg",
        width: 900,
        height: 2000,
        caption: "Unit Converter",
        alt: "Shop Mate unit converter screen with quick pairs and categories for weight, currency, volume, and length"
      },
      {
        src: "./assets/projects/shop-mate/04-currency-rates.jpg",
        width: 900,
        height: 2000,
        caption: "Live Currency Rates",
        alt: "Shop Mate live currency converter converting US Dollar to Myanmar Kyat alongside multi-currency rates"
      }
    ]
  }

  /* [Additional projects: add later]
   * Copy this template to add another project card:
   *
   * ,{
   *   id: "project-slug",
   *   title: "Project Name",
   *   summary: "One or two sentences explaining what it solves and who it helps.",
   *   tags: ["Tech 1", "Tech 2"],
   *   downloadUrl: "https://example.com/live-or-repo-link",
   *   downloadLabel: "View Project",
   *   image: "./assets/project-screenshot.webp",
   *   imageAlt: "Short description of what the screenshot shows"
   * }
   */
];
