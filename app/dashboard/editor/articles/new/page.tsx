"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm, Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { articleSchema, ArticleFormValues } from "@/lib/validations/article";
import { triggerRevalidate } from "@/lib/utils/client-revalidate";
import { TiptapEditor } from "@/components/editor/TiptapEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Save, Send, Image as ImageIcon, Settings, PlusCircle, Bot, Loader2, Trash2, User, PenTool, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { ShareArticleModal } from "@/components/editor/ShareArticleModal";
import { generateArticleSEO } from "@/lib/utils";

export default function NewArticlePage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [publishedArticle, setPublishedArticle] = useState<{slug: string, title: string} | null>(null);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [teamProfiles, setTeamProfiles] = useState<{ id: string; full_name: string; role: string }[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [isGuestAuthor, setIsGuestAuthor] = useState<boolean>(false);
  const [userRole, setUserRole] = useState<string>("editor");
  const [isCustomMetaTitle, setIsCustomMetaTitle] = useState(false);
  const [isCustomMetaDesc, setIsCustomMetaDesc] = useState(false);
  const [isCustomMetaKeywords, setIsCustomMetaKeywords] = useState(false);
  const supabase = createClient();

  const form = useForm<ArticleFormValues>({
    resolver: zodResolver(articleSchema) as Resolver<ArticleFormValues>,
    defaultValues: {
      title: "",
      slug: "",
      excerpt: "",
      content: "",
      category_id: "",
      author_id: null,
      author_name: "",
      author_title: "",
      is_featured: false,
      is_pinned: false,
      allow_comments: true,
      cover_image_url: "",
      cover_image_alt: "",
      meta_title: "",
      meta_description: "",
      meta_keywords: "",
    },
  });

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const { data, error } = await supabase
          .from("categories")
          .select("id, name");

        if (error) throw error;
        if (data) {
          setCategories(data);
        }
      } catch (err) {
        console.error("Error fetching categories:", err);
      }
    };
    fetchCategories();
  }, [supabase]);

  // Fetch the user's role and ID to determine author and publish workflow capabilities
  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          setCurrentUserId(user.id);
          // Default author_id to current user if not already set
          if (!form.getValues("author_id") && !form.getValues("author_name")) {
            form.setValue("author_id", user.id);
          }

          const { data } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .single();
          if (data && data.role) {
            setUserRole(data.role);
          }
        }

        // Fetch editorial team members for author attribution
        const { data: team } = await supabase
          .from("profiles")
          .select("id, full_name, role")
          .in("role", ["admin", "editor"])
          .order("full_name");

        if (team) {
          setTeamProfiles(team);
        }
      } catch (err) {
        console.error("Error fetching user data:", err);
      }
    };
    fetchUserData();
  }, [supabase, form]);

  // Load draft from localStorage on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedDraft = localStorage.getItem("vou_draft_article");
      if (savedDraft) {
        try {
          const parsed = JSON.parse(savedDraft);
          Object.keys(parsed).forEach((key) => {
            form.setValue(key as any, parsed[key], { shouldValidate: true });
          });
        } catch (e) {
          console.error("Error loading draft from localStorage:", e);
        }
      }
    }
  }, []);

  // Save draft to localStorage on value change
  const watchedValues = form.watch();
  useEffect(() => {
    if (isSubmitted) return;
    if (typeof window !== "undefined") {
      const hasContent = 
        (watchedValues.title && watchedValues.title.trim() !== "") || 
        (watchedValues.content && watchedValues.content !== "<p></p>" && watchedValues.content.trim() !== "") || 
        (watchedValues.excerpt && watchedValues.excerpt.trim() !== "") || 
        (watchedValues.cover_image_url && watchedValues.cover_image_url.trim() !== "");
      
      if (hasContent) {
        localStorage.setItem("vou_draft_article", JSON.stringify(watchedValues));
      } else {
        localStorage.removeItem("vou_draft_article");
      }
    }
  }, [watchedValues, isSubmitted]);

  const handleClearForm = () => {
    if (confirm("Are you sure you want to clear all form fields? This will delete your current draft.")) {
      form.reset({
        title: "",
        slug: "",
        excerpt: "",
        content: "",
        category_id: "",
        is_featured: false,
        cover_image_url: "",
        cover_image_alt: "",
        meta_title: "",
        meta_description: "",
      });
      if (typeof window !== "undefined") {
        localStorage.removeItem("vou_draft_article");
      }
      toast.success("Draft cleared.");
    }
  };

  const handleFormErrors = (errors: any) => {
    console.error("Form validation errors:", errors);
    
    // Merge errors from parameter and react-hook-form state to bypass Proxy tracking optimization gaps
    const allErrors = { ...errors, ...form.formState.errors };
    const errorKeys = Object.keys(allErrors);
    
    if (errorKeys.length > 0) {
      const firstKey = errorKeys[0];
      const errorObj = allErrors[firstKey] as any;
      toast.error(`${firstKey.replace("_", " ").toUpperCase()}: ${errorObj?.message || "Invalid field value"}`);
    } else {
      toast.error("Form validation failed. Please check required fields: Title, Excerpt, Content body, Category selection.");
    }
  };

  const submitArticle = async (data: ArticleFormValues, status: "draft" | "review" | "published") => {
    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error("You must be logged in to submit an article.");
        setIsLoading(false);
        return;
      }

      const resolvedAuthorId = isGuestAuthor ? null : (data.author_id || user.id);
      const resolvedAuthorName = isGuestAuthor ? (data.author_name?.trim() || null) : null;
      const resolvedAuthorTitle = isGuestAuthor ? (data.author_title?.trim() || null) : null;

      // Automated SEO Guarantee: ensure meta fields are never empty when saving or publishing
      const autoSEO = generateArticleSEO(data.title, data.excerpt, data.content);
      const resolvedMetaTitle = data.meta_title?.trim() || autoSEO.meta_title || null;
      const resolvedMetaDescription = data.meta_description?.trim() || autoSEO.meta_description || null;
      const resolvedMetaKeywords = data.meta_keywords?.trim() || autoSEO.meta_keywords || null;

      const insertPayload: any = {
        title: data.title,
        slug: data.slug,
        excerpt: data.excerpt,
        content: data.content,
        category_id: data.category_id || null,
        author_id: resolvedAuthorId,
        author_name: resolvedAuthorName,
        author_title: resolvedAuthorTitle,
        publisher_id: status === "published" ? user.id : null,
        status,
        meta_title: resolvedMetaTitle,
        meta_description: resolvedMetaDescription,
        meta_keywords: resolvedMetaKeywords,
        cover_image_url: data.cover_image_url || null,
        cover_image_alt: data.cover_image_alt || null,
        is_featured: data.is_featured || false,
        is_pinned: data.is_pinned || false,
        allow_comments: data.allow_comments !== false,
      };

      if (status === "published") {
        insertPayload.published_at = new Date().toISOString();
      }

      let { error } = await supabase
        .from("articles")
        .insert(insertPayload);

      // Handle duplicate slug (409 Conflict - unique constraint violation)
      if (error && (error as any).code === "23505" && error.message?.includes("slug")) {
        const randomSuffix = Math.random().toString(36).substring(2, 6);
        insertPayload.slug = `${insertPayload.slug}-${randomSuffix}`;
        const retrySlug = await supabase.from("articles").insert(insertPayload);
        error = retrySlug.error;
      }

      // Gracefully retry with core fields if new columns are not yet present in the database
      if (error && (error.message?.includes("publisher_id") || error.message?.includes("author_name") || error.message?.includes("author_title") || (error as any).code === "42703")) {
        const fallbackPayload = { ...insertPayload };
        delete (fallbackPayload as any).publisher_id;
        delete (fallbackPayload as any).author_name;
        delete (fallbackPayload as any).author_title;
        const retry = await supabase.from("articles").insert(fallbackPayload);
        error = retry.error;
      }

      if (error) throw error;

      setIsSubmitted(true);
      if (typeof window !== "undefined") {
        localStorage.removeItem("vou_draft_article");
      }

      if (status === "published") {
        toast.success("Article published successfully!");
        triggerRevalidate([
          "/",
          "/categories/[category]",
          `/articles/${insertPayload.slug}`,
          "/sitemap.xml",
        ]);
        // Dispatch push notification to OneSignal subscribers in background
        try {
          const res = await fetch("/api/notifications/push", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              article: {
                title: data.title,
                slug: insertPayload.slug,
                excerpt: data.excerpt,
                cover_image_url: data.cover_image_url,
              },
            }),
          });
          if (!res.ok) {
            const errBody = await res.text();
            console.error("Push dispatch failed with status:", res.status, errBody);
          }
        } catch (e) {
          console.error("Push dispatch error:", e);
        }

        // Show share modal
        setPublishedArticle({ slug: insertPayload.slug, title: data.title });
        setShowShareModal(true);
      } else {
        if (status === "draft") {
          toast.success("Draft saved successfully!");
        } else {
          toast.success("Article submitted for review!");
        }
        router.push("/dashboard/editor/articles");
      }
    } catch (err: unknown) {
      console.error("Error submitting article:", err);
      toast.error(err instanceof Error ? err.message : "Failed to submit article");
    } finally {
      setIsLoading(false);
    }
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const title = e.target.value;
    form.setValue("title", title, { shouldValidate: true });
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    form.setValue("slug", slug, { shouldValidate: true });

    // Real-time automatic SEO generation
    if (title.trim()) {
      const seo = generateArticleSEO(title, form.getValues("excerpt"), form.getValues("content"));
      if (!isCustomMetaTitle) {
        form.setValue("meta_title", seo.meta_title, { shouldValidate: false });
      }
      if (!isCustomMetaDesc && seo.meta_description) {
        form.setValue("meta_description", seo.meta_description, { shouldValidate: false });
      }
      if (!isCustomMetaKeywords && seo.meta_keywords) {
        form.setValue("meta_keywords", seo.meta_keywords, { shouldValidate: false });
      }
    }
  };

  // Watch excerpt and content to auto-update SEO description and keywords if not customized
  const watchedExcerpt = form.watch("excerpt");
  const watchedContent = form.watch("content");
  useEffect(() => {
    const title = form.getValues("title");
    if (!title || !title.trim()) return;

    const seo = generateArticleSEO(title, watchedExcerpt, watchedContent);
    if (!isCustomMetaDesc && seo.meta_description) {
      form.setValue("meta_description", seo.meta_description, { shouldValidate: false });
    }
    if (!isCustomMetaKeywords && seo.meta_keywords) {
      form.setValue("meta_keywords", seo.meta_keywords, { shouldValidate: false });
    }
  }, [watchedExcerpt, watchedContent, isCustomMetaDesc, isCustomMetaKeywords]);

  const [isUploading, setIsUploading] = useState(false);
  const coverImageUrl = form.watch("cover_image_url");

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const file = files[0];
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File is too large. Maximum size is 5MB.");
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Upload failed");

      const result = await res.json();
      if (result.secure_url) {
        form.setValue("cover_image_url", result.secure_url, { shouldValidate: true });
        toast.success("Image uploaded successfully!");
      } else {
        throw new Error("Invalid upload response");
      }
    } catch (err) {
      console.error("Upload error:", err);
      toast.error("Failed to upload image to Cloudinary.");
    } finally {
      setIsUploading(false);
    }
  };

  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingSEO, setIsGeneratingSEO] = useState(false);

  const generateSEO = () => {
    const title = form.getValues("title");
    const excerpt = form.getValues("excerpt");
    const rawContent = form.getValues("content");

    if (!title) {
      toast.error("Please add a title first before generating SEO data.");
      return;
    }

    setIsGeneratingSEO(true);

    setTimeout(() => {
      const seo = generateArticleSEO(title, excerpt, rawContent);
      form.setValue("meta_title", seo.meta_title, { shouldValidate: true });
      if (seo.meta_description) {
        form.setValue("meta_description", seo.meta_description, { shouldValidate: true });
      }
      if (seo.meta_keywords) {
        form.setValue("meta_keywords", seo.meta_keywords, { shouldValidate: true });
      }

      setIsCustomMetaTitle(false);
      setIsCustomMetaDesc(false);
      setIsCustomMetaKeywords(false);

      toast.success("SEO Metadata auto-generated and refreshed!");
      setIsGeneratingSEO(false);
    }, 300);
  };

  const generateExcerpt = () => {
    const rawContent = form.getValues("content");
    if (!rawContent || rawContent.trim() === "" || rawContent === "<p></p>") {
      toast.error("Write some content first before generating a summary.");
      return;
    }

    setIsGenerating(true);

    const tmp = document.createElement("div");
    tmp.innerHTML = rawContent;
    const plainText = (tmp.textContent || tmp.innerText || "").trim();

    if (plainText.length < 20) {
      toast.error("The article content is too short to generate a summary.");
      setIsGenerating(false);
      return;
    }

    setTimeout(() => {
      const sentences = plainText.match(/[^.!?]+[.!?]+/g) || [plainText];
      let excerpt = "";
      for (const sentence of sentences) {
        if ((excerpt + sentence.trim()).length > 200) break;
        excerpt += (excerpt ? " " : "") + sentence.trim();
      }

      if (!excerpt) {
        excerpt = plainText.slice(0, 200).trim();
        if (plainText.length > 200) excerpt += "...";
      }

      form.setValue("excerpt", excerpt, { shouldValidate: true });
      toast.success("Excerpt generated from your content!");
      setIsGenerating(false);
    }, 600);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-upsa-navy dark:text-white tracking-tight">Create New Article</h1>
          <p className="text-gray-500 dark:text-slate-400">Draft a new story for Voice of UPSA</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button 
            variant="ghost" 
            type="button"
            className="text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-700 dark:hover:text-red-300 font-bold"
            onClick={handleClearForm}
            disabled={isLoading}
          >
            <Trash2 className="mr-2 h-4 w-4" /> Clear Draft
          </Button>
          <Button variant="outline" type="button" onClick={() => router.back()} disabled={isLoading} className="dark:bg-[#0C1729] dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5">Cancel</Button>
          <Button 
            variant="outline" 
            type="button"
            onClick={() => {
              const data = form.getValues();
              submitArticle(data, "draft");
            }}
            disabled={isLoading}
            className="dark:bg-[#0C1729] dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/5"
          >
            <Save className="mr-2 h-4 w-4" /> Save Draft
          </Button>
          <Button 
            type="button"
            className="bg-upsa-navy text-white hover:bg-upsa-gold hover:text-upsa-navy dark:bg-upsa-gold dark:text-upsa-navy dark:hover:bg-amber-400 font-bold"
            onClick={form.handleSubmit(
              (data) => submitArticle(data, "published"),
              (errors) => handleFormErrors(errors)
            )}
            disabled={isLoading}
          >
            <Send className="mr-2 h-4 w-4" /> Publish
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Editor Column */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="bg-white dark:bg-[#0C1729] border border-gray-100 dark:border-white/10">
            <CardHeader>
              <CardTitle className="text-upsa-navy dark:text-white">Article Content</CardTitle>
              <CardDescription className="text-gray-500 dark:text-slate-400">The core of your story</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="title" className="text-gray-700 dark:text-slate-200 font-semibold">Article Title</Label>
                <Input 
                  id="title" 
                  placeholder="e.g. UPSA Wins Global Impact Award" 
                  className="text-lg font-bold bg-white dark:bg-[#060D1A] border-gray-200 dark:border-white/10 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-500"
                  {...form.register("title")}
                  onChange={handleTitleChange}
                />
                {form.formState.errors.title && (
                  <p className="text-xs text-red-500">{form.formState.errors.title.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="excerpt" className="text-gray-700 dark:text-slate-200 font-semibold">Excerpt / Summary</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 px-2.5 text-xs font-bold border-upsa-gold/40 text-upsa-gold hover:bg-upsa-gold/10 hover:text-upsa-gold dark:bg-transparent dark:hover:bg-upsa-gold/10 transition-all gap-1.5"
                    onClick={generateExcerpt}
                    disabled={isGenerating}
                  >
                    <Bot className={`h-3.5 w-3.5 ${isGenerating ? "animate-pulse" : ""}`} />
                    {isGenerating ? "Generating..." : "Generate Summary"}
                  </Button>
                </div>
                <Textarea 
                  id="excerpt" 
                  placeholder="A short summary of the article for cards and social media..." 
                  className="resize-none h-24 bg-white dark:bg-[#060D1A] border-gray-200 dark:border-white/10 text-gray-900 dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-500"
                  {...form.register("excerpt")}
                />
                {form.formState.errors.excerpt && (
                  <p className="text-xs text-red-500">{form.formState.errors.excerpt.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label className="text-gray-700 dark:text-slate-200 font-semibold">Content Body</Label>
                <TiptapEditor 
                  content={form.watch("content") || ""} 
                  onChange={(val) => form.setValue("content", val, { shouldValidate: true })} 
                />
                {form.formState.errors.content && (
                  <p className="text-xs text-red-500">{form.formState.errors.content.message}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar Settings Column */}
        <div className="space-y-6">
          {/* Author Attribution Card */}
          <Card className="bg-white dark:bg-[#0C1729] border border-gray-100 dark:border-white/10 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs uppercase tracking-widest font-bold text-gray-500 dark:text-slate-400 flex items-center gap-1.5">
                  <PenTool className="h-3.5 w-3.5 text-upsa-gold" /> Written By
                </CardTitle>
                <span className="text-[10px] bg-upsa-navy/5 dark:bg-white/10 text-upsa-navy dark:text-upsa-gold font-bold px-2 py-0.5 rounded-full">
                  Author Credit
                </span>
              </div>
              <CardDescription className="text-xs text-gray-500 dark:text-slate-400">
                Credit the person who wrote this piece. You will be logged as the publisher.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="is_guest_author"
                  className="h-4 w-4 rounded border-gray-300 dark:border-white/20 dark:bg-[#060D1A] text-upsa-navy dark:text-upsa-gold focus:ring-upsa-navy dark:focus:ring-upsa-gold cursor-pointer"
                  checked={isGuestAuthor}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setIsGuestAuthor(checked);
                    if (checked) {
                      form.setValue("author_id", null);
                    } else {
                      form.setValue("author_id", currentUserId || null);
                      form.setValue("author_name", "");
                      form.setValue("author_title", "");
                    }
                  }}
                />
                <Label htmlFor="is_guest_author" className="cursor-pointer text-xs font-semibold text-gray-700 dark:text-slate-200">
                  Guest / External Contributor
                </Label>
              </div>

              {!isGuestAuthor ? (
                <div className="space-y-2">
                  <Label htmlFor="author_id" className="text-xs text-gray-600 dark:text-slate-300">Staff Author</Label>
                  <Select
                    value={form.watch("author_id") || currentUserId || ""}
                    onValueChange={(val) => form.setValue("author_id", val, { shouldValidate: true })}
                  >
                    <SelectTrigger id="author_id" className="h-9 text-xs bg-white dark:bg-[#060D1A] border-gray-200 dark:border-white/10 text-gray-900 dark:text-white">
                      <SelectValue placeholder="Choose staff author" />
                    </SelectTrigger>
                    <SelectContent className="bg-white dark:bg-[#0C1729] border-gray-200 dark:border-white/10 text-gray-800 dark:text-slate-200">
                      {teamProfiles.map((member) => (
                        <SelectItem key={member.id} value={member.id}>
                          {member.full_name} ({member.role}) {member.id === currentUserId ? "— You" : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ) : (
                <div className="space-y-3 p-3 bg-gray-50 dark:bg-white/[0.02] rounded-xl border border-gray-100 dark:border-white/10">
                  <div className="space-y-1">
                    <Label htmlFor="author_name" className="text-xs font-bold text-gray-700 dark:text-slate-200">Author Name *</Label>
                    <Input
                      id="author_name"
                      placeholder="e.g. Kofi Mensah"
                      className="h-8 text-xs bg-white dark:bg-[#060D1A] border-gray-200 dark:border-white/10 text-gray-900 dark:text-white"
                      {...form.register("author_name")}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="author_title" className="text-xs text-gray-500 dark:text-slate-400">Author Title / Role</Label>
                    <Input
                      id="author_title"
                      placeholder="e.g. SRC PRO / Level 400 Student"
                      className="h-8 text-xs bg-white dark:bg-[#060D1A] border-gray-200 dark:border-white/10 text-gray-900 dark:text-white"
                      {...form.register("author_title")}
                    />
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-[#0C1729] border border-gray-100 dark:border-white/10">
            <CardHeader>
              <CardTitle className="text-sm uppercase tracking-widest text-gray-400 dark:text-slate-400 font-bold">Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="category" className="text-gray-700 dark:text-slate-200 font-semibold">Category</Label>
                <Select 
                  value={form.watch("category_id") || undefined}
                  onValueChange={(val) => form.setValue("category_id", val, { shouldValidate: true })}
                >
                  <SelectTrigger id="category" className="bg-white dark:bg-[#060D1A] border-gray-200 dark:border-white/10 text-gray-900 dark:text-white">
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                  <SelectContent className="bg-white dark:bg-[#0C1729] border-gray-200 dark:border-white/10 text-gray-800 dark:text-slate-200">
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.category_id && (
                  <p className="text-xs text-red-500">{form.formState.errors.category_id.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="slug" className="text-gray-700 dark:text-slate-200 font-semibold">URL Slug</Label>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-gray-400 dark:text-slate-500">/articles/</span>
                  <Input id="slug" {...form.register("slug")} className="h-8 text-xs bg-white dark:bg-[#060D1A] border-gray-200 dark:border-white/10 text-gray-900 dark:text-white" />
                </div>
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="is_featured"
                    className="h-4 w-4 rounded border-gray-300 dark:border-white/20 dark:bg-[#060D1A] text-upsa-navy dark:text-upsa-gold focus:ring-upsa-navy dark:focus:ring-upsa-gold cursor-pointer"
                    checked={form.watch("is_featured") || false}
                    onChange={(e) => form.setValue("is_featured", e.target.checked, { shouldValidate: true })}
                  />
                  <Label htmlFor="is_featured" className="cursor-pointer font-bold text-gray-700 dark:text-slate-200 text-sm">
                    Feature on Homepage
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="is_pinned"
                    className="h-4 w-4 rounded border-gray-300 dark:border-white/20 dark:bg-[#060D1A] text-upsa-navy dark:text-upsa-gold focus:ring-upsa-navy dark:focus:ring-upsa-gold cursor-pointer"
                    checked={form.watch("is_pinned") || false}
                    onChange={(e) => form.setValue("is_pinned", e.target.checked, { shouldValidate: true })}
                  />
                  <Label htmlFor="is_pinned" className="cursor-pointer font-bold text-gray-700 dark:text-slate-200 text-sm">
                    Pin/Highlight Article
                  </Label>
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="allow_comments"
                    className="h-4 w-4 rounded border-gray-300 dark:border-white/20 dark:bg-[#060D1A] text-upsa-navy dark:text-upsa-gold focus:ring-upsa-navy dark:focus:ring-upsa-gold cursor-pointer"
                    checked={form.watch("allow_comments") !== false}
                    onChange={(e) => form.setValue("allow_comments", e.target.checked, { shouldValidate: true })}
                  />
                  <Label htmlFor="allow_comments" className="cursor-pointer font-bold text-gray-700 dark:text-slate-200 text-sm">
                    Allow Reader Comments
                  </Label>
                </div>
              </div>

              <div className="space-y-2 pt-4 border-t border-gray-100 dark:border-white/10">
                <div className="flex items-center justify-between">
                  <Label className="flex items-center text-gray-700 dark:text-slate-200 font-semibold">
                    <ImageIcon className="mr-2 h-4 w-4" /> Cover Image
                  </Label>
                  {coverImageUrl && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs px-2 gap-1"
                      onClick={() => {
                        form.setValue("cover_image_url", "", { shouldValidate: true });
                        form.setValue("cover_image_alt", "", { shouldValidate: true });
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </Button>
                  )}
                </div>

                <div className="relative">
                  <input
                    type="file"
                    id="cover_image_input"
                    accept="image/*"
                    className="hidden"
                    onChange={handleImageUpload}
                    disabled={isUploading}
                  />

                  {coverImageUrl ? (
                    <div className="group relative aspect-video rounded-xl overflow-hidden border border-gray-200 dark:border-white/10">
                      <img
                        src={coverImageUrl}
                        alt="Article Cover"
                        className="w-full h-full object-cover"
                      />
                      <label
                        htmlFor="cover_image_input"
                        className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center cursor-pointer transition-opacity text-white text-xs font-bold gap-2"
                      >
                        <PlusCircle className="h-8 w-8 text-white/80" />
                        Change Cover Image
                      </label>
                    </div>
                  ) : (
                    <label
                      htmlFor="cover_image_input"
                      className="aspect-video rounded-xl bg-gray-100 dark:bg-white/5 border-2 border-dashed border-gray-200 dark:border-white/10 flex flex-col items-center justify-center cursor-pointer hover:bg-gray-50 dark:hover:bg-white/[0.08] transition-colors"
                    >
                      {isUploading ? (
                        <>
                          <Loader2 className="h-8 w-8 text-upsa-navy dark:text-upsa-gold animate-spin mb-2" />
                          <span className="text-xs font-medium text-gray-500 dark:text-slate-400">Uploading to Cloudinary...</span>
                        </>
                      ) : (
                        <>
                          <PlusCircle className="h-8 w-8 text-gray-300 dark:text-slate-600 mb-2" />
                          <span className="text-xs font-medium text-gray-500 dark:text-slate-400">Upload Cover Image</span>
                          <span className="text-[10px] text-gray-400 dark:text-slate-500 mt-1">Recommended: 16:9 ratio, max 5MB</span>
                        </>
                      )}
                    </label>
                  )}
                </div>
                {form.formState.errors.cover_image_url && (
                  <p className="text-xs text-red-500">{form.formState.errors.cover_image_url.message}</p>
                )}

                {coverImageUrl && (
                  <div className="space-y-2 mt-4 pt-2 border-t border-gray-100 dark:border-white/10">
                    <Label htmlFor="cover_image_alt" className="text-xs font-bold text-gray-500 dark:text-slate-400">Image Alt Text (SEO & Access)</Label>
                    <Input 
                      id="cover_image_alt" 
                      placeholder="e.g. Students inside the library" 
                      className="h-8 text-xs bg-white dark:bg-[#060D1A] border-gray-200 dark:border-white/10 text-gray-900 dark:text-white"
                      {...form.register("cover_image_alt")}
                    />
                    {form.formState.errors.cover_image_alt && (
                      <p className="text-xs text-red-500">{form.formState.errors.cover_image_alt.message}</p>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white dark:bg-[#0C1729] border border-gray-100 dark:border-white/10">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm uppercase tracking-widest text-gray-500 dark:text-slate-400 flex items-center font-bold">
                  <Settings className="mr-2 h-4 w-4 text-upsa-navy dark:text-upsa-gold" /> SEO Optimization
                </CardTitle>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                  <Sparkles className="h-2.5 w-2.5 text-emerald-600 dark:text-emerald-400" /> Auto-Generated
                </span>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 px-2 text-xs font-bold border-upsa-gold/40 text-upsa-gold hover:bg-upsa-gold/10 hover:text-upsa-gold dark:bg-transparent dark:hover:bg-upsa-gold/10 transition-all gap-1"
                onClick={generateSEO}
                disabled={isGeneratingSEO}
              >
                <Bot className={`h-3 w-3 ${isGeneratingSEO ? "animate-pulse" : ""}`} />
                {isGeneratingSEO ? "Regenerating..." : "Regenerate SEO"}
              </Button>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-[11px] text-gray-500 dark:text-slate-400 italic">SEO tags are auto-generated from your article title and content. You can fine-tune or override them anytime.</p>
              <div className="space-y-1">
                <Label htmlFor="meta_title" className="text-xs text-gray-700 dark:text-slate-300">Meta Title</Label>
                <Input 
                  id="meta_title" 
                  {...form.register("meta_title")} 
                  onChange={(e) => {
                    form.setValue("meta_title", e.target.value, { shouldValidate: true });
                    setIsCustomMetaTitle(e.target.value.trim().length > 0);
                  }}
                  className="h-8 text-xs bg-white dark:bg-[#060D1A] border-gray-200 dark:border-white/10 text-gray-900 dark:text-white" 
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="meta_description" className="text-xs text-gray-700 dark:text-slate-300">Meta Description</Label>
                <Textarea 
                  id="meta_description" 
                  {...form.register("meta_description")} 
                  onChange={(e) => {
                    form.setValue("meta_description", e.target.value, { shouldValidate: true });
                    setIsCustomMetaDesc(e.target.value.trim().length > 0);
                  }}
                  className="h-20 text-xs resize-none bg-white dark:bg-[#060D1A] border-gray-200 dark:border-white/10 text-gray-900 dark:text-white" 
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="meta_keywords" className="text-xs text-gray-700 dark:text-slate-300">Meta Keywords (comma-separated)</Label>
                <Input 
                  id="meta_keywords" 
                  placeholder="e.g. upsa, awards, students" 
                  {...form.register("meta_keywords")} 
                  onChange={(e) => {
                    form.setValue("meta_keywords", e.target.value, { shouldValidate: true });
                    setIsCustomMetaKeywords(e.target.value.trim().length > 0);
                  }}
                  className="h-8 text-xs bg-white dark:bg-[#060D1A] border-gray-200 dark:border-white/10 text-gray-900 dark:text-white" 
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {showShareModal && publishedArticle && (
        <ShareArticleModal 
          isOpen={showShareModal}
          onClose={() => {
            setShowShareModal(false);
            router.push("/dashboard/editor/articles");
          }}
          articleSlug={publishedArticle.slug}
          articleTitle={publishedArticle.title}
        />
      )}
    </div>
  );
}
