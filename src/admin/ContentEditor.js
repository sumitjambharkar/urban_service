"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import api from "@/libs/api";
import { Card, Field, Input, Textarea, Select, Toggle, Btn, Badge, PageHeader, Spinner, fmtDate, notify, notifyError, confirmBox } from "./ui";
import { ImageField, uploadFiles } from "./MediaPicker";

const Editor = dynamic(() => import("@tinymce/tinymce-react").then((m) => m.Editor), { ssr: false, loading: () => <Spinner /> });

const slugify = (s = "") => s.toLowerCase().trim().replace(/[^a-z0-9\s-]/g, "").replace(/\s+/g, "-").replace(/-+/g, "-");
const toLocalInput = (d) => {
  if (!d) return "";
  const dt = new Date(d);
  dt.setMinutes(dt.getMinutes() - dt.getTimezoneOffset());
  return dt.toISOString().slice(0, 16);
};
const textOf = (html = "") => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

const EMPTY = {
  name: "", slug: "", content: "", excerpt: "", image: "", imageAlt: "", status: "draft", publishAt: "", author: "",
  categories: [], tags: "", seoTitle: "", seoDescription: "", focusKeyword: "", canonical: "", noindex: false,
  nofollow: false, ogTitle: "", ogDescription: "", ogImage: "", schemaJson: "", template: "default",
};

/* ---------- SEO analysis ---------- */
function analyse(f) {
  const title = f.seoTitle || f.name;
  const desc = f.seoDescription;
  const words = textOf(f.content).split(" ").filter(Boolean).length;
  const kw = f.focusKeyword.trim().toLowerCase();
  const checks = [
    { ok: title.length >= 30 && title.length <= 60, text: `SEO title length: ${title.length} (best 30–60)` },
    { ok: desc.length >= 70 && desc.length <= 160, text: `Meta description length: ${desc.length} (best 70–160)` },
    { ok: !!f.image, text: f.image ? "Featured image set" : "Add a featured image" },
    { ok: !f.image || !!f.imageAlt, text: "Featured image has alt text" },
    { ok: words >= 300, text: `Content length: ${words} words (300+ recommended)` },
  ];
  if (kw) {
    checks.push(
      { ok: title.toLowerCase().includes(kw), text: "Focus keyword in SEO title" },
      { ok: desc.toLowerCase().includes(kw), text: "Focus keyword in meta description" },
      { ok: f.slug.includes(slugify(kw)), text: "Focus keyword in URL" },
      { ok: textOf(f.content).toLowerCase().includes(kw), text: "Focus keyword in content" }
    );
  }
  return checks;
}

const Counter = ({ value = "", max }) => (
  <span className={value.length > max ? "text-danger" : ""}>{value.length}/{max}</span>
);

