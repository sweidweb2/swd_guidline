export type Prompt = {
  id: string;
  title: string;
  /** Markdown text. */
  prompt: string;
  isStarred: boolean;
  createdAt: string;
  updatedAt: string;
};
