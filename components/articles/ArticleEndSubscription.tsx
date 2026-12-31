"use client";

import { useState } from "react";
import { Mail, Send, CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { newsletterSchema } from "@/lib/validations";

interface ArticleEndSubscriptionProps {
  categoryName?: string;
}

export function ArticleEndSubscription({ categoryName }: ArticleEndSubscriptionProps) {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const validateEmail = (value: string): string | null => {
    const parsed = newsletterSchema.safeParse({ email: value });
    if (!parsed.success) {
      return parsed.error.issues[0]?.message || "Please enter a valid email address.";
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationError = validateEmail(email);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        if (data.errors?.email?.[0]) {
          setErrorMessage(data.errors.email[0]);
        }
        throw new Error(data.error || "Failed to subscribe. Please try again.");
      }

      setIsSubscribed(true);
      setEmail("");
      if (data.alreadySubscribed) {
        toast.info(data.message || "You are already subscribed to the Voice of UPSA Weekly Digest!");
      } else {
        toast.success("Welcome aboard! You're subscribed to the Voice of UPSA Weekly Digest.");
      }
    } catch (err: any) {
      setErrorMessage(err.message || "Something went wrong. Please check your connection and retry.");
      toast.error(err.message || "Failed to subscribe.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section
      aria-labelledby="reading-subscribe-heading"
      className="my-10 border-y-2 border-upsa-navy dark:border-upsa-gold bg-slate-50 dark:bg-[#0B1526] px-6 py-8 sm:px-10 sm:py-10"
    >
      <div className="max-w-xl mx-auto text-center space-y-4">
        <p className="text-xs font-bold text-upsa-gold">
          {categoryName ? `More from ${categoryName}` : "Voice of UPSA Weekly Digest"}
        </p>

        <h3
          id="reading-subscribe-heading"
          className="font-serif text-2xl sm:text-3xl font-bold text-upsa-navy dark:text-white tracking-tight leading-snug"
        >
          Get Friday&apos;s campus briefing in your inbox
        </h3>

        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 max-w-lg mx-auto leading-relaxed">
          Essential campus reporting, SRC policy updates, and academic deadlines curated by our newsroom every Friday.
        </p>

        {isSubscribed ? (
          <div
            role="status"
            className="p-5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-700 text-center space-y-1.5"
          >
            <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400 mx-auto" aria-hidden="true" />
            <h4 className="text-base font-bold text-slate-900 dark:text-white">
              You&apos;re subscribed
            </h4>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-emerald-200/90 max-w-md mx-auto">
              Look out for our next campus digest on Friday morning.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="pt-2 max-w-lg mx-auto space-y-2.5">
            <div className="flex flex-col sm:flex-row gap-2.5 items-stretch">
              <div className="relative flex-1">
                <label htmlFor="article-end-newsletter-email" className="sr-only">
                  Email address for campus newsletter
                </label>
                <Mail
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none"
                  aria-hidden="true"
                />
                <Input
                  id="article-end-newsletter-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  onBlur={() => {
                    if (email.trim()) {
                      setErrorMessage(validateEmail(email));
                    }
                  }}
                  aria-invalid={Boolean(errorMessage)}
                  aria-describedby={errorMessage ? "article-end-newsletter-error" : undefined}
                  disabled={isSubmitting}
                  placeholder="Enter your student or personal email..."
                  className={`pl-10 pr-4 h-12 w-full rounded-md bg-white dark:bg-[#060D1A] text-slate-900 dark:text-white placeholder:text-slate-400 text-base sm:text-sm transition-colors ${
                    errorMessage
                      ? "border-[#A32D2D] focus-visible:ring-[#A32D2D]/30"
                      : "border-slate-300 dark:border-white/20 focus-visible:ring-upsa-gold/40"
                  }`}
                />
              </div>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="h-12 px-6 rounded-md bg-upsa-navy dark:bg-upsa-gold text-white dark:text-upsa-navy hover:bg-upsa-navy/90 dark:hover:bg-amber-400 font-bold text-sm transition-colors shrink-0 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Joining...</span>
                  </>
                ) : (
                  <>
                    <span>Subscribe</span>
                    <Send className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </Button>
            </div>

            {errorMessage && (
              <p
                id="article-end-newsletter-error"
                role="alert"
                className="text-xs text-[#A32D2D] dark:text-rose-400 font-semibold text-left"
              >
                {errorMessage}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-1">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5 text-upsa-gold" aria-hidden="true" />
                Spam-free
              </span>
              <span aria-hidden="true">·</span>
              <span>Unsubscribe anytime</span>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
