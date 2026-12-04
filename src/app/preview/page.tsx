import LandingPage from "@/components/LandingPage";
import {
  breadcrumbJsonLd,
  faqJsonLd,
  localBusinessJsonLd,
  serializeJsonLd,
} from "@/lib/seo/jsonld";

export default function PreviewPage() {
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
