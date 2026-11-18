import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-ink/60">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-5 py-10 text-sm text-muted-foreground md:flex-row md:items-center">
        <Logo />
        <p>معسكر الابتكار الإعلامي — Saudi MIB 2027 · المنتدى السعودي للإعلام & SDAIA</p>
        <p className="font-mono text-xs">© 2027 Okaz AI</p>
      </div>
    </footer>
  );
}
