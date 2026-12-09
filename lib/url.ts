/** Hostname without `www.` — falls back to the raw input when it isn't a URL. */
export function hostLabel(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
