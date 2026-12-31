import Link from "next/link";
import Image from "next/image";
import { ChevronRight } from "lucide-react";

export interface DeskArticleItem {
  id: string;
  title: string;
  slug: string;
  cover_image_url?: string | null;
  published_at?: string | null;
  categorySlug: string;
}

export interface EditorialDeskGroup {
  slug: string;
  title: string;
  articles: DeskArticleItem[];
}

export function EditorialDesks({ desks }: { desks: EditorialDeskGroup[] }) {
  const populatedDesks = desks.filter((d) => d.articles.length > 0);
  if (populatedDesks.length === 0) return null;

  return (
    <section className="border-t border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-[#081121] py-10">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {populatedDesks.map((desk) => {
            const [lead, ...rest] = desk.articles;
            return (
              <div
                key={desk.slug}
                className="flex flex-col border-t-2 border-upsa-navy dark:border-upsa-gold pt-3"
              >
                <div className="flex items-baseline justify-between mb-4">
                  <h2 className="font-serif text-lg font-bold text-upsa-navy dark:text-white tracking-tight">
                    {desk.title}
                  </h2>
                  <Link
                    href={`/categories/${desk.slug}`}
                    className="inline-flex items-center gap-0.5 text-xs font-semibold text-slate-600 dark:text-upsa-gold hover:underline"
                  >
                    <span>More</span>
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>

                {/* Desk Lead Story with Thumbnail */}
                <Link href={`/articles/${lead.slug}`} className="group block pb-3 border-b border-slate-200 dark:border-white/10">
                  <div className="relative aspect-[16/10] w-full rounded-md overflow-hidden mb-2.5 border border-slate-200 dark:border-white/10 bg-slate-200 dark:bg-slate-800">
                    <Image
                      src={
                        lead.cover_image_url ||
                        "https://images.unsplash.com/photo-1523050335102-c32509142279?q=80&w=800"
                      }
                      alt={lead.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 25vw"
                      className="object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                  <h3 className="font-serif text-base font-bold text-slate-900 dark:text-white leading-snug line-clamp-2 group-hover:text-upsa-navy dark:group-hover:text-upsa-gold transition-colors">
                    {lead.title}
                  </h3>
                </Link>

                {/* Desk Compact Wire Links */}
                <ul className="divide-y divide-slate-200 dark:divide-white/10">
                  {rest.map((item) => (
                    <li key={item.id} className="py-2.5">
                      <Link
                        href={`/articles/${item.slug}`}
                        className="block text-sm font-medium text-slate-800 dark:text-slate-200 hover:text-upsa-navy dark:hover:text-upsa-gold line-clamp-2 leading-snug transition-colors"
                      >
                        {item.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
