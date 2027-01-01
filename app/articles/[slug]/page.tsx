import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import Image from "next/image";
import Link from "next/link";
import { Calendar, Clock } from "lucide-react";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { ArticleActions } from "@/components/articles/ArticleActions";
import { ViewTracker } from "@/components/articles/ViewTracker";
import { ArticleReactions } from "@/components/articles/ArticleReactions";
import { ArticleEndSubscription } from "@/components/articles/ArticleEndSubscription";
import { CommentsSection } from "@/components/articles/CommentsSection";
import { TrendingSidebar } from "@/components/articles/TrendingSidebar";
import { getPublicClient } from "@/lib/supabase/admin";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { ArticleContent } from "@/components/articles/ArticleContent";
import { ReadingProgress } from "@/components/articles/ReadingProgress";
import { ScrollReveal } from "@/components/common/ScrollReveal";
import { UserAvatar } from "@/components/ui/user-avatar";
import { ShareButtons } from "@/components/shared/ShareButtons";

import { getSiteUrl } from "@/lib/auth/urls";
import { getOptimizedOgImage } from "@/lib/utils/og-image";
import { dedupeServerQuery } from "@/lib/utils/dedupe";

interface ArticleAuthorProfile {
  full_name?: string | null;
  avatar_url?: string | null;
  bio?: string | null;
  role?: string | null;
}

interface ArticleCategoryRow {
  id?: string;
  name?: string | null;
  slug?: string | null;
}

interface ArticleRow {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string | null;
  cover_image_url?: string | null;
  cover_image_alt?: string | null;
  reading_time_minutes?: number | null;
  published_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
  category_id?: string | null;
  allow_comments?: boolean | null;
  author_name?: string | null;
  author_title?: string | null;
  profiles?: ArticleAuthorProfile | null;
  publisher?: { full_name?: string | null } | null;
  categories?: ArticleCategoryRow | ArticleCategoryRow[] | null;
}

interface RelatedArticleRaw {
  id: string;
  title: string;
  excerpt?: string | null;
  cover_image_url?: string | null;
  reading_time_minutes?: number | null;
  published_at?: string | null;
  slug: string;
  categories?: ArticleCategoryRow | ArticleCategoryRow[] | null;
}

// Zero-Cost CPU Optimization: Serve article pages from Edge CDN cache (1h ISR + on-demand purge)
export const revalidate = 3600;

export async function generateStaticParams() {
  try {
    const supabase = getPublicClient();
    const { data } = await supabase
      .from("articles")
      .select("slug")
      .eq("status", "published")
      .order("published_at", { ascending: false })
      .limit(50);

    return ((data as Array<{ slug?: string | null }> | null) || [])
      .filter((a): a is { slug: string } => typeof a?.slug === "string" && a.slug.length > 0)
      .map((a) => ({ slug: a.slug }));
  } catch {
    return [];
  }
}

// Request Deduplication (Pillar B): Deduplicate article database queries across generateMetadata and ArticlePage
const getArticleData = dedupeServerQuery(async (slug: string): Promise<ArticleRow | null> => {
  const supabase = getPublicClient();

  const { data: withPublisher, error: publisherError } = await supabase
    .from("articles")
    .select("*, profiles:profiles!author_id(full_name, avatar_url, bio, role), publisher:profiles!publisher_id(full_name), categories(id, name, slug)")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (!publisherError && withPublisher) {
    return withPublisher as ArticleRow;
  }

  const { data: standardArticle } = await supabase
    .from("articles")
    .select("*, profiles:profiles!author_id(full_name, avatar_url, bio, role), categories(id, name, slug)")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  return (standardArticle as ArticleRow | null) || null;
});

