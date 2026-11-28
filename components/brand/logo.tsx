import Image from "next/image";

import { cn } from "@/lib/utils";

/** Brand-palette glyph (neon / dark / light). Purple archive: logo-legacy-purple.png */
const LOGO_SRC = "/brand/logo-glyph-v3.png";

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
