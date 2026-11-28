import type { MetadataRoute } from "next";

// The admin site is private: no crawler should index any of it.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
