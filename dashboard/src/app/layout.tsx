import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "stellar-notify — Stellar Event Notifications",
  description: "Open-source webhook & notification engine for Stellar blockchain events",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
