import { cookies } from "next/headers";

import {
  parseViewMode,
  VIEW_MODE_COOKIE,
  type ViewMode,
} from "@/constants/view-mode";

/** The admin's saved view mode (cookie). Only meaningful when signed in. */
export async function getViewMode(): Promise<ViewMode> {
  const store = await cookies();
  return parseViewMode(store.get(VIEW_MODE_COOKIE)?.value);
}
