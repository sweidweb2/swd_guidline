import { publicPath } from "@/constants/routes";
import { buildMarketingMetadata } from "@/lib/seo/marketing-metadata";

export const metadata = buildMarketingMetadata({
  path: publicPath("cv"),
  title: "My CV",
  description: "My experience, skills and education.",
});

/** Public CV page — intentionally empty for now. */
export default function CvPage() {
  return (
    <main className="flex w-full flex-1 flex-col">
      <h1 className="sr-only">My CV</h1>
    </main>
  );
}
