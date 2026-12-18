"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { remarkHighlight } from "@/lib/markdown/remark-highlight";

import { cn } from "@/lib/utils";

/**
 * Renders markdown for prompts and researches (GitHub flavour: tables, task
 * lists, strikethrough) plus `==highlight==`. Raw HTML in the text is not rendered and link URLs are
 * sanitized by react-markdown, so a prompt can't inject markup or scripts.
 */
export function MarkdownPreview({
  source,
  className,
}: {
  source: string;
  className?: string;
}) {
  return (
    <div className={cn("markdown", className)}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkHighlight]}
        components={{
          a: ({ href, title, children }) => (
            <a
              href={href}
              title={title}
              target="_blank"
              rel="noopener noreferrer"
            >
              {children}
            </a>
          ),
        }}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}
