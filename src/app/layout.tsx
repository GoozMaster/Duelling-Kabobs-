import type { Metadata } from "next";
import { Fredoka, Geist, Geist_Mono, Luckiest_Guy } from "next/font/google";

import { GoogleAnalytics } from "@next/third-parties/google";

import { AnalyticsTracker } from "@/components/analytics/analytics-tracker";
import { ClickSpark } from "@/components/click-spark";
import { CuisineSound } from "@/components/cuisine-sound";
import { Toaster } from "@/components/ui/sonner";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Springfield Kitchen's two faces. The design system loads them from Google
// Fonts with a <link>; next/font self-hosts the same files, which drops the
// third-party request and the layout shift that comes with it.
const luckiestGuy = Luckiest_Guy({
  variable: "--font-luckiest-guy",
  subsets: ["latin"],
  weight: "400",
  display: "swap",
});

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
  display: "swap",
});

// Absolute base for canonical/OG URLs. Vercel injects the production host on
// deploys; set NEXT_PUBLIC_SITE_URL once a custom domain is attached.
const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  // Pages set just their own name; the template adds the site's.
  title: {
    default: "Down With Hunger",
    template: "%s — Down With Hunger",
  },
  description:
    "Tell it what is in your pantry, your fridge and your freezer. It tells you what you can cook right now.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${luckiestGuy.variable} ${fredoka.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        {/* Renders nothing. It listens for clicks on any cuisine link, from
            any page, so the filter chips and the globe can stay server-rendered
            links with no JavaScript of their own. */}
        <CuisineSound />
        {/* sonner ships its own Toaster but nothing rendered it, so every
            toast() in the app was a no-op until this landed. */}
        <Toaster />
        {/* One click-through layer over the viewport for the click sparks. */}
        <ClickSpark />
        <AnalyticsTracker />
      </body>
      {/* Google Analytics loads only when a measurement ID is set. */}
      {process.env.NEXT_PUBLIC_GA_ID ? <GoogleAnalytics gaId={process.env.NEXT_PUBLIC_GA_ID} /> : null}
    </html>
  );
}
