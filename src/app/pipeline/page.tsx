import { SectionTitle } from "@/components/ui";
import { KanbanBoard } from "@/components/pipeline/KanbanBoard";

export const dynamic = "force-dynamic";

export default function PipelinePage() {
  return (
    <div>
      <SectionTitle
        kicker="FEAT-02 · PERSONAL TRACKING PIPELINE"
        title="My Pipeline"
        sub="Drag cards between stages — every transition feeds the alert engine and the readiness copilot. Countdowns re-arm automatically."
      />
      <KanbanBoard />
    </div>
  );
}
