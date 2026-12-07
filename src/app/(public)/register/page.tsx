import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { RegistrationJourney } from "@/components/client/ParticipantJourney";
import { EmptyState } from "@/components/SiteChrome";
import { listCamps } from "@/lib/server/services/admin";
import { config, patientMessagingAvailable } from "@/lib/server/config";
import { participantLanguages } from "@/lib/server/languages";

export const metadata = pageMetadata("register");

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ mode?: string; preview?: string }> }) {
  const sp = await searchParams;
  const virtual = sp.mode === "virtual";
  // Reviewers see every draft translation (clearly marked); participants only the approved ones.
  const preview = sp.preview === "translations";
  const { approved, drafts } = participantLanguages(preview);
  const open = config().INTAKE_ENABLED;
  const camps = open ? (await listCamps({ publicOnly: true }).catch(() => [])).filter((c) => c.status !== "cancelled").map((c) => ({ id: c.id, name: c.name, working_area: c.working_area })) : [];
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        {open ? (
          // Heading, introduction and form all follow the language the participant picks.
          <RegistrationJourney
            camps={camps} screeningMode={virtual ? "virtual" : "in_person"} virtualPhotos={config().VIRTUAL_SCREENING_ENABLED}
            approved={approved} drafts={drafts} preview={preview}
            intro={{ phoneResults: virtual && config().VIRTUAL_SCREENING_ENABLED && !patientMessagingAvailable() }}
          />
        ) : (
          <>
            <span className="eyebrow">{virtual ? "Virtual screening" : "DRIVE SAFE"}</span>
            <h1>{virtual ? "Register for virtual oral health screening" : "Register for free oral health screening"}</h1>
            <EmptyState title="Registration opens soon" icon="inbox">
              <p>Participant registration will open once programme approvals are complete. <Link href="/contact">Contact us</Link> to be notified.</p>
            </EmptyState>
          </>
        )}
      </div>
    </section>
  );
}
