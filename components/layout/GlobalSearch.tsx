"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Search, FileText, Image as ImageIcon, ShoppingBag, Newspaper, Loader2, X } from "lucide-react";

type SearchResult = {
  id: string;
  type: "article" | "document" | "album" | "market";
  title: string;
  description: string;
  url: string;
  date: string;
};

interface GlobalSearchProps {
  variant?: "modal" | "inline";
  className?: string;
  inputClassName?: string;
}

export default function GlobalSearch({
  variant = "inline",
  className,
  inputClassName,
}: GlobalSearchProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        variant === "inline" &&
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [variant]);

  // Global Cmd+K / Ctrl+K & Escape handler
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIsOpen(true);
        setTimeout(() => inputRef.current?.focus(), 20);
      } else if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && variant === "modal") {
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [isOpen, variant]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    const delayDebounceFn = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query.trim())}`);
        const json = await res.json();
        if (json.success) {
          setResults(json.data || []);
        }
      } catch (error) {
        console.error("Search failed:", error);
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [query]);

  const getIcon = (type: string) => {
    switch (type) {
      case "article":
        return <Newspaper className="h-4 w-4 text-upsa-navy dark:text-upsa-gold" aria-hidden="true" />;
      case "document":
        return <FileText className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />;
      case "album":
        return <ImageIcon className="h-4 w-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />;
      case "market":
        return <ShoppingBag className="h-4 w-4 text-sky-600 dark:text-sky-400" aria-hidden="true" />;
      default:
        return <Search className="h-4 w-4 text-slate-500" aria-hidden="true" />;
    }
  };

  const handleSelect = (url: string) => {
    setIsOpen(false);
    setQuery("");
    inputRef.current?.blur();
    router.push(url);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === "Enter" && results.length > 0) {
      e.preventDefault();
      handleSelect(results[0].url);
    }
  };

  const resultsList = (
    <>
      {isSearching && (
        <div className="flex items-center px-4 py-3 border-b border-slate-100 dark:border-white/10 bg-slate-50 dark:bg-white/5">
          <Loader2 className="h-4 w-4 text-upsa-navy dark:text-upsa-gold animate-spin mr-2 shrink-0" />
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
            Searching Voice of UPSA...
          </span>
        </div>
      )}

      <div className="max-h-[55vh] overflow-y-auto p-2">
        {query.trim() === "" ? (
          <div className="p-6 text-center text-slate-500 dark:text-slate-400">
            <p className="font-semibold text-sm text-slate-900 dark:text-white mb-1">
              Search articles, documents, gallery, and Campus Mart
            </p>
            <p className="text-xs">Type keywords to find reporting and campus resources.</p>
          </div>
        ) : results.length === 0 && !isSearching ? (
          <div className="p-8 text-center text-slate-500 dark:text-slate-400">
            <Search className="h-7 w-7 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
            <p className="font-semibold text-sm text-slate-900 dark:text-white">No matching stories</p>
            <p className="text-xs mt-1">No results matched &ldquo;{query}&rdquo;.</p>
          </div>
        ) : (
          <div className="flex flex-col divide-y divide-slate-100 dark:divide-white/5">
            {results.map((result) => (
              <button
                key={`${result.type}-${result.id}`}
                type="button"
                onClick={() => handleSelect(result.url)}
                className="flex items-start gap-3 p-3 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors text-left w-full rounded-md"
              >
                <div className="p-2 bg-slate-100 dark:bg-[#111F36] rounded-md shrink-0 mt-0.5">
                  {getIcon(result.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {result.title}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                    {result.description}
                  </p>
                </div>
                <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400 shrink-0">
                  {result.type}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );

  if (variant === "modal") {
    return (
      <>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Search site"
          className={
            className ||
            "inline-flex items-center gap-2 h-10 px-3 rounded-md border border-slate-200 dark:border-white/15 bg-slate-50/80 dark:bg-[#0C1729] hover:bg-slate-100 dark:hover:bg-[#111F36] text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors cursor-pointer"
          }
        >
          <Search className="h-4 w-4 text-slate-500 dark:text-slate-300" aria-hidden="true" />
          <span className="hidden xl:inline">Search</span>
          <kbd className="hidden xl:inline-flex h-5 items-center gap-0.5 rounded border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 px-1.5 font-mono text-[10px] text-slate-500 dark:text-slate-400">
            ⌘K
          </kbd>
        </button>

        {isOpen && (
          <div
            className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-xs flex items-start justify-center pt-16 sm:pt-24 px-4"
            onClick={() => setIsOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Search Voice of UPSA"
          >
            <div
              className="w-full max-w-2xl bg-white dark:bg-[#0C1729] border border-slate-200 dark:border-white/15 rounded-lg shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-white/10">
                <Search className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0" aria-hidden="true" />
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleInputKeyDown}
                  placeholder="Search articles, services, documents, gallery..."
                  className="flex-1 bg-transparent border-0 outline-none text-base sm:text-sm text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      inputRef.current?.focus();
                    }}
                    aria-label="Clear search"
                    className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="Close search"
                  className="px-2 py-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white border border-slate-200 dark:border-white/10 rounded"
                >
                  Esc
                </button>
              </div>
              {resultsList}
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <div
        className={
          className ||
          "flex items-center gap-3 px-3.5 py-2 text-sm text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-[#0C1729] rounded-md border border-slate-200 dark:border-white/10 transition-colors w-full focus-within:ring-2 focus-within:ring-upsa-navy/20 dark:focus-within:ring-upsa-gold/30"
        }
      >
        <Search className="h-4 w-4 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setIsOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            if (!isOpen) setIsOpen(true);
          }}
          onKeyDown={handleInputKeyDown}
          placeholder="Search news, documents, gallery, or campus mart..."
          className={
            inputClassName ||
            "flex-1 bg-transparent border-0 outline-none text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 text-base sm:text-sm"
          }
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="p-1 hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-500 dark:text-slate-400 rounded-md transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-1.5 bg-white dark:bg-[#0C1729] rounded-lg shadow-xl border border-slate-200 dark:border-white/10 overflow-hidden z-[100]">
          {resultsList}
        </div>
      )}
    </div>
  );
}
