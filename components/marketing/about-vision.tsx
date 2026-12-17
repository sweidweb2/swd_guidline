import { AboutSceneCard } from "@/components/marketing/about-scene-card";
import crystal from "@/public/images/about-vision-crystal.webp";

/** About section 2: vision copy on the left, crystal scene on the right. */
export function AboutVision() {
  return (
    <AboutSceneCard
      id="our-story"
      headingId="vision-heading"
      eyebrow="Our vision"
      heading="Make great freelance work clear, calm and repeatable."
      body="Most freelance projects don't fail because of code. They fail because of unclear scope, missing documents and guesswork. We want every software freelancer to have one place that turns that guesswork into a clear path, from the first client call to the final delivery."
      points={[
        "Every step of a client project, written down and easy to follow.",
        "Real documents, checklists and tools, not theory.",
        "Free to use, and growing with every project.",
      ]}
      image={crystal}
      imageAlt="A floating iridescent glass crystal circled by a ring and bubbles, above a white podium on soft lavender hills"
      sceneSide="right"
    />
  );
}
