import { SectionTitle } from "@/components/ui";
import { PhoneSimulator } from "@/components/whatsapp/PhoneSimulator";

export const dynamic = "force-dynamic";

export default function WhatsAppPage() {
  return (
    <div>
      <SectionTitle
        kicker="FEAT-03 · WHATSAPP INTEGRATION"
        title="WhatsApp Command Channel"
        sub="The full bot grammar running against the live engine — try SEARCH, TRACK, DEADLINES, TEAM or free-text. Replies use interactive quick-reply and list payloads."
      />
      <PhoneSimulator />
    </div>
  );
}
