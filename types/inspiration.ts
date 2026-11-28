export type Inspiration = {
  id: string;
  title: string;
  url: string;
  description: string;
  category: string;
  /** False when the site sends X-Frame-Options / CSP that blocks iframes. */
  embeds?: boolean;
};
