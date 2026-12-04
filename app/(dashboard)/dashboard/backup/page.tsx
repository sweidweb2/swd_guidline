import type { Metadata } from "next";

import { BackupPanel } from "@/components/backup/backup-panel";

export const metadata: Metadata = { title: "Backup" };

export default function BackupPage() {
  return <BackupPanel />;
}
