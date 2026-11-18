import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "./Logo";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/75 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <Link to="/" className="flex items-center gap-2" aria-label="عكاظ AI — الرئيسية">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
          <a href="/#idea" className="transition-colors hover:text-foreground">الفكرة</a>
          <a href="/#engine" className="transition-colors hover:text-foreground">كيف يعمل</a>
          <a href="/#examples" className="transition-colors hover:text-foreground">أمثلة</a>
          <a href="/#roadmap" className="transition-colors hover:text-foreground">المراحل</a>
        </nav>
        <Button asChild variant="hero" size="sm" className="px-4">
          <Link to="/studio">
            <span className="size-2 rounded-full bg-live animate-pulse-live" aria-hidden />
            جرّب الاستوديو
          </Link>
        </Button>
      </div>
    </header>
  );
}
