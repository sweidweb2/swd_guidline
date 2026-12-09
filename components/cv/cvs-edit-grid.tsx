"use client";

import { useState } from "react";

import { CreateCvCard } from "@/components/cv/create-cv-card";
import { CvCard } from "@/components/cv/cv-card";
import { CvFormDialog } from "@/components/cv/cv-form-dialog";
import { CV_LIMITS } from "@/constants/cv";
import type { CvSummary } from "@/types/cv";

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
      <CvFormDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
