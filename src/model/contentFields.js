// Fields shared by Posts, Service posts and Pages.
// Legacy documents only have name/slug/content/seoTitle/seoDescription/image;
// every new field is optional so old documents keep working.
export const contentFields = {
  name: { type: String },            // title
  slug: { type: String, index: true },
  content: { type: String },         // HTML
  excerpt: { type: String },
  image: { type: String },           // featured image
  imageAlt: { type: String },
  status: { type: String, enum: ["draft", "published", "scheduled", "trash"], default: "published" },
  publishAt: { type: Date },
  author: { type: String },
  categories: [{ type: String }],    // category slugs
  tags: [{ type: String }],
  // SEO
  seoTitle: { type: String },
  seoDescription: { type: String },
  focusKeyword: { type: String },
  canonical: { type: String },
  noindex: { type: Boolean, default: false },
  nofollow: { type: Boolean, default: false },
  ogTitle: { type: String },
  ogDescription: { type: String },
  ogImage: { type: String },
  schemaJson: { type: String },      // custom JSON-LD
  revisions: [
    {
      _id: false,
      name: String,
      content: String,
      savedAt: Date,
      savedBy: String,
    },
  ],
};

// Public visibility filter (legacy docs without status count as published).
export const publicFilter = () => ({
  $or: [
    { status: "published" },
    { status: { $exists: false } },
    { status: "scheduled", publishAt: { $lte: new Date() } },
  ],
});
