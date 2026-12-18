# Libraries

Approved stack for this Next.js App Router + Supabase app. Prefer these over alternatives. Do not add Zustand, TanStack Query, or Redux until the conditions below are met.

## Backend

- **@supabase/ssr** + **@supabase/supabase-js** — official Next.js App Router clients (cookies/session). Do not use the old auth-helpers packages.

## UI / styling

- **shadcn/ui** — not an npm component library. CLI copies source into `components/ui/`. Add components with `npx shadcn@latest add <name>`. Do not reinvent primitives that shadcn already has.
- **Tailwind CSS v4** — required by shadcn; no runtime CSS-in-JS.
- **lucide-react** — default shadcn icon set. Tree-shakeable; keep icons at `h-4 w-4` / `h-5 w-5`.
- **simple-icons** — official brand logos (SVG path + brand color, CC0) for third-party tools, e.g. the home tools section. Import named icons (`siGithub`); render inline SVG. Brand UI icons still come from lucide.
- **clsx** + **tailwind-merge** — used only via `cn()` in `lib/utils.ts` for conditional classNames.
- **nextjs-toploader** — thin top-of-screen progress bar on route changes (YouTube/GitHub style). Not shadcn. Mount once in `app/layout.tsx`. For `router.push` / `router.replace`, import `useRouter` from `nextjs-toploader/app` so the bar still runs.

## Forms & validation

- **zod** — schemas live in `validations/`. Same schema for client forms and Server Actions.
- **react-hook-form** — performant forms (uncontrolled inputs). Do not drive forms with a pile of `useState`.
- **@hookform/resolvers** — `zodResolver` connects Zod to react-hook-form.

## Rich text

- **Tiptap** (`@tiptap/react`, `@tiptap/pm`, `@tiptap/starter-kit`, `@tiptap/extension-text-style`, `@tiptap/extension-table`) — the rich-text editor. Use the shared `components/rich-text/rich-text-editor.tsx` (font size, bold, italic, underline, text color, bullet/numbered lists, undo/redo; tables with max 4 columns when `allowTables` is set; a highlighter — text background from `HIGHLIGHT_COLORS` via Tiptap's `BackgroundColor`, on by default). Do not add another editor.
- **@tiptap/extension-bubble-menu** (used through `@tiptap/react/menus`, positioned with floating-ui) — the floating selection toolbar `components/rich-text/selection-toolbar.tsx` (bold, italic, underline, highlight, clear formatting, copy, cut, paste). It's rendered by `RichTextEditor`, so every editor gets it; don't build another selection menu.
- **react-markdown** + **remark-gfm** — render markdown (GitHub flavour: tables, task lists, strikethrough) through the shared `components/prompts/markdown-preview.tsx`, used for prompts and researches. Raw HTML is not rendered (no `rehype-raw`) and link URLs are sanitized, so stored text can't inject markup. `==text==` highlights via the small in-repo plugin `lib/markdown/remark-highlight.ts` (no extra dependency). The research form's markdown box uses `components/markdown/markdown-toolbar.tsx` (highlight, bold, italic, strikethrough, heading, lists, quote, link, code + Ctrl shortcuts) and `components/markdown/markdown-selection-toolbar.tsx`, a floating bar over a text selection (like the rich-text editor's). Use this for markdown instead of adding another renderer.
- **sanitize-html** — sanitizes editor HTML in `lib/rich-text/sanitize.ts` before saving (actions) and before rendering (Server Components). Server-only: never import it in a Client Component. Always render stored HTML through `sanitizeRichText()`.

## Files & exports

- **exceljs** — builds the admin backup's Excel file (one sheet per table) in `lib/backup/excel.ts`. Client-side only, always loaded with a dynamic `import("exceljs")` so it never lands in the main bundle.

- **pdfmake** — builds the CV PDF export in the browser (`components/cv/cv-export-menu.tsx`), with its bundled Roboto fonts. Always loaded with a dynamic `import()` on export.
- **html-to-pdfmake** — converts a CV section's sanitized rich-text HTML into pdfmake content for the PDF export. Loaded with pdfmake.
- **@types/pdfmake** (dev) — types for pdfmake.

## Dates & IDs

- **date-fns** — tree-shakeable date utils. Import only the functions you need. Never use moment.js.
- **nanoid** — short client-side IDs (e.g. optimistic UI temp IDs). DB IDs stay `gen_random_uuid()`.

## Control flow

- **ts-pattern** — type-safe matching in `data/` and `actions/` (error/result branching). Prefer over large `switch`/`if` chains on discriminated unions.

## Testing

- **Vitest** — unit and component tests (`npm test`). Fast, isolated logic.
- **Playwright** — E2E (`npm run test:e2e`), especially auth and RLS. First machine: `npx playwright install chromium`.
- They are not interchangeable. Do not add Jest.

## Do not install unless needed

- **zustand** — only for genuine cross-component client state that Server Components and URL search params cannot handle. Do not create `stores/` or install Zustand by default. Never Redux.
- **@tanstack/react-query** — only for client-side data that changes after load (polling, optimistic updates, infinite scroll, client-triggered refetches). Initial reads go through Server Components + `data/`. Do not add it just to “fetch data.”
