// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const revalidatePath = vi.fn();
vi.mock("next/cache", () => ({ revalidatePath }));

const getVerifiedAdminUser = vi.fn();
vi.mock("@/data/auth", () => ({ getVerifiedAdminUser }));

// Storage
const exists = vi.fn();
const remove = vi.fn();
const createSignedUploadUrl = vi.fn();
const storageFrom = vi.fn(() => ({ exists, remove, createSignedUploadUrl }));

// Table: every chain ends in a mock we can resolve per test.
const insert = vi.fn();
const selectAfterWrite = vi.fn();
const maybeSingle = vi.fn();
const headCountEq = vi.fn();
const from = vi.fn(() => ({
  insert,
  // update(...).eq("id").eq("image_path", <path read before>).select()
  update: () => ({
    eq: () => ({ eq: () => ({ select: selectAfterWrite }) }),
  }),
  delete: () => ({ eq: () => ({ select: selectAfterWrite }) }),
  select: (_cols: string, opts?: { head?: boolean }) =>
    opts?.head ? { eq: headCountEq } : { eq: () => ({ maybeSingle }) },
}));

// existing_storage_objects RPC; by default "not deployed", so the batch
// falls back to per-file exists() checks.
const rpc = vi.fn();

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ from, rpc, storage: { from: storageFrom } }),
}));

const {
  createInspirationImage,
  createInspirationImages,
  createInspirationImageUpload,
  deleteInspirationImage,
  discardInspirationImageUpload,
  updateInspirationImage,
} = await import("@/actions/inspiration-images");

const ADMIN = { id: "admin-1", email: "a@x.com", fullName: "A", isAdmin: true };
const ID = "6f1c2c1e-6a4b-4f43-9d55-3c1f3f0a9b11";
const PATH = "images/0b6e3c4a-1d2e-4f5a-8b9c-0d1e2f3a4b5c.webp";
const OLD_PATH = "images/1b6e3c4a-1d2e-4f5a-8b9c-0d1e2f3a4b5c.webp";
const VALID = {
  category: "Hero",
  orientation: "vertical" as const,
  imagePath: PATH,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
  remove.mockResolvedValue({ error: null });
  rpc.mockResolvedValue({
    data: null,
    error: { code: "PGRST202", message: "function not found" },
  });
});

describe("admin gate", () => {
  it("rejects non-admins before touching storage or the table", async () => {
    getVerifiedAdminUser.mockResolvedValue(null);
    const results = [
      await createInspirationImageUpload("webp"),
      await createInspirationImage(VALID),
      await updateInspirationImage(ID, VALID),
      await deleteInspirationImage(ID),
      await discardInspirationImageUpload(PATH),
    ];
    for (const result of results) expect(result.status).toBe("error");
    expect(from).not.toHaveBeenCalled();
    expect(storageFrom).not.toHaveBeenCalled();
  });
});

describe("createInspirationImageUpload", () => {
  it("only signs webp/jpg uploads inside images/", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    expect((await createInspirationImageUpload("svg")).status).toBe(
      "validation_error",
    );

    createSignedUploadUrl.mockImplementation(async (path: string) => ({
      data: { path, signedUrl: `https://x/sign/${path}?token=t`, token: "t" },
      error: null,
    }));
    const result = await createInspirationImageUpload("webp");
    expect(result.status).toBe("success");
    if (result.status === "success") {
      expect(result.path).toMatch(/^images\/[0-9a-f-]{36}\.webp$/);
      expect(result.signedUrl).toContain(result.path);
    }
    expect(storageFrom).toHaveBeenCalledWith("inspiration-images");
  });
});

