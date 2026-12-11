import Image from "next/image";

import { cn } from "@/lib/utils";

/** Brand-palette glyph (wine / dark / light). Earlier neon version: logo-glyph-v3.png */
const LOGO_SRC = "/brand/logo-glyph-wine.png";

type BrandLogoProps = {
  className?: string;
  priority?: boolean;
};

export function BrandLogo({ className, priority = false }: BrandLogoProps) {
  return (
    <Image
      src={LOGO_SRC}
      alt="SWD Guideline"
      width={301}
      height={301}
      priority={priority}
      className={cn("size-8 shrink-0 object-contain", className)}
    />
  );
}
