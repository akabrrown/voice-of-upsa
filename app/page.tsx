import Link from "next/link";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { BreakingNews, type BreakingNewsItem } from "@/components/layout/BreakingNews";
import { FeaturedStories } from "@/components/articles/FeaturedStories";
import { LatestArticles } from "@/components/articles/LatestArticles";
import { TrendingSidebar } from "@/components/articles/TrendingSidebar";
import { AdZone } from "@/components/layout/AdZone";
import { EditorialDesks, type EditorialDeskGroup } from "@/components/layout/EditorialDesks";
import { ScrollReveal } from "@/components/common/ScrollReveal";
import { getSiteUrl } from "@/lib/auth/urls";
import { getPublicClient } from "@/lib/supabase/admin";
import { Briefcase, BookOpen, Store, Mic, Camera, BarChart3, MessageSquare } from "lucide-react";

// Zero-Cost CPU Optimization: Serve homepage from Edge CDN cache (30m ISR + on-demand purge)
export const revalidate = 1800;

const DESK_DEFINITIONS = [
  { slug: "academics", title: "Academics" },
  { slug: "politics", title: "Campus Politics" },
  { slug: "opinions", title: "Opinion & Voices" },
  { slug: "sports", title: "Sports" },
];

const CAMPUS_HUB_LINKS = [
  { title: "Student Services", desc: "Campus offices, portals & contacts", href: "/services", icon: Briefcase },
  { title: "Student Handbook", desc: "Official rules & academic regulations", href: "/handbook", icon: BookOpen },
  { title: "Campus Mart", desc: "Buy and sell safely on campus", href: "/mart", icon: Store },
  { title: "Podcasts", desc: "Student audio shows & interviews", href: "/podcasts", icon: Mic },
  { title: "Campus Gallery", desc: "Photo coverage of university events", href: "/gallery", icon: Camera },
  { title: "Campus Polls", desc: "Vote on pressing student issues", href: "/polls", icon: BarChart3 },
];

async function getHomepageExtras(): Promise<{
  breakingItems: BreakingNewsItem[];
  desks: EditorialDeskGroup[];
}> {
  try {
    const supabase = getPublicClient();
    const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const [{ data: breakingRaw }, { data: deskRaw }] = await Promise.all([
      supabase
        .from("articles")
        .select("id, title, slug")
        .eq("status", "published")
        .or(`is_pinned.eq.true,published_at.gte.${cutoff}`)
        .order("published_at", { ascending: false })
        .limit(3),
      supabase
        .from("articles")
        .select("id, title, slug, cover_image_url, published_at, categories(slug)")
        .eq("status", "published")
        .order("published_at", { ascending: false })
        .limit(36),
    ]);

    const breakingItems: BreakingNewsItem[] = (breakingRaw || []).map(
      (b: { id: string; title: string; slug: string }) => ({
        id: b.id,
        title: b.title,
        slug: b.slug,
      })
    );

    type DeskRawRow = {
      id: string;
      title: string;
      slug: string;
      cover_image_url?: string | null;
      published_at?: string | null;
      categories?: { slug?: string | null } | { slug?: string | null }[] | null;
    };

    const desks: EditorialDeskGroup[] = DESK_DEFINITIONS.map((desk) => {
      const matched = ((deskRaw as DeskRawRow[] | null) || [])
        .filter((art) => {
          const catSlug = Array.isArray(art.categories)
            ? art.categories[0]?.slug
            : art.categories?.slug;
          return catSlug?.toLowerCase() === desk.slug;
        })
        .slice(0, 3)
        .map((art) => ({
          id: art.id,
          title: art.title,
          slug: art.slug,
          cover_image_url: art.cover_image_url,
          published_at: art.published_at,
          categorySlug: desk.slug,
        }));

      return {
        slug: desk.slug,
        title: desk.title,
        articles: matched,
      };
    });

    return { breakingItems, desks };
  } catch {
    return { breakingItems: [], desks: [] };
  }
}

export default async function Home() {
  const siteUrl = getSiteUrl();
  const { breakingItems, desks } = await getHomepageExtras();

  const homepageJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Voice of UPSA",
    headline: "Voice of UPSA | Official Communications Hub and Campus News",
    description:
      "The official digital news, student journalism, and campus communications platform for the University of Professional Studies, Accra (UPSA).",
    url: siteUrl,
    inLanguage: "en-GH",
    isPartOf: {
      "@type": "WebSite",
      name: "Voice of UPSA",
      url: siteUrl,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homepageJsonLd) }}
      />
      <Navbar />
      <BreakingNews initialItems={breakingItems} />
      <main className="flex-1 bg-white dark:bg-[#060D1A]">
        <h1 className="sr-only">Voice of UPSA | Official Communications Hub and Campus News</h1>

        {/* Lead Stories First Above-the-Fold */}
        <FeaturedStories />

        {/* Desk Sections (Academics, Politics, Opinion, Sports) */}
        <ScrollReveal>
          <EditorialDesks desks={desks} />
        </ScrollReveal>

        {/* Main News Stream & Most Read Sidebar */}
        <ScrollReveal delay={0.04} className="container mx-auto px-4 py-10">
          <div className="flex flex-col lg:flex-row gap-10 lg:gap-12">
            <div className="flex-1 min-w-0">
              <LatestArticles />

              <div className="my-10">
                <AdZone type="in-feed" />
              </div>
            </div>

            <div className="w-full lg:w-80 space-y-8 shrink-0">
              <TrendingSidebar />
              <AdZone type="sidebar" />
            </div>
          </div>
        </ScrollReveal>

        {/* Leaderboard Sponsor Placement */}
        <ScrollReveal className="border-t border-slate-200 dark:border-white/10 py-6 bg-slate-50/50 dark:bg-[#081121]">
          <div className="container mx-auto px-4">
            <AdZone type="leaderboard" className="mx-auto" />
          </div>
        </ScrollReveal>

        {/* Campus Hub Directory */}
        <section className="border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#060D1A] py-12">
          <ScrollReveal className="container mx-auto px-4">
            <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-t-2 border-upsa-navy dark:border-upsa-gold pt-3 mb-6">
              <h2 className="font-serif text-2xl font-bold text-upsa-navy dark:text-white tracking-tight">
                Across Campus Hub
              </h2>
              <Link
                href="/about"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-upsa-gold hover:underline"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Share reader feedback</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {CAMPUS_HUB_LINKS.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-center gap-4 p-4 rounded-md border border-slate-200 dark:border-white/10 hover:border-upsa-navy/40 dark:hover:border-upsa-gold/40 bg-slate-50/50 dark:bg-[#0C1729] transition-colors"
                >
                  <div className="h-10 w-10 rounded-md bg-white dark:bg-[#111F36] border border-slate-200 dark:border-white/10 flex items-center justify-center text-upsa-navy dark:text-upsa-gold shrink-0">
                    <item.icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-upsa-navy dark:group-hover:text-upsa-gold transition-colors">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </ScrollReveal>
        </section>
      </main>
      <Footer />
    </>
  );
}
