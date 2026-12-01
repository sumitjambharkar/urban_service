"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import api from "@/libs/api";
import { PageHeader, Card, Field, Input, Textarea, Select, Toggle, Btn, Badge, Spinner, Empty, SaveBar, useSettings, Tabs, notify, notifyError, confirmBox } from "@/admin/ui";
import { ImageField } from "@/admin/MediaPicker";

const Counter = ({ value = "", max }) => <span className={value.length > max ? "text-danger" : ""}>{value.length}/{max}</span>;

/* ---------- Global ---------- */
function Global() {
  const { data, set, save, saving, dirty, loading } = useSettings("seo");
  if (loading) return <Spinner />;
  return (
    <>
      <Card title="Search visibility">
        <Toggle checked={data.siteIndexable} onChange={(v) => set("siteIndexable", v)}
          label="Allow search engines to index this site" hint="Turn off while the site is under construction — adds noindex everywhere and blocks robots.txt." />
      </Card>
      <Card title="Default meta" hint="Used when a page doesn't define its own.">
        <Field label="Default title" right={<Counter value={data.defaultTitle} max={60} />}><Input value={data.defaultTitle} onChange={(e) => set("defaultTitle", e.target.value)} /></Field>
        <Field label="Default description" right={<Counter value={data.defaultDescription} max={160} />}><Textarea value={data.defaultDescription} onChange={(e) => set("defaultDescription", e.target.value)} /></Field>
        <ImageField label="Default social share image" value={data.ogImage} onChange={(v) => set("ogImage", v)} />
        <Field label="Twitter / X handle"><Input value={data.twitterHandle} onChange={(e) => set("twitterHandle", e.target.value)} placeholder="@yourbrand" /></Field>
      </Card>
      <Card title="Webmaster verification">
        <Field label="Google Search Console code" hint="Only the content value of the verification meta tag."><Input value={data.googleVerification} onChange={(e) => set("googleVerification", e.target.value)} /></Field>
        <Field label="Bing Webmaster code"><Input value={data.bingVerification} onChange={(e) => set("bingVerification", e.target.value)} /></Field>
      </Card>
      <Card title="Structured data">
        <Toggle checked={data.localBusinessSchema} onChange={(v) => set("localBusinessSchema", v)} label="Output LocalBusiness schema on every page" hint="Built from Site Settings (name, address, phone, hours, social links)." />
        <Field label="Business type (schema.org)"><Input value={data.businessType} onChange={(e) => set("businessType", e.target.value)} placeholder="HomeAndConstructionBusiness" /></Field>
      </Card>
      <SaveBar onSave={save} saving={saving} dirty={dirty} />
    </>
  );
}

/* ---------- Built-in pages ---------- */
const PAGE_LABELS = { home: "Homepage (/)", about: "About (/about)", services: "Services (/services)", service: "Service posts (/service)", blog: "Blog (/blog)", gallery: "Gallery (/gallery)", contact: "Contact (/contact)" };

function PagesSeo() {
  const { data, set, save, saving, dirty, loading } = useSettings("seo");
  const [open, setOpen] = useState("home");
  if (loading) return <Spinner />;
  return (
    <>
      <p className="mb-4 text-sm text-ink-soft">SEO for the built-in pages. For posts, service posts and pages, edit SEO inside the editor.</p>
      {Object.keys(PAGE_LABELS).map((key) => {
        const p = data.pages[key] || {};
        return (
          <Card key={key} title={PAGE_LABELS[key]} actions={<Btn variant="ghost" small onClick={() => setOpen(open === key ? "" : key)}>{open === key ? "Close" : "Edit"}</Btn>}>
            {open !== key ? (
              <p className="truncate text-sm text-ink-soft"><b className="text-navy">{p.title || "(default title)"}</b> — {p.description || "(default description)"}</p>
            ) : (
              <>
                <Field label="Title" right={<Counter value={p.title} max={60} />}><Input value={p.title || ""} onChange={(e) => set(`pages.${key}.title`, e.target.value)} /></Field>
                <Field label="Description" right={<Counter value={p.description} max={160} />}><Textarea value={p.description || ""} onChange={(e) => set(`pages.${key}.description`, e.target.value)} /></Field>
                <ImageField label="Social image (optional)" value={p.ogImage} onChange={(v) => set(`pages.${key}.ogImage`, v)} height="h-24" />
                <Toggle checked={!!p.noindex} onChange={(v) => set(`pages.${key}.noindex`, v)} label="noindex this page" />
              </>
            )}
          </Card>
        );
      })}
      <SaveBar onSave={save} saving={saving} dirty={dirty} />
    </>
  );
}

/* ---------- Robots & sitemap ---------- */
function Technical() {
  const { data, set, save, saving, dirty, loading } = useSettings("seo");
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);
  if (loading) return <Spinner />;
  return (
    <>
      <Card title="XML sitemap" hint="Generated automatically from your published content.">
        <Toggle checked={data.sitemapPosts} onChange={(v) => set("sitemapPosts", v)} label="Include posts" />
        <Toggle checked={data.sitemapServices} onChange={(v) => set("sitemapServices", v)} label="Include service posts" />
        <Toggle checked={data.sitemapPages} onChange={(v) => set("sitemapPages", v)} label="Include pages" />
        <p className="text-sm">Sitemap: <a className="text-gold-dark" href="/sitemap.xml" target="_blank" rel="noreferrer">{origin}/sitemap.xml</a> · Pages marked noindex are excluded automatically. Cached up to 1 hour.</p>
      </Card>
      <Card title="robots.txt" hint="Admin, login and API are always disallowed. Add extra rules below.">
        <Field label="Extra rules"><Textarea rows={6} className="font-mono text-xs" value={data.robotsTxtExtra} onChange={(e) => set("robotsTxtExtra", e.target.value)} placeholder={"Disallow: /private/\nUser-agent: GPTBot\nDisallow: /"} /></Field>
        <a className="text-sm text-gold-dark" href="/robots.txt" target="_blank" rel="noreferrer">View live robots.txt →</a>
      </Card>
      <SaveBar onSave={save} saving={saving} dirty={dirty} />
    </>
  );
}

