import type { MetadataRoute } from "next";

// Keep the dashboard out of search engines.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
