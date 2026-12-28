import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Moon, Sun, Menu, X, Lock, Terminal } from "lucide-react";
import { useTheme } from "@/components/theme-provider";
import { useState } from "react";
import { APP_VERSION } from "@/lib/version";
import { SiteSearch } from "@/components/site-search";
import { equivalentPath, langFromPath } from "@/lib/i18n";

export function Navbar() {
  const [location] = useLocation();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const lang = langFromPath(location);
  const zh = lang === "zh";

  const navLinks = [
    { id: "directory", label: zh ? "目录" : "Directory", href: zh ? "/zh/resources" : "/resources" },
    { id: "guides", label: zh ? "指南" : "Guides", href: zh ? "/zh/guides" : "/guides" },
  ];

  const switcher = (
    <span
      className="flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider"
      data-testid="language-switcher"
      aria-label={zh ? "语言" : "Language"}
    >
      <span className="mr-0.5 normal-case tracking-normal text-muted-foreground" aria-hidden="true">{zh ? "语言：" : "Language:"}</span>
      <Link
        href={equivalentPath(location, "en")}
        hrefLang="en"
        aria-current={!zh ? "true" : undefined}
        className={`rounded-sm px-1.5 py-1 transition-colors ${!zh ? "font-bold text-primary" : "text-muted-foreground hover:text-foreground"}`}
        data-testid="link-lang-en"
      >
        EN
      </Link>
      <span className="text-muted-foreground/60">|</span>
      <Link
        href={equivalentPath(location, "zh")}
        hrefLang="zh-Hans"
        aria-current={zh ? "true" : undefined}
        className={`rounded-sm px-1.5 py-1 transition-colors ${zh ? "font-bold text-primary" : "text-muted-foreground hover:text-foreground"}`}
        data-testid="link-lang-zh"
      >
        中文
      </Link>
    </span>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-border/80 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto max-w-6xl flex items-center justify-between gap-4 px-4 py-2.5">
        <Link href={zh ? "/zh" : "/"} className="flex items-center gap-2.5" data-testid="link-home">
          <img src="/homelabber-workshop-logo.png" alt="Homelabber.info" className="brand-logo h-11 w-16 object-cover object-top rounded-sm" />
          <div className="leading-none hidden min-[480px]:block">
            <span className="block text-xl font-bold uppercase tracking-[.09em]">Home<span className="text-primary">labber</span></span>
            <span className="font-mono text-[9px] tracking-[.22em] text-muted-foreground">{zh ? "构建 / 实验 / 学习" : "BUILD / EXPERIMENT / LEARN"}</span>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} className={`rounded-sm px-3 py-2 transition-colors ${location === link.href ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`} data-testid={`link-nav-${link.id}`}>{link.label}</Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {switcher}
          <div className="hidden md:block"><SiteSearch /></div>
          <Link href="/admin" className="hidden md:flex items-center gap-1.5 rounded-sm px-2 py-2 font-mono text-[10px] text-muted-foreground hover:text-primary" data-testid="link-admin"><Lock className="h-3 w-3" />ADMIN <span className="opacity-50">{APP_VERSION}</span></Link>
          <Button
            size="icon"
            variant="ghost"
            onClick={toggleTheme}
            data-testid="button-theme-toggle"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="md:hidden"
            onClick={() => setMobileOpen(!mobileOpen)}
            data-testid="button-mobile-menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="md:hidden border-t border-border/80 px-4 py-3 bg-background">
          <div className="mb-3"><SiteSearch mobile onNavigate={() => setMobileOpen(false)} /></div>
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} onClick={() => setMobileOpen(false)} className={`mb-1 flex items-center justify-between rounded-sm px-3 py-3 font-mono text-xs uppercase tracking-wider ${location === link.href ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"}`} data-testid={`link-mobile-${link.id}`}><span>{link.label}</span><Terminal className="h-3 w-3" /></Link>
          ))}
        </nav>
      )}
    </header>
  );
}
