import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata, Viewport } from "next";
import { Sora } from "next/font/google";
import Providers from "@/components/Providers";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const sora = Sora({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "Evento · Find events, book tickets, host your own", template: "%s · Evento" },
  description: "Concerts, meetups, workshops and walks. Book in seconds, get a QR ticket, or host your own event and sell tickets with Stripe.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f6ff" },
    { media: "(prefers-color-scheme: dark)", color: "#060b1e" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <ClerkProvider>
      <html lang="en" className={sora.variable} suppressHydrationWarning>
        <body className="min-h-dvh">
          <Providers>
            {children}
            <Toaster position="bottom-center" richColors />
          </Providers>
        </body>
      </html>
    </ClerkProvider>
  );
}
