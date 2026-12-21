export function fold(text: string, locale?: string) {
  const lower = locale ? text.toLocaleLowerCase(locale) : text.toLowerCase();
  return lower.normalize("NFKD").replace(/\p{M}/gu, "").replaceAll("ß", "ss");
}

// SearchMatch tries both the locale-independent and the reader's case
// mapping. This matters for uppercase I in Turkish, including tool labels.
export function matcher(query: string, locale: string) {
  const needle = fold(query);
  const localized = fold(query, locale);
  return (text: string, method: "startsWith" | "includes" = "includes") =>
    fold(text)[method](needle) || fold(text, locale)[method](localized);
}
