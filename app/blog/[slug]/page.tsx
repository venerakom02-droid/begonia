import type { Metadata } from "next";
import Link from "next/link";
import { articles, getArticle } from "@/lib/blog";
import { products } from "@/lib/data";

/* ── Canonical URL ── */
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://begonia-weld.vercel.app";

/* ── Static params ── */
export function generateStaticParams() {
  return articles.map((a) => ({ slug: a.slug }));
}

/* ── Metadata + JSON-LD Article ── */
export async function generateMetadata(
  props: { params: Promise<{ slug: string }> },
): Promise<Metadata> {
  const { slug } = await props.params;
  const article = getArticle(slug);
  if (!article) {
    return {
      title: "Статья не найдена",
      robots: { index: false, follow: false },
    };
  }
  const url = `/blog/${article.slug}`;
  return {
    title: article.title,
    description: article.excerpt,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: article.title,
      description: article.excerpt,
      siteName: "БегоНия Venus",
      publishedTime: article.isoDate,
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: article.excerpt,
    },
  };
}

/* ── Page ── */
export default async function ArticlePage(
  props: { params: Promise<{ slug: string }> },
) {
  const { slug } = await props.params;
  const article = getArticle(slug);

  if (!article) {
    return (
      <section className="min-h-screen bg-night flex items-center justify-center pt-24">
        <div className="text-center">
          <span className="text-6xl block mb-4">📄</span>
          <h1
            className="text-3xl text-cream mb-4"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Статья не найдена
          </h1>
          <Link href="/blog" className="btn-primary">
            Вернуться в блог
          </Link>
        </div>
      </section>
    );
  }

  const related = products.filter((p) => article.relatedSorts.includes(p.slug));

  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    description: article.excerpt,
    datePublished: article.isoDate,
    dateModified: article.isoDate,
    inLanguage: "ru-RU",
    articleSection: article.category,
    author: {
      "@type": "Organization",
      name: "БегоНия Venus",
      url: SITE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: "БегоНия Venus",
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/collection-1.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE_URL}/blog/${article.slug}`,
    },
  };

  return (
    <article className="pt-20 pb-20">
      {/* JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      {/* Breadcrumbs */}
      <nav className="max-w-3xl mx-auto px-6 pt-6">
        <ol className="flex items-center flex-wrap gap-1.5 text-[11px] text-cream/40">
          <li>
            <Link href="/" className="hover:text-gold transition-colors">
              Главная
            </Link>
          </li>
          <li className="text-cream/20">/</li>
          <li>
            <Link href="/blog" className="hover:text-gold transition-colors">
              Блог
            </Link>
          </li>
          <li className="text-cream/20">/</li>
          <li className="text-cream/70 truncate max-w-[180px] sm:max-w-none">
            {article.title}
          </li>
        </ol>
      </nav>

      {/* Hero */}
      <header className="max-w-3xl mx-auto px-6 pt-10 pb-10">
        <p
          className="text-gold uppercase tracking-[3px] mb-4"
          style={{ fontSize: "11px" }}
        >
          {article.category}
        </p>
        <h1
          className="text-cream text-3xl sm:text-4xl mb-4 leading-tight"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {article.title}
        </h1>
        <div className="flex items-center gap-4 text-cream/40 text-xs">
          <span>{article.date}</span>
          <span className="w-1 h-1 rounded-full bg-cream/30" />
          <span>{article.readTime} мин чтения</span>
        </div>
        <div className="gold-line mt-8" />
      </header>

      {/* Cover gradient */}
      <div
        className={`max-w-3xl mx-auto px-6`}
        aria-hidden
      >
        <div className={`aspect-[16/7] bg-gradient-to-br ${article.gradient} rounded-sm mb-10`} />
      </div>

      {/* Body */}
      <div className="max-w-3xl mx-auto px-6">
        <div className="space-y-5 text-cream/75 leading-[1.85]">
          {article.content.map((para, i) => {
            if (para.startsWith("## ")) {
              return (
                <h2
                  key={i}
                  className="text-cream text-xl sm:text-2xl mt-10 mb-2"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {para.replace(/^## /, "")}
                </h2>
              );
            }
            return (
              <p key={i} className="text-[15px]">
                {para}
              </p>
            );
          })}
        </div>

        {/* Related sorts — Call to action */}
        {related.length > 0 && (
          <section className="mt-16">
            <div className="gold-line mb-10" />
            <h2
              className="text-cream text-2xl mb-2"
              style={{ fontFamily: "var(--font-display)" }}
            >
              Сорта по теме
            </h2>
            <p className="text-cream/45 text-sm mb-8">
              Эти сорта из нашего каталога подходят под описанные условия — можно сразу заказать.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {related.map((p) => (
                <Link
                  key={p.slug}
                  href={`/catalog/${p.slug}`}
                  className="group flex items-center gap-4 border border-gold/15 bg-forest/30 p-4 hover:border-gold/40 transition-colors"
                >
                  <div className="w-16 h-16 shrink-0 product-photo-bg overflow-hidden rounded-sm flex items-center justify-center">
                    {p.images[0] ? (
                      <img
                        src={p.images[0]}
                        alt={p.nameRu}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-2xl opacity-40">{"\u{1F33F}"}</span>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p
                      className="text-cream text-sm group-hover:text-gold transition-colors truncate"
                      style={{ fontFamily: "var(--font-display)" }}
                    >
                      {p.nameRu}
                    </p>
                    <p className="text-cream/35 text-[11px] italic truncate">
                      {p.nameLatin}
                    </p>
                    <p className="text-gold text-xs mt-1">
                      {p.price}&nbsp;&#8381;
                    </p>
                  </div>
                  <span className="text-gold/60 group-hover:text-gold text-sm">
                    &rarr;
                  </span>
                </Link>
              ))}
            </div>
            <div className="mt-8 text-center">
              <Link
                href="/catalog"
                className="text-gold text-xs uppercase tracking-[2px] hover:text-gold-light transition-colors"
              >
                Весь каталог &rarr;
              </Link>
            </div>
          </section>
        )}

        {/* Back to blog */}
        <div className="mt-16 text-center">
          <Link
            href="/blog"
            className="text-cream/50 text-xs uppercase tracking-[2px] hover:text-gold transition-colors"
          >
            &larr; Все статьи блога
          </Link>
        </div>
      </div>
    </article>
  );
}
