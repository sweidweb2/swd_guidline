/** Font sizes offered by the rich-text editor. `null` = default body size. */
export const RICH_TEXT_FONT_SIZES = [
  { label: "Small", value: "14px" },
  { label: "Normal", value: null },
  { label: "Large", value: "20px" },
  { label: "Huge", value: "28px" },
] as const;

export type RichTextFontSize = (typeof RICH_TEXT_FONT_SIZES)[number]["value"];

/** Explicit (non-default) sizes — the only `font-size` values kept on save. */
export const RICH_TEXT_SIZE_VALUES = RICH_TEXT_FONT_SIZES.flatMap((size) =>
  size.value ? [size.value] : [],
);
