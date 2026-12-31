"use client";

import { useState, useEffect } from "react";
import {
  Share2,
  MessageSquare,
  MoreHorizontal,
  Printer,
  Check,
  Copy,
  Flag,
  Send,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { getSiteUrl } from "@/lib/auth/urls";
import { ReportModal } from "@/components/common/ReportModal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface ArticleActionsProps {
  slug: string;
  title: string;
  articleId?: string;
}

export function ArticleActions({ slug, title, articleId }: ArticleActionsProps) {
  const [shareUrl, setShareUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [isReportOpen, setIsReportOpen] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const base = window.location.origin || getSiteUrl();
      setShareUrl(`${base}/articles/${slug}`);
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        setCanNativeShare(true);
      }
    }
  }, [slug]);

  const trackShare = async () => {
    try {
      await fetch("/api/metrics/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entity_type: "article",
          entity_slug: slug,
          metric_type: "share",
        }),
      });
    } catch {
      // Non-blocking metrics
    }
  };

  const handleCopyLink = async () => {
    try {
      const targetUrl = shareUrl || `${getSiteUrl()}/articles/${slug}`;
      await navigator.clipboard.writeText(targetUrl);
      setCopied(true);
      toast.success("Link copied to clipboard!");
      await trackShare();
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy link.");
    }
  };

  const handleNativeShare = async () => {
    const targetUrl = shareUrl || `${getSiteUrl()}/articles/${slug}`;
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: title,
          url: targetUrl,
        });
        await trackShare();
      } catch (err: any) {
        if (err.name !== "AbortError") {
          handleCopyLink();
        }
      }
    } else {
      handleCopyLink();
    }
  };

  const handleSocialClick = (url: string) => {
    trackShare();
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const activeUrl = shareUrl || `${getSiteUrl()}/articles/${slug}`;
  const shareLinks = {
    whatsapp: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${title}\n${activeUrl}`)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(activeUrl)}`,
    twitter: `https://twitter.com/intent/tweet?url=${encodeURIComponent(activeUrl)}&text=${encodeURIComponent(title)}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(activeUrl)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(activeUrl)}&text=${encodeURIComponent(title)}`,
  };

  return (
    <div className="flex items-center gap-2 shrink-0">
      {/* Condensed Share Menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="Share this story"
            className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-md border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0C1729] hover:bg-slate-50 dark:hover:bg-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            ) : (
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{copied ? "Copied" : "Share"}</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48 bg-white dark:bg-[#0C1729] border-slate-200 dark:border-white/10">
          <DropdownMenuItem onClick={handleCopyLink} className="cursor-pointer text-xs font-medium">
            <Copy className="h-3.5 w-3.5 mr-2" />
            Copy link
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handleSocialClick(shareLinks.whatsapp)}
            className="cursor-pointer text-xs font-medium"
          >
            <Send className="h-3.5 w-3.5 mr-2 text-[#25D366]" />
            WhatsApp
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handleSocialClick(shareLinks.twitter)}
            className="cursor-pointer text-xs font-medium"
          >
            <ExternalLink className="h-3.5 w-3.5 mr-2" />
            X (Twitter)
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handleSocialClick(shareLinks.facebook)}
            className="cursor-pointer text-xs font-medium"
          >
            <ExternalLink className="h-3.5 w-3.5 mr-2 text-[#1877F2]" />
            Facebook
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handleSocialClick(shareLinks.linkedin)}
            className="cursor-pointer text-xs font-medium"
          >
            <ExternalLink className="h-3.5 w-3.5 mr-2 text-[#0A66C2]" />
            LinkedIn
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handleSocialClick(shareLinks.telegram)}
            className="cursor-pointer text-xs font-medium"
          >
            <Send className="h-3.5 w-3.5 mr-2 text-[#229ED9]" />
            Telegram
          </DropdownMenuItem>
          {canNativeShare && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleNativeShare} className="cursor-pointer text-xs font-medium">
                <Share2 className="h-3.5 w-3.5 mr-2" />
                Device share...
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Comments Anchor */}
      <a
        href="#comments"
        aria-label="Jump to comments"
        className="inline-flex items-center gap-1.5 h-10 px-3 rounded-md border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0C1729] hover:bg-slate-50 dark:hover:bg-white/10 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors"
      >
        <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="hidden sm:inline">Comments</span>
      </a>

      {/* Overflow Menu: Print & Report */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="More article options"
            className="inline-flex items-center justify-center h-10 w-10 rounded-md border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0C1729] hover:bg-slate-50 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44 bg-white dark:bg-[#0C1729] border-slate-200 dark:border-white/10">
          <DropdownMenuItem
            onClick={() => typeof window !== "undefined" && window.print()}
            className="cursor-pointer text-xs font-medium"
          >
            <Printer className="h-3.5 w-3.5 mr-2" />
            Print article
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => setIsReportOpen(true)}
            className="cursor-pointer text-xs font-medium text-red-600 dark:text-red-400"
          >
            <Flag className="h-3.5 w-3.5 mr-2" />
            Report story
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ReportModal
        isOpen={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        resourceType="article"
        resourceId={articleId || slug}
        resourceTitle={title}
      />
    </div>
  );
}
