"use client";

import dynamic from "next/dynamic";

// Admin-only: loaded once AdminOnly renders it, so visitors never download
// the form (react-hook-form, zod schema, upload logic).
export const LazyCreateInspirationDialog = dynamic(
  () =>
    import("@/components/marketing/create-inspiration-dialog").then(
      (m) => m.CreateInspirationDialog,
    ),
  { loading: () => null },
);
