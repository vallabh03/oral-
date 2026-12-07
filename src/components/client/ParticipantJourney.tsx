"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { STATUS_LABELS, type PatientStatus } from "@/lib/shared/constants";
import { VirtualPhotos } from "./VirtualPhotos";
import { CameraCapture } from "./CameraCapture";
import { Questionnaire } from "./Questionnaire";
import { RegistrationForm, type CampOption } from "./RegistrationForm";
import { CopyButton } from "./CopyButton";
import { getJson, postJson, type ApiError } from "./api";
import { track } from "./analytics";
import { useConfirm } from "./ConfirmDialog";
import { useToast } from "./Toaster";
import type { Answers } from "@/lib/shared/protocol";
import { VIRTUAL_STATUS_LABELS, type VirtualCaseStatus } from "@/lib/shared/virtual";
import { SUBMITTED_MESSAGE } from "@/lib/shared/virtual";
import type { LanguageCode } from "@/lib/shared/constants";
import { LangProvider, useLang } from "./i18n";

type Status = {
  displayId: string; firstName: string; status: PatientStatus; statusLabel: string; questionnaire: string;
  photoCaptured: boolean; photoId: string | null; photoConsent: boolean; whatsappConsent: boolean; followupConsent: boolean;
  screeningMode: "in_person" | "virtual"; virtualStatus: VirtualCaseStatus | null;
};

type JourneyProps = {
  camps: CampOption[]; screeningMode?: "in_person" | "virtual"; virtualPhotos?: boolean; approved?: readonly LanguageCode[]; drafts?: readonly LanguageCode[]; preview?: boolean;
  /** Page heading and introduction, shown above the form in the participant's language. phoneResults: pilot without messages. */
  intro?: { phoneResults: boolean };
};

/** Languages: approved (TRANSLATIONS_ENABLED) and drafts shown with safeguards (TRANSLATIONS_DRAFT_LIVE or review preview). */
export function RegistrationJourney({ approved = [], drafts = [], preview = false, intro, ...props }: JourneyProps) {
  return (
    <LangProvider approved={approved} drafts={drafts} preview={preview}>
      {intro ? (
        <>
          <RegisterIntro virtual={props.screeningMode === "virtual"} phoneResults={intro.phoneResults} />
          <div className="card" style={{ marginTop: 24 }}><Journey {...props} /></div>
        </>
      ) : <Journey {...props} />}
    </LangProvider>
  );
}

function RegisterIntro({ virtual, phoneResults }: { virtual: boolean; phoneResults: boolean }) {
  const { t, dir, lang } = useLang();
  return (
    <div dir={dir} lang={lang}>
      <span className="eyebrow">{virtual ? t("Virtual screening") : "DRIVE SAFE"}</span>
      <h1>{virtual ? t("Register for virtual oral health screening") : t("Register for free oral health screening")}</h1>
      {virtual && <p>{t("After you register and answer the questionnaire, the programme team will contact you by phone or video. Please give a phone number so we can reach you. If you choose a camp below, pick the one nearest to you in case an examination is needed.")}</p>}
      {virtual && phoneResults && (
        <p className="callout">{t("A doctor will give you the result of your photo review by phone call, not by message. Keep the resume link shown after you register: it is the way back to your photos.")}</p>
      )}
      <p className="lede">{t("About one minute to register and two minutes for the questionnaire.")} {t("Already registered? Use your resume link or")} <Link href="/register/status">{t("check your status")}</Link>.</p>
    </div>
  );
}

