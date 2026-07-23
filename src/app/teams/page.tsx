import { SectionTitle } from "@/components/ui";
import { Matchmaker } from "@/components/teams/Matchmaker";

export const dynamic = "force-dynamic";

export default function TeamsPage() {
  return (
    <div>
      <SectionTitle
        kicker="FEAT-04 · AI TEAM MATCHMAKER"
        title="Skill-Gap Matchmaker"
        sub="Complementarity-first matching: candidates are ranked by how completely they close your team's gap vector — plus timezone overlap and shipping reliability."
      />
      <Matchmaker />
    </div>
  );
}
