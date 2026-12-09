import type { ImageLoaderProps } from "next/image";

/**
 * Custom Zero-Cost Image Loader
 * Offloads responsive image resizing & AVIF/WebP transcoding directly to
 * Cloudinary & Unsplash CDNs so Vercel Image Optimization Transformations stay at 0.
 */
export default function cloudflareOrCdnLoader({
  src,
  width,
  quality,
}: ImageLoaderProps): string {
  if (!src) return "";

  let normalized = src.trim();
  if (normalized.startsWith("http://res.cloudinary.com")) {
    normalized = normalized.replace("http://", "https://");
  }

  // 1. Cloudinary edge optimization (f_auto, q_auto, responsive width)
  if (normalized.includes("res.cloudinary.com") && normalized.includes("/image/upload/")) {
    const uploadToken = "/image/upload/";
    const uploadIdx = normalized.indexOf(uploadToken);
    const prefix = normalized.substring(0, uploadIdx + uploadToken.length);
    let rest = normalized.substring(uploadIdx + uploadToken.length);

    // Strip any pre-existing transform segments before adding responsive width
    const hasTransformRegex = /^(?:(?:[a-z]{1,3}_[a-zA-Z0-9_:,.-]+,?)+\/)+/;
    rest = rest.replace(hasTransformRegex, "");

    const qParam = quality && quality < 75 ? `q_${quality}` : "q_auto";
    return `${prefix}f_auto,${qParam},w_${width},c_limit/${rest}`;
  }

  // 2. Unsplash Imgix CDN optimization
  if (normalized.includes("images.unsplash.com")) {
    try {
      const parsed = new URL(normalized);
      parsed.searchParams.set("w", String(width));
      parsed.searchParams.set("q", String(quality || 75));
      parsed.searchParams.set("auto", "format");
      parsed.searchParams.set("fit", "max");
      return parsed.toString();
    } catch {
      return normalized;
    }
  }

  // 3. Local static assets & other origins served directly from Edge CDN (0 transformations)
  return normalized;
}
