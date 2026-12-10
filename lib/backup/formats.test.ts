import { describe, expect, it } from "vitest";

import {
  backupFileName,
  buildJsonBackup,
  buildSqlBackup,
  columnsOf,
  EXCEL_CELL_MAX,
  parentsFirst,
  sheetNameOf,
  sqlLiteral,
  toCellValue,
} from "@/lib/backup/formats";

const at = new Date("2026-12-04T10:30:00Z");

describe("sqlLiteral", () => {
  it("escapes quotes and handles types", () => {
    expect(sqlLiteral("it's")).toBe("'it''s'");
    expect(sqlLiteral(null)).toBe("null");
    expect(sqlLiteral(true)).toBe("true");
    expect(sqlLiteral(3)).toBe("3");
    expect(sqlLiteral({ a: "b'c" })).toBe(`'{"a":"b''c"}'::jsonb`);
  });
});

describe("buildSqlBackup", () => {
  it("writes inserts per public table and comments auth users", () => {
    const sql = buildSqlBackup(
      [
        { source: "public.pricing", rows: [{ id: 1, name: "O'Neil" }] },
        { source: "auth.users", rows: [{ id: "u1", email: "a@b.c" }] },
      ],
      at,
    );
    expect(sql).toContain(
      `insert into "public"."pricing" ("id", "name") values (1, 'O''Neil') on conflict do nothing;`,
    );
    expect(sql).toContain("begin;");
    expect(sql).toContain("commit;");
    expect(sql).toContain('-- {"id":"u1","email":"a@b.c"}');
    expect(sql).not.toMatch(/insert into "auth"/);
  });
});

describe("restore ordering", () => {
  it("puts parents before children, whatever the input order", () => {
    const rows = [
      { id: "c", parent_id: "b" },
      { id: "b", parent_id: "a" },
      { id: "a", parent_id: null },
    ];
    expect(parentsFirst(rows).map((r) => r.id)).toEqual(["a", "b", "c"]);
  });

  it("keeps rows without a parent column untouched", () => {
    const rows = [{ id: 2 }, { id: 1 }];
    expect(parentsFirst(rows)).toBe(rows);
  });

  it("writes standards parent-first and skips profiles in the SQL file", () => {
    const sql = buildSqlBackup(
      [
        { source: "public.profiles", rows: [{ id: "p" }] },
        {
          source: "public.web_pricing_standards",
          rows: [
            { id: "child", parent_id: "root" },
            { id: "root", parent_id: null },
          ],
        },
      ],
      at,
    );
    expect(sql).not.toContain('"public"."profiles"');
    expect(sql.indexOf("'root', null")).toBeLessThan(sql.indexOf("'child'"));
  });
});

describe("JSON and helpers", () => {
  it("groups rows by source", () => {
    const json = JSON.parse(
      buildJsonBackup([{ source: "public.profiles", rows: [{ id: "x" }] }], at),
    );
    expect(json.exported_at).toBe("2026-12-04T10:30:00.000Z");
    expect(json.tables["public.profiles"]).toEqual([{ id: "x" }]);
  });

  it("collects columns across rows", () => {
    expect(columnsOf([{ a: 1 }, { b: 2, a: 3 }])).toEqual(["a", "b"]);
  });

  it("makes safe sheet names and cell values", () => {
    expect(sheetNameOf("public.client_discovery_phases")).toBe(
      "client_discovery_phases",
    );
    expect(sheetNameOf("auth.users")).toBe("auth_users");
    expect(toCellValue({ a: 1 })).toBe('{"a":1}');
    expect(String(toCellValue("x".repeat(40_000))).length).toBe(EXCEL_CELL_MAX);
  });

  it("names files with a timestamp", () => {
    expect(backupFileName("xlsx", at)).toBe("swd-backup-2026-12-04-10-30.xlsx");
  });
});
