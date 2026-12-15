export type StorageObjectRow = {
  bucketId: string;
  /** Full object path, e.g. "projects/<uuid>.jpg". */
  name: string;
  size: number;
  createdAt: string;
  /** Whether a database row points at it (null = bucket not tracked). */
  inUse: boolean | null;
};

export type StorageFile = {
  kind: "file";
  name: string;
  path: string;
  size: number;
  createdAt: string;
  inUse: boolean | null;
};

export type StorageFolder = {
  kind: "folder";
  name: string;
  /** Path inside the bucket ("" for the bucket root). */
  path: string;
  /** Folder names from the root down. */
  segments: string[];
  folders: StorageFolder[];
  files: StorageFile[];
  /** Totals of everything inside, recursively. */
  fileCount: number;
  bytes: number;
  unusedCount: number;
};

function emptyFolder(name: string, segments: string[]): StorageFolder {
  return {
    kind: "folder",
    name,
    path: segments.join("/"),
    segments,
    folders: [],
    files: [],
    fileCount: 0,
    bytes: 0,
    unusedCount: 0,
  };
}

/**
 * Builds a bucket's folder tree from flat object paths. Folders come first,
 * then files, each sorted by name; totals roll up to every parent.
 */
export function buildStorageTree(rows: StorageObjectRow[]): StorageFolder {
  const root = emptyFolder("", []);
  for (const row of rows) {
    const parts = row.name.split("/").filter(Boolean);
    const fileName = parts.pop();
    if (!fileName) continue;
    // Supabase keeps a placeholder so empty folders show up; not a real file.
    const placeholder = fileName === ".emptyFolderPlaceholder";

    let folder = root;
    const chain = [root];
    for (const part of parts) {
      let next = folder.folders.find((f) => f.name === part);
      if (!next) {
        next = emptyFolder(part, [...folder.segments, part]);
        folder.folders.push(next);
      }
      folder = next;
      chain.push(folder);
    }
    if (placeholder) continue;

    folder.files.push({
      kind: "file",
      name: fileName,
      path: row.name,
      size: row.size,
      createdAt: row.createdAt,
      inUse: row.inUse,
    });
    for (const f of chain) {
      f.fileCount += 1;
      f.bytes += row.size;
      if (row.inUse === false) f.unusedCount += 1;
    }
  }

  const sort = (folder: StorageFolder) => {
    folder.folders.sort((a, b) => a.name.localeCompare(b.name));
    folder.files.sort((a, b) => a.name.localeCompare(b.name));
    folder.folders.forEach(sort);
  };
  sort(root);
  return root;
}

/** Every folder path in a tree (for "Expand all"). */
export function allFolderPaths(folder: StorageFolder): string[] {
  return folder.folders.flatMap((f) => [f.path, ...allFolderPaths(f)]);
}
