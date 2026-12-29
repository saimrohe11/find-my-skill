import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono, Noto_Sans_Devanagari } from "next/font/google";
import "./globals.css";
import { AccessGateProvider } from "@/context/AccessGateContext";
import { AuthProvider } from "@/context/AuthContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FloatingAskFms } from "@/components/FloatingAskFms";
import { ScrollCounselingPopup } from "@/components/ScrollCounselingPopup";
import { SiteClickTracker } from "@/components/SiteClickTracker";
import { GlobalScrollProgress } from "@/components/motion/ScrollPrimitives";
import { ToastProvider } from "@/components/ToastProvider";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jetbrains",
  display: "swap",
});

const notoDevanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "600", "700"],
  variable: "--font-devanagari",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://findmyskill-in.web.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Find My Skills",
  authors: [{ name: "Find My Skills", url: siteUrl }],
  creator: "Find My Skills",
  publisher: "Find My Skills",
  category: "Education & Career Intelligence",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
  title: {
    default: "Find My Skill (Find My Skills) — Free Career & Skill DNA Platform India",
    template: "%s | Find My Skill",
  },
  description:
    "Find My Skill (Find My Skills) is India's 100% free Skill Intelligence & Career Discovery platform. Map your 6-axis Skill DNA, upload your resume for instant Spider Graph ATS X-Ray, explore 34+ high-pay tracks, and download your 5-page roadmap.",
  keywords: [
    "Find My Skill",
    "Find My Skills",
    "findmyskill",
    "find my career",
    "skill assessment test India",
    "free career guidance India",
    "career options after 12th BCom BA BCA BSc IT BTech",
    "resume spider graph ATS checker free",
    "IT jobs without heavy coding India",
    "AI replacement risk calculator India",
    "India fresher salary roadmap 2026 2027",
  ],
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-snippet": -1,
      "max-image-preview": "large",
      "max-video-preview": -1,
    },
  },
  openGraph: {
    title: "Find My Skill (Find My Skills) — Map Your Skill DNA & 34+ Indian Career Tracks",
    description:
      "100% free Resume-to-Spider Graph X-Ray, 3-minute Skill DNA scan, live Indian LPA bands, interactive Node Skill Trees, and 15 practical career tools.",
    url: siteUrl,
    siteName: "Find My Skills",
    locale: "en_IN",
    type: "website",
    images: [
      {
        url: "/images/hero-tech-campus.webp",
        width: 1200,
        height: 630,
        alt: "Find My Skill India Skill & Career Intelligence",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Find My Skill — Indian Skill Intelligence & Career Roadmap Platform",
    description: "Free Skill IQ Scan, Resume Spider Graph, Interactive Skill Trees & Live Sandboxes for India.",
    images: ["/images/hero-tech-campus.webp"],
  },
};

export const viewport: Viewport = {
  themeColor: "#FAF8F4",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-IN"
      className={`${plusJakarta.variable} ${jetbrainsMono.variable} ${notoDevanagari.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#FAF8F4] text-[#0F172A] selection:bg-[#1446C8] selection:text-white">
        <ToastProvider>
          <AccessGateProvider>
            <AuthProvider>
              <SiteClickTracker />
              <GlobalScrollProgress />
              <Navbar />
              <main className="flex-1 pb-24 md:pb-0">{children}</main>
              <Footer />
              <FloatingAskFms />
              <ScrollCounselingPopup />
            </AuthProvider>
          </AccessGateProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
