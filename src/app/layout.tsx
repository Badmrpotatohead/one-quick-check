import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Instrument_Serif } from "next/font/google";
import "./globals.css";

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Build-a-Thon Submission | Verification Required",
  description:
    "Please complete one quick human verification check before viewing this 12 Days of Workflows Build-a-Thon submission.",
  metadataBase: new URL("https://one-quick-check.vercel.app"),
  openGraph: {
    title: "One Quick Check",
    description:
      "Human verification required. Please complete one quick check to view this Build-a-Thon submission.",
    url: "/",
    siteName: "One Quick Check",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "One Quick Check",
    description:
      "Human verification required. Please complete one quick check to view this Build-a-Thon submission.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${ibmPlexSans.variable} ${ibmPlexMono.variable} ${instrumentSerif.variable}`}
    >
      <body className="font-sans antialiased selection:bg-[#38BDF8]/30 selection:text-inherit">
        {children}
      </body>
    </html>
  );
}
