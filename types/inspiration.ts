/** Shape used by the public inspirations browser UI. */
export type Inspiration = {
  id: string;
  title: string;
  url: string;
  category: string;
  /** Marked as a favorite. Undefined (static demo lists) = not starred. */
  starred?: boolean;
  /** False when the site is known to block iframes. Undefined = try embed. */
  embeds?: boolean;
};
