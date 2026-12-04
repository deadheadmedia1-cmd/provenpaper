import { faqItems } from "@/lib/content/faq";
import { siteConfig, serviceNames, serviceStartingPrices } from "@/lib/site-config";
import { verifiedLocality, verifiedTelephone } from "@/lib/seo/verified";

export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function localBusinessJsonLd() {
  const telephone = verifiedTelephone();
  const origin = siteConfig.origin.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": ["LegalService", "LocalBusiness"],
    "@id": `${origin}/#business`,
    name: siteConfig.name,
    url: origin,
    image: `${origin}/social-card.png`,
    ...(telephone ? { telephone } : {}),
    address: {
      "@type": "PostalAddress",
      ...verifiedLocality,
    },
    areaServed: [
      ...siteConfig.areas,
      ...siteConfig.surroundingCommunities,
    ].map((name) => ({
      "@type": "City",
      name,
    })),
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "18:00",
        closes: "21:00",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Saturday", "Sunday"],
        opens: "09:00",
        closes: "17:00",
      },
    ],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: "Notary services",
      itemListElement: (Object.keys(serviceNames) as Array<keyof typeof serviceNames>).map(
        (code) => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: serviceNames[code],
            areaServed: verifiedLocality.addressLocality,
          },
          priceCurrency: "USD",
          price: (serviceStartingPrices[code].fromCents / 100).toFixed(2),
        }),
      ),
    },
  };
}

export function breadcrumbJsonLd() {
  const origin = siteConfig.origin.replace(/\/$/, "");
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: origin,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Orlando mobile notary",
        item: `${origin}/#services`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "Service area",
        item: `${origin}/#service-area`,
      },
    ],
  };
}

export function faqJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqItems.map(([question, answer]) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: {
        "@type": "Answer",
        text: answer,
      },
    })),
  };
}
