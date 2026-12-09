/** Shape used by the public inspirations browser UI. */
export type Inspiration = {
  id: string;
  title: string;
  url: string;
  description: string;
  category: string;
  /** False when the site is known to block iframes. Undefined = try embed. */
  embeds?: boolean;
};
