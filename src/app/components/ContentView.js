import Link from "next/link";
import {
  singlePostClass,
  singleDetailsClass,
  singleTitleClass,
  singlePostCardClass,
  blogSectionClass,
  blogRowClass,
  postImageCardClass,
  postImageHeaderClass,
  postImageClass,
  postBodyClass,
  postBodyLinkClass,
  blogActionsClass,
  blogActionLinkClass,
  galleryEmptyClass,
  sectionTitleClass,
} from "@/app/uiClasses";
import { excerptOf } from "@/libs/content";

const fmt = (d) => new Date(d).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });

export function Article({ doc, categories = [], base, jsonLd, showMeta = true, fullWidth = false }) {
  return (
    <section className={singlePostClass}>
      {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />}
      {doc.schemaJson && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: doc.schemaJson }} />}
      <div className={`${singlePostCardClass}${fullWidth ? " !max-w-none" : ""}`}>
        <h1 className={singleTitleClass}>{doc.name}</h1>
        {showMeta && (
          <p className="mt-2 text-sm text-ink-soft">
            {fmt(doc.publishAt || doc.createdAt)}
            {doc.author ? ` · ${doc.author}` : ""}
            {categories.map((c) => (
              <span key={c.slug}>
                {" · "}
                <Link href={`${base}/category/${c.slug}`} className="text-gold-dark">{c.name}</Link>
              </span>
            ))}
          </p>
        )}
        {doc.image && <img className="w-full rounded-m py-3" src={doc.image} alt={doc.imageAlt || doc.name} />}
        <div className={singleDetailsClass}>
          <div className="cms-content" dangerouslySetInnerHTML={{ __html: doc.content || "" }} />
        </div>
      </div>
    </section>
  );
}

const pill = (active) =>
  `rounded-full border px-4 py-1.5 text-sm font-semibold no-underline transition-all duration-200 ${active ? "border-transparent bg-gradient-to-r from-navy to-navy-2 text-white shadow-s" : "border-border bg-white text-navy hover:border-gold hover:text-gold-dark"}`;

export function PostGrid({ title, intro, posts, base, categories = [], activeCategory }) {
  return (
    <div className={blogSectionClass}>
      <h1 className={`${sectionTitleClass} !mb-4`}>{title}</h1>
      {intro && <p className="mx-auto mb-6 max-w-[640px] text-center text-ink-soft">{intro}</p>}
      {categories.length > 0 && (
        <div className="mb-8 flex flex-wrap justify-center gap-2">
          <Link href={base} className={pill(!activeCategory)}>All</Link>
          {categories.map((c) => (
            <Link key={c.slug} href={`${base}/category/${c.slug}`} className={pill(activeCategory === c.slug)}>
              {c.name}
            </Link>
          ))}
        </div>
      )}
      {posts.length === 0 && <p className={galleryEmptyClass}>Nothing published yet.</p>}
      <div className={blogRowClass}>
        {posts.map((doc) => (
          <article className={postImageCardClass} key={doc._id}>
            {doc.image && (
              <Link href={`${base}/${doc.slug}`} className={postImageHeaderClass}>
                <img width="100%" decoding="async" loading="lazy" src={doc.image} alt={doc.imageAlt || doc.name} className={postImageClass} />
              </Link>
            )}
            <div className={postBodyClass}>
              <span className="text-xs font-semibold uppercase tracking-wide text-gold-dark">{fmt(doc.publishAt || doc.createdAt)}</span>
              <Link href={`${base}/${doc.slug}`} className={postBodyLinkClass}>{doc.name}</Link>
              <p className="line-clamp-3">{excerptOf(doc)}</p>
            </div>
            <div className={blogActionsClass}>
              <Link href={`${base}/${doc.slug}`} className={blogActionLinkClass}>Read More <span aria-hidden>→</span></Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
