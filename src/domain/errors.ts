import { z } from "zod";
import type { Id, Revision } from "./values";

export interface DuplicateMatch {
  id: Id;
  matched: ("name" | "cadence" | "billing" | "providerCutoff")[];
  missing: ("cadence" | "billing" | "providerCutoff")[];
}
const recovery = {
  invalid_input: "correct_field", unsupported_precision: "review_precision",
  date_needs_review: "review_date", invalid_transition: "review_action",
  revision_conflict: "reload_record", command_conflict: "read_receipt",
  duplicate_warning: "review_matches", not_found: "refresh_list",
  storage_unavailable: "retry_storage",
} as const;
export type ErrorCode = keyof typeof recovery;
export class DomainError extends Error {
  readonly recovery;
  constructor(readonly code: ErrorCode, readonly field?: string,
    readonly currentRevision?: Revision, readonly matches?: DuplicateMatch[]) {
    super(code);
    this.recovery = recovery[code];
  }
}
export function validate<S extends z.ZodType>(schema: S, input: unknown, field?: string): z.output<S> {
  const parsed = schema.safeParse(input);
  if (parsed.success) return parsed.data;
  const path = [field, ...parsed.error.issues[0].path].filter(Boolean).join(".");
  throw new DomainError("invalid_input", path || undefined);
}
export function expectRevision(current: Revision, expected: Revision) {
  if (current !== expected) throw new DomainError("revision_conflict", undefined, current);
}