/* ---------- Redirects ---------- */
function Redirects() {
  const [list, setList] = useState(null);
  const [form, setForm] = useState({ from: "", to: "", type: 301 });
  const load = useCallback(() => api.get("/api/redirects").then((r) => setList(r.data)).catch(notifyError), []);
  useEffect(() => { load(); }, [load]);

  const add = async () => {
    try { await api.post("/api/redirects", form); setForm({ from: "", to: "", type: 301 }); notify("Redirect added"); load(); } catch (e) { notifyError(e); }
  };
  const toggle = async (r) => { try { await api.put(`/api/redirects/${r._id}`, { active: !r.active }); load(); } catch (e) { notifyError(e); } };
  const remove = async (r) => {
    if (!(await confirmBox("Delete redirect?", `${r.from} → ${r.to}`))) return;
    try { await api.delete(`/api/redirects/${r._id}`); load(); } catch (e) { notifyError(e); }
  };

  return (
    <>
      <Card title="Add redirect" hint="Send visitors and search engines from an old address to a new one. Changes apply within a minute.">
        <div className="grid items-end gap-3 md:grid-cols-[1fr_1fr_140px_auto]">
          <Field label="From (path)"><Input placeholder="/old-page" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} /></Field>
          <Field label="To (path or URL)"><Input placeholder="/new-page" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} /></Field>
          <Field label="Type"><Select value={form.type} onChange={(e) => setForm({ ...form, type: Number(e.target.value) })}><option value={301}>301 Permanent</option><option value={302}>302 Temporary</option></Select></Field>
          <div className="mb-4"><Btn variant="gold" onClick={add}>Add</Btn></div>
        </div>
      </Card>
      <Card title="Active redirects">
        {!list ? <Spinner /> : list.length === 0 ? <Empty>No redirects yet.</Empty> : (
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-ink-soft"><tr><th className="pb-2">From</th><th className="pb-2">To</th><th className="pb-2">Type</th><th className="pb-2">Status</th><th /></tr></thead>
            <tbody className="divide-y divide-border">
              {list.map((r) => (
                <tr key={r._id}>
                  <td className="py-2.5 font-mono text-xs">{r.from}</td>
                  <td className="py-2.5 font-mono text-xs">{r.to}</td>
                  <td className="py-2.5">{r.type}</td>
                  <td className="py-2.5"><Badge tone={r.active ? "green" : "gray"}>{r.active ? "active" : "off"}</Badge></td>
                  <td className="py-2.5 text-right">
                    <Btn variant="link" small onClick={() => toggle(r)}>{r.active ? "Disable" : "Enable"}</Btn>
                    <Btn variant="link" small className="!text-danger" onClick={() => remove(r)}>Delete</Btn>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}

/* ---------- Audit ---------- */
const LEVEL = { error: "red", warn: "yellow", info: "gray" };
function Audit() {
  const [rows, setRows] = useState(null);
  const [onlyIssues, setOnlyIssues] = useState(true);
  useEffect(() => { api.get("/api/seo/audit").then((r) => setRows(r.data)).catch(notifyError); }, []);
  if (!rows) return <Spinner />;
  const shown = rows.filter((r) => !onlyIssues || r.issues.length).sort((a, b) => b.issues.length - a.issues.length);
  const errors = rows.reduce((n, r) => n + r.issues.filter((i) => i.level === "error").length, 0);
  return (
    <Card title="Content SEO audit" hint={`${rows.length} items checked · ${errors} critical issue(s)`} actions={<label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={onlyIssues} onChange={(e) => setOnlyIssues(e.target.checked)} /> Only show items with issues</label>}>
      {shown.length === 0 ? <Empty>No issues found. 🎉</Empty> : (
        <ul className="divide-y divide-border">
          {shown.map((r) => (
            <li key={r._id} className="py-3">
              <Link href={`/admin/content/${r.type}/${r._id}`} className="text-sm font-semibold text-navy no-underline hover:text-gold-dark">{r.name || "(no title)"}</Link>
              <span className="ml-2 text-xs text-ink-soft">{r.type}</span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {r.issues.map((i, k) => <Badge key={k} tone={LEVEL[i.level]}>{i.text}</Badge>)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function SeoPage() {
  const [tab, setTab] = useState("global");
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="SEO & Redirects" subtitle="Search engine settings for the whole site." />
      <Tabs value={tab} onChange={setTab} tabs={[
        { key: "global", label: "Global" }, { key: "pages", label: "Built-in pages" }, { key: "technical", label: "Sitemap & robots" },
        { key: "redirects", label: "Redirects" }, { key: "audit", label: "Audit" },
      ]} />
      {tab === "global" && <Global />}
      {tab === "pages" && <PagesSeo />}
      {tab === "technical" && <Technical />}
      {tab === "redirects" && <Redirects />}
      {tab === "audit" && <Audit />}
    </div>
  );
}
