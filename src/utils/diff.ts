import type { QuestionnaireDiff } from "@/utils/api";

const MAX_LENGTH = 80;

/** One-line, bounded text for a diff value (strings, numbers, nested JSON). */
export function formatValue(value: unknown): string {
  if (value === undefined || value === null || value === "") return "-";
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return text.length > MAX_LENGTH ? `${text.slice(0, MAX_LENGTH - 1)}…` : text;
}

export interface DiffSummary {
  fields: number;
  added: number;
  removed: number;
  changed: number;
  reordered: boolean;
  empty: boolean;
}

/** Counts for the header line of a change request. */
export function summarizeDiff(diff: QuestionnaireDiff): DiffSummary {
  const { added, removed, changed, reordered } = diff.questions;
  const fields = Object.keys(diff.fields).length;
  return {
    fields,
    added: added.length,
    removed: removed.length,
    changed: changed.length,
    reordered,
    empty:
      fields + added.length + removed.length + changed.length === 0 &&
      !reordered,
  };
}
