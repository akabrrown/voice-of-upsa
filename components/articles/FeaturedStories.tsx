import Link from "next/link";
import Image from "next/image";
import { Calendar, Clock, ChevronRight } from "lucide-react";
import { getPublicClient } from "@/lib/supabase/admin";

interface FeaturedArticleRaw {
  id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  cover_image_url?: string | null;
  reading_time_minutes?: number | null;
  published_at?: string | null;
  author_name?: string | null;
  categories?: { name: string } | { name: string }[] | null;
  profiles?: { full_name: string } | { full_name: string }[] | null;
}

const FEATURED_COLUMNS =
  "id, title, slug, excerpt, cover_image_url, reading_time_minutes, published_at, author_name, categories(name), profiles:profiles!author_id(full_name)";

export async function FeaturedStories() {
  const supabase = getPublicClient();

  let { data: articles } = await supabase
    .from("articles")
    .select(FEATURED_COLUMNS)
    .eq("status", "published")
    .eq("is_featured", true)
    .order("published_at", { ascending: false })
    .limit(4);

  if (!articles || articles.length === 0) {
    const { data: fallbackArticles } = await supabase
      .from("articles")
      .select(FEATURED_COLUMNS)
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(4);
    articles = fallbackArticles;
  }

  if (!articles || articles.length === 0) {
    return null;
  }

  const formatArticle = (art: FeaturedArticleRaw) => {
    const categoryName = Array.isArray(art.categories)
      ? art.categories[0]?.name
      : art.categories?.name;
    const authorName =
      art.author_name ||
      (Array.isArray(art.profiles) ? art.profiles[0]?.full_name : art.profiles?.full_name) ||
      "Editorial Team";

    return {
      id: art.id,
      title: art.title,
      excerpt: art.excerpt || "",
      category: categoryName || "Featured",
      readingTime: art.reading_time_minutes || null,
      date: art.published_at
        ? new Date(art.published_at).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
        : "Recent",
      image:
        art.cover_image_url ||
        "https://images.unsplash.com/photo-1523050335102-c32509142279?q=80&w=2000",
      slug: art.slug,
      author: authorName,
    };
  };

  const featuredList = articles.map(formatArticle);
  const mainArticle = featuredList[0];
  const secondaryArticles = featuredList.slice(1, 4);

  return (
    <section className="container mx-auto px-4 pt-6 pb-10 isolate">
      <div className="flex items-baseline justify-between border-t-2 border-upsa-navy dark:border-upsa-gold pt-3 mb-6">
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-upsa-navy dark:text-white tracking-tight">
          Top Stories
        </h2>
        <Link
          href="/categories/all"
          className="inline-flex items-center gap-1 text-xs font-semibold text-upsa-navy dark:text-upsa-gold hover:underline shrink-0"
        >
          <span>All coverage</span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Main Lead Story */}
        <div className={secondaryArticles.length > 0 ? "lg:col-span-7 flex" : "lg:col-span-12 flex"}>
          <Link
            href={`/articles/${mainArticle.slug}`}
            className="group relative isolate [transform:translateZ(0)] w-full rounded-lg overflow-hidden border border-slate-200 dark:border-white/10 min-h-[380px] sm:min-h-[440px] lg:min-h-[490px] flex flex-col justify-end bg-upsa-navy"
          >
            <Image
              src={mainArticle.image}
              alt={mainArticle.title}
              fill
              sizes="(max-width: 1024px) 100vw, 60vw"
              className="object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
              priority
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060D1A]/95 via-[#060D1A]/55 to-transparent" />

            <div className="relative z-10 p-6 sm:p-8 space-y-3">
              <div className="flex items-center gap-3 text-xs font-bold text-upsa-gold">
                <span>{mainArticle.category}</span>
                {mainArticle.readingTime && (
                  <span className="inline-flex items-center gap-1 text-slate-300 font-medium">
                    <Clock className="w-3 h-3" aria-hidden="true" />
                    {mainArticle.readingTime} min read
                  </span>
                )}
              </div>

              <h3 className="font-serif text-2xl sm:text-3xl md:text-4xl font-bold text-white leading-[1.14] tracking-tight group-hover:text-upsa-gold transition-colors">
                {mainArticle.title}
              </h3>

              {mainArticle.excerpt && (
                <p className="text-slate-200 text-sm sm:text-base line-clamp-2 max-w-[60ch] leading-relaxed">
                  {mainArticle.excerpt}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 text-xs text-slate-300 font-medium">
                <span>By {mainArticle.author}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-upsa-gold" aria-hidden="true" />
                  {mainArticle.date}
                </span>
              </div>
            </div>
          </Link>
        </div>

        {/* Secondary Editorial Wire Column */}
        {secondaryArticles.length > 0 && (
          <div className="lg:col-span-5 flex flex-col divide-y divide-slate-200 dark:divide-white/10 border-y lg:border-t lg:border-b border-slate-200 dark:border-white/10">
            {secondaryArticles.map((art) => (
              <Link
                key={art.id}
                href={`/articles/${art.slug}`}
                className="group flex items-start gap-4 py-4 first:pt-2 last:pb-2 flex-1"
              >
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="text-xs font-bold text-upsa-gold">
                    {art.category}
                  </div>
                  <h4 className="font-serif text-lg sm:text-xl font-bold text-slate-900 dark:text-white leading-snug group-hover:text-upsa-navy dark:group-hover:text-upsa-gold transition-colors line-clamp-3">
                    {art.title}
                  </h4>
                  {art.excerpt && (
                    <p className="hidden sm:line-clamp-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {art.excerpt}
                    </p>
                  )}
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 pt-1">
                    <span>{art.date}</span>
                    {art.readingTime && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{art.readingTime} min read</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="relative w-28 sm:w-36 aspect-[4/3] rounded-md overflow-hidden shrink-0 border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-slate-800">
                  <Image
                    src={art.image}
                    alt={art.title}
                    fill
                    sizes="(max-width: 640px) 112px, 144px"
                    className="object-cover group-hover:scale-105 transition-transform duration-300 ease-out"
                  />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
