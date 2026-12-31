import Link from "next/link";
import { TrendingUp } from "lucide-react";
import { getPublicClient } from "@/lib/supabase/admin";
import { NewsletterForm } from "./NewsletterForm";
import { UpcomingHolidayWidget } from "@/components/holidays/UpcomingHolidayWidget";

const TRENDING_COLUMNS = "id, title, slug, published_at, categories(name)";

export async function TrendingSidebar() {
  const supabase = getPublicClient();
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

  let { data: trendingArticles } = await supabase
    .from("articles")
    .select(TRENDING_COLUMNS)
    .eq("status", "published")
    .gte("created_at", oneWeekAgo.toISOString())
    .order("view_count", { ascending: false })
    .limit(5);

  if (!trendingArticles || trendingArticles.length === 0) {
    const { data: fallbackTrending } = await supabase
      .from("articles")
      .select(TRENDING_COLUMNS)
      .eq("status", "published")
      .order("view_count", { ascending: false })
      .limit(5);
    trendingArticles = fallbackTrending;
  }

  return (
    <aside className="space-y-8">
      {/* Upcoming Ghana Public Holiday Countdown */}
      <UpcomingHolidayWidget />

      {/* Most Read Ranking (Clean editorial hairline list without public view count exposure) */}
      <div className="border-t-2 border-upsa-navy dark:border-upsa-gold pt-3">
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="h-4 w-4 text-upsa-gold" aria-hidden="true" />
          <h2 className="font-serif text-xl font-bold text-upsa-navy dark:text-white tracking-tight">
            Most Read
          </h2>
        </div>

        <ol className="divide-y divide-slate-200 dark:divide-white/10">
          {trendingArticles && trendingArticles.length > 0 ? (
            trendingArticles.map((article: any, index: number) => {
              const categoryName =
                article.categories?.name ||
                (Array.isArray(article.categories) ? article.categories[0]?.name : null) ||
                "News";

              return (
                <li key={article.id} className="py-3.5 first:pt-1 last:pb-1">
                  <Link href={`/articles/${article.slug}`} className="group flex items-start gap-3.5">
                    <span className="font-serif text-xl font-bold tabular-nums text-upsa-gold/90 leading-snug shrink-0 w-5">
                      {index + 1}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        {categoryName}
                      </span>
                      <h3 className="font-serif text-sm font-bold text-slate-900 dark:text-white line-clamp-2 group-hover:text-upsa-navy dark:group-hover:text-upsa-gold transition-colors leading-snug">
                        {article.title}
                      </h3>
                    </div>
                  </Link>
                </li>
              );
            })
          ) : (
            <li className="py-4 text-slate-500 dark:text-slate-400 italic text-sm">
              No trending articles yet.
            </li>
          )}
        </ol>
      </div>

      {/* Newsletter Signup */}
      <div className="bg-upsa-navy dark:bg-[#0A1628] rounded-md p-6 text-white border border-upsa-navy dark:border-white/10">
        <h3 className="font-serif text-lg font-bold mb-1 text-white">
          The Friday Briefing
        </h3>
        <p className="text-xs text-slate-300 mb-4 leading-relaxed">
          Campus news, SRC policy updates, and academic deadlines sent weekly.
        </p>
        <NewsletterForm />
      </div>
    </aside>
  );
}
