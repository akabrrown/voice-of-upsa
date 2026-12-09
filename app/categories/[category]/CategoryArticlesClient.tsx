"use client";

import { useState } from "react";
import { ArticleCard } from "@/components/articles/ArticleCard";
import { Pagination } from "@/components/ui/pagination";

export interface CategoryArticleCardItem {
  title: string;
  excerpt: string;
  category: string;
  date: string;
  image: string;
  slug: string;
  author: string;
}

interface CategoryArticlesClientProps {
  initialArticles: CategoryArticleCardItem[];
  initialTotalPages: number;
  categorySlug: string;
  categoryId?: string;
}

export function CategoryArticlesClient({
  initialArticles,
  initialTotalPages,
  categorySlug,
  categoryId,
}: CategoryArticlesClientProps) {
  const [articles, setArticles] = useState<CategoryArticleCardItem[]>(initialArticles);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [isLoading, setIsLoading] = useState(false);

  const handlePageChange = async (page: number) => {
    if (page === currentPage || page < 1 || page > totalPages) return;

    if (page === 1) {
      setArticles(initialArticles);
      setCurrentPage(1);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setIsLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "12",
      });
      if (categorySlug === "featured") {
        params.set("featured", "true");
      } else if (categoryId) {
        params.set("category", categoryId);
      }

      const res = await fetch(`/api/articles?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load articles");
      const payload = await res.json();

      if (payload.success && Array.isArray(payload.data)) {
        const mapped: CategoryArticleCardItem[] = payload.data.map((art: any) => ({
          title: art.title,
          excerpt: art.excerpt || "",
          category: art.category?.name || "News",
          date: art.published_at
            ? new Date(art.published_at).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })
            : "Recent",
          image: art.cover_image_url || "/campus.png",
          slug: art.slug,
          author: art.author_name || art.author?.full_name || "Editorial Team",
        }));
        setArticles(mapped);
        setCurrentPage(page);
        if (payload.meta?.totalPages) {
          setTotalPages(payload.meta.totalPages);
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (err) {
      console.error("Pagination fetch error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  if (articles.length === 0) {
    return (
      <div className="py-24 text-center max-w-md mx-auto space-y-4">
        <p className="text-gray-400 italic text-lg">No articles found in this category.</p>
      </div>
    );
  }

  return (
    <>
      <div
        className={`grid grid-cols-1 md:grid-cols-2 gap-8 transition-opacity duration-200 ${
          isLoading ? "opacity-50 pointer-events-none" : "opacity-100"
        }`}
      >
        {articles.map((article) => (
          <ArticleCard key={article.slug} {...article} />
        ))}
      </div>
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={handlePageChange}
      />
    </>
  );
}
