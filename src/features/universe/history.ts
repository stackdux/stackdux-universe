import type { Dataset } from "../github/model";
export function monthOf(iso: string) {
  return Number(iso.slice(0, 4)) * 12 + Number(iso.slice(5, 7)) - 1;
}
export const yearOf = (month: number) => Math.floor(month / 12);
export function historyRange({ repos, profile, fetchedAt }: Dataset) {
  const end = monthOf(fetchedAt);
  const account = profile.created ? monthOf(profile.created) : end;
  const first = Math.min(end, ...repos.map((r) => monthOf(r.created)));
  return { start: Math.min(first, account), end };
}
export function historyCursor(
  { start, end }: ReturnType<typeof historyRange>,
  year?: string,
  month?: string,
) {
  if (!year || !/^\d{4}$/.test(year)) return start;
  const m = month && /^(0?[1-9]|1[0-2])$/.test(month) ? Number(month) - 1 : 11;
  return Math.min(end, Math.max(start, Number(year) * 12 + m));
}
export const historyPath = (path: string, cursor: number) =>
  `${path}?mode=evolution&year=${yearOf(cursor)}&month=${(cursor % 12) + 1}`;