describe("createInspirationImage", () => {
  beforeEach(() => getVerifiedAdminUser.mockResolvedValue(ADMIN));

  it("rejects bad payloads without writing", async () => {
    const result = await createInspirationImage({
      ...VALID,
      imagePath: "../secret.webp",
    });
    expect(result.status).toBe("validation_error");
    expect(insert).not.toHaveBeenCalled();
  });

  it("refuses when the upload is missing from the bucket", async () => {
    exists.mockResolvedValue({ data: false });
    const result = await createInspirationImage(VALID);
    expect(result.status).toBe("error");
    expect(insert).not.toHaveBeenCalled();
  });

  it("inserts as the admin and refreshes both media pages", async () => {
    exists.mockResolvedValue({ data: true });
    insert.mockResolvedValue({ error: null });
    await expect(createInspirationImage(VALID)).resolves.toEqual({
      status: "success",
    });
    expect(insert).toHaveBeenCalledWith({
      category: "Hero",
      orientation: "vertical",
      image_path: PATH,
      created_by: ADMIN.id,
    });
    expect(revalidatePath).toHaveBeenCalledWith("/media/images");
    expect(revalidatePath).toHaveBeenCalledWith("/media");
  });

  it("removes the uploaded file when the insert fails, and shows limit errors", async () => {
    exists.mockResolvedValue({ data: true });
    insert.mockResolvedValue({
      error: { code: "54000", message: "You can have at most 500 images" },
    });
    await expect(createInspirationImage(VALID)).resolves.toEqual({
      status: "error",
      message: "You can have at most 500 images",
    });
    expect(remove).toHaveBeenCalledWith([PATH]);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});

describe("updateInspirationImage", () => {
  beforeEach(() => getVerifiedAdminUser.mockResolvedValue(ADMIN));

  it("keeps the file when only the details change", async () => {
    maybeSingle.mockResolvedValue({ data: { image_path: PATH }, error: null });
    selectAfterWrite.mockResolvedValue({ data: [{ id: ID }], error: null });
    await expect(updateInspirationImage(ID, VALID)).resolves.toEqual({
      status: "success",
    });
    expect(exists).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });

  it("deletes the replaced file after a successful image swap", async () => {
    maybeSingle.mockResolvedValue({
      data: { image_path: OLD_PATH },
      error: null,
    });
    exists.mockResolvedValue({ data: true });
    selectAfterWrite.mockResolvedValue({ data: [{ id: ID }], error: null });
    await updateInspirationImage(ID, VALID);
    expect(remove).toHaveBeenCalledExactlyOnceWith([OLD_PATH]);
  });

  it("deletes the new upload instead when the database refuses the update", async () => {
    maybeSingle.mockResolvedValue({
      data: { image_path: OLD_PATH },
      error: null,
    });
    exists.mockResolvedValue({ data: true });
    selectAfterWrite.mockResolvedValue({
      data: null,
      error: { code: "23514", message: "x" },
    });
    const result = await updateInspirationImage(ID, VALID);
    expect(result).toEqual({
      status: "error",
      message: "Something went wrong. Please try again.",
    });
    expect(remove).toHaveBeenCalledExactlyOnceWith([PATH]);
  });

  it("keeps both files when the update may have committed (network error)", async () => {
    maybeSingle.mockResolvedValue({
      data: { image_path: OLD_PATH },
      error: null,
    });
    exists.mockResolvedValue({ data: true });
    selectAfterWrite.mockResolvedValue({
      data: null,
      error: { code: "", message: "TypeError: fetch failed" },
    });
    expect((await updateInspirationImage(ID, VALID)).status).toBe("error");
    expect(remove).not.toHaveBeenCalled();
  });

  it("refuses a swap when the image changed concurrently, keeping the other save's file", async () => {
    maybeSingle.mockResolvedValue({
      data: { image_path: OLD_PATH },
      error: null,
    });
    exists.mockResolvedValue({ data: true });
    // No row matched id + the image read before: someone swapped it first.
    selectAfterWrite.mockResolvedValue({ data: [], error: null });
    headCountEq.mockResolvedValue({ count: 1, error: null });
    const result = await updateInspirationImage(ID, VALID);
    expect(result.status).toBe("error");
    expect(result).toHaveProperty(
      "message",
      expect.stringContaining("changed somewhere else"),
    );
    // Only our unused new upload is removed, never OLD_PATH.
    expect(remove).toHaveBeenCalledExactlyOnceWith([PATH]);
  });

  it("reports a missing row", async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });
    expect((await updateInspirationImage(ID, VALID)).status).toBe("error");
  });
});

describe("deleteInspirationImage", () => {
  beforeEach(() => getVerifiedAdminUser.mockResolvedValue(ADMIN));

  it("deletes the row and its file", async () => {
    selectAfterWrite.mockResolvedValue({
      data: [{ image_path: PATH }],
      error: null,
    });
    await expect(deleteInspirationImage(ID)).resolves.toEqual({
      status: "success",
    });
    expect(remove).toHaveBeenCalledWith([PATH]);
  });

  it("reports a missing row without touching storage", async () => {
    selectAfterWrite.mockResolvedValue({ data: [], error: null });
    expect((await deleteInspirationImage(ID)).status).toBe("error");
    expect(remove).not.toHaveBeenCalled();
  });
});

