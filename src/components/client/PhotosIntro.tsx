"use client";
import type { LanguageCode } from "@/lib/shared/constants";
import { LangProvider, useLang } from "./i18n";
import { VirtualPhotos } from "./VirtualPhotos";

/** The photo page after registration, in the language the participant chose on this device. */
export function PhotosPage({ approved, drafts }: { approved: readonly LanguageCode[]; drafts: readonly LanguageCode[] }) {
  return (
    <LangProvider approved={approved} drafts={drafts} remember>
      <Intro />
      <VirtualPhotos />
    </LangProvider>
  );
}

function Intro() {
  const { t, dir, lang, draft } = useLang();
  return (
    <div dir={dir} lang={lang}>
      <span className="eyebrow">{t("Virtual screening")}</span>
      <h1>{t("Your mouth photos")}</h1>
      {draft && <p className="callout callout-warn" role="note">{t("Draft translation — under review. If anything is unclear, the English text applies.")}</p>}
      <p className="lede">{t("Take or upload a photo of each area. A doctor will review them with your answers.")}</p>
    </div>
  );
}

/** Wraps other participant pages (status) so shared parts such as the questionnaire follow the chosen language. */
export function ParticipantLang({ approved, drafts, children }: { approved: readonly LanguageCode[]; drafts: readonly LanguageCode[]; children: React.ReactNode }) {
  return <LangProvider approved={approved} drafts={drafts} remember>{children}</LangProvider>;
}
