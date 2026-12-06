import { z } from "zod";

export const tagListSchema = z
  .array(z.string().trim().min(1).max(32))
  .min(1)
  .max(8);

/** Normalize tags to lowercase unique tokens, joined for SQLite storage. */
export function normalizeTags(tags: string[]): string {
  const unique = [
    ...new Set(
      tags
        .map((tag) => tag.trim().toLowerCase())
        .filter(Boolean)
        .map((tag) => tag.replace(/\s+/g, "-").slice(0, 32)),
    ),
  ];
  return unique.join(",");
}

export function parseTags(stored: string): string[] {
  if (!stored.trim()) {
    return [];
  }
  return stored
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
}

export function mergeTags(existing: string, incoming: string[]): string {
  return normalizeTags([...parseTags(existing), ...incoming]);
}
