import type { Metadata } from "next";
import { ParticipantStatusView } from "@/components/client/ParticipantJourney";
import { ParticipantLang } from "@/components/client/PhotosIntro";
import { participantLanguages } from "@/lib/server/languages";

export const metadata: Metadata = { title: "Your screening status", robots: { index: false, follow: false } };

export default function StatusPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 820 }}>
        <h1>Your screening status</h1>
        {/* The questionnaire here follows the language chosen at registration on this device. */}
        <ParticipantLang {...participantLanguages()}>
          <ParticipantStatusView />
        </ParticipantLang>
      </div>
    </section>
  );
}
