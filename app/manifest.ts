import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "LOCK IN — Personal Life OS",
    short_name: "LOCK IN",
    description:
      "Private single-user personal productivity and life-transformation operating system for Sabareesh.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    background_color: "#090B0A",
    theme_color: "#090B0A",
    orientation: "portrait-primary",
    categories: ["productivity", "lifestyle", "health"],
    lang: "en-IN",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Command Center",
        short_name: "Home",
        url: "/",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Body & Fitness",
        short_name: "Body",
        url: "/fitness",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Mind & Habits",
        short_name: "Mind",
        url: "/discipline",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Progress Engine",
        short_name: "Progress",
        url: "/progress",
        icons: [{ src: "/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
