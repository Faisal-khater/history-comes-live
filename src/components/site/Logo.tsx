export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const big = size === "lg";
  return (
    <span className="flex items-center gap-2">
      <span
        className={`grid place-items-center rounded-xl bg-signal font-display text-primary-foreground shadow-glow ${big ? "size-11 text-2xl" : "size-9 text-lg"}`}
        aria-hidden
      >
        ع
      </span>
      <span className={`font-display font-bold leading-none ${big ? "text-2xl" : "text-xl"}`}>
        عكاظ <span className="text-primary">AI</span>
      </span>
    </span>
  );
}
