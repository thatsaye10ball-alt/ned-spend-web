// NED SPEND — clean wordmark lockup, used everywhere (no logo image).
//
// NEDSPEND wordmark + tagline, consistent size and spacing in every
// header and footer. Top-left in headers.

import Link from "next/link";

export function BrandLogo({
  variant = "header",
  dark = false,
  priority: _priority = false,
}: {
  variant?: "header" | "footer" | "compact";
  /** On navy/dark backgrounds the wordmark turns white. */
  dark?: boolean;
  priority?: boolean;
}) {
  const sizes = {
    header: { text: "text-[26px] max-[640px]:text-[21px]" },
    footer: { text: "text-[19px]" },
    compact: { text: "text-[17px]" },
  }[variant];
  return (
    <Link
      href="/"
      aria-label="NED SPEND home"
      className="flex shrink-0 items-center gap-2.5 whitespace-nowrap no-underline"
    >
      <span className={`flex flex-col leading-none ${variant === "footer" ? "gap-1" : ""}`}>
        <span
          className={`font-display font-extrabold tracking-tight ${sizes.text} ${
            dark ? "text-white" : "text-[#0b4cb8]"
          }`}
        >
          NED<span className={dark ? "text-[#7db8ff]" : "text-brand"}>SPEND</span>
        </span>
        {variant !== "compact" && (
          <small className={`text-[11px] font-medium ${dark ? "text-white/60" : "text-[#8190a4]"}`}>
            Shop More. Spend Less.
          </small>
        )}
      </span>
    </Link>
  );
}
