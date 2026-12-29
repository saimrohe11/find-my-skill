import type { Metadata } from "next";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://findmyskill-in.web.app").replace(/\/$/, "");
export const SITE_NAME = "Find My Skills";

export interface PageMetaInput {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
  ogImage?: string;
  noIndex?: boolean;
}

export function buildPageMetadata(input: PageMetaInput): Metadata {
  const canonicalUrl = input.path === "/" ? SITE_URL : `${SITE_URL}${input.path}`;
  const image = input.ogImage || "/images/hero-tech-campus.webp";

  return {
    title: input.title,
    description: input.description,
    keywords: input.keywords,
    alternates: {
      canonical: canonicalUrl,
    },
    robots: input.noIndex
      ? { index: false, follow: false, nocache: true }
      : {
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
      title: input.title,
      description: input.description,
      url: canonicalUrl,
      siteName: SITE_NAME,
      locale: "en_IN",
      type: "website",
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: input.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: input.title,
      description: input.description,
      images: [image],
    },
  };
}

export function buildToolJsonLd(params: {
  name: string;
  description: string;
  path: string;
  breadcrumbName: string;
  faqs?: Array<{ q: string; a: string }>;
}) {
  const url = `${SITE_URL}${params.path}`;
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Free Tools", item: `${SITE_URL}/tools` },
          { "@type": "ListItem", position: 3, name: params.breadcrumbName, item: url },
        ],
      },
      {
        "@type": "SoftwareApplication",
        name: `${params.name} | Find My Skill`,
        description: params.description,
        url,
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web",
        inLanguage: "en-IN",
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "INR",
        },
      },
      ...(params.faqs && params.faqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              mainEntity: params.faqs.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            },
          ]
        : []),
    ],
  };
}
