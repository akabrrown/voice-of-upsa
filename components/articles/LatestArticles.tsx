import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { ArticleCard } from "./ArticleCard";
import { getPublicClient } from "@/lib/supabase/admin";

const LATEST_COLUMNS =
  "id, title, slug, excerpt, cover_image_url, published_at, author_name, categories(name), profiles:profiles!author_id(full_name)";

export async function LatestArticles() {
  const supabase = getPublicClient();
  const { data: articles } = await supabase
    .from("articles")
    .select(LATEST_COLUMNS)
    .eq("status", "published")
    .neq("is_featured", true)
    .order("published_at", { ascending: false })
    .limit(6);

  const mappedArticles =
    articles?.map((art: any) => {
      const categoryName =
        (Array.isArray(art.categories) ? art.categories[0]?.name : art.categories?.name) || "News";
      const authorName =
        art.author_name ||
        (Array.isArray(art.profiles) ? art.profiles[0]?.full_name : art.profiles?.full_name) ||
        "Editorial Team";

      return {
        title: art.title,
        excerpt: art.excerpt || "",
        category: categoryName,
        date: art.published_at
          ? new Date(art.published_at).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })
          : "Recent",
        image:
          art.cover_image_url ||
          "https://images.unsplash.com/photo-1541339907198-e08759dfc3ef?q=80&w=800",
        slug: art.slug,
        author: authorName,
      };
    }) || [];

  return (
    <section className="py-4">
      <div className="flex items-baseline justify-between mb-6 border-t-2 border-upsa-navy dark:border-upsa-gold pt-3">
        <h2 className="font-serif text-2xl font-bold text-upsa-navy dark:text-white tracking-tight">
          Latest Dispatches
        </h2>
        <Link
          href="/categories/all"
          className="inline-flex items-center gap-1 text-xs font-semibold text-upsa-navy dark:text-upsa-gold hover:underline shrink-0"
        >
          <span>More news</span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </div>

      {mappedArticles.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {mappedArticles.map((article) => (
            <ArticleCard key={article.slug} {...article} />
          ))}
        </div>
      ) : (
        <p className="text-slate-500 dark:text-slate-400 italic text-center py-8 text-sm">
          No articles published yet.
        </p>
      )}
    </section>
  );
}
