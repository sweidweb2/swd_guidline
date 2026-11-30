"use client";

import { PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

import { ADD_DOC_EVENT } from "./config";

/** "Add document" in the sticky admin bar (icon-only on mobile). */
export function AddDocBarButton() {
  return (
    <Button
      type="button"
      variant="outline"
      onClick={() => window.dispatchEvent(new Event(ADD_DOC_EVENT))}
      aria-label="Add document"
      title="Add document"
      className="size-11 bg-background px-0 sm:h-9 sm:w-auto sm:px-3"
    >
      <PlusIcon />
      <span className="hidden sm:inline">Add document</span>
    </Button>
  );
}
