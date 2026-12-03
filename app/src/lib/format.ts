/** "1.6 MB", "342 MB", "1.2 GB", with the decimal separator of `lang`. */
export function formatBytes(bytes: number, lang: string): string {
  const number = (value: number, digits: number) =>
    value.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  if (bytes <= 0) return "0 MB";
  const mb = bytes / (1024 * 1024);
  if (mb < 0.1) return `${number(Math.max(1, Math.round(bytes / 1024)), 0)} KB`;
  if (mb < 10) return `${number(mb, 1)} MB`;
  if (mb < 1024) return `${number(Math.round(mb), 0)} MB`;
  return `${number(mb / 1024, 1)} GB`;
}

/** Turns an ISO date into "5 December 2026" in `lang`. Other text is returned as it is. */
export function formatDate(value: string | null | undefined, lang: string): string {
  if (!value) return "";
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return value;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  return new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(date);
}