function Journey({ camps, screeningMode = "in_person", virtualPhotos = false }: JourneyProps) {
  const { t, dir, lang, draft } = useLang();
  const [phase, setPhase] = useState<"form" | "photo" | "questionnaire" | "mouth" | "done">("form");
  const [displayId, setDisplayId] = useState("");
  const [skipped, setSkipped] = useState(false);
  const [resumeLink, setResumeLink] = useState("");

  useEffect(() => {
    if (phase !== "form") document.getElementById("journey-top")?.focus();
  }, [phase]);

  return (
    <div id="journey-top" tabIndex={-1} style={{ outline: "none" }} dir={phase === "form" ? undefined : dir} lang={phase === "form" ? undefined : lang}>
      {phase === "form" && (
        <RegistrationForm
          endpoint="/api/intake/register"
          camps={camps}
          screeningMode={screeningMode}
          virtualPhotos={virtualPhotos}
          onRegistered={(r) => {
            setDisplayId(r.displayId);
            // The token lives in the URL fragment, which browsers never send to servers or logs.
            setResumeLink(`${window.location.origin}/register/resume#token=${r.resumeToken}`);
            setPhase(r.photoConsent ? "photo" : "questionnaire");
          }}
        />
      )}
      {phase !== "form" && draft && <p className="callout callout-warn" role="note">{t("Draft translation — under review. If anything is unclear, the English text applies.")}</p>}
      {phase !== "form" && (
        <div className="callout" style={{ marginBottom: 20 }}>
          <p style={{ margin: 0 }}>{t("Your participant ID is")} <span className="code-chip">{displayId}</span></p>
          <div className="copy-row" style={{ marginTop: 8 }}>
            <CopyButton value={displayId} what="Participant ID" />
            <CopyButton value={resumeLink} label={t("Copy resume link")} what="Resume link" />
          </div>
          <p className="hint" style={{ marginTop: 8 }}>{t("Keep the resume link private — it lets you continue on this or another device for 7 days.")}</p>
        </div>
      )}
      {phase === "photo" && (
        <section aria-labelledby="photo-h">
          <h2 id="photo-h" style={{ fontSize: "var(--step-2)" }}>{t("Identity photo")}</h2>
          <p>{t("So staff can find the right record at the camp, take a clear photo of your face. It is stored privately.")}</p>
          <CameraCapture uploadUrl="/api/intake/photo" onUploaded={() => setPhase("questionnaire")} onSkip={() => setPhase("questionnaire")} />
        </section>
      )}
      {phase === "questionnaire" && (
        <section aria-labelledby="q-h">
          <h2 id="q-h" style={{ fontSize: "var(--step-2)" }}>{t("Brief questionnaire")}</h2>
          <p>{t("About two minutes. Your answers are private and help the clinician.")}</p>
          <Questionnaire
            endpoint="/api/intake/questionnaire"
            onCompleted={() => { track("registration_completed"); setPhase(screeningMode === "virtual" && virtualPhotos ? "mouth" : "done"); }}
            onSkip={() => { setSkipped(true); setPhase(screeningMode === "virtual" && virtualPhotos ? "mouth" : "done"); }}
          />
        </section>
      )}
      {phase === "mouth" && (
        <section aria-labelledby="mouth-h">
          <h2 id="mouth-h" style={{ fontSize: "var(--step-2)" }}>{t("Photos of your mouth")}</h2>
          <p>{t("Take a photo of each area below, or choose photos you already have. A doctor will review them. This usually takes about 5 minutes.")}</p>
          <VirtualPhotos onSubmitted={() => setPhase("done")} />
        </section>
      )}
      {phase === "done" && <CompletionPanel displayId={displayId} virtual={screeningMode === "virtual"} photos={virtualPhotos} skipped={skipped} />}
    </div>
  );
}

function CompletionPanel({ displayId, virtual, photos, skipped }: { displayId: string; virtual: boolean; photos: boolean; skipped: boolean }) {
  const { t } = useLang();
  const skippedNote = skipped && <p className="callout callout-warn">{t("You skipped the questionnaire. You can finish it later from your status page, or camp staff will ask you the questions.")}</p>;
  if (virtual && !photos) {
    return (
      <div className="success-state" role="status">
        <h2>{skipped ? t("Registration complete") : t("Questionnaire completed — virtual screening pending")}</h2>
        {skippedNote}
        <p>{t("Thank you. Your ID is")} <span className="code-chip">{displayId}</span>.</p>
        <ol>
          <li>{t("The programme team will call you on the mobile number you gave to talk through your answers.")}</li>
          <li>{t("If anything needs a closer look, they will book you an examination at a camp or clinic.")}</li>
          <li>{t("If anything worries you before then, see a doctor — do not wait.")}</li>
        </ol>
      </div>
    );
  }
  if (virtual) {
    return (
      <div className="success-state" role="status">
        <h2>{t("Submitted for doctor review")}</h2>
        {skippedNote}
        <p>{t(SUBMITTED_MESSAGE)}</p>
        <p>{t("Your registration ID is")} <span className="code-chip">{displayId}</span>.</p>
        <h3 style={{ fontSize: "var(--step-1)", marginTop: 16 }}>{t("Next steps")}</h3>
        <ol>
          <li>{t("To check your progress later, open your resume link, or use Log in with your registration ID and mobile number.")} <Link href="/register/login">{t("Log in")}</Link></li>
          <li>{t("Photo screening cannot rule out oral disease. If you have an ulcer, lump, red or white patch or bleeding lasting more than two weeks, see a doctor in person — do not wait for our message.")}</li>
        </ol>
        <Link href="/register/photos" className="btn btn-primary">{t("View my progress")}</Link>
      </div>
    );
  }
  return (
    <div className="success-state" role="status">
      <h2>{skipped ? t("Registration complete") : t("Questionnaire completed — clinician screening pending")}</h2>
      {skippedNote}
      <p>{t("Thank you. Your ID is")} <span className="code-chip">{displayId}</span>. {t("Show your check-in QR code to camp staff.")}</p>
      <h3 style={{ fontSize: "var(--step-1)", marginTop: 16 }}>{t("Next steps")}</h3>
      <ol>
        <li>{t("Attend your screening camp.")} <Link href="/camps">{t("See camps")}</Link></li>
        <li>{t("A clinician will examine your mouth and explain the result.")}</li>
        <li>{t("If anything worries you before then, see a doctor — do not wait.")}</li>
      </ol>
      <Link href="/register/status" className="btn btn-primary">{t("View my status & check-in QR")}</Link>
    </div>
  );
}

