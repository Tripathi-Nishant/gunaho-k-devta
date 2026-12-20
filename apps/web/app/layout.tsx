import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { MotionProvider } from "@/lib/motion";
import { WaxLoader } from "@/components/ui/WaxLoader";
import { SnowCanvas } from "@/components/ui/SnowCanvas";
import { FestiveHeader } from "@/components/ui/FestiveHeader";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Secret Santa, Sorted — Verifiable Gift Exchange",
  description:
    "Prove it's fair. Never see who got whom. Cryptographic Secret Santa for friends in different cities with off-limits pairs, private wishlists, and leak-free dropout handling.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-black font-sans text-parchment antialiased selection:bg-white/20 selection:text-white">
        <WaxLoader />
        <SnowCanvas />
        <FestiveHeader />
        <MotionProvider>
          <AppNavbar />
          <div className="relative z-20">{children}</div>
        </MotionProvider>
      </body>
    </html>
  );
}
