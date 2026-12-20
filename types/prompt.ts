export type Prompt = {
  id: string;
  title: string;
  /** Markdown text. */
  prompt: string;
  isStarred: boolean;
  createdAt: string;
  updatedAt: string;
};

/**
 * What the prompt list needs (no full text, so a page of 500 prompts stays
 * small). The full text of a prompt is loaded when it's opened or copied.
 */
export type PromptSummary = {
  id: string;
  title: string;
  /** First meaningful line, without markdown symbols. */
  snippet: string;
  /** Characters in the full prompt. */
  length: number;
  isStarred: boolean;
  createdAt: string;
  updatedAt: string;
};
