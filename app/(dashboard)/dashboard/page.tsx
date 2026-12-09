import { redirect } from "next/navigation";

import { ROUTES } from "@/constants/routes";

/** The portal opens on Backup (the dashboard home was removed for now). */
export default function DashboardPage() {
  redirect(ROUTES.backup);
}
