/**
 * projects.js — Single source of truth for portfolio projects.
 *
 * Adding a new project object here automatically adds it to both the
 * left rail project list under "02 Selected Work" and the horizontal
 * swipeable project deck.
 *
 * Supported showcase types:
 * - "mobile": 9:20 Titanium iPhone frame with swipeable screenshots + feature tour
 * - "embed":  Single widescreen macOS window running an interactive live simulation
 * - default:  Clean widescreen screenshot card
 */

export const projects = [
  {
    id: "shop-mate",
    showcaseType: "mobile",
    shortType: "Mobile App",
    kicker: "Featured Mobile App",
    title: "Shop Mate",
    summary:
      "Quick bill calculator and unit converter for small shops. It saves shopkeepers from writing down every sale by hand.",
    tags: ["Flutter", "Mobile App", "Utility"],
    downloadUrl: "[Shop Mate .apk download link: add later]",
    downloadLabel: "Download APK",
    actionIcon: "download",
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
  },
  {
    id: "arduino-line-follower",
    showcaseType: "embed",
    shortType: "3D Simulation",
    kicker: "Interactive 3D Hardware Demo",
    title: "Arduino 4WD Line Follower",
    summary:
      "Interactive 3D simulation of a 4WD Arduino UNO robot car with yellow TT motors, L298N driver, 4x 18650 battery pack, and dual IR sensors following a smooth black F1 circuit line—drag to orbit, scroll to zoom, or switch camera presets right inside the display.",
    tags: ["Arduino", "C/C++", "3D Simulation", "Embedded"],
    embedUrl: "http://localhost:8085/",
    embedFallbackImage: "./assets/projects/line-follower/01-orbit-view.webp",
    embedFallbackAlt:
      "3D simulation of a 4WD Arduino UNO robot car following a black F1 circuit line",
    downloadUrl: "https://github.com/BbyIceCube/Arduino-Black-line-follower",
    downloadLabel: "View on GitHub",
    actionIcon: "github"
  }

  /* [Additional projects: add later]
   * Copy this template to add another project to the horizontal deck:
   *
   * ,{
   *   id: "project-slug",
   *   shortType: "Web App",
   *   kicker: "Featured Project",
   *   title: "Project Name",
   *   summary: "One or two sentences explaining what it solves and who it helps.",
   *   tags: ["Tech 1", "Tech 2"],
   *   downloadUrl: "https://github.com/BbyIceCube/your-repo",
   *   downloadLabel: "View on GitHub",
   *   actionIcon: "github",
   *   image: "./assets/project-screenshot.webp",
   *   imageAlt: "Short description of what the screenshot shows"
   * }
   */
];
