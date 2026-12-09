import { Metadata } from "next";
import { getPublishedAlbums } from "@/app/actions/gallery";
import { PageStatusGate } from "@/components/shared/PageStatusGate";
import { GalleryClient } from "./GalleryClient";

export const metadata: Metadata = {
  title: "Campus Gallery | Voice of UPSA",
  description: "View photo albums from events and campus life.",
};

// Zero-Cost CPU Optimization: Serve static/ISR gallery page from Edge CDN (30m + on-demand purge)
export const revalidate = 1800;

export default async function GalleryPage() {
  const result = await getPublishedAlbums();
  const albums = result.data || [];

  return (
    <PageStatusGate pageKey="gallery" fallbackTitle="Campus Gallery">
      <GalleryClient initialAlbums={albums} />
    </PageStatusGate>
  );
}
