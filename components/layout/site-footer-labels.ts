import { publicPath } from "@/constants/routes";

export type FooterLink = {
  href: string;
  label: string;
};

export type FooterSocialLink = {
  href: string;
  label: string;
};

export type SiteFooterLabels = {
  brand: string;
  tagline: string;
  exploreHeading: string;
  workspaceHeading: string;
  connectHeading: string;
  explore: FooterLink[];
  /** Private tools; the whole column hides for signed-out visitors. */
  workspace: FooterLink[];
  connect: FooterLink[];
  socialHeading: string;
  social: FooterSocialLink[];
  copyright: string;
  note: string;
};

export function siteFooterLabels(): SiteFooterLabels {
  return {
    brand: "SWD Guideline",
    tagline: "SWD Guideline: internal guidelines and tooling.",
    exploreHeading: "Explore",
    workspaceHeading: "Workspace",
    connectHeading: "Connect",
    explore: [
      { href: publicPath(), label: "Home" },
      { href: publicPath("about"), label: "About" },
      { href: publicPath("inspirations"), label: "Inspirations" },
      { href: publicPath("portfolio"), label: "My projects" },
      { href: publicPath("cv"), label: "My CV" },
    ],
    workspace: [
      { href: publicPath("pricings"), label: "Pricings" },
      { href: publicPath("prompts"), label: "Prompts" },
      {
        href: publicPath("researches"),
        label: "Researches",
      },
      { href: publicPath("learning"), label: "Learning" },
      { href: publicPath("projects"), label: "Projects" },
      { href: publicPath("media"), label: "Media" },
      { href: publicPath("concepts"), label: "Concepts" },
    ],
    connect: [],
    socialHeading: "Follow",
    social: [
      {
        href: "https://www.linkedin.com/in/ali-sweid-27114b270/",
        label: "LinkedIn",
      },
      { href: "https://x.com/AliSweid638342", label: "X" },
      { href: "https://www.instagram.com/sweid53", label: "Instagram" },
    ],
    copyright: `© ${new Date().getFullYear()} SWD. All rights reserved.`,
    note: "Built by Ali Sweid.",
  };
}
