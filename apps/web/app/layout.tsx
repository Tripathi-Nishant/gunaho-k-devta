import type { Metadata } from "next";
import {
  Playfair_Display,
  DM_Sans,
  Great_Vibes,
  Fraunces,
  Inter,
  JetBrains_Mono,
} from "next/font/google";
import "./globals.css";
import { MotionProvider } from "@/lib/motion";
import { GlobalEffects } from "@/components/ui/GlobalEffects";
import { AppNavbar } from "@/components/ui/AppNavbar";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
  style: ["normal", "italic"],
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  display: "swap",
});

const greatVibes = Great_Vibes({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-great-vibes",
  display: "swap",
});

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
    "Prove it's fair. Never see who got whom. Cryptographic Secret Santa for friends in different cities with off-limits pairs, private wishlists, and leak-free dropout handling.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${dmSans.variable} ${greatVibes.variable} ${fraunces.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body className="font-body antialiased selection:bg-xmas-red/40 selection:text-cream">
        <GlobalEffects />
        <MotionProvider>
          <AppNavbar />
          <div className="relative z-20">{children}</div>
        </MotionProvider>
      </body>
    </html>
  );
}
