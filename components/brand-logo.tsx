// NED SPEND — the one brand logo lockup, used everywhere.
//
// Bear (public/ned-spend-logo.png, the original blue line-art bear
// holding a shopping bag) + NED SPEND wordmark, consistent size and
// spacing in every header and footer: homepage, category, product,
// checkout, sign-in, seller center, supplier dashboard, admin,
// account and order pages (via PageShell). Top-left in headers.
// The bear lives in the logo only — no mascot decoration elsewhere,
// except the hero brand-art card on the homepage.

import Link from "next/link";
import Image from "next/image";

export function BrandLogo({
  variant = "header",
  dark = false,
  priority = false,
}: {
  variant?: "header" | "footer" | "compact";
  /** On navy/dark backgrounds the wordmark turns white. */
  dark?: boolean;
  priority?: boolean;
}) {
  const sizes = {
    header: { img: 62, imgClass: "h-[62px] w-[62px] rounded-[16px] max-[640px]:h-[48px] max-[640px]:w-[48px]", text: "text-[26px] max-[640px]:text-[21px]" },
    footer: { img: 44, imgClass: "h-11 w-11 rounded-xl", text: "text-[19px]" },
    compact: { img: 40, imgClass: "h-10 w-10 rounded-[10px]", text: "text-[17px]" },
  }[variant];
  return (
    <Link
      href="/"
      aria-label="NED SPEND home"
      className="flex shrink-0 items-center gap-2.5 whitespace-nowrap no-underline"
    >
      <span className="relative shrink-0 overflow-hidden rounded-[14px] bg-white shadow-[0_2px_10px_rgba(23,63,112,0.12)] ring-1 ring-black/5">
        <Image
          src="/ned-spend-logo.png"
          alt="NED SPEND teddy bear logo"
          width={sizes.img}
          height={sizes.img}
          priority={priority}
          className={`${sizes.imgClass} object-cover`}
        />
      </span>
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
