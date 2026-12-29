import { DOCUMENTS_BUCKET } from "@/constants/documents";
import { INSPIRATION_IMAGES_BUCKET } from "@/constants/inspiration-images";
import { PRICING_FILES_BUCKET } from "@/constants/pricing-files";
import { PROJECT_IMAGES_BUCKET } from "@/constants/projects";
import {
  RESEARCH_DOCUMENTS_BUCKET,
  RESEARCH_DOCUMENTS_FOLDER,
} from "@/constants/research-documents";
import {
  RESEARCH_IMAGES_BUCKET,
  RESEARCH_IMAGES_FOLDER,
} from "@/constants/researches";

type FolderRule = {
  /** 1 = a folder at the bucket's root. */
  depth: number;
  /** Folder name pattern ("*" = any). */
  match: RegExp | "*";
  /** Only under this top-level folder (for rules deeper than 1). */
  under?: string;
  purpose: string;
};

type BucketInfo = {
  purpose: string;
  /** Where in the app its files are used. */
  usedBy: string;
  folders: FolderRule[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** What each bucket and folder is for (shown beside it on the Storage map). */
export const STORAGE_BUCKETS_INFO: Record<string, BucketInfo> = {
  [PROJECT_IMAGES_BUCKET]: {
    purpose: "Cover images of portfolio projects",
    usedBy: "My projects page",
    folders: [
      {
        depth: 1,
        match: /^projects$/,
        purpose: "One image per project (projects.image_path)",
      },
    ],
  },
  [INSPIRATION_IMAGES_BUCKET]: {
    purpose: "Inspirational images in the Media hub",
    usedBy: "Media page",
    folders: [
      {
        depth: 1,
        match: /^images$/,
        purpose: "One image per inspiration (inspiration_images.image_path)",
      },
    ],
  },
  [DOCUMENTS_BUCKET]: {
    purpose: "Private documents in the Media hub",
    usedBy: "Media → Documents page",
    folders: [
      {
        depth: 1,
        match: /^files$/,
        purpose: "One file per document (documents_resources.path)",
      },
    ],
  },
  [PRICING_FILES_BUCKET]: {
    purpose:
      "Private files attached to pricings (quotes, contracts, specs…) and their card covers",
    usedBy: "Pricings and pricing details pages",
    folders: [
      {
        depth: 1,
        match: /^pricings$/,
        purpose: "All pricing files, grouped by owner",
      },
      {
        depth: 2,
        match: UUID,
        under: "pricings",
        purpose: "One user's files (folder name = user id)",
      },
      {
        depth: 3,
        match: UUID,
        under: "pricings",
        purpose: "One pricing's files (folder name = pricing id)",
      },
      {
        depth: 1,
        match: /^covers$/,
        purpose: "Pricing card cover images (pricings.cover_image)",
      },
      {
        depth: 2,
        match: UUID,
        under: "covers",
        purpose: "One user's covers (folder name = user id)",
      },
    ],
  },
  [RESEARCH_IMAGES_BUCKET]: {
    purpose: "Private cover images of researches",
    usedBy: "Researches and research details pages",
    folders: [
      {
        depth: 1,
        match: new RegExp(`^${RESEARCH_IMAGES_FOLDER}$`),
        purpose: "Research covers, grouped by owner (researches.image_path)",
      },
      {
        depth: 2,
        match: UUID,
        under: RESEARCH_IMAGES_FOLDER,
        purpose: "One user's research covers (folder name = user id)",
      },
    ],
  },
  [RESEARCH_DOCUMENTS_BUCKET]: {
    purpose: "Private documents attached to researches",
    usedBy: "Research details page",
    folders: [
      {
        depth: 1,
        match: new RegExp(`^${RESEARCH_DOCUMENTS_FOLDER}$`),
        purpose:
          "Research documents, grouped by owner (research_documents.path)",
      },
      {
        depth: 2,
        match: UUID,
        under: RESEARCH_DOCUMENTS_FOLDER,
        purpose: "One user's documents (folder name = user id)",
      },
      {
        depth: 3,
        match: UUID,
        under: RESEARCH_DOCUMENTS_FOLDER,
        purpose: "One research's documents (folder name = research id)",
      },
    ],
  },
};

/** Purpose of a folder from its path segments, or null if not described. */
export function folderPurpose(
  bucketId: string,
  segments: string[],
): string | null {
  const rules = STORAGE_BUCKETS_INFO[bucketId]?.folders ?? [];
  const name = segments[segments.length - 1] ?? "";
  const rule = rules.find(
    (r) =>
      r.depth === segments.length &&
      (r.under === undefined || r.under === segments[0]) &&
      (r.match === "*" || r.match.test(name)),
  );
  return rule?.purpose ?? null;
}

/**
 * Buckets whose files are checked against a table column (see
 * storage_map_objects(), last redefined in
 * 20261229120000_create_research_documents.sql). Only their files
 * can be marked unused, so only they can be deleted from the Storage map.
 */
export const STORAGE_TRACKED_BUCKETS = [
  PROJECT_IMAGES_BUCKET,
  INSPIRATION_IMAGES_BUCKET,
  DOCUMENTS_BUCKET,
  PRICING_FILES_BUCKET,
  RESEARCH_IMAGES_BUCKET,
  RESEARCH_DOCUMENTS_BUCKET,
] as const;

export type StorageTrackedBucket = (typeof STORAGE_TRACKED_BUCKETS)[number];

export function isTrackedBucket(id: string): id is StorageTrackedBucket {
  return (STORAGE_TRACKED_BUCKETS as readonly string[]).includes(id);
}

/** Files younger than this are never deleted (an upload may be finishing). */
export const STORAGE_DELETE_MIN_AGE_MS = 10 * 60 * 1000;

/** Files shown per folder before "Show all". */
export const STORAGE_MAP_PAGE_SIZE = 100;
