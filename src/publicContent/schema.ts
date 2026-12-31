import { features, heads } from "./entry";
import { host, pathFor, type Film, type Guide } from "./guides";
import { steps } from "./media";

const site = host + "/";
const author = {
  "@type": "Person",
  "@id": site + "sobre#eduardo",
  name: "Eduardo “LesteOFF” Souza",
  url: site + "sobre",
};
const organization = {
  "@type": "Organization",
  "@id": site + "#organizacao",
  name: "DiceNode",
  url: site,
  logo: { "@type": "ImageObject", url: site + "icon-512.png", width: 512, height: 512 },
  email: "dicenode.app@gmail.com",
  founder: author,
};
const publisher = { "@id": organization["@id"] };
const FILM_LENGTHS: Record<string, string> = {
  nevoa: "PT16S",
  criar: "PT12S",
  ficha: "PT11S",
  som: "PT10S",
  forja: "PT9S",
};

export interface Crumb {
  name: string;
  path: string;
}

const trailOf = (trail: Crumb[]) => ({
  "@type": "BreadcrumbList",
  itemListElement: trail.map(({ name, path }, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name,
    item: host + path,
  })),
});

const graph = (...items: object[]) => ({
  "@context": "https://schema.org",
  "@graph": [organization, ...items],
});

const videoOf = ([name, , , label]: Film, published: string) => ({
  "@type": "VideoObject",
  name: label,
  description: label,
  thumbnailUrl: `${site}midia/capa-${name}.webp`,
  contentUrl: `${site}midia/${name}.mp4`,
  uploadDate: published + "T12:00:00-03:00",
  duration: FILM_LENGTHS[name],
});

export function guideSchema(guide: Guide, trail: Crumb[]) {
  const address = host + pathFor(guide);
  const films = [guide.hero.film, ...guide.steps.map((step) => step.film)].filter(
    (film) => film !== undefined,
  );
  return graph(
    {
      "@type": "Article",
      "@id": address + "#artigo",
      headline: guide.title,
      description: guide.description,
      inLanguage: "pt-BR",
      mainEntityOfPage: address,
      datePublished: guide.published,
      dateModified: guide.updated,
      author,
      publisher,
      image: [
        {
          "@type": "ImageObject",
          url: `${site}social/${guide.slug}.jpg`,
          width: 1200,
          height: 630,
        },
        ...guide.steps.flatMap(({ photo, caption }) => {
          const size = photo && steps[photo]?.wide.size;
          return size
            ? [
                {
                  "@type": "ImageObject",
                  url: `${site}midia/passos/${photo}.webp`,
                  width: size[0],
                  height: size[1],
                  caption,
                },
              ]
            : [];
        }),
      ],
      video: films.map((film) => videoOf(film, guide.updated)),
    },
    trailOf(trail),
  );
}

export function pageSchema(
  type: "CollectionPage" | "AboutPage",
  path: string,
  { seoTitle, description }: { seoTitle: string; description: string },
  trail: Crumb[],
) {
  return graph(
    ...(type === "AboutPage" ? [author] : []),
    {
      "@type": type,
      name: seoTitle,
      description,
      url: host + path,
      inLanguage: "pt-BR",
      publisher,
    },
    trailOf(trail),
  );
}

const { seoTitle, description } = heads[""];
export const homeSchema = graph(
  { "@type": "WebSite", "@id": site + "#site", name: "DiceNode", url: site, inLanguage: "pt-BR" },
  {
    "@type": "WebPage",
    url: site,
    name: seoTitle,
    description,
    inLanguage: "pt-BR",
    isPartOf: { "@id": site + "#site" },
    mainEntity: { "@id": site + "#app" },
  },
  {
    "@type": "WebApplication",
    "@id": site + "#app",
    name: "DiceNode",
    url: site,
    description,
    inLanguage: "pt-BR",
    applicationCategory: "GameApplication",
    operatingSystem: "Web",
    offers: { "@type": "Offer", price: "0", priceCurrency: "BRL" },
    publisher,
    featureList: features,
  },
);
