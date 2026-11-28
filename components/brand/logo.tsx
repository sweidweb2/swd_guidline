import Image from "next/image";

import { cn } from "@/lib/utils";

type BrandLogoProps = {
  className?: string;
  priority?: boolean;
};

export function BrandLogo({ className, priority = false }: BrandLogoProps) {
  return (
    <Image
      src="/brand/logo.png"
      alt="SWD Guideline"
      width={512}
      height={512}
      priority={priority}
      className={cn("size-8 rounded-md bg-white object-cover", className)}
    />
  );
}
