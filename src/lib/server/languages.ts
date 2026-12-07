import "server-only";
import { config } from "./config";
import { DRAFT_LANGUAGE_CODES, parseEnabledLanguages } from "@/lib/shared/i18n";

/** Which participant languages are switched on: approved ones, and drafts shown with safeguards. */
export function participantLanguages(preview = false) {
  const approved = parseEnabledLanguages(config().TRANSLATIONS_ENABLED);
  const drafts = (preview ? DRAFT_LANGUAGE_CODES : parseEnabledLanguages(config().TRANSLATIONS_DRAFT_LIVE)).filter((l) => !approved.includes(l));
  return { approved, drafts };
}
