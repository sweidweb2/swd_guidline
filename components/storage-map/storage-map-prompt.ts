/**
 * Reusable agent prompt describing the Storage map feature, shown in the
 * page's "About" modal so it can be copied into another project.
 */
export const STORAGE_MAP_AGENT_PROMPT = `Build an admin-only "Storage map" page that shows the project's file storage (e.g. Supabase Storage) as a live, collapsible tree, so an admin can check at a glance that buckets, folders and files are organised and secure.

GOAL
- One page in the admin area (add it to the admin sidebar) that maps: buckets → folders → files.
- It is a read-only overview first; the only write action is deleting leftover files.

DATA (server side, admin only)
- Storage tables are not exposed to the client API, so add two database functions (SECURITY DEFINER, fixed empty search_path) that first check the caller is an admin and raise "Not allowed" otherwise. Revoke them from public/anon; grant execute to authenticated.
  1. buckets(): id, public, file_size_limit, allowed_mime_types, created_at.
  2. objects(): bucket_id, name (full path), size (from metadata), created_at, and in_use = whether a database row still references the file. For each bucket the app owns, compare the path with the column that stores it (e.g. projects.image_path). Return null for buckets the app does not track. Cap the result (e.g. 5000 rows) and tell the UI when it is cut.
- Never read or return file contents or URLs — names, sizes and dates only.
- Load both in a server-side data function; render the page dynamically (always live).

TREE
- Build the tree in a pure, unit-tested function from the flat paths: split on "/", create folders on the way, put files in the last folder, sort folders then files by name, and roll up per folder: file count, total bytes, unused count. Skip storage's empty-folder placeholder files but keep the folder.

UI
- Header: title, short description, an info (i) button that opens a modal explaining the feature, "Expand all" / "Collapse all".
- Summary cards: number of buckets (public vs private), files, used space, unused files (highlighted when > 0).
- One card per bucket: a "Bucket" badge, its name (monospace), a Public / Private badge (different colours), its purpose, max file size, allowed types (MIME types shown as short extensions), which page uses it, total size and file count.
- Folders: chevron + folder icon (open/closed), name, and its PURPOSE beside it. Purposes come from a config keyed by bucket with rules by depth and name pattern (e.g. depth 2 matching a UUID = "one user's files (folder name = user id)"). Anything not described is flagged "Not described — not created by the app" so unexpected buckets/folders stand out.
- Files: type icon by extension, name only (never load or preview the file/image), date, size. Long names truncate with an ellipsis; show the full path on hover. Show the first 100 files of a folder, then a "Show all N files" button.
- Every bucket and folder is collapsible (buttons with aria-expanded). Default: buckets and their first-level folders open. Indent children under a vertical guide line. Works on mobile (no horizontal overflow) and in dark mode.
- "Unused" badge on files with in_use = false, and "N unused" on their folders and bucket.

DELETE UNUSED FILES
- A delete (trash) button only beside files marked Unused, with a confirmation dialog showing the bucket and path, and a loading spinner.
- Server action: verify the admin again on the server, validate input (bucket must be one of the tracked buckets; path has no leading/trailing "/", no empty, "." or ".." segments, max length), re-check that no row references the file, refuse files younger than ~10 minutes (an upload may still be saving its row), then delete with the service-role client (private folders belong to other users). Refresh the page afterwards and show a toast.

QUALITY
- Respect the project's structure and rules (where reads, writes, validations and constants live; where the service-role client may be used).
- Test the database functions (admin allowed, non-admin and anonymous refused, in_use detection, unknown bucket) and the tree builder.
- Accessible labels on icon buttons, keyboard-focusable rows, no layout shift.`;
