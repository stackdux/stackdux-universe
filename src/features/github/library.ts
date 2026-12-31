import { handle } from "./model";
export type ListKey = "recent" | "favorites";
export function readList(key: ListKey): string[] {
  try {
    const names = JSON.parse(localStorage.getItem("stackdux." + key) || "[]");
    return Array.isArray(names)
      ? names.filter((name) => handle.safeParse(name).success)
      : [];
  } catch {
    return [];
  }
}
export function saveList(key: ListKey, names: string[]) {
  try {
    localStorage.setItem("stackdux." + key, JSON.stringify(names));
    return true;
  } catch {
    return false;
  }
}
export function remember(login: string) {
  saveList(
    "recent",
    [login, ...readList("recent").filter((n) => n !== login)].slice(0, 24),
  );
}
