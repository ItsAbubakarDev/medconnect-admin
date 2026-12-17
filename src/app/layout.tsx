import type { Metadata } from "next";
import { Inter } from "next/font/google";

import { AuthProvider } from "@/lib/auth";

import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "hamaradoctor Admin", template: "%s · hamaradoctor Admin" },
  description: "hamaradoctor's internal admin site.",
  // Never indexed (also sent as the X-Robots-Tag header, see next.config.ts).
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} h-full antialiased`}>
      {/* Browser extensions add attributes to <body> before React loads; only those mismatches are ignored. */}
      <body className="flex min-h-full flex-col bg-white font-sans" suppressHydrationWarning>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
