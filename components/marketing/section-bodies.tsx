import { InspirationsBrowser } from "@/components/marketing/inspirations-browser";
import { DUMMY_INSPIRATIONS } from "@/constants/dummy-inspirations";

export function InspirationsBrowserSection() {
  return <InspirationsBrowser items={DUMMY_INSPIRATIONS} compact />;
}
