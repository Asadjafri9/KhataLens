import type { Metadata } from "next";
import "@/index.css";
import "@/App.css";
import { AppProviders } from "@/app-providers";

export const metadata: Metadata = {
  title: "KhataLens — Digital Ledger",
  description: "A modern, secure digital ledger for small businesses.",
  icons: {
    icon: [{ url: "/icon.svg?v=2", type: "image/svg+xml" }],
    shortcut: "/icon.svg?v=2",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
