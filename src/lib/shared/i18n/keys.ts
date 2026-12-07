// English texts that reach participants through data rather than t("…") literals in components.
// The translation test checks every dictionary covers these plus every literal in the components.
import { CONSENT_POLICIES, CONTACT_PREFERENCES, DRIVER_TYPES, RECRUITMENT_SOURCES } from "../constants";
import { PROTOCOL } from "../protocol";
import { MOUTH_VIEWS, SUBMITTED_MESSAGE, VIRTUAL_STATUS_LABELS } from "../virtual";
import { FLAG_MESSAGES } from "../photo-flags";

/** Consents shown on the participant registration form. */
export const PARTICIPANT_CONSENTS = ["registration", "screening", "remote_images", "review_notifications", "photo", "followup_contact", "whatsapp_report"] as const;

/** Messages from validateAnswers() that the questionnaire shows next to a question. */
export const QUESTIONNAIRE_MESSAGES = ["Please answer this question", "Invalid selection", "“None” cannot be combined with other options", "Unknown question"];

/** Components whose t("…") literals must be translated. */
export const TRANSLATED_COMPONENTS = [
  "src/components/client/RegistrationForm.tsx",
  "src/components/client/Questionnaire.tsx",
  "src/components/client/ParticipantJourney.tsx",
  "src/components/client/VirtualPhotos.tsx",
  "src/components/client/TutorialClip.tsx",
  "src/components/client/PhotosIntro.tsx",
  "src/components/client/CameraCapture.tsx",
  "src/components/client/CopyButton.tsx",
];

/** Names passed to CopyButton on participant screens (shown in its message). */
export const COPY_TARGETS = ["Participant ID", "Resume link"];

/** Patient timeline labels built on the server (services/virtual.ts caseTimeline) and shown on the photo page. */
export const TIMELINE_LABELS = [
  "Registered", "Questionnaire Completed", "Required Consents Recorded", "Tutorial Skipped", "Tutorial Completed",
  "Five Photos Captured", "Photo Upload Completed", "Submitted for Doctor Review", "Doctor Review Started",
  "Doctor Review Completed", "Follow-up Required", "Follow-up Notification Sent", "Not yet",
];

export function dataStrings(): string[] {
  const out = new Set<string>();
  for (const c of PARTICIPANT_CONSENTS) out.add(CONSENT_POLICIES[c].text);
  for (const list of [DRIVER_TYPES, RECRUITMENT_SOURCES, CONTACT_PREFERENCES]) for (const o of list) out.add(o.label);
  for (const q of PROTOCOL.questions) {
    out.add(q.text);
    for (const o of q.options) out.add(o.label);
  }
  QUESTIONNAIRE_MESSAGES.forEach((m) => out.add(m));
  for (const v of MOUTH_VIEWS) {
    out.add(v.label);
    v.steps.forEach((s) => out.add(s));
  }
  Object.values(VIRTUAL_STATUS_LABELS).forEach((s) => out.add(s));
  ["Follow-up Required", "Unable to Assess", "Reviewed"].forEach((s) => out.add(s)); // reviewStatusLabel()
  Object.values(FLAG_MESSAGES).forEach((s) => out.add(s));
  TIMELINE_LABELS.forEach((s) => out.add(s));
  COPY_TARGETS.forEach((s) => out.add(s));
  out.add(SUBMITTED_MESSAGE);
  return [...out];
}
