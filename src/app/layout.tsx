import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./globals-portal.css";
import { siteConfig } from "@/lib/site-config";
export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.origin),
  title: "Provenpaper | Mobile & Online Notary in Orlando, FL",
  description:
    "Mobile notary, loan signing, hospital and senior facility visits, and remote online notarization in Orlando and Central Florida. Clear fees. Thoughtful service.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "Provenpaper — Make it official. Keep life moving.",
    description:
      "Your location. Your schedule. A more personal notary experience in Orlando and Central Florida.",
    type: "website",
    locale: "en_US",
    siteName: "Provenpaper",
    images: [
      {
        url: "/social-card.png",
        width: 1200,
        height: 630,
        alt: "Provenpaper — Mobile & online notary, Orlando, Florida",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Provenpaper | Orlando Mobile & Online Notary",
    description: "Make it official. Keep life moving.",
  },
  robots: {
    index: process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true",
    follow: process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true",
    googleBot: {
      index: process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true",
      follow: process.env.NEXT_PUBLIC_ALLOW_INDEXING === "true",
      noimageindex: process.env.NEXT_PUBLIC_ALLOW_INDEXING !== "true",
    },
  },
  icons: { icon: "/icon.svg" },
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#102832",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