function resolveCategory(categories: ArticleRow["categories"]): ArticleCategoryRow | null {
  if (!categories) return null;
  return Array.isArray(categories) ? categories[0] ?? null : categories;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticleData(slug);

  if (!article) {
    return {
      title: "Article Not Found | Voice of UPSA",
    };
  }

  const siteUrl = getSiteUrl();
  const articleUrl = `${siteUrl}/articles/${slug}`;
  const ogImage = getOptimizedOgImage(article.cover_image_url ?? undefined, article.title, siteUrl);
  const categoryObj = resolveCategory(article.categories);
  const authorName = article.author_name || article.profiles?.full_name || "Voice of UPSA Editorial Team";
  const categoryName = categoryObj?.name || "News";
  const description =
    article.excerpt?.trim() ||
    "Read the full story on Voice of UPSA, the official student and campus news publication of the University of Professional Studies, Accra.";

  return {
    title: `${article.title} | Voice of UPSA`,
    description,
    alternates: {
      canonical: articleUrl,
    },
    openGraph: {
      title: article.title,
      description,
      url: articleUrl,
      siteName: "Voice of UPSA",
      locale: "en_GH",
      type: "article",
      publishedTime: article.published_at || undefined,
      modifiedTime: article.updated_at || undefined,
      section: categoryName,
      authors: [authorName],
      images: [
        {
          url: ogImage.url,
          secureUrl: ogImage.secureUrl,
          width: ogImage.width,
          height: ogImage.height,
          alt: article.title,
          type: ogImage.type,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description,
      images: [ogImage.url],
      site: "@voiceofupsa",
      creator: "@voiceofupsa",
    },
    other: {
      "og:image:secure_url": ogImage.secureUrl,
      "og:image:type": ogImage.type,
      "og:image:width": String(ogImage.width),
      "og:image:height": String(ogImage.height),
    },
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = getPublicClient();

  // Deduplicated article fetch: shares the exact same promise with generateMetadata
  const dbArticle = await getArticleData(slug);

  if (!dbArticle) {
    notFound();
  }

  // View count increment is now handled asynchronously on the client via ViewTracker

  const RELATED_COLUMNS = "id, title, slug, excerpt, cover_image_url, reading_time_minutes, published_at, categories(name)";

  // Fetch related articles from same category (excluding this article)
  const { data: initialRelated } = await supabase
    .from("articles")
    .select(RELATED_COLUMNS)
    .eq("category_id", dbArticle.category_id)
    .eq("status", "published")
    .neq("id", dbArticle.id)
    .order("published_at", { ascending: false })
    .limit(4);

  let dbRelated = (initialRelated as RelatedArticleRaw[] | null) || [];

  // If category has fewer than 4 articles, supplement with latest published campus stories
  if (dbRelated.length < 4) {
    const existingIds = [dbArticle.id, ...dbRelated.map((r) => r.id)];
    const { data: extraArticles } = await supabase
      .from("articles")
      .select(RELATED_COLUMNS)
      .eq("status", "published")
      .not("id", "in", `(${existingIds.join(",")})`)
      .order("published_at", { ascending: false })
      .limit(4 - dbRelated.length);

    if (extraArticles && extraArticles.length > 0) {
      dbRelated = [...dbRelated, ...(extraArticles as RelatedArticleRaw[])];
    }
  }

  const isGuestAuthor = Boolean(dbArticle.author_name);
  const authorName = dbArticle.author_name || dbArticle.profiles?.full_name || "Editorial Staff";
  const authorRole = dbArticle.author_title || (isGuestAuthor ? "Guest Contributor" : (dbArticle.profiles?.role || "Staff Writer"));
  const authorBio = isGuestAuthor
    ? "Guest contributor to Voice of UPSA."
    : (dbArticle.profiles?.bio || "Voice of UPSA editorial team member.");
  const authorAvatar = isGuestAuthor ? null : (dbArticle.profiles?.avatar_url || null);
  const publisherName = dbArticle.publisher?.full_name || null;
  const articleCategory = resolveCategory(dbArticle.categories);

  const plainTextWords = (dbArticle.content || "")
    .replace(/<[^>]*>/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const readingTimeMinutes =
    dbArticle.reading_time_minutes || Math.max(1, Math.ceil(plainTextWords / 220));

  const article = {
    title: dbArticle.title,
    excerpt: dbArticle.excerpt?.trim() || null,
    readingTime: readingTimeMinutes,
    category: articleCategory?.name || "News",
    categorySlug: articleCategory?.slug || "news",
    date: dbArticle.published_at ? new Date(dbArticle.published_at).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric"
    }) : "Recent",

    author: {
      name: authorName,
      role: authorRole,
      bio: authorBio,
      avatar: authorAvatar,
      isGuest: isGuestAuthor,
    },
    publisherName,
    coverImage: dbArticle.cover_image_url || "https://images.unsplash.com/photo-1523050335102-c32509142279?q=80&w=2000",
    coverImageAlt: dbArticle.cover_image_alt?.trim() || null,
    content: dbArticle.content,
  };

  const relatedArticles = dbRelated.map((rel) => {
    const relCategory = resolveCategory(rel.categories);
    return {
      title: rel.title,
      excerpt: rel.excerpt || "",
      category: relCategory?.name || "News",
      date: rel.published_at ? new Date(rel.published_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
      }) : "Recent",

      image: rel.cover_image_url || "/campus.png",
      slug: rel.slug,
    };
  });

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://voiceofupsa.com";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    image: [article.coverImage],
    datePublished: dbArticle.published_at || dbArticle.created_at,
    dateModified: dbArticle.updated_at || dbArticle.published_at || dbArticle.created_at,
    author: [{
      "@type": "Person",
      name: article.author.name,
      jobTitle: article.author.role,
    }],
    publisher: {
      "@type": "Organization",
      name: "Voice of UPSA",
      logo: {
        "@type": "ImageObject",
        url: `${siteUrl}/logo.png`,
      },
    },
    description: dbArticle.excerpt || article.title,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${siteUrl}/articles/${slug}`,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ReadingProgress />
      <Navbar />
      <ViewTracker articleId={dbArticle.id} slug={slug} />
      <main className="flex-1 bg-white dark:bg-[#060D1A] transition-colors duration-200">
        {/* Article Header & Content */}
        <article className="pt-10 pb-20">
          <div className="container mx-auto px-4 max-w-7xl">
            {/* Main Editorial Grid: Content (8 cols) + Sticky Trending Sidebar (4 cols) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 max-w-7xl mx-auto">
              <div className="lg:col-span-8 space-y-7">
                {/* Header: Breadcrumbs, Category, Headline, Standfirst & Byline */}
                <div className="space-y-4 text-left border-b border-slate-200 dark:border-white/10 pb-6">
                  <nav aria-label="Breadcrumb" className="flex items-center justify-start gap-2 text-xs text-slate-500 dark:text-slate-400 font-semibold">
                    <Link href="/" className="hover:text-upsa-navy dark:hover:text-upsa-gold transition-colors">Home</Link>
                    <span aria-hidden="true">/</span>
                    <Link href={`/categories/${article.categorySlug}`} className="text-upsa-navy dark:text-upsa-gold hover:underline">
                      {article.category}
                    </Link>
                  </nav>

                  <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-bold text-slate-950 dark:text-white leading-[1.12] tracking-tight text-left">
                    {article.title}
                  </h1>

                  {article.excerpt && (
                    <p className="text-lg md:text-xl text-slate-600 dark:text-slate-300 leading-relaxed max-w-[65ch] font-normal">
                      {article.excerpt}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2 text-sm text-slate-600 dark:text-slate-300">
                    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                      <div className="flex items-center">
                        <UserAvatar
                          src={article.author.avatar}
                          name={article.author.name}
                          size="md"
                          className="mr-3 border border-slate-200 dark:border-white/10"
                        />
                        <div>
                          <div className="text-sm font-bold text-slate-900 dark:text-white">
                            By {article.author.name}
                          </div>
                          {article.author.role && (
                            <span className="text-xs text-slate-500 dark:text-slate-400 block">
                              {article.author.role}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-4 text-xs font-medium text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-upsa-gold" aria-hidden="true" />
                          {article.date}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-upsa-gold" aria-hidden="true" />
                          {article.readingTime} min read
                        </span>
                      </div>

                      {article.publisherName && article.publisherName !== article.author.name && (
                        <span className="hidden sm:inline-flex items-center text-xs text-slate-500 dark:text-slate-400">
                          Edited by <span className="font-semibold text-slate-700 dark:text-slate-200 ml-1">{article.publisherName}</span>
                        </span>
                      )}
                    </div>

                    <ArticleActions slug={slug} title={article.title} articleId={dbArticle.id} />
                  </div>
                </div>

                {/* Cover Image with Caption */}
                <figure className="space-y-2">
                  <div className="relative aspect-video md:aspect-[16/9] w-full rounded-md overflow-hidden border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-slate-900">
                    <Image
                      src={article.coverImage}
                      alt={article.coverImageAlt || article.title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 800px"
                      className="object-cover"
                      priority
                    />
                  </div>
                  {article.coverImageAlt && article.coverImageAlt !== article.title && (
                    <figcaption className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      {article.coverImageAlt}
                    </figcaption>
                  )}
                </figure>

                {/* Article Content */}
                <ArticleContent content={article.content} />

                {/* Article Reactions */}
                <ScrollReveal className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 py-6 border-y border-slate-200 dark:border-white/10 mt-8">
                  <ArticleReactions articleId={dbArticle.id} className="w-full sm:flex-1" />
                  
                  <div className="flex flex-col sm:items-end gap-2 shrink-0">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Share this story</span>
                    <ShareButtons 
                      url={`${siteUrl}/articles/${slug}`} 
                      title={article.title} 
                    />
                  </div>
                </ScrollReveal>

                {/* Author Byline Bio (Editorial Rule Frame) */}
                <ScrollReveal className="py-6 border-b border-slate-200 dark:border-white/10 flex flex-col sm:flex-row items-center sm:items-start gap-4">
                  <UserAvatar
                    src={article.author.avatar}
                    name={article.author.name}
                    size="xl"
                    className="shrink-0 border border-slate-200 dark:border-white/10"
                  />
                  <div className="text-center sm:text-left w-full space-y-1">
                    <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2">
                      <h4 className="font-serif text-lg font-bold text-slate-900 dark:text-white">{article.author.name}</h4>
                      <span className="text-xs font-semibold text-upsa-gold">
                        · {article.author.role}
                      </span>
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-[60ch]">
                      {article.author.bio}
                    </p>
                    {article.publisherName && article.publisherName !== article.author.name && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                        Published by <span className="font-semibold text-slate-700 dark:text-slate-200">{article.publisherName}</span>
                      </p>
                    )}
                  </div>
                </ScrollReveal>

                {/* In-Article Reading-to-Subscribe Conversion Card */}
                <ScrollReveal>
                  <ArticleEndSubscription categoryName={article.category} />
                </ScrollReveal>

                {/* Comments Section */}
                <ScrollReveal id="comments" className="scroll-mt-24">
                  <CommentsSection
                    articleId={dbArticle.id}
                    allowComments={dbArticle.allow_comments !== false}
                  />
                </ScrollReveal>
              </div>

              {/* Sticky Sidebar: Top Trending Stories + Newsletter Form */}
              <div className="lg:col-span-4">
                <div className="sticky top-24 space-y-8">
                  <TrendingSidebar />
                </div>
              </div>
            </div>

            {/* Related Articles Across Full Width */}
            {relatedArticles.length > 0 && (
              <ScrollReveal className="mt-20 pt-12 border-t border-gray-100 dark:border-white/10 max-w-7xl mx-auto">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-bold text-upsa-navy dark:text-white uppercase tracking-tight">Related Stories & Campus Highlights</h3>
                  <Link href={`/categories/${article.categorySlug}`} className="text-sm font-semibold text-upsa-gold hover:text-upsa-navy dark:hover:text-white transition-colors">
                    View All in {article.category} →
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  {relatedArticles.map((rel) => (
                    <ArticleCard key={rel.slug} {...rel} />
                  ))}
                </div>
              </ScrollReveal>
            )}
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
