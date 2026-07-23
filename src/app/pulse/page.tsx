import { SectionTitle } from "@/components/ui";
import { PulseFeed } from "@/components/pulse/PulseFeed";

export const dynamic = "force-dynamic";

export default function PulsePage() {
  return (
    <div>
      <SectionTitle
        kicker="FEAT-01 + FEAT-13 · INGESTION & LIVE EVENT PULSE"
        title="Live Pulse"
        sub="Run an ingestion cycle and watch the dedup engine merge cross-platform duplicates in real time — every field-level change is revisioned below."
      />
      <PulseFeed />
    </div>
  );
}
