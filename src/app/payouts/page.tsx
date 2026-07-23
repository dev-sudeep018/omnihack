import { SectionTitle } from "@/components/ui";
import { PayoutTracker } from "@/components/payouts/PayoutTracker";

export const dynamic = "force-dynamic";

export default function PayoutsPage() {
  return (
    <div>
      <SectionTitle
        kicker="FEAT-10 · PRIZE PAYOUT TRACKER"
        title="Prize Payouts"
        sub="Every prize you've won, tracked against the organizer's payout SLA — with on-chain settlement proofs when available."
      />
      <PayoutTracker />
    </div>
  );
}