export function ParticipantStatusView() {
  const [s, setS] = useState<Status | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "expired" | "error">("loading");
  const [qr, setQr] = useState("");
  const [answers, setAnswers] = useState<Answers | undefined>();
  const { confirm, dialog } = useConfirm();
  const toast = useToast();

  const load = useCallback(async () => {
    try {
      const data = await getJson<Status>("/api/intake/me");
      setS(data);
      setState("ok");
      if (data.questionnaire !== "completed") {
        const q = await getJson<{ answers: Answers }>("/api/intake/questionnaire");
        setAnswers(q.answers);
      }
    } catch (e) {
      setState((e as ApiError).status === 401 ? "expired" : "error");
    }
  }, []);
  useEffect(() => void load(), [load]);

  const showQr = async () => {
    if (qr) return;
    const cacheKey = s?.displayId ? `oral_qr_${s.displayId}` : null;
    if (cacheKey && typeof window !== "undefined") {
      const cached = sessionStorage.getItem(cacheKey);
      if (cached) {
        setQr(cached);
        return;
      }
    }
    try {
      const r = await postJson<{ svg: string }>("/api/intake/qr", {});
      setQr(r.svg);
      if (cacheKey && typeof window !== "undefined") {
        try { sessionStorage.setItem(cacheKey, r.svg); } catch {}
      }
    } catch (e) {
      toast((e as ApiError).message, "error");
    }
  };

  const withdraw = async (type: "photo" | "whatsapp_report" | "followup_contact" | "registration", label: string) => {
    const ok = await confirm({
      title: type === "registration" ? "Withdraw from the programme?" : `Withdraw ${label} consent?`,
      body: type === "registration" ? "Your registration will be closed and your link will stop working. Staff can help if you change your mind." : type === "photo" ? "Your photo will be deleted. Staff will confirm your identity another way." : "You will no longer receive these messages.",
      confirmLabel: "Withdraw",
      danger: true,
    });
    if (!ok) return;
    try {
      await postJson("/api/intake/consent/withdraw", { consentType: type });
      toast("Your choice has been recorded.", "success");
      if (type === "registration") setState("expired");
      else void load();
    } catch (e) {
      toast((e as ApiError).message, "error");
    }
  };

  if (state === "loading") {
    return <div aria-busy="true" aria-label="Loading your status" className="stack"><div className="skeleton" style={{ height: 32, width: "60%" }} /><div className="skeleton" style={{ height: 120 }} /><div className="skeleton" style={{ height: 48, width: "40%" }} /></div>;
  }
  if (state === "expired") {
    return (
      <div className="empty-state" role="status">
        <h2>Your session has ended</h2>
        <p>Log in again with your participant ID and mobile number, open your resume link, or ask camp staff for help.</p>
        <div className="cluster" style={{ justifyContent: "center" }}>
          <Link href="/register/login" className="btn btn-primary">Log in</Link>
          <Link href="/register" className="btn btn-secondary">Start a new registration</Link>
        </div>
      </div>
    );
  }
  if (state === "error" || !s) {
    return <div className="error-summary" role="alert"><h2>We could not load your status</h2><button className="btn btn-primary btn-sm" onClick={() => { setState("loading"); void load(); }}>Try again</button></div>;
  }
  return (
    <div className="stack" style={{ "--stack": "24px" } as React.CSSProperties}>
      {dialog}
      <div className="card">
        <p className="eyebrow">Hello, {s.firstName}</p>
        <h2 style={{ fontSize: "var(--step-2)" }}>{STATUS_LABELS[s.status] ?? s.statusLabel}</h2>
        <p className="copy-row">Participant ID <span className="code-chip">{s.displayId}</span> <CopyButton value={s.displayId} what="Participant ID" /></p>
        {s.photoId && <img src={`/api/photos/${s.photoId}?v=thumb`} alt="Your identity photo" width={96} height={96} className="avatar" loading="lazy" decoding="async" />}
      </div>
      {s.questionnaire !== "completed" && answers !== undefined && (
        <section className="card" aria-labelledby="resume-q">
          <h2 id="resume-q" style={{ fontSize: "var(--step-2)" }}>Finish your questionnaire</h2>
          <Questionnaire endpoint="/api/intake/questionnaire" initial={answers} onCompleted={() => { track("registration_completed"); void load(); }} />
        </section>
      )}
      {s.virtualStatus && (
        <section className="card" aria-labelledby="vs-h">
          <h2 id="vs-h" style={{ fontSize: "var(--step-1)" }}>Your mouth photos</h2>
          <p><span className="badge badge-brand">{VIRTUAL_STATUS_LABELS[s.virtualStatus]}</span></p>
          <Link href="/register/photos" className="btn btn-primary btn-sm">{["awaiting_images", "more_images_requested"].includes(s.virtualStatus) ? "Add or retake photos" : "View my photos"}</Link>
        </section>
      )}
      {s.photoConsent && !s.photoCaptured && (
        <section className="card" aria-labelledby="photo-h2">
          <h2 id="photo-h2" style={{ fontSize: "var(--step-1)" }}>Add your identity photo</h2>
          <CameraCapture uploadUrl="/api/intake/photo" onUploaded={() => void load()} />
        </section>
      )}
      <section className="card" aria-labelledby="qr-h">
        <h2 id="qr-h" style={{ fontSize: "var(--step-1)" }}>Check-in QR code</h2>
        <p>Show this to camp staff. It only works with a signed-in staff device.</p>
        {qr ? <div className="qr-box" role="img" aria-label="Check-in QR code" dangerouslySetInnerHTML={{ __html: qr }} /> : <button className="btn btn-secondary btn-sm" onClick={showQr}>Show QR code</button>}
      </section>
      <section className="card" aria-labelledby="consent-h">
        <h2 id="consent-h" style={{ fontSize: "var(--step-1)" }}>Your consent choices</h2>
        <ul className="stack" style={{ listStyle: "none", padding: 0, "--stack": "8px" } as React.CSSProperties}>
          {s.photoConsent && <li className="cluster">Identity photo <button className="btn btn-ghost btn-sm" onClick={() => withdraw("photo", "photo")}>Withdraw</button></li>}
          {s.followupConsent && <li className="cluster">Follow-up contact <button className="btn btn-ghost btn-sm" onClick={() => withdraw("followup_contact", "follow-up contact")}>Withdraw</button></li>}
          {s.whatsappConsent && <li className="cluster">WhatsApp report <button className="btn btn-ghost btn-sm" onClick={() => withdraw("whatsapp_report", "WhatsApp")}>Withdraw</button></li>}
          <li className="cluster">Programme participation <button className="btn btn-ghost btn-sm" onClick={() => withdraw("registration", "registration")}>Withdraw from programme</button></li>
        </ul>
      </section>
    </div>
  );
}

export function ResumeExchange() {
  const [msg, setMsg] = useState("Opening your registration…");
  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    history.replaceState(null, "", window.location.pathname); // drop the token from the address bar/history
    if (!token) {
      setMsg("This link is incomplete. Please use the full resume link.");
      return;
    }
    postJson("/api/intake/session", { token })
      .then(() => window.location.replace("/register/status"))
      .catch((e: ApiError) => setMsg(e.message));
  }, []);
  return <p role="status" className="lede">{msg}</p>;
}
