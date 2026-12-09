import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { ShoppingBag, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductCard } from "@/components/mart/product-card";
import { Product } from "@/lib/marketplace/types";
import { PageStatusGate } from "@/components/shared/PageStatusGate";
import { getPublicClient } from "@/lib/supabase/admin";

// Zero-Cost CPU Optimization: Serve Campus Mart storefront via Edge ISR (5m) instead of self-fetching SSR
export const revalidate = 300;

async function getFeaturedProducts(): Promise<Product[]> {
  try {
    const supabase = getPublicClient();
    const { data, error } = await supabase
      .from("products")
      .select(`
        *,
        store:store_id(*),
        category:category_id(*),
        images:product_images(*)
      `)
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(8);

    if (error) return [];
    return (data as Product[]) || [];
  } catch (error) {
    console.error("Failed to fetch products for mart home:", error);
    return [];
  }
}

export default async function CampusMartHomePage() {
  const products = await getFeaturedProducts();

  const martJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Campus Mart | UPSA Student Marketplace",
    description: "Discover textbook deals, electronics, fashion, and campus student essentials on Campus Mart.",
  };

  return (
    <PageStatusGate pageKey="mart" fallbackTitle="Campus Mart">
      <div className="flex min-h-[100dvh] flex-col bg-[#F9FAFB] dark:bg-[#060D1A] transition-colors duration-300">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(martJsonLd) }}
      />
      {/* Semantic H1 for SEO */}
      <h1 className="sr-only">Campus Mart — Official UPSA Student Marketplace</h1>
      {/* Featured Products */}
      <section className="px-6 py-12 lg:px-16 xl:px-24 max-w-[1600px] mx-auto w-full">
        <div className="mb-16 flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-border/40 dark:border-white/10 pb-8">
          <div>
            <h2 className="text-4xl font-extrabold tracking-tight text-upsa-navy dark:text-white">Fresh on Campus</h2>
            <p className="text-lg text-gray-600 dark:text-gray-400 mt-4">Latest items listed by fellow students</p>
          </div>
          <Button variant="ghost" className="hidden sm:flex group rounded-none font-bold text-upsa-navy dark:text-upsa-gold hover:bg-upsa-navy/5 dark:hover:bg-white/5" asChild>
            <Link href="/mart/products">
              View all products <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {products.length > 0 ? (
            products.slice(0, 8).map((product) => (
              <ProductCard key={product.id} product={product} />
            ))
          ) : (
            <div className="col-span-full py-32 text-center border border-dashed border-border dark:border-white/10 rounded-xl bg-white dark:bg-[#0C1729]">
              <p className="text-xl font-medium text-muted-foreground dark:text-gray-400 mb-4">No products found.</p>
              <Button className="rounded-none bg-upsa-gold text-upsa-navy dark:text-upsa-navy hover:bg-upsa-gold/90 font-bold" asChild>
                <Link href="/mart/sell">Be the first to list an item</Link>
              </Button>
            </div>
          )}
        </div>

        <div className="mt-12 flex justify-center sm:hidden">
          <Button variant="outline" className="w-full rounded-none border-2 border-upsa-navy dark:border-white/20 text-upsa-navy dark:text-white font-bold h-14" asChild>
            <Link href="/mart/products">View all products</Link>
          </Button>
        </div>
      </section>
    </div>
    </PageStatusGate>
  );
}
