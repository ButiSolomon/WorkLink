import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-opacity disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-teal text-on-teal hover:opacity-90",
        ghost: "border border-teal bg-transparent text-teal hover:bg-teal-soft",
        plain: "border border-line bg-bg text-fg hover:bg-card",
        danger: "border border-danger bg-transparent text-danger hover:bg-danger-soft",
        wa: "bg-wa text-on-wa hover:opacity-90",
        link: "h-auto min-h-0 rounded-none bg-transparent px-0 py-0 text-teal underline-offset-2 hover:underline",
      },
      size: {
        md: "min-h-11 px-4",
        sm: "min-h-9 rounded-lg px-3 text-sm",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
