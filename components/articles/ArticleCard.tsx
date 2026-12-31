"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Calendar, Share2, Check, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";

interface ArticleCardProps {
  title: string;
  excerpt: string;
  category: string;
  date: string;
  image: string;
  slug: string;
  author?: string;
}

export function ArticleCard({
  title,
  excerpt,
  category,
  date,
  image,
  slug,
  author,
}: ArticleCardProps) {
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const base = window.location.origin || "https://www.voiceofupsa.com";
      setShareUrl(`${base}/articles/${slug}`);
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        setCanNativeShare(true);
      }
    }
  }, [slug]);

  const handleCopyLink = async (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    try {
      const targetUrl =
        shareUrl ||
        (typeof window !== "undefined"
          ? `${window.location.origin}/articles/${slug}`
          : `https://www.voiceofupsa.com/articles/${slug}`);
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(targetUrl);
      } else {
        const textArea = document.createElement("textarea");
        textArea.value = targetUrl;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand("copy");
        document.body.removeChild(textArea);
      }
      setCopied(true);
      toast.success("Article link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy link.");
    }
  };

  const handleNativeShare = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const targetUrl =
      shareUrl ||
      (typeof window !== "undefined"
        ? `${window.location.origin}/articles/${slug}`
        : `https://www.voiceofupsa.com/articles/${slug}`);
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title,
          text: excerpt || title,
          url: targetUrl,
        });
      } catch (err: any) {
        if (err?.name !== "AbortError") {
          handleCopyLink();
        }
      }
    } else {
      handleCopyLink();
    }
  };

  const activeUrl = shareUrl || `https://www.voiceofupsa.com/articles/${slug}`;
  const shareLinks = {
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${title}\n${activeUrl}`)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(activeUrl)}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(activeUrl)}&text=${encodeURIComponent(title)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(activeUrl)}`,
  };

  return (
    <article className="group flex flex-col bg-white dark:bg-[#0C1729] rounded-md overflow-hidden border border-slate-200 dark:border-white/10 hover:border-upsa-navy/40 dark:hover:border-upsa-gold/50 transition-colors">
      <Link href={`/articles/${slug}`} className="relative aspect-[16/10] overflow-hidden block bg-slate-100 dark:bg-slate-800">
        <Image
          src={image}
          alt={title}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="p-5 flex-1 flex flex-col">
        <div className="text-xs font-bold text-upsa-gold mb-1.5">
          {category}
        </div>

        <Link href={`/articles/${slug}`} className="block">
          <h3 className="font-serif text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-2 line-clamp-2 leading-snug group-hover:text-upsa-navy dark:group-hover:text-upsa-gold transition-colors">
            {title}
          </h3>
        </Link>

        <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 leading-relaxed mb-4 flex-1">
          {excerpt}
        </p>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-white/10 mt-auto text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1 shrink-0">
              <Calendar className="h-3.5 w-3.5 text-upsa-gold" aria-hidden="true" />
              {date}
            </span>
            {author && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                  {author}
                </span>
              </>
            )}
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                onClick={(e) => e.stopPropagation()}
                aria-label={`Share options for ${title}`}
                title="Share article"
                className="h-9 w-9 -mr-1.5 flex items-center justify-center text-slate-500 hover:text-upsa-navy dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 rounded-md transition-colors cursor-pointer shrink-0"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                ) : (
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="w-48 p-1.5 bg-white dark:bg-[#0C1729] shadow-xl border border-slate-200 dark:border-white/10 rounded-md z-50"
            >
              <DropdownMenuLabel className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-2 py-1">
                Share Article
              </DropdownMenuLabel>
              <DropdownMenuSeparator className="my-1 bg-slate-100 dark:bg-white/10" />

              <DropdownMenuItem
                onClick={handleCopyLink}
                className="flex items-center gap-2 px-2.5 py-2 text-xs font-medium rounded-sm cursor-pointer"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" />
                )}
                <span>{copied ? "Link Copied!" : "Copy Link"}</span>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <a
                  href={shareLinks.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-2 px-2.5 py-2 text-xs font-medium rounded-sm cursor-pointer"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-[#25D366]" />
                  <span>WhatsApp</span>
                </a>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <a
                  href={shareLinks.twitter}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-2 px-2.5 py-2 text-xs font-medium rounded-sm cursor-pointer"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>X (Twitter)</span>
                </a>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <a
                  href={shareLinks.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-2 px-2.5 py-2 text-xs font-medium rounded-sm cursor-pointer"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-[#1877F2]" />
                  <span>Facebook</span>
                </a>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <a
                  href={shareLinks.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="flex items-center gap-2 px-2.5 py-2 text-xs font-medium rounded-sm cursor-pointer"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-[#0A66C2]" />
                  <span>LinkedIn</span>
                </a>
              </DropdownMenuItem>

              {canNativeShare && (
                <>
                  <DropdownMenuSeparator className="my-1 bg-slate-100 dark:bg-white/10" />
                  <DropdownMenuItem
                    onClick={handleNativeShare}
                    className="flex items-center gap-2 px-2.5 py-2 text-xs font-medium rounded-sm cursor-pointer"
                  >
                    <ExternalLink className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
                    <span>More Options...</span>
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </article>
  );
}
