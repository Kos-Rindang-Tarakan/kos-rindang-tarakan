// Calendar dates in this system are WITA (Asia/Makassar, UTC+8, no DST).
// Never derive them from the host timezone or plain UTC — near midnight
// the date would be off by one.
export function getMakassarDateString(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Makassar",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);

  const part = (type: string): string => parts.find((p) => p.type === type)?.value ?? "";

  return `${part("year")}-${part("month")}-${part("day")}`;
}
