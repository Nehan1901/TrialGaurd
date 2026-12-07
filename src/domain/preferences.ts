import { z } from "zod";
import { expectRevision, validate } from "./errors";
import { bufferHours, revision, zone } from "./values";
export const settingsSchema = z.strictObject({ defaultBufferHours: bufferHours, displayZone: zone.nullable(), revision });
export type Settings = z.output<typeof settingsSchema>;
export const defaultSettings = (): Settings => ({ defaultBufferHours: 48, displayZone: null, revision: revision.parse(1) });
export const preferencesCommand = z.strictObject({ expectedRevision: revision, patch: settingsSchema.omit({ revision: true }).partial()
  .refine(value => Object.values(value).some(v => v !== undefined)) });
export function updateSettings(settings: Settings, input: z.input<typeof preferencesCommand>): Settings {
  const { expectedRevision, patch } = validate(preferencesCommand, input);
  expectRevision(settings.revision, expectedRevision);
  return validate(settingsSchema, { ...settings, ...patch, revision: settings.revision + 1 });
}
