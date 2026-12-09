import type { Tables } from "@/types/database";

export type ScopeDefinitionRow = Tables<"scope_definition">;
export type ScopeDefinitionDocRow = Tables<"scope_definition_docs">;

/** Fields shown on the scope definition page. */
export type ScopeDefinition = Pick<ScopeDefinitionRow, "name" | "description">;

/** Card on the scope definition page. */
export type ScopeDefinitionDocCover = {
  id: string;
  coverName: string;
  coverDescription: string;
};

/** Full doc for its details page. */
export type ScopeDefinitionDoc = ScopeDefinitionDocCover & {
  name: string;
  description: string;
  body: string;
};
