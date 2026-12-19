import type { Metadata } from "next";
import { Fraunces, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { MotionProvider } from "@/lib/motion";
import { WaxLoader } from "@/components/ui/WaxLoader";
import { SnowCanvas } from "@/components/ui/SnowCanvas";
import { FestiveHeader } from "@/components/ui/FestiveHeader";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
  style: ["normal", "italic"],
});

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
  title: "Secret Santa, Sorted — Operation North Pole",
  description:
    "Prove it's fair. Never see who got whom. Cryptographic Secret Santa with blinded tags, signed confirmations, and leak-free dropout handling.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-sans antialiased selection:bg-crimson/40 selection:text-parchment">
        <WaxLoader />
        <SnowCanvas />
        <FestiveHeader />
        <div className="film-grain" aria-hidden="true" />
        <MotionProvider>
          <div className="relative z-20">{children}</div>
        </MotionProvider>
      </body>
    </html>
  );
}
