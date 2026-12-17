import { AboutSceneCard } from "@/components/marketing/about-scene-card";
import target from "@/public/images/about-mission-target.webp";

/** About section 3: target scene on the left, mission copy on the right. */
export function AboutMission() {
  return (
    <AboutSceneCard
      id="our-mission"
      headingId="mission-heading"
      eyebrow="Our mission"
      heading="Help every freelancer hit the target, project after project."
      body="We turn what experienced freelancers learn the hard way into steps you can follow: how to question a client, define the scope, price the work and ship it with confidence. Less guessing, fewer surprises, and clients who come back."
      points={[
        "Ask the right questions before writing any code.",
        "Price with confidence, and explain every number.",
        "Deliver on time, and keep the client in the loop.",
      ]}
      image={target}
      imageAlt="A white and lavender target with a green arrow in the bullseye, on a marble pedestal at the top of stone steps, with an ancient arch and floating launch, idea and growth icons"
      sceneSide="left"
    />
  );
}
