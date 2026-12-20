"use client";

import dynamic from "next/dynamic";

// Loaded lazily so the page doesn't ship the form (react-hook-form, zod
// schema, upload logic) until it renders.
export const LazyCreateInspirationDialog = dynamic(
  () =>
    import("@/components/marketing/create-inspiration-dialog").then(
      (m) => m.CreateInspirationDialog,
    ),
  { loading: () => null },
);
