import Image from "next/image";

import { cn } from "@/lib/utils";

/** Brand glyph: green fountain-pen nib with a swoosh, transparent background.
    Previous glyph: logo-glyph-v3.png; purple archive: logo-legacy-purple.png */
const LOGO_SRC = "/brand/logo-pen.png";

type BrandLogoProps = {
  className?: string;
  priority?: boolean;
};

export function BrandLogo({ className, priority = false }: BrandLogoProps) {
  return (
    <Image
      src={LOGO_SRC}
      alt="SWD Guideline"
      width={512}
      height={512}
      priority={priority}
      className={cn("size-8 shrink-0 object-contain", className)}
    />
  );
}
