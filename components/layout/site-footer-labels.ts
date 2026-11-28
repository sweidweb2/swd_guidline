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
  programmeHeading: string;
  connectHeading: string;
  explore: FooterLink[];
  programme: FooterLink[];
  connect: FooterLink[];
  socialHeading: string;
  social: FooterSocialLink[];
  copyright: string;
  note: string;
};

export function siteFooterLabels(): SiteFooterLabels {
  return {
    brand: "SWD Guideline",
    tagline: "SWD Guideline — internal guidelines and tooling.",
    exploreHeading: "Explore",
    programmeHeading: "Programme",
    connectHeading: "Connect",
    explore: [{ href: publicPath(), label: "Home" }],
    programme: [],
    connect: [],
    socialHeading: "Follow",
    social: [
      { href: "https://www.linkedin.com", label: "LinkedIn" },
      { href: "https://x.com", label: "X" },
      { href: "https://www.youtube.com", label: "YouTube" },
    ],
    copyright: `© ${new Date().getFullYear()} SWD. All rights reserved.`,
    note: "Placeholder footer — replace social URLs when ready.",
  };
}
