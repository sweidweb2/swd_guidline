// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

/*
 * The whole app is admin-only. A signed-in non-admin (getVerifiedAdminUser()
 * → null) must be turned away by every server action before the database or
 * Storage is touched.
 */

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), updateTag: vi.fn() }));

const getVerifiedAdminUser = vi.fn();
vi.mock("@/data/auth", () => ({ getVerifiedAdminUser }));

const createClient = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient }));
const createAdminClient = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient }));

const ID = "6f1c2c1e-6a4b-4f43-9d55-3c1f3f0a9b11";
const NOT_ALLOWED = {
  status: "error",
  message: "You are not allowed to do that",
};

const documents = await import("@/actions/documents");
const cv = await import("@/actions/cv");
const prompts = await import("@/actions/prompts");
const researches = await import("@/actions/researches");
const researchDocuments = await import("@/actions/research-documents");
const pricings = await import("@/actions/pricings");
const pricingFiles = await import("@/actions/pricing-files");
const investors = await import("@/actions/startup-investors");
const standards = await import("@/actions/standards");
const projects = await import("@/actions/projects");
const concepts = await import("@/actions/concepts");
const resourceConcepts = await import("@/actions/resource-concepts");
const freelance = await import("@/actions/freelance-projects");

beforeEach(() => {
  vi.clearAllMocks();
  getVerifiedAdminUser.mockResolvedValue(null);
});

describe("server actions reject non-admins", () => {
  const cases: [string, () => Promise<unknown>][] = [
    ["deleteDocument", () => documents.deleteDocument(ID)],
    ["getDocumentUrl", () => documents.getDocumentUrl(ID, "open")],
    [
      "createDocumentUpload",
      () => documents.createDocumentUpload({ name: "a.pdf", size: 1 }),
    ],
    ["deleteCv", () => cv.deleteCv(ID)],
    ["deletePrompt", () => prompts.deletePrompt(ID)],
    ["deleteResearch", () => researches.deleteResearch(ID)],
    [
      "createResearchImageUpload",
      () => researches.createResearchImageUpload("webp"),
    ],
    [
      "createResearchDocumentUpload",
      () =>
        researchDocuments.createResearchDocumentUpload({
          researchId: ID,
          name: "a.pdf",
          size: 1,
        }),
    ],
    [
      "createResearchDocument",
      () =>
        researchDocuments.createResearchDocument({
          researchId: ID,
          name: "a.pdf",
          path: "x",
        }),
    ],
    [
      "renameResearchDocument",
      () => researchDocuments.renameResearchDocument(ID, "b.pdf"),
    ],
    [
      "deleteResearchDocument",
      () => researchDocuments.deleteResearchDocument(ID),
    ],
    [
      "getResearchDocumentUrl",
      () => researchDocuments.getResearchDocumentUrl(ID, "view"),
    ],
    ["deletePricing", () => pricings.deletePricing(ID)],
    [
      "createPricingCoverUpload",
      () => pricings.createPricingCoverUpload("webp"),
    ],
    ["deletePricingFile", () => pricingFiles.deletePricingFile(ID)],
    ["deleteStartupInvestor", () => investors.deleteStartupInvestor(ID)],
    ["deleteStandard", () => standards.deleteStandard(ID)],
    ["deleteProject", () => projects.deleteProject(ID)],
    ["deleteConcept", () => concepts.deleteConcept(ID)],
    ["moveConcept", () => concepts.moveConcept(ID, 1)],
    [
      "createResourceConcept",
      () =>
        resourceConcepts.createResourceConcept({
          category: "Backend",
          name: "Caching",
          explanation: "Keep it close.",
          resources: "",
        }),
    ],
    [
      "updateResourceConcept",
      () =>
        resourceConcepts.updateResourceConcept(
          ID,
          {
            category: "Backend",
            name: "Caching",
            explanation: "Keep it close.",
            resources: "",
          },
          "2026-12-28T00:00:00+00:00",
        ),
    ],
    ["deleteResourceConcept", () => resourceConcepts.deleteResourceConcept(ID)],
    ["deleteFreelanceProject", () => freelance.deleteFreelanceProject(ID)],
  ];

  it.each(cases)("%s", async (_name, run) => {
    expect(await run()).toEqual(NOT_ALLOWED);
    expect(createClient).not.toHaveBeenCalled();
    expect(createAdminClient).not.toHaveBeenCalled();
  });

  it("discard helpers do nothing", async () => {
    await documents.discardDocumentUpload(`files/${ID}.pdf`);
    await pricings.discardPricingCover("covers/u/x.webp");
    await researches.discardResearchImage("researches/u/x.webp");
    await researchDocuments.discardResearchDocumentUpload({
      researchId: ID,
      path: `researches/${ID}/${ID}/${ID}.pdf`,
    });
    expect(createClient).not.toHaveBeenCalled();
  });
});
