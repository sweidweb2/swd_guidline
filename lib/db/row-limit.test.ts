import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

/**
 * enforce_row_limit() is one shared function with a CASE branch per table,
 * redefined (copied) whenever a table gets a row cap. A copy that drops a
 * branch breaks every insert into that table ("case not found"), as happened
 * to inspiration_images. This checks the latest definition still covers every
 * table that has a trigger calling it.
 */
const DIR = path.join(process.cwd(), "supabase", "migrations");
const files = readdirSync(DIR)
  .filter((f) => f.endsWith(".sql"))
  .sort();
const sql = (f: string) => readFileSync(path.join(DIR, f), "utf8");

function latestFunctionBody(): string {
  const file = [...files]
    .reverse()
    .find((f) =>
      sql(f).includes("create or replace function public.enforce_row_limit()"),
    );
  if (!file) throw new Error("enforce_row_limit() is never defined");
  const text = sql(file);
  const start = text.indexOf(
    "create or replace function public.enforce_row_limit()",
  );
  return text.slice(start, text.indexOf("$$;", start));
}

function tablesWithTrigger(): Set<string> {
  const tables = new Set<string>();
  const re =
    /create trigger \w+\s+before insert on public\.(\w+)\s+for each row execute function public\.enforce_row_limit\(\)/gi;
  for (const f of files) {
    for (const m of sql(f).matchAll(re)) tables.add(m[1]!);
  }
  return tables;
}

describe("enforce_row_limit()", () => {
  const body = latestFunctionBody();
  const tables = [...tablesWithTrigger()].sort();

  it("finds the triggered tables", () => {
    expect(tables).toContain("inspiration_images");
    expect(tables.length).toBeGreaterThanOrEqual(11);
  });

  it.each(tables)("has a limit and a count branch for %s", (table) => {
    const branches = body.match(new RegExp(`when '${table}' then`, "g")) ?? [];
    expect(branches.length).toBe(2);
  });
});
