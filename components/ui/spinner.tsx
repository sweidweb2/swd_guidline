import { LoaderCircleIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Spinning loader icon (decorative — pair it with aria-busy or text). */
function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <LoaderCircleIcon
      data-slot="spinner"
      aria-hidden="true"
      className={cn(
        "size-4 animate-spin motion-reduce:animate-[spin_1.5s_linear_infinite]",
        className,
      )}
      {...props}
    />
  );
}

export { Spinner };
