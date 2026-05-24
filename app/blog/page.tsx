import type { Metadata } from "next";
import Link from "next/link";
import { articles, CATEGORIES } from "@/lib/blog";

export const metadata: Metadata = {
  title: "Блог: всё об уходе за декоративнолиственными бегониями",
  description:
    "Статьи об уходе, размножении, обзоры сортов и решение проблем. Полезные материалы для коллекционеров бегоний.",
  alternates: { canonical: "/blog" },
};

export default function BlogPage() {
  return (
    <div className="pt-28 pb-20">
      {/* ── Header ── */}
      <section className="mx-auto max-w-5xl px-6 text-center mb-12">
        <p
          className="text-gold uppercase tracking-[3px] mb-4"
          style={{ fontSize: "11px" }}
        >
          Знания
        </p>
        <h1
          className="text-cream text-4xl sm:text-5xl mb-4"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Блог
        </h1>
        <p className="text-cream/50 max-w-xl mx-auto text-sm leading-relaxed">
          Всё об уходе за декоративнолиственными бегониями — статьи, руководства
          и обзоры от коллекционера с 7-летним опытом.
        </p>
        <div className="gold-line mt-10" />
      </section>

      {/* ── Category pills ── */}
      <section className="mx-auto max-w-5xl px-6 mb-12">
        <div className="flex flex-wrap justify-center gap-3">
          {CATEGORIES.map((cat, i) => (
            <button
              key={cat}
              className={`px-4 py-2 text-xs uppercase tracking-[1.5px] border rounded-sm transition-all duration-300 ${
                i === 0
                  ? "bg-gold text-night border-gold"
                  : "bg-transparent text-cream/50 border-gold/20 hover:text-gold hover:border-gold"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* ── Blog grid ── */}
      <section className="mx-auto max-w-5xl px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {articles.map((post) => (
            <article
              key={post.slug}
              className="group border border-gold/10 bg-forest/30 rounded-sm overflow-hidden hover:border-gold/25 transition-all duration-300"
            >
              {/* Image placeholder */}
              <div
                className={`aspect-[16/9] bg-gradient-to-br ${post.gradient} relative`}
              >
                <span className="absolute bottom-3 left-3 text-[9px] uppercase tracking-[1.5px] bg-night/70 text-gold px-2 py-1 rounded-sm backdrop-blur-sm">
                  {post.category}
                </span>
                <span className="absolute bottom-3 right-3 text-[9px] uppercase tracking-[1.5px] bg-night/70 text-cream/70 px-2 py-1 rounded-sm backdrop-blur-sm">
                  {post.readTime} мин
                </span>
              </div>
              {/* Content */}
              <div className="p-6">
                <p className="text-cream/30 text-xs mb-3">{post.date}</p>
                <h2
                  className="text-cream text-xl mb-3 group-hover:text-gold transition-colors duration-300"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {post.title}
                </h2>
                <p className="text-cream/45 text-sm leading-relaxed mb-4">
                  {post.excerpt}
                </p>
                <Link
                  href={`/blog/${post.slug}`}
                  className="text-gold text-xs uppercase tracking-[2px] hover:text-gold-light transition-colors duration-300"
                >
                  Читать &rarr;
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
