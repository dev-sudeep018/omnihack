import { SectionTitle } from "@/components/ui";
import { OrganizerDashboard } from "@/components/organizer/OrganizerDashboard";

export const dynamic = "force-dynamic";

export default function OrganizerPage() {
  return (
    <div>
      <SectionTitle
        kicker="FEAT-11 + FEAT-14 · ORGANIZER COMMAND SUITE & OPEN API"
        title="Organizer Command Suite"
        sub="Sponsor-grade ROI analytics across every organizer on the network — plus the open API surface powering third-party integrations."
      />
      <OrganizerDashboard />
    </div>
  );
}
