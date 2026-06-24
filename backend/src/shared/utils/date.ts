const LOCALE = "es-AR";
const TZ     = "America/Argentina/Buenos_Aires";

export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: TZ,
  }).format(date);
}

export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat(LOCALE, {
    hour: "2-digit", minute: "2-digit", hour12: false, timeZone: TZ,
  }).format(date);
}
