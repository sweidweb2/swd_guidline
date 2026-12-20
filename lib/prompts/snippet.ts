import { PROMPT_SNIPPET_MAX } from "@/constants/prompts";

/** First meaningful line without markdown symbols, for the list. */
export function promptSnippet(
  markdown: string,
  max: number = PROMPT_SNIPPET_MAX,
): string {
  const line =
    markdown
      .split("\n")
      .map((l) => l.trim())
      .find((l) => l && !/^(```|---|\*\*\*)/.test(l)) ?? "";
  const plain = line
    .replace(/^#{1,6}\s+/, "")
    .replace(/^[-*+]\s+|^\d+\.\s+|^>\s*/, "")
    .replace(/[*_`~]/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  return plain.length > max ? `${plain.slice(0, max).trimEnd()}…` : plain;
}
