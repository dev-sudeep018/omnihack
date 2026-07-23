import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Shell } from "@/components/shell/Shell";

export const metadata: Metadata = {
  title: "OmniHack Protocol — Global Hackathon Intelligence",
  description:
    "Autonomous aggregation of every hackathon on the internet: real-time feed, dedup-canonical index, team matchmaking, readiness copilot, WhatsApp alerts, and verifiable builder credentials.",
};

export const viewport: Viewport = {
  themeColor: "#05060a",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
