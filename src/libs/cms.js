import slugify from "slugify";
import { revalidatePath } from "next/cache";

export const makeSlug = (text = "") => slugify(String(text), { lower: true, strict: true, trim: true });

// Make `base` unique within a model (adds -2, -3...).
export async function uniqueSlug(Model, base, excludeId) {
  const root = makeSlug(base) || "untitled";
  let slug = root;
  let n = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await Model.exists({ slug, ...(excludeId ? { _id: { $ne: excludeId } } : {}) })) {
    n += 1;
    slug = `${root}-${n}`;
  }
  return slug;
}

const str = (v) => (typeof v === "string" ? v.trim() : v);
const list = (v) =>
  (Array.isArray(v) ? v : String(v || "").split(","))
    .map((x) => String(x).trim())
    .filter(Boolean);

// Whitelist the editable fields of a content document.
export function pickContent(body = {}) {
  const out = {};
  const textFields = [
    "name", "excerpt", "image", "imageAlt", "author", "seoTitle", "seoDescription",
    "focusKeyword", "canonical", "ogTitle", "ogDescription", "ogImage", "schemaJson", "service", "template",
  ];
  for (const f of textFields) if (body[f] !== undefined) out[f] = str(body[f]);
  if (body.content !== undefined) out.content = body.content;
  if (body.status !== undefined && ["draft", "published", "scheduled", "trash"].includes(body.status)) {
    out.status = body.status;
  }
  if (body.publishAt !== undefined) out.publishAt = body.publishAt ? new Date(body.publishAt) : null;
  if (body.noindex !== undefined) out.noindex = !!body.noindex;
  if (body.nofollow !== undefined) out.nofollow = !!body.nofollow;
  if (body.categories !== undefined) out.categories = list(body.categories);
  if (body.tags !== undefined) out.tags = list(body.tags);
  return out;
}

// Make public pages reflect admin changes immediately instead of waiting for ISR.
export function revalidateSite() {
  try {
    revalidatePath("/", "layout");
  } catch (e) {
    /* not in a request context */
  }
}
