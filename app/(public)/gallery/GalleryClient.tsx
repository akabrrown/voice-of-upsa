"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ImageOff, Calendar, ImageIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { AlbumWithCover } from "@/lib/gallery/types";

const categories = [
  { id: "events", label: "Events" },
  { id: "sports", label: "Sports" },
  { id: "academics", label: "Academics" },
  { id: "campus_life", label: "Campus Life" },
  { id: "clubs_societies", label: "Clubs & Societies" },
];

export function GalleryClient({ initialAlbums }: { initialAlbums: AlbumWithCover[] }) {
  const [selectedCategory, setSelectedCategory] = useState<string>("");

  const albums = selectedCategory
    ? initialAlbums.filter((a) => a.category === selectedCategory)
    : initialAlbums;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-extrabold text-[#1B2A4A] dark:text-white mb-2 tracking-tight">
            Campus Gallery
          </h1>
          <p className="text-gray-600 dark:text-gray-300 max-w-2xl text-lg">
            Explore photo albums curated by the editorial team and contributed by students.
          </p>
        </div>
      </div>

      {/* Client-side category filtering preserves 100% static/ISR caching on /gallery */}
      <div className="flex flex-wrap gap-2 mb-8">
        <Button
          type="button"
          onClick={() => setSelectedCategory("")}
          variant={!selectedCategory ? "default" : "outline"}
          className={
            !selectedCategory
              ? "bg-upsa-navy dark:bg-upsa-gold text-white dark:text-upsa-navy hover:bg-upsa-navy/90 dark:hover:bg-upsa-gold/90 font-bold"
              : "border-gray-200 dark:border-white/10 dark:text-gray-300 dark:hover:bg-slate-800"
          }
        >
          All Albums
        </Button>
        {categories.map((cat) => (
          <Button
            key={cat.id}
            type="button"
            onClick={() => setSelectedCategory(cat.id)}
            variant={selectedCategory === cat.id ? "default" : "outline"}
            className={
              selectedCategory === cat.id
                ? "bg-upsa-navy dark:bg-upsa-gold text-white dark:text-upsa-navy hover:bg-upsa-navy/90 dark:hover:bg-upsa-gold/90 font-bold"
                : "border-gray-200 dark:border-white/10 dark:text-gray-300 dark:hover:bg-slate-800"
            }
          >
            {cat.label}
          </Button>
        ))}
      </div>

      {albums.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {albums.map((album) => (
            <Link href={`/gallery/${album.slug}`} key={album.id} className="group">
              <div className="bg-white dark:bg-[#0C1729] rounded-2xl overflow-hidden border border-gray-100 dark:border-white/10 shadow-sm hover:shadow-xl transition-all duration-300 transform group-hover:-translate-y-1">
                <div className="aspect-[4/3] bg-gray-100 dark:bg-slate-800 relative overflow-hidden">
                  {album.cover_photo?.image_url ? (
                    <Image
                      src={album.cover_photo.image_url}
                      alt={album.title}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 dark:text-slate-500">
                      <ImageOff className="w-12 h-12 mb-2 opacity-20" />
                      <span className="text-sm font-medium">No cover photo</span>
                    </div>
                  )}
                  {album.is_featured && (
                    <div className="absolute top-4 right-4 bg-upsa-gold text-upsa-navy dark:text-upsa-navy text-xs font-bold px-3 py-1 rounded-full shadow-md">
                      FEATURED
                    </div>
                  )}
                  {album.submissions_open && (
                    <div className="absolute top-4 left-4 bg-blue-600/90 text-white backdrop-blur-sm text-xs font-semibold px-3 py-1 rounded-full shadow-md border border-white/20">
                      Open for Submissions
                    </div>
                  )}
                  <div className="absolute bottom-4 right-4 bg-black/60 backdrop-blur-md text-white text-xs font-semibold px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-sm border border-white/10">
                    <ImageIcon className="w-3.5 h-3.5" />
                    {album.photos?.[0]?.count || 0}
                  </div>
                </div>
                <div className="p-6">
                  <div className="flex items-center gap-2 mb-3 text-sm font-medium text-upsa-navy/80 dark:text-upsa-gold">
                    <span className="uppercase tracking-wider">{album.category.replace("_", " ")}</span>
                    {album.event_date && (
                      <>
                        <span className="text-gray-300 dark:text-slate-600">•</span>
                        <div className="flex items-center gap-1.5 text-gray-500 dark:text-slate-400">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(album.event_date).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </div>
                      </>
                    )}
                  </div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white group-hover:text-upsa-navy dark:group-hover:text-upsa-gold transition-colors line-clamp-1 mb-2">
                    {album.title}
                  </h3>
                  <p className="text-gray-600 dark:text-slate-400 text-sm line-clamp-2 leading-relaxed">
                    {album.description || "No description provided."}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-24 bg-gray-50 dark:bg-[#0C1729] rounded-3xl border border-dashed border-gray-200 dark:border-white/10">
          <ImageIcon className="w-16 h-16 mx-auto text-gray-300 dark:text-slate-600 mb-4" />
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">No albums found</h3>
          <p className="text-gray-500 dark:text-slate-400 max-w-md mx-auto">
            {selectedCategory
              ? `There are currently no published albums in the ${selectedCategory.replace("_", " ")} category.`
              : "Check back soon for new photos from campus events and activities."}
          </p>
        </div>
      )}
    </div>
  );
}
