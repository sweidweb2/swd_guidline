import "server-only";

import {
  RESEARCH_IMAGES_BUCKET,
  RESEARCH_IMAGE_URL_TTL_SECONDS,
  RESEARCH_SEARCH,
} from "@/constants/researches";
import { markdownToPlain, makeSnippet } from "@/lib/researches/text";
import { sanitizeRichText } from "@/lib/rich-text/sanitize";
import { createClient } from "@/lib/supabase/server";
import type {
  Research,
  ResearchSearchResponse,
  ResearchSearchResult,
  ResearchSummary,
} from "@/types/research";

type Supabase = Awaited<ReturnType<typeof createClient>>;

const SUMMARY_COLUMNS =
  "id, title, category, excerpt, is_starred, is_ltr, image_path, created_at, updated_at";

type SummaryRow = {
  id: string;
  title: string;
  category: string;
  excerpt: string | null;
  is_starred: boolean;
  is_ltr: boolean;
  image_path: string | null;
  created_at: string;
  updated_at: string;
};

/** Signed URLs for covers in the private bucket (missing ones are skipped). */
async function signCovers(
  supabase: Supabase,
  paths: (string | null)[],
): Promise<Map<string, string>> {
  const urls = new Map<string, string>();
  const wanted = [...new Set(paths.filter((p): p is string => !!p))];
  if (wanted.length === 0) return urls;
  const { data, error } = await supabase.storage
    .from(RESEARCH_IMAGES_BUCKET)
    .createSignedUrls(wanted, RESEARCH_IMAGE_URL_TTL_SECONDS);
  // A missing cover just shows the placeholder; never break the page.
  if (error || !data) {
    console.error("[data.researches.covers]", error);
    return urls;
  }
  for (const item of data) {
    if (item.path && item.signedUrl && !item.error) {
      urls.set(item.path, item.signedUrl);
    }
  }
  return urls;
}

function toSummary(
  row: SummaryRow,
  urls: Map<string, string>,
): ResearchSummary {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    excerpt: markdownToPlain(row.excerpt ?? ""),
    isStarred: row.is_starred,
    isLtr: row.is_ltr,
    imagePath: row.image_path,
    imageUrl: row.image_path ? (urls.get(row.image_path) ?? null) : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * A user's own researches for the cards: starred first, then most recently
 * edited. Filtered by owner here as well as by RLS.
 */
export async function getResearches(
  userId: string,
): Promise<ResearchSummary[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("researches")
    .select(SUMMARY_COLUMNS)
    .eq("user_id", userId)
    .order("is_starred", { ascending: false })
    .order("updated_at", { ascending: false });
  if (error) throw error;
  const rows = data ?? [];
  const urls = await signCovers(
    supabase,
    rows.map((r) => r.image_path),
  );
  return rows.map((row) => toSummary(row, urls));
}

/** One of the user's own researches (sanitized body), or null. */
export async function getResearch(
  id: string,
  userId: string,
): Promise<Research | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("researches")
    .select(`${SUMMARY_COLUMNS}, body, markdown, speaker, references_html`)
    .eq("id", id)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const urls = await signCovers(supabase, [data.image_path]);
  return {
    ...toSummary(data, urls),
    // Stored HTML is always rendered through the sanitizer.
    body: data.body ? sanitizeRichText(data.body) : "",
    markdown: data.markdown,
    speaker: data.speaker,
    references: data.references_html
      ? sanitizeRichText(data.references_html, { links: true })
      : "",
  };
}

/** Escapes LIKE wildcards so the query is matched literally. */
function likePattern(query: string): string {
  return `%${query.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

type SearchRow = {
  id: string;
  title: string;
  category: string;
  is_starred: boolean;
  is_ltr: boolean;
  image_path: string | null;
  updated_at: string;
};

/** Starred first, then most recently edited; distinct by id. */
function rank<T extends SearchRow>(rows: T[]): T[] {
  const seen = new Set<string>();
  return rows
    .filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)))
    .sort(
      (a, b) =>
        Number(b.is_starred) - Number(a.is_starred) ||
        b.updated_at.localeCompare(a.updated_at),
    )
    .slice(0, RESEARCH_SEARCH.maxResults);
}

/**
 * Search the user's researches. Titles and categories first; when nothing
 * matches there, a deep search through the full text and markdown. Each
 * result carries a snippet around the match.
 */
export async function searchResearches(
  userId: string,
  query: string,
): Promise<ResearchSearchResponse> {
  const supabase = await createClient();
  const pattern = likePattern(query);
  const limit = RESEARCH_SEARCH.maxResults;
  const base =
    "id, title, category, is_starred, is_ltr, image_path, updated_at";
  const radius = RESEARCH_SEARCH.snippetRadius;

  const [byTitle, byCategory] = await Promise.all([
    supabase
      .from("researches")
      .select(`${base}, excerpt`)
      .eq("user_id", userId)
      .ilike("title", pattern)
      .limit(limit),
    supabase
      .from("researches")
      .select(`${base}, excerpt`)
      .eq("user_id", userId)
      .ilike("category", pattern)
      .limit(limit),
  ]);
  if (byTitle.error) throw byTitle.error;
  if (byCategory.error) throw byCategory.error;

  const titleRows = rank([...(byTitle.data ?? []), ...(byCategory.data ?? [])]);
  if (titleRows.length > 0) {
    const urls = await signCovers(
      supabase,
      titleRows.map((r) => r.image_path),
    );
    const results: ResearchSearchResult[] = titleRows.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      imageUrl: r.image_path ? (urls.get(r.image_path) ?? null) : null,
      isStarred: r.is_starred,
      isLtr: r.is_ltr,
      matchedIn: r.title.toLowerCase().includes(query.toLowerCase())
        ? "title"
        : "category",
      snippet: makeSnippet(markdownToPlain(r.excerpt ?? ""), "", radius),
    }));
    return { query, mode: "title", results };
  }

  // Deep search: the full text, then markdown.
  const [byText, byMarkdown] = await Promise.all([
    supabase
      .from("researches")
      .select(`${base}, body_text, markdown`)
      .eq("user_id", userId)
      .ilike("body_text", pattern)
      .limit(limit),
    supabase
      .from("researches")
      .select(`${base}, body_text, markdown`)
      .eq("user_id", userId)
      .ilike("markdown", pattern)
      .limit(limit),
  ]);
  if (byText.error) throw byText.error;
  if (byMarkdown.error) throw byMarkdown.error;

  const textRows = rank([...(byText.data ?? []), ...(byMarkdown.data ?? [])]);
  const urls = await signCovers(
    supabase,
    textRows.map((r) => r.image_path),
  );
  const q = query.toLowerCase();
  const results: ResearchSearchResult[] = textRows.map((r) => {
    // Snippet from wherever the match really is (markdown as plain text).
    const plainMarkdown = markdownToPlain(r.markdown ?? "");
    const source = r.body_text.toLowerCase().includes(q)
      ? r.body_text
      : plainMarkdown.toLowerCase().includes(q)
        ? plainMarkdown
        : (r.markdown ?? r.body_text);
    return {
      id: r.id,
      title: r.title,
      category: r.category,
      imageUrl: r.image_path ? (urls.get(r.image_path) ?? null) : null,
      isStarred: r.is_starred,
      isLtr: r.is_ltr,
      matchedIn: "text",
      snippet: makeSnippet(source, query, radius),
    };
  });
  return { query, mode: "text", results };
}
