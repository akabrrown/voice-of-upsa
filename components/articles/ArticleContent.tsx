"use client";

import { useMemo } from "react";
import DOMPurify from "dompurify";

interface ArticleContentProps {
  content: string;
}

export function ArticleContent({ content }: ArticleContentProps) {
  const sanitizedContent = useMemo(() => {
    if (typeof window === "undefined") {
      return content;
    }
    try {
      return DOMPurify.sanitize(content, {
        ADD_TAGS: ["iframe"],
        ADD_ATTR: ["allow", "allowfullscreen", "frameborder", "scrolling", "target"],
      });
    } catch (e) {
      console.warn("DOMPurify sanitization fallback:", e);
      return content;
    }
  }, [content]);

  return (
    <div
      className="prose prose-lg max-w-[68ch] text-[17px] md:text-[18px] leading-[1.78] prose-headings:font-serif prose-headings:text-upsa-navy dark:prose-headings:text-white prose-headings:font-bold prose-headings:tracking-tight prose-p:text-slate-700 dark:prose-p:text-slate-200 prose-a:text-upsa-navy dark:prose-a:text-upsa-gold prose-a:underline prose-a:underline-offset-4 prose-strong:text-slate-900 dark:prose-strong:text-white prose-blockquote:border-l-2 prose-blockquote:border-upsa-gold prose-blockquote:pl-5 prose-blockquote:not-italic prose-blockquote:font-serif prose-blockquote:text-slate-700 dark:prose-blockquote:text-slate-200 prose-img:rounded-md dark:prose-invert"
      dangerouslySetInnerHTML={{ __html: sanitizedContent }}
    />
  );
}
