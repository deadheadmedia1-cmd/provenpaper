import type { Metadata } from "next";
import ComingSoonPage from "@/components/ComingSoonPage";
import LandingPage from "@/components/LandingPage";
import {
  breadcrumbJsonLd,
  faqJsonLd,
  localBusinessJsonLd,
  serializeJsonLd,
} from "@/lib/seo/jsonld";

const showFullSite = process.env.NEXT_PUBLIC_SHOW_FULL_SITE === "true";

export function generateMetadata(): Metadata {
  if (showFullSite) return {};
  return {
    title: "Provenpaper | Launching soon in Orlando, FL",
    description:
      "A more personal notary experience is on its way. We’re putting the finishing touches on ProvenPaper for important signatures in Orlando and Central Florida.",
  };
}

export default function Page() {
  if (showFullSite) {
    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(localBusinessJsonLd()),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(breadcrumbJsonLd()),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(faqJsonLd()),
          }}
        />
        <LandingPage />
      </>
    );
  }
  return <ComingSoonPage />;
}