describe("discardInspirationImageUpload", () => {
  beforeEach(() => getVerifiedAdminUser.mockResolvedValue(ADMIN));

  it("never deletes a file a saved image still uses", async () => {
    headCountEq.mockResolvedValue({ count: 1, error: null });
    await discardInspirationImageUpload(PATH);
    expect(remove).not.toHaveBeenCalled();
  });

  it("removes an orphaned upload", async () => {
    headCountEq.mockResolvedValue({ count: 0, error: null });
    await discardInspirationImageUpload(PATH);
    expect(remove).toHaveBeenCalledWith([PATH]);
  });

  it("rejects paths outside the images folder", async () => {
    const result = await discardInspirationImageUpload("projects/x.webp");
    expect(result.status).toBe("validation_error");
    expect(remove).not.toHaveBeenCalled();
  });
});

describe("createInspirationImages (batch)", () => {
  const PATHS = [PATH, OLD_PATH];
  const BATCH = {
    category: "Hero",
    orientation: "square" as const,
    imagePaths: PATHS,
  };

  it("is admin-only", async () => {
    getVerifiedAdminUser.mockResolvedValue(null);
    expect((await createInspirationImages(BATCH)).status).toBe("error");
    expect(from).not.toHaveBeenCalled();
  });

  it("inserts one row per image with the shared category and orientation", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    exists.mockResolvedValue({ data: true });
    insert.mockResolvedValue({ error: null });
    await expect(createInspirationImages(BATCH)).resolves.toEqual({
      status: "success",
    });
    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert).toHaveBeenCalledWith(
      PATHS.map((p) => ({
        category: "Hero",
        orientation: "square",
        image_path: p,
        created_by: ADMIN.id,
      })),
    );
    expect(revalidatePath).toHaveBeenCalledWith("/media/images");
  });

  it("rejects bad input: empty, duplicates, too many, bad paths", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    for (const imagePaths of [
      [],
      [PATH, PATH],
      Array.from(
        { length: 21 },
        (_, i) =>
          `images/${String(i).padStart(8, "0")}-1d2e-4f5a-8b9c-0d1e2f3a4b5c.webp`,
      ),
      ["../secret.webp"],
    ]) {
      expect(
        (await createInspirationImages({ ...BATCH, imagePaths })).status,
      ).toBe("validation_error");
    }
    expect(insert).not.toHaveBeenCalled();
  });

  it("refuses when an upload is missing and cleans up the others", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    exists
      .mockResolvedValueOnce({ data: true })
      .mockResolvedValueOnce({ data: false });
    const result = await createInspirationImages(BATCH);
    expect(result.status).toBe("error");
    expect(insert).not.toHaveBeenCalled();
    expect(remove).toHaveBeenCalledWith([PATH]);
  });

  it("checks every upload in one query when the RPC is available", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    rpc.mockResolvedValue({ data: PATHS, error: null });
    insert.mockResolvedValue({ error: null });
    await expect(createInspirationImages(BATCH)).resolves.toEqual({
      status: "success",
    });
    expect(rpc).toHaveBeenCalledWith("existing_storage_objects", {
      p_bucket: "inspiration-images",
      p_paths: PATHS,
    });
    expect(exists).not.toHaveBeenCalled();
  });

  it("refuses via the RPC when an upload is missing and cleans up the others", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    rpc.mockResolvedValue({ data: [PATH], error: null });
    const result = await createInspirationImages(BATCH);
    expect(result.status).toBe("error");
    expect(insert).not.toHaveBeenCalled();
    expect(remove).toHaveBeenCalledWith([PATH]);
    expect(exists).not.toHaveBeenCalled();
  });

  it("removes every upload when the insert fails (e.g. the 500 limit)", async () => {
    getVerifiedAdminUser.mockResolvedValue(ADMIN);
    exists.mockResolvedValue({ data: true });
    insert.mockResolvedValue({
      error: { code: "54000", message: "You can have at most 500 images" },
    });
    await expect(createInspirationImages(BATCH)).resolves.toEqual({
      status: "error",
      message: "You can have at most 500 images",
    });
    expect(remove).toHaveBeenCalledWith(PATHS);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
