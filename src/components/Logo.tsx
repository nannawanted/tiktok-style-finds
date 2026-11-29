import { BRAND_COMPACT } from "@/lib/site";
export function Logo({ className = "" }: { className?: string }) {
  return (
    <img
      src="/logo-sm.png"
      alt={`${BRAND_COMPACT}`}
      width={360}
      height={265}
      className={`h-14 w-auto object-contain ${className}`}
    />
  );
}
