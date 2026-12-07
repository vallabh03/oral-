import type { Metadata } from "next";
import Link from "next/link";
import { PhotosPage as Photos } from "@/components/client/PhotosIntro";
import { config } from "@/lib/server/config";
import { participantLanguages } from "@/lib/server/languages";

export const metadata: Metadata = { title: "Your mouth photos", robots: { index: false, follow: false } };

export default function PhotosPage() {
  return (
    <section className="section">
      <div className="container" style={{ maxWidth: 900 }}>
        {config().VIRTUAL_SCREENING_ENABLED ? (
          <Photos {...participantLanguages()} />
        ) : (
          <>
            <span className="eyebrow">Virtual screening</span>
            <h1>Your mouth photos</h1>
            <p className="callout">Photo-based virtual screening is not open yet. <Link href="/contact">Contact us</Link> for help.</p>
          </>
        )}
      </div>
    </section>
  );
}
