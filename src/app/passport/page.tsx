import { SectionTitle } from "@/components/ui";
import { PassportView } from "@/components/passport/PassportView";

export const dynamic = "force-dynamic";

export default function PassportPage() {
  return (
    <div>
      <SectionTitle
        kicker="FEAT-09 · BUILDER PASSPORT"
        title="Builder Passport"
        sub="Your portable, verifiable hackathon identity — every result minted as a signed credential you can share anywhere."
      />
      <PassportView />
    </div>
  );
}
