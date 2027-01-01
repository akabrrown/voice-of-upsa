"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import { useRouter, usePathname } from "next/navigation";
import {
  User as UserIcon,
  LogOut,
  LayoutDashboard,
  Menu,
  X,
  LogIn,
  BookOpen,
  GraduationCap,
  Calendar,
  Newspaper,
  MessageSquare,
  Trophy,
  Vote,
  Star,
  Layers,
  Megaphone,
  Info,
  PhoneCall,
  Bell,
  Briefcase,
  Users,
  ChevronDown,
  ArrowRight,
} from "lucide-react";
import { User } from "@supabase/supabase-js";
import { InstallPWA } from "./InstallPWA";
import { NotificationBell } from "./NotificationBell";
import GlobalSearch from "./GlobalSearch";
import { ThemeToggle } from "./ThemeToggle";
import { useSitePages } from "@/hooks/useSitePages";

interface AuthenticatedUser extends User {
  role?: string;
}

const editorialSections = [
  { label: "Top Stories", href: "/" },
  { label: "News", href: "/categories/news" },
  { label: "Opinions", href: "/categories/opinions" },
];

const emptySubscribe = () => () => {};

function getFormattedEditionDate(): string {
  return new Date().toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const categories = [
  { title: "All Articles", href: "/categories/all", description: "Complete newsroom archive.", icon: BookOpen },
  { title: "Academics", href: "/categories/academics", description: "Research, lectures, and academic notices.", icon: GraduationCap },
  { title: "Events", href: "/categories/events", description: "Campus seminars, summits, and dates.", icon: Calendar },
  { title: "News", href: "/categories/news", description: "UPSA administration and campus reporting.", icon: Newspaper },
  { title: "Opinions", href: "/categories/opinions", description: "Columns, debates, and student voices.", icon: MessageSquare },
  { title: "Sports", href: "/categories/sports", description: "University teams and athletics coverage.", icon: Trophy },
  { title: "Politics", href: "/categories/politics", description: "SRC updates and student governance.", icon: Vote },
  { title: "Featured", href: "/categories/featured", description: "Long-form reporting and investigations.", icon: Star },
];

export function Navbar() {
  const [user, setUser] = React.useState<AuthenticatedUser | null>(null);
  const [unreadNotifications, setUnreadNotifications] = React.useState<number>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = React.useState(false);
  const [mobileCampusLifeOpen, setMobileCampusLifeOpen] = React.useState(false);
  const [mobileCommunityOpen, setMobileCommunityOpen] = React.useState(false);
  const editionDate = React.useSyncExternalStore(
    emptySubscribe,
    getFormattedEditionDate,
    () => "Accra Campus Edition"
  );
  const [isScrolled, setIsScrolled] = React.useState(false);
  const supabase = createClient();
  const router = useRouter();
  const pathname = usePathname();

  const { campusLifeNav: visibleCampusLife, communityNav: visibleCommunity, isPageActive } = useSitePages();

  React.useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  React.useEffect(() => {
    const fetchUserRole = async (authUser: User | null) => {
      if (!authUser) {
        setUser(null);
        return;
      }
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authUser.id)
        .single();
      setUser({ ...authUser, role: profile?.role || "public" } as AuthenticatedUser);
    };

    const getUser = async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      fetchUserRole(authUser);
    };
    getUser();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event: unknown, session: { user?: User } | null) => {
      fetchUserRole(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, [supabase]);

  React.useEffect(() => {
    if (!user) {
      return;
    }

    const fetchUnread = async () => {
      const { count, error } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("recipient_id", user.id)
        .is("read_at", null);

      if (!error && count !== null) {
        setUnreadNotifications(count);
      }
    };

    fetchUnread();

    const channel = supabase
      .channel(`mobile_nav_unread_${user.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "notifications",
          filter: `recipient_id=eq.${user.id}`,
        },
        () => {
          fetchUnread();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, supabase]);

  const handleLogout = async () => {
    setUnreadNotifications(0);
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  const utilityVerticals = [...visibleCampusLife, ...visibleCommunity].slice(0, 6);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full isolate [transform:translateZ(0)] backdrop-blur-md border-b text-slate-900 dark:text-slate-100 transition-colors duration-200",
        isScrolled
          ? "bg-white/95 dark:bg-[#060D1A]/95 border-slate-200 dark:border-white/15 shadow-xs"
          : "bg-white/85 dark:bg-[#060D1A]/85 border-slate-200/70 dark:border-white/10"
      )}
    >
      {/* Slim Top Edition & Vertical Utility Bar (Desktop) */}
      <div
        className={cn(
          "hidden lg:block border-b transition-colors duration-200",
          isScrolled
            ? "border-slate-200/80 dark:border-white/10 bg-slate-50/95 dark:bg-[#081121]/95"
            : "border-slate-200/50 dark:border-white/10 bg-slate-50/70 dark:bg-[#081121]/70"
        )}
      >
        <div className="container mx-auto px-4 h-8 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-3 text-slate-600 dark:text-slate-400 font-medium">
            <span>{editionDate || "Accra Campus Edition"}</span>
            <span className="text-slate-300 dark:text-white/20" aria-hidden="true">|</span>
            <span>UPSA Independent Student Press</span>
          </div>

          <nav aria-label="Campus services and verticals" className="flex items-center gap-4">
            {utilityVerticals.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-slate-600 dark:text-slate-300 hover:text-upsa-navy dark:hover:text-upsa-gold font-medium transition-colors"
              >
                {item.title}
              </Link>
            ))}
            {isPageActive("about") && (
              <Link
                href="/about"
                className="text-slate-600 dark:text-slate-300 hover:text-upsa-navy dark:hover:text-upsa-gold font-medium transition-colors"
              >
                About
              </Link>
            )}
          </nav>
        </div>
      </div>

      {/* Main Editorial Masthead & Section Nav */}
      <div className="container mx-auto flex h-16 items-center justify-between px-4 gap-4">
        {/* Masthead Brand */}
        <Link href="/" className="flex items-center gap-2.5 group shrink-0" aria-label="Voice of UPSA Home">
          <div className="relative h-9 w-9 sm:h-10 sm:w-10 rounded-full overflow-hidden border border-slate-200 dark:border-white/20 shrink-0">
            <Image
              src="/logo.png"
              alt="Voice of UPSA"
              fill
              sizes="48px"
              className="object-cover"
              priority
            />
          </div>
          <div className="flex flex-col leading-none">
            <span className="font-serif text-lg sm:text-xl font-black tracking-tight text-upsa-navy dark:text-white group-hover:text-upsa-gold transition-colors">
              Voice of UPSA
            </span>
            <span className="hidden sm:block text-[10px] font-medium text-slate-500 dark:text-slate-400 tracking-wide mt-0.5">
              Student News &amp; Campus Hub
            </span>
          </div>
        </Link>

        {/* Primary Editorial Section Strip (Desktop) */}
        <div className="hidden lg:flex lg:items-center lg:gap-1 min-w-0">
          <nav aria-label="Primary sections" className="flex items-center gap-1">
            {editorialSections.map((section) => {
              const isActive = pathname === section.href;
              return (
                <Link
                  key={section.href}
                  href={section.href}
                  className={cn(
                    "px-2.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap",
                    isActive
                      ? "bg-upsa-navy text-white dark:bg-upsa-gold dark:text-upsa-navy"
                      : "text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-upsa-navy dark:hover:text-upsa-gold"
                  )}
                >
                  {section.label}
                </Link>
              );
            })}
          </nav>

          <NavigationMenu>
            <NavigationMenuList>
              <NavigationMenuItem>
                <NavigationMenuTrigger className="h-8 px-2.5 text-xs bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-white/10 hover:text-upsa-navy dark:hover:text-upsa-gold font-semibold transition-colors">
                  Sections
                </NavigationMenuTrigger>
                <NavigationMenuContent>
                  <div className="w-[min(780px,92vw)] overflow-hidden rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0C1729] shadow-xl grid grid-cols-12">
                    <div className="col-span-4 bg-slate-50 dark:bg-[#081121] border-r border-slate-200 dark:border-white/10 p-5 flex flex-col justify-between gap-4">
                      <div>
                        <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white leading-snug">
                          Editorial Desks
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          Campus reporting, governance briefs, student columns, and athletics from across UPSA.
                        </p>
                      </div>
                      <NavigationMenuLink asChild>
                        <Link
                          href="/categories/all"
                          className="inline-flex items-center justify-between gap-2 rounded-md bg-upsa-navy dark:bg-upsa-gold px-3.5 py-2 text-xs font-semibold text-white dark:text-upsa-navy hover:opacity-90 transition-opacity w-full"
                        >
                          <span>Browse Full Archive</span>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </Link>
                      </NavigationMenuLink>
                    </div>
                    <ul className="col-span-8 p-4 grid grid-cols-2 gap-1.5">
                      {categories.map((category) => (
                        <ListItem
                          key={category.title}
                          title={category.title}
                          href={category.href}
                          icon={category.icon}
                        >
                          {category.description}
                        </ListItem>
                      ))}
                    </ul>
                  </div>
                </NavigationMenuContent>
              </NavigationMenuItem>

              {visibleCampusLife.length > 0 && (
                <NavigationMenuItem>
                  <NavigationMenuTrigger className="h-8 px-2.5 text-xs bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-white/10 hover:text-upsa-navy dark:hover:text-upsa-gold font-semibold transition-colors">
                    Campus Life
                  </NavigationMenuTrigger>
                  <NavigationMenuContent>
                    <div className="w-[min(700px,92vw)] overflow-hidden rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0C1729] shadow-xl grid grid-cols-12">
                      <div className="col-span-4 bg-slate-50 dark:bg-[#081121] border-r border-slate-200 dark:border-white/10 p-5 flex flex-col justify-between gap-4">
                        <div>
                          <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white leading-snug">
                            Student Utilities
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            Verified campus directories, handbook guides, student jobs, and marketplace listings.
                          </p>
                        </div>
                        {isPageActive("advertise") && (
                          <NavigationMenuLink asChild>
                            <Link
                              href="/advertise"
                              className="inline-flex items-center justify-between gap-2 rounded-md border border-slate-300 dark:border-white/20 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors w-full"
                            >
                              <span>Promote on Campus</span>
                              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            </Link>
                          </NavigationMenuLink>
                        )}
                      </div>
                      <ul className="col-span-8 p-4 grid grid-cols-2 gap-1.5 content-start">
                        {visibleCampusLife.map((feature) => (
                          <ListItem
                            key={feature.title}
                            title={feature.title}
                            href={feature.href}
                            icon={feature.icon}
                          >
                            {feature.description}
                          </ListItem>
                        ))}
                      </ul>
                    </div>
                  </NavigationMenuContent>
                </NavigationMenuItem>
              )}

              {visibleCommunity.length > 0 && (
                <NavigationMenuItem>
                  <NavigationMenuTrigger className="h-8 px-2.5 text-xs bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100/80 dark:hover:bg-white/10 hover:text-upsa-navy dark:hover:text-upsa-gold font-semibold transition-colors">
                    Community
                  </NavigationMenuTrigger>
                  <NavigationMenuContent>
                    <div className="w-[min(700px,92vw)] overflow-hidden rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0C1729] shadow-xl grid grid-cols-12">
                      <div className="col-span-4 bg-slate-50 dark:bg-[#081121] border-r border-slate-200 dark:border-white/10 p-5 flex flex-col justify-between gap-4">
                        <div>
                          <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white leading-snug">
                            Voices &amp; Media
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                            Campus podcasts, photo essays, live student polls, and community discussions.
                          </p>
                        </div>
                        {isPageActive("about") && (
                          <NavigationMenuLink asChild>
                            <Link
                              href="/about"
                              className="inline-flex items-center justify-between gap-2 rounded-md border border-slate-300 dark:border-white/20 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-white/5 transition-colors w-full"
                            >
                              <span>Meet the Newsroom</span>
                              <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            </Link>
                          </NavigationMenuLink>
                        )}
                      </div>
                      <ul className="col-span-8 p-4 grid grid-cols-2 gap-1.5 content-start">
                        {visibleCommunity.map((feature) => (
                          <ListItem
                            key={feature.title}
                            title={feature.title}
                            href={feature.href}
                            icon={feature.icon}
                          >
                            {feature.description}
                          </ListItem>
                        ))}
                      </ul>
                    </div>
                  </NavigationMenuContent>
                </NavigationMenuItem>
              )}

              {isPageActive("contact") && (
                <NavigationMenuItem>
                  <NavigationMenuLink
                    asChild
                    className={cn(
                      navigationMenuTriggerStyle(),
                      "h-8 px-2.5 text-xs bg-transparent text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 hover:text-upsa-navy dark:hover:text-upsa-gold font-semibold transition-colors"
                    )}
                  >
                    <Link href="/contact">Contact</Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
              )}
            </NavigationMenuList>
          </NavigationMenu>
        </div>

        {/* Right Controls: Search Modal + Theme + Auth + Mobile Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <GlobalSearch variant="modal" />
          <ThemeToggle />

          <div className="hidden sm:flex items-center gap-1.5 border-l border-slate-200 dark:border-white/10 pl-2">
            <InstallPWA />
            {isPageActive("advertise") && (
              <Button
                asChild
                variant="outline"
                size="sm"
                className={cn(
                  "h-8 px-2.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap",
                  pathname?.startsWith("/advertise")
                    ? "border-upsa-gold bg-upsa-gold/15 text-upsa-navy dark:text-upsa-gold"
                    : "border-upsa-navy/25 dark:border-upsa-gold/40 text-upsa-navy dark:text-upsa-gold hover:bg-upsa-navy/5 dark:hover:bg-upsa-gold/10"
                )}
              >
                <Link href="/advertise">
                  <Megaphone className="hidden xl:block mr-1.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Advertise
                </Link>
              </Button>
            )}
            {user ? (
              <>
                <NotificationBell user={user} />
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-semibold"
                >
                  <Link href="/profile">
                    <UserIcon className="mr-1.5 h-3.5 w-3.5" />
                    Profile
                  </Link>
                </Button>
                {user.role !== "public" && (
                  <Button
                    asChild
                    variant="ghost"
                    size="sm"
                    className="text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-semibold"
                  >
                    <Link href="/dashboard">
                      <LayoutDashboard className="mr-1.5 h-3.5 w-3.5" />
                      Dashboard
                    </Link>
                  </Button>
                )}
                <Button
                  onClick={handleLogout}
                  variant="ghost"
                  size="sm"
                  className="text-slate-600 dark:text-slate-400 hover:bg-red-50 dark:hover:bg-red-950/30 hover:text-red-600 dark:hover:text-red-400 text-xs font-medium"
                >
                  <LogOut className="mr-1.5 h-3.5 w-3.5" />
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 text-xs font-semibold"
                >
                  <Link href="/auth/login">Sign in</Link>
                </Button>
                <Button
                  asChild
                  size="sm"
                  className="bg-upsa-navy dark:bg-upsa-gold text-white dark:text-upsa-navy hover:bg-upsa-navy/90 dark:hover:bg-amber-400 font-bold text-xs px-3.5 rounded-md"
                >
                  <Link href="/auth/register">Subscribe</Link>
                </Button>
              </>
            )}
          </div>

          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden h-11 w-11 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white dark:bg-[#060D1A] border-t border-slate-200 dark:border-white/10 px-4 py-5 space-y-4 shadow-xl max-h-[82vh] overflow-y-auto">
          <div className="grid grid-cols-3 gap-2">
            {editorialSections.map((section) => (
              <Link
                key={section.href}
                href={section.href}
                onClick={() => setMobileMenuOpen(false)}
                className={cn(
                  "px-3 py-2.5 text-xs font-semibold rounded-md text-center border transition-colors",
                  pathname === section.href
                    ? "bg-upsa-navy text-white border-upsa-navy dark:bg-upsa-gold dark:text-upsa-navy dark:border-upsa-gold"
                    : "border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200"
                )}
              >
                {section.label}
              </Link>
            ))}
          </div>

          {isPageActive("advertise") && (
            <Link
              href="/advertise"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center justify-between gap-3 rounded-md border border-upsa-navy/20 dark:border-upsa-gold/30 bg-slate-50 dark:bg-[#0C1729] px-3.5 py-2.5 transition-colors hover:border-upsa-gold"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Megaphone className="h-4 w-4 text-upsa-navy dark:text-upsa-gold shrink-0" aria-hidden="true" />
                <span className="text-left min-w-0">
                  <span className="block text-sm font-bold text-slate-900 dark:text-white leading-tight">
                    Advertise with Us
                  </span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400 truncate">
                    Promote events, brands &amp; student services
                  </span>
                </span>
              </span>
              <ArrowRight className="h-4 w-4 text-upsa-navy dark:text-upsa-gold shrink-0" aria-hidden="true" />
            </Link>
          )}

          <nav className="flex flex-col space-y-2 border-t border-slate-100 dark:border-white/10 pt-3">
            <div>
              <button
                type="button"
                onClick={() => setMobileCategoriesOpen(!mobileCategoriesOpen)}
                className="w-full flex items-center justify-between text-slate-800 dark:text-slate-200 py-2.5 text-sm font-semibold"
              >
                <span className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-upsa-navy dark:text-upsa-gold" />
                  All Categories
                </span>
                <ChevronDown
                  className={cn(
                    "h-4 w-4 transition-transform duration-200",
                    mobileCategoriesOpen && "rotate-180"
                  )}
                />
              </button>
              {mobileCategoriesOpen && (
                <div className="grid grid-cols-2 gap-1.5 pt-1 pb-2 pl-6">
                  {categories.map((category) => (
                    <Link
                      key={category.title}
                      href={category.href}
                      className="text-slate-600 dark:text-slate-300 hover:text-upsa-navy dark:hover:text-upsa-gold text-sm py-1.5"
                      onClick={() => setMobileMenuOpen(false)}
                    >
                      {category.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>

            {visibleCampusLife.length > 0 && (
              <div className="border-t border-slate-100 dark:border-white/10 pt-1">
                <button
                  type="button"
                  onClick={() => setMobileCampusLifeOpen(!mobileCampusLifeOpen)}
                  className="w-full flex items-center justify-between text-slate-800 dark:text-slate-200 py-2.5 text-sm font-semibold"
                >
                  <span className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-upsa-navy dark:text-upsa-gold" />
                    Campus Life
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 transition-transform duration-200",
                      mobileCampusLifeOpen && "rotate-180"
                    )}
                  />
                </button>
                {mobileCampusLifeOpen && (
                  <div className="grid grid-cols-2 gap-1.5 pt-1 pb-2 pl-6">
                    {visibleCampusLife.map((feature) => (
                      <Link
                        key={feature.title}
                        href={feature.href}
                        className="text-slate-600 dark:text-slate-300 hover:text-upsa-navy dark:hover:text-upsa-gold text-sm py-1.5"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {feature.title}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {visibleCommunity.length > 0 && (
              <div className="border-t border-slate-100 dark:border-white/10 pt-1">
                <button
                  type="button"
                  onClick={() => setMobileCommunityOpen(!mobileCommunityOpen)}
                  className="w-full flex items-center justify-between text-slate-800 dark:text-slate-200 py-2.5 text-sm font-semibold"
                >
                  <span className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-upsa-navy dark:text-upsa-gold" />
                    Community
                  </span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 transition-transform duration-200",
                      mobileCommunityOpen && "rotate-180"
                    )}
                  />
                </button>
                {mobileCommunityOpen && (
                  <div className="grid grid-cols-2 gap-1.5 pt-1 pb-2 pl-6">
                    {visibleCommunity.map((feature) => (
                      <Link
                        key={feature.title}
                        href={feature.href}
                        className="text-slate-600 dark:text-slate-300 hover:text-upsa-navy dark:hover:text-upsa-gold text-sm py-1.5"
                        onClick={() => setMobileMenuOpen(false)}
                      >
                        {feature.title}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-4 pt-2 border-t border-slate-100 dark:border-white/10 text-sm font-medium">
              {isPageActive("about") && (
                <Link href="/about" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-1.5 py-2">
                  <Info className="h-4 w-4 text-upsa-gold" />
                  About
                </Link>
              )}
              {isPageActive("contact") && (
                <Link href="/contact" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-1.5 py-2">
                  <PhoneCall className="h-4 w-4 text-upsa-gold" />
                  Contact
                </Link>
              )}
            </div>
          </nav>

          <div className="pt-3 border-t border-slate-100 dark:border-white/10 flex flex-col gap-2.5">
            <div className="[&>button]:w-full [&>button]:justify-center [&>button]:flex sm:[&>button]:hidden">
              <InstallPWA />
            </div>
            {user ? (
              <>
                <Button asChild variant="outline" className="w-full justify-between">
                  <Link href="/profile?tab=notifications" onClick={() => setMobileMenuOpen(false)}>
                    <span className="flex items-center">
                      <Bell className="mr-2 h-4 w-4" />
                      Notifications
                    </span>
                    {unreadNotifications > 0 && (
                      <span className="bg-upsa-gold text-upsa-navy text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {unreadNotifications} new
                      </span>
                    )}
                  </Link>
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button asChild variant="outline">
                    <Link href="/profile" onClick={() => setMobileMenuOpen(false)}>
                      <UserIcon className="mr-2 h-4 w-4" />
                      Profile
                    </Link>
                  </Button>
                  {user.role !== "public" ? (
                    <Button asChild variant="outline">
                      <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        Dashboard
                      </Link>
                    </Button>
                  ) : (
                    <Button
                      onClick={() => {
                        handleLogout();
                        setMobileMenuOpen(false);
                      }}
                      variant="destructive"
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      Logout
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Button asChild variant="outline">
                  <Link href="/auth/login" onClick={() => setMobileMenuOpen(false)}>
                    <LogIn className="mr-1.5 h-4 w-4" />
                    Sign in
                  </Link>
                </Button>
                <Button asChild className="bg-upsa-navy dark:bg-upsa-gold text-white dark:text-upsa-navy font-bold">
                  <Link href="/auth/register" onClick={() => setMobileMenuOpen(false)}>
                    Subscribe
                  </Link>
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

const ListItem = React.forwardRef<
  React.ElementRef<"a">,
  React.ComponentPropsWithoutRef<"a"> & { icon?: React.ElementType }
>(({ className, title, children, icon: Icon, ...props }, ref) => {
  return (
    <li>
      <NavigationMenuLink asChild>
        <Link
          ref={ref}
          href={props.href ?? "#"}
          className={cn(
            "group flex items-start select-none gap-3 rounded-md p-2.5 no-underline outline-none transition-colors hover:bg-slate-100 dark:hover:bg-white/5 focus:bg-slate-100 dark:focus:bg-white/5 w-full",
            className
          )}
          {...props}
        >
          {Icon && (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-slate-100 dark:bg-[#111F36] text-slate-600 dark:text-slate-300 group-hover:bg-upsa-navy group-hover:text-upsa-gold dark:group-hover:bg-upsa-gold dark:group-hover:text-upsa-navy transition-colors">
              <Icon className="h-4 w-4" aria-hidden="true" />
            </div>
          )}
          <div className="space-y-0.5 text-left min-w-0">
            <div className="text-sm font-semibold leading-tight text-slate-900 dark:text-white group-hover:text-upsa-navy dark:group-hover:text-upsa-gold transition-colors">
              {title}
            </div>
            <p className="line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
              {children}
            </p>
          </div>
        </Link>
      </NavigationMenuLink>
    </li>
  );
});
ListItem.displayName = "ListItem";
