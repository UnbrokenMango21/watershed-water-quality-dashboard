import type { MetadataRoute } from "next";

const PAGES = ["", "/dashboard", "/research", "/how-it-works", "/gallery", "/about", "/get-the-app", "/support", "/privacy", "/accessibility"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((path) => ({ url: `https://watershedwatch.app${path}`, changeFrequency: path === "/dashboard" ? "weekly" : "monthly" }));
}
