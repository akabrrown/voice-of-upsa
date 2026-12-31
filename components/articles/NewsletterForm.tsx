"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Mail, CheckCircle2, Loader2, Send, ShieldCheck } from "lucide-react";
import { newsletterSchema } from "@/lib/validations";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);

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
      setEmailError(validationError);
      return;
    }

    setEmailError(null);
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
          setEmailError(data.errors.email[0]);
        }
        throw new Error(data.error || "Failed to subscribe.");
      }

      setIsSubscribed(true);
      if (data.alreadySubscribed) {
        toast.info(data.message || "You are already subscribed to the Voice of UPSA Weekly Digest!");
      } else {
        toast.success(data.message || "Subscribed successfully!");
        setEmail("");
      }
    } catch (err: any) {
      const msg = err.message || "Failed to subscribe. Please try again.";
      setEmailError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSubscribed) {
    return (
      <div
        role="status"
        className="bg-emerald-950/60 border border-emerald-500/40 rounded-md p-4 text-center space-y-1.5"
      >
        <CheckCircle2 className="h-5 w-5 text-emerald-400 mx-auto" aria-hidden="true" />
        <p className="text-xs font-bold text-white">You&apos;re on the list</p>
        <p className="text-xs text-emerald-200/90 leading-relaxed">
          Expect curated campus news in your inbox every Friday morning.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3 relative z-10">
      <div>
        <label htmlFor="sidebar-newsletter-email" className="sr-only">
          Email address for campus weekly digest
        </label>
        <div className="relative">
          <Mail
            className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="sidebar-newsletter-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError(null);
            }}
            onBlur={() => {
              if (email.trim()) {
                setEmailError(validateEmail(email));
              }
            }}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "sidebar-newsletter-error" : undefined}
            placeholder="Enter your email address..."
            disabled={isSubmitting}
            className={`w-full pl-10 pr-3 h-11 rounded-md bg-white/10 dark:bg-black/30 border text-sm text-white placeholder:text-slate-400 focus:outline-none transition-colors ${
              emailError
                ? "border-[#A32D2D] focus:border-[#A32D2D] focus:ring-2 focus:ring-[#A32D2D]/30"
                : "border-white/20 focus:border-upsa-gold focus:ring-2 focus:ring-upsa-gold/30"
            }`}
          />
        </div>
        {emailError && (
          <p id="sidebar-newsletter-error" role="alert" className="text-xs text-rose-300 font-medium mt-1.5">
            {emailError}
          </p>
        )}
      </div>
      <button
        type="submit"
        disabled={isSubmitting}
        aria-label="Subscribe to weekly digest"
        className="w-full h-11 bg-upsa-gold text-upsa-navy font-bold rounded-md text-xs sm:text-sm hover:bg-white hover:text-upsa-navy transition-colors flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Subscribing...</span>
          </>
        ) : (
          <>
            <span>Subscribe to Weekly Digest</span>
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          </>
        )}
      </button>
      <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-300 pt-0.5">
        <ShieldCheck className="h-3 w-3 text-upsa-gold shrink-0" aria-hidden="true" />
        <span>Spam-free. Unsubscribe anytime.</span>
      </div>
    </form>
  );
}