export default function ContentEditor({ type, id, cfg }) {
  const [siteUrl, setSiteUrl] = useState("");
  useEffect(() => setSiteUrl(window.location.origin), []);
  const router = useRouter();
  const isNew = id === "new";
  const [form, setForm] = useState(EMPTY);
  const [meta, setMeta] = useState({});
  const [revisions, setRevisions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [newCat, setNewCat] = useState("");
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [dirty, setDirty] = useState(false);
  const [seoTab, setSeoTab] = useState("snippet");
  const editorRef = useRef(null);

  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setDirty(true); };

  useEffect(() => {
    if (!isNew) {
      api.get(`/api/cms/${type}/${id}`)
        .then((r) => {
          const d = r.data.data;
          setForm({
            ...EMPTY, ...d,
            tags: (d.tags || []).join(", "),
            publishAt: toLocalInput(d.publishAt),
            categories: d.categories || [],
            status: d.status || "published",
            template: d.template || "default",
          });
          setMeta({ createdAt: d.createdAt, updatedAt: d.updatedAt });
          setRevisions(d.revisions || []);
        })
        .catch((e) => { notifyError(e); router.replace(`/admin/content/${type}`); })
        .finally(() => setLoading(false));
    }
    if (cfg.categories) api.get("/api/categories", { params: { type } }).then((r) => setCategories(r.data)).catch(() => {});
  }, [type, id, isNew, cfg.categories, router]);

  useEffect(() => {
    const warn = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const checks = useMemo(() => analyse(form), [form]);
  const score = Math.round((checks.filter((c) => c.ok).length / checks.length) * 100);

  const save = async (overrideStatus) => {
    const status = overrideStatus || form.status;
    if (!form.name.trim()) return notifyError("Please add a title.");
    if (status === "scheduled" && !form.publishAt) return notifyError("Pick a date and time for the scheduled publish.");
    setSaving(true);
    try {
      const payload = { ...form, status, publishAt: form.publishAt ? new Date(form.publishAt).toISOString() : null };
      if (isNew) {
        const r = await api.post(`/api/cms/${type}`, payload);
        setDirty(false);
        notify(`${cfg.singular} created`);
        router.replace(`/admin/content/${type}/${r.data.data._id}`);
      } else {
        const r = await api.put(`/api/cms/${type}/${id}`, payload);
        const d = r.data.data;
        setForm((f) => ({ ...f, status: d.status, slug: d.slug }));
        setMeta({ createdAt: d.createdAt, updatedAt: d.updatedAt });
        setRevisions(d.revisions || []);
        setDirty(false);
        notify("Saved");
      }
    } catch (e) {
      notifyError(e);
    } finally {
      setSaving(false);
    }
  };

  const trash = async () => {
    if (!(await confirmBox("Move to trash?", "You can restore it later from the Trash tab.", "Move to trash"))) return;
    try {
      await api.delete(`/api/cms/${type}/${id}`);
      setDirty(false);
      notify("Moved to trash");
      router.replace(`/admin/content/${type}`);
    } catch (e) { notifyError(e); }
  };

  const addCategory = async () => {
    if (!newCat.trim()) return;
    try {
      const r = await api.post("/api/categories", { name: newCat, type });
      setCategories((c) => [...c, r.data.data]);
      set({ categories: [...form.categories, r.data.data.slug] });
      setNewCat("");
    } catch (e) { notifyError(e); }
  };

  const restore = async (rev) => {
    if (!(await confirmBox("Restore this revision?", "The editor will be filled with the old content. Save to keep it.", "Restore"))) return;
    set({ name: rev.name || form.name, content: rev.content || "" });
    editorRef.current?.setContent(rev.content || "");
  };

  if (loading) return <Spinner />;

  const publicPath = `${cfg.base}/${form.slug || "…"}`;
  const serpTitle = form.seoTitle || form.name || "Page title";
  const serpDesc = form.seoDescription || textOf(form.content).slice(0, 160) || "Meta description will appear here.";
  const live = form.status === "published" && !isNew;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title={isNew ? `Add new ${cfg.singular.toLowerCase()}` : `Edit ${cfg.singular.toLowerCase()}`}
        actions={<Link href={`/admin/content/${type}`} className="text-sm font-semibold text-gold-dark">← Back to {cfg.label}</Link>}
      />
      <div className="grid gap-5 xl:grid-cols-[1fr_300px]">
        {/* ---------- main column ---------- */}
        <div className="min-w-0">
          <Input className="!mb-2 !py-3 !text-xl font-bold" placeholder="Add title" value={form.name}
            onChange={(e) => set({ name: e.target.value, ...(slugTouched ? {} : { slug: slugify(e.target.value) }) })} />
          <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
            <span>Permalink: {siteUrl}{cfg.base}/</span>
            <Input className="!w-56 !py-1 !text-xs" value={form.slug} onChange={(e) => { setSlugTouched(true); set({ slug: slugify(e.target.value) }); }} />
          </div>

          <Card className="!p-0 overflow-hidden">
            <Editor
              apiKey="qo462wysj4yv99by9ki4sbxc7rxjhjecbsq8kqm6vh8ayrk0"
              onInit={(e, editor) => (editorRef.current = editor)}
              value={form.content}
              onEditorChange={(v) => set({ content: v })}
              init={{
                height: 520,
                menubar: "file edit view insert format table tools",
                plugins: "advlist autolink lists link image charmap preview anchor searchreplace visualblocks code fullscreen insertdatetime media table wordcount",
                toolbar: "undo redo | blocks | bold italic underline | alignleft aligncenter alignright | bullist numlist outdent indent | link image media table | removeformat code fullscreen",
                automatic_uploads: true,
                images_upload_handler: async (blobInfo) => {
                  const file = new File([blobInfo.blob()], blobInfo.filename(), { type: blobInfo.blob().type });
                  const [m] = await uploadFiles([file]);
                  return m.url;
                },
                content_style: "body{font-family:Inter,Arial,sans-serif;font-size:16px;line-height:1.7}img{max-width:100%;height:auto}",
              }}
            />
          </Card>

          <Card title="Excerpt" hint="Short summary used in listings and as a fallback description.">
            <Textarea rows={3} value={form.excerpt} onChange={(e) => set({ excerpt: e.target.value })} />
          </Card>

          <Card title="SEO" hint="Control how this content appears in Google and when shared on social media."
            actions={<span className={`text-sm font-bold ${score >= 80 ? "text-success" : score >= 50 ? "text-gold-dark" : "text-danger"}`}>SEO score: {score}%</span>}>
            <div className="mb-4 flex gap-1 text-sm">
              {[["snippet", "Search appearance"], ["social", "Social"], ["advanced", "Advanced"], ["analysis", "Analysis"]].map(([k, l]) => (
                <button key={k} onClick={() => setSeoTab(k)} className={`rounded-full px-3 py-1 font-semibold ${seoTab === k ? "bg-navy text-white" : "bg-cream text-ink-soft"}`}>{l}</button>
              ))}
            </div>

            {seoTab === "snippet" && (
              <>
                <div className="mb-4 rounded-s border border-border bg-white p-4">
                  <div className="truncate text-xs text-[#202124]">{siteUrl}{publicPath}</div>
                  <div className="truncate text-[19px] text-[#1a0dab]">{serpTitle}</div>
                  <div className="line-clamp-2 text-sm text-[#4d5156]">{serpDesc}</div>
                </div>
                <Field label="Focus keyword" hint="The main phrase you want this content to rank for.">
                  <Input value={form.focusKeyword} onChange={(e) => set({ focusKeyword: e.target.value })} />
                </Field>
                <Field label="SEO title" right={<Counter value={form.seoTitle} max={60} />}>
                  <Input value={form.seoTitle} placeholder={form.name} onChange={(e) => set({ seoTitle: e.target.value })} />
                </Field>
                <Field label="Meta description" right={<Counter value={form.seoDescription} max={160} />}>
                  <Textarea value={form.seoDescription} onChange={(e) => set({ seoDescription: e.target.value })} />
                </Field>
              </>
            )}

            {seoTab === "social" && (
              <>
                <Field label="Social title" hint="Defaults to the SEO title."><Input value={form.ogTitle} onChange={(e) => set({ ogTitle: e.target.value })} /></Field>
                <Field label="Social description" hint="Defaults to the meta description."><Textarea value={form.ogDescription} onChange={(e) => set({ ogDescription: e.target.value })} /></Field>
                <ImageField label="Social image (1200×630 recommended)" value={form.ogImage} onChange={(v) => set({ ogImage: v })} />
              </>
            )}

            {seoTab === "advanced" && (
              <>
                <Field label="Canonical URL" hint="Leave blank to use this page's own address."><Input value={form.canonical} onChange={(e) => set({ canonical: e.target.value })} placeholder="https://…" /></Field>
                <Toggle checked={form.noindex} onChange={(v) => set({ noindex: v })} label="Hide from search engines (noindex)" hint="Also removes it from the sitemap." />
                <Toggle checked={form.nofollow} onChange={(v) => set({ nofollow: v })} label="Don't follow links on this page (nofollow)" />
                <Field label="Custom schema (JSON-LD)" hint="Paste a full JSON-LD object, e.g. FAQPage or Service schema.">
                  <Textarea rows={6} className="font-mono text-xs" value={form.schemaJson} onChange={(e) => set({ schemaJson: e.target.value })} placeholder='{"@context":"https://schema.org", ...}' />
                </Field>
              </>
            )}

            {seoTab === "analysis" && (
              <ul className="space-y-2 text-sm">
                {checks.map((c) => (
                  <li key={c.text} className="flex items-center gap-2">
                    <span className={`inline-block h-2.5 w-2.5 rounded-full ${c.ok ? "bg-success" : "bg-gold"}`} />
                    {c.text}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* ---------- sidebar ---------- */}
        <aside className="space-y-0">
          <Card title="Publish">
            <Field label="Status">
              <Select value={form.status === "trash" ? "draft" : form.status} onChange={(e) => set({ status: e.target.value })}>
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="scheduled">Scheduled</option>
              </Select>
            </Field>
            {form.status === "scheduled" && (
              <Field label="Publish on"><Input type="datetime-local" value={form.publishAt} onChange={(e) => set({ publishAt: e.target.value })} /></Field>
            )}
            {form.status === "published" && form.publishAt && (
              <Field label="Publish date"><Input type="datetime-local" value={form.publishAt} onChange={(e) => set({ publishAt: e.target.value })} /></Field>
            )}
            {!isNew && <p className="mb-3 text-xs text-ink-soft">Last modified {fmtDate(meta.updatedAt)}</p>}
            <div className="flex flex-wrap gap-2">
              <Btn variant="gold" loading={saving} onClick={() => save()}>{form.status === "published" ? (isNew ? "Publish" : "Update") : "Save"}</Btn>
              {form.status !== "published" && <Btn variant="primary" loading={saving} onClick={() => save("published")}>Publish now</Btn>}
              {live && <a href={publicPath} target="_blank" rel="noreferrer"><Btn variant="ghost">View</Btn></a>}
            </div>
            {!isNew && <button className="mt-3 text-xs font-semibold text-danger" onClick={trash}>Move to trash</button>}
          </Card>

          <Card title="Featured image">
            <ImageField label="" value={form.image} onChange={(v) => set({ image: v })} onPick={(m) => !form.imageAlt && m.alt && set({ imageAlt: m.alt })} />
            <Field label="Image alt text" hint="Describe the image for accessibility and SEO.">
              <Input value={form.imageAlt} onChange={(e) => set({ imageAlt: e.target.value })} />
            </Field>
          </Card>

          {cfg.categories && (
            <Card title="Categories">
              <div className="mb-3 max-h-40 overflow-y-auto">
                {categories.length === 0 && <p className="text-xs text-ink-soft">No categories yet.</p>}
                {categories.filter((c) => c.type === type).map((c) => (
                  <label key={c._id} className="mb-1.5 flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={form.categories.includes(c.slug)}
                      onChange={(e) => set({ categories: e.target.checked ? [...form.categories, c.slug] : form.categories.filter((s) => s !== c.slug) })} />
                    {c.name}
                  </label>
                ))}
              </div>
              <div className="flex gap-2">
                <Input placeholder="New category" value={newCat} onChange={(e) => setNewCat(e.target.value)} onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCategory())} />
                <Btn variant="ghost" small onClick={addCategory}>Add</Btn>
              </div>
            </Card>
          )}

          {cfg.categories && (
            <Card title="Tags">
              <Input placeholder="comma, separated, tags" value={form.tags} onChange={(e) => set({ tags: e.target.value })} />
            </Card>
          )}

          {type === "pages" && (
            <Card title="Page attributes">
              <Field label="Template">
                <Select value={form.template} onChange={(e) => set({ template: e.target.value })}>
                  <option value="default">Default</option>
                  <option value="full-width">Full width</option>
                </Select>
              </Field>
            </Card>
          )}

          <Card title="Author">
            <Input value={form.author} onChange={(e) => set({ author: e.target.value })} placeholder="Author name" />
          </Card>

          {revisions.length > 0 && (
            <Card title={`Revisions (${revisions.length})`}>
              <ul className="space-y-2 text-xs">
                {[...revisions].reverse().map((r, i) => (
                  <li key={i} className="flex items-center justify-between gap-2">
                    <span className="text-ink-soft">{fmtDate(r.savedAt)}<br />{r.savedBy}</span>
                    <Btn variant="ghost" small onClick={() => restore(r)}>Restore</Btn>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
