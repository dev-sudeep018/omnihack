import { Suspense } from "react";
import { FeedExplorer } from "@/components/feed/FeedExplorer";
import { SectionTitle } from "@/components/ui";

export const dynamic = "force-dynamic";

export default function FeedPage() {
  return (
    <div>
      <SectionTitle
        kicker="FEAT-02 · MASTER COMMAND DASHBOARD"
        title="Universal Feed"
        sub="The deduplicated, USD-normalized, trust-scored index of every live hackathon — filtered by what actually matters to you."
      />
      <Suspense fallback={<div className="grid gap-4">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-40" />)}</div>}>
        <FeedExplorer />
      </Suspense>
    </div>
  );
}
