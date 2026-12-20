import type { ComponentProps } from "react";
import { cookies } from "next/headers";

import { ModeSwitchClient } from "@/components/content/mode-switch-client";
import { parseViewMode, VIEW_MODE_COOKIE } from "@/constants/view-mode";

/**
 * Shows a page's editor or its visitor view, following the global admin view
 * mode (navbar toggle). Server wrapper: reads the saved mode from its cookie
 * so the first paint is the right view (no Preview → editor swap after load).
 * Only for pages rendered per request; every page using it already is.
 */
export async function ModeSwitch(
  props: Omit<ComponentProps<typeof ModeSwitchClient>, "initialMode">,
) {
  const initialMode = parseViewMode(
    (await cookies()).get(VIEW_MODE_COOKIE)?.value,
  );
  return <ModeSwitchClient {...props} initialMode={initialMode} />;
}
