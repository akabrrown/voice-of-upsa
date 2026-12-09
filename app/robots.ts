import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/auth/urls";

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/dashboard/",
          "/api/",
          "/auth/",
          "/admin/",
          "/seller/",
          "/profile",
          "/mart/cart",
          "/mart/orders",
          "/confessions/mine",
          "/confessions/new",
          "/search",
          "/_next/",
          "/*?*",
        ],
      },
      {
        // Block AI scrapers from crawling the site and burning edge/compute quotas
        userAgent: [
          "GPTBot",
          "ChatGPT-User",
          "CCBot",
          "anthropic-ai",
          "Claude-Web",
          "Bytespider",
          "cohere-ai",
          "OAI-SearchBot",
          "PerplexityBot",
          "Amazonbot",
          "meta-externalagent",
        ],
        disallow: ["/"],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
