import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "typography-button font-button inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-button border transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ploy-accent-primary disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary:
          "border-ploy-button-primary-border bg-ploy-button-primary-background text-ploy-button-primary-text hover:bg-ploy-accent-primary-700 hover:border-ploy-accent-primary-700",
        secondary:
          "border-ploy-button-secondary-border bg-ploy-button-secondary-background text-ploy-button-secondary-text hover:bg-ploy-neutral-primary-s3",
        navy: "border-ploy-background-inverse bg-ploy-background-inverse text-ploy-text-inverse hover:bg-ploy-neutral-inverse-s3",
        white: "border-ploy-neutral-primary-s0 bg-ploy-neutral-primary-s0 text-ploy-text-primary hover:bg-ploy-neutral-primary-s3",
        outlineInverse:
          "border-ploy-text-inverse/50 bg-transparent text-ploy-text-inverse hover:bg-ploy-text-inverse/10",
        deal: "border-ploy-accent-secondary bg-ploy-accent-secondary text-ploy-text-on-accent-secondary hover:bg-ploy-accent-secondary-600",
        ghost: "border-transparent bg-transparent text-ploy-text-primary hover:bg-ploy-neutral-primary-s3",
      },
      size: {
        sm: "h-9 px-4 text-sm",
        md: "h-11 px-5 text-base",
        lg: "h-13 px-7 text-lg",
        icon: "size-10 p-0",
      },
      block: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: { variant: "primary", size: "md", block: false },
  },
);

export type ButtonVariantProps = VariantProps<typeof buttonVariants>;

/**
 * @ployComponent
 * @ployComponentId button
 * @ployComponentType component
 * @ployComponentDescription NED SPEND pill button. Variants: primary (brand blue), secondary (white outline), navy, white (on dark/photo), outlineInverse (on dark), deal (red, promotions only), ghost. Sizes sm/md/lg/icon, `block` for full width.
 * @ployComponentTags ui button
 * @ployComponentStatus stable
 */
export const Button = React.forwardRef<
  HTMLButtonElement,
  React.ButtonHTMLAttributes<HTMLButtonElement> & ButtonVariantProps
>(function Button({ className, variant, size, block, type = "button", ...props }, ref) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size, block }), className)}
      {...props}
    />
  );
});

/**
 * @ployComponent
 * @ployComponentId button-link
 * @ployComponentType component
 * @ployComponentDescription Anchor styled with the same variants as Button, for navigation CTAs.
 * @ployComponentTags ui button link
 * @ployComponentStatus stable
 */
export function ButtonLink({
  className,
  variant,
  size,
  block,
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & ButtonVariantProps) {
  return <a className={cn(buttonVariants({ variant, size, block }), className)} {...props} />;
}
