"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import { CreateCvCard } from "@/components/cv/create-cv-card";
import { CvCard } from "@/components/cv/cv-card";
import { CV_LIMITS } from "@/constants/cv";
import type { CvSummary } from "@/types/cv";

// Loaded the first time the dialog opens (keeps forms out of the page bundle).
const CvFormDialog = dynamic(
  () => import("@/components/cv/cv-form-dialog").then((m) => m.CvFormDialog),
  { loading: () => null },
);

/** Edit-mode grid: the create placeholder first, then the CV cards. */
export function CvsEditGrid({ cvs }: { cvs: CvSummary[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <li className="flex">
          <CreateCvCard
            onClick={() => setOpen(true)}
            disabled={cvs.length >= CV_LIMITS.maxCvs}
          />
        </li>
        {cvs.map((cv) => (
          <li key={cv.id} className="flex">
            <CvCard cv={cv} />
          </li>
        ))}
      </ul>
      {open ? <CvFormDialog open={open} onOpenChange={setOpen} /> : null}
    </>
  );
}
