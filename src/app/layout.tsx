import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Evento",
  description: "Find events, book tickets, host your own",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
