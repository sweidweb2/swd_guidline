import type { Metadata } from "next";

import { pageAlternates, pageOpenGraph } from "@/lib/seo/alternates";

type BuildMarketingMetadataInput = {
  path: string;
  title: string;
  description: string;
};

export function buildMarketingMetadata({
  path,
  title,
  description,
}: BuildMarketingMetadataInput): Metadata {
  return {
    title,
    description,
    alternates: pageAlternates(path),
    openGraph: pageOpenGraph(path, title, description),
  };
}
