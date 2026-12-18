/**
 * Viewport position of a character in a <textarea>. Textareas don't expose
 * selection geometry, so a hidden mirror <div> with the same box and text
 * styles is laid out up to `position` and the marker's offset is read.
 */

const COPIED = [
  "direction",
  "boxSizing",
  "width",
  "overflowX",
  "overflowY",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
  "borderStyle",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "fontStyle",
  "fontVariant",
  "fontWeight",
  "fontStretch",
  "fontSize",
  "fontSizeAdjust",
  "lineHeight",
  "fontFamily",
  "fontFeatureSettings",
  "textAlign",
  "textTransform",
  "textIndent",
  "letterSpacing",
  "wordSpacing",
  "tabSize",
] as const;

export type CaretRect = { left: number; top: number; height: number };

export function caretRect(
  textarea: HTMLTextAreaElement,
  position: number,
): CaretRect {
  const style = window.getComputedStyle(textarea);
  const mirror = document.createElement("div");
  const s = mirror.style;
  for (const prop of COPIED) s[prop] = style[prop];
  s.position = "absolute";
  s.visibility = "hidden";
  s.top = "0";
  s.left = "-9999px";
  s.whiteSpace = "pre-wrap";
  s.overflowWrap = "break-word";
  s.height = "auto";
  s.overflow = "hidden";

  mirror.textContent = textarea.value.slice(0, position);
  const marker = document.createElement("span");
  // A character so the span has a box even at the end of a line.
  marker.textContent = textarea.value.slice(position) || ".";
  mirror.appendChild(marker);
  document.body.appendChild(mirror);

  const lineHeight =
    parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.4;
  const box = textarea.getBoundingClientRect();
  const rect = {
    left:
      box.left +
      marker.offsetLeft +
      parseFloat(style.borderLeftWidth) -
      textarea.scrollLeft,
    top:
      box.top +
      marker.offsetTop +
      parseFloat(style.borderTopWidth) -
      textarea.scrollTop,
    height: lineHeight,
  };
  mirror.remove();
  return rect;
}
