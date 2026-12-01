"use client";
import { useState } from "react";
import { PageHeader, Card, Field, Input, Textarea, Spinner, SaveBar, useSettings, Tabs } from "@/admin/ui";
import { ImageField } from "@/admin/MediaPicker";

const G = ({ label, k, data, set, ...p }) => (
  <Field label={label} hint={p.hint}>
    <Input value={data[k] ?? ""} onChange={(e) => set(k, e.target.value)} placeholder={p.placeholder} />
  </Field>
);

function General() {
  const { data, set, save, saving, dirty, loading } = useSettings("general");
  if (loading) return <Spinner />;
  return (
    <>
      <Card title="Site identity">
        <div className="grid gap-x-4 md:grid-cols-2">
          <G label="Site name" k="siteName" data={data} set={set} />
          <G label="Tagline" k="tagline" data={data} set={set} />
          <G label="Logo text" k="logoText" data={data} set={set} hint="Shown next to / instead of the logo image." />
          <G label="Site URL" k="siteUrl" data={data} set={set} hint="Full address incl. https:// — used in canonical URLs and the sitemap." />
        </div>
        <div className="grid gap-x-6 md:grid-cols-2">
          <ImageField label="Logo image (optional)" value={data.logoUrl} onChange={(v) => set("logoUrl", v)} height="h-24" />
          <ImageField label="Favicon" value={data.favicon} onChange={(v) => set("favicon", v)} height="h-24" />
        </div>
      </Card>
      <Card title="Contact details" hint="Used in the header, footer, contact section and structured data.">
        <div className="grid gap-x-4 md:grid-cols-2">
          <G label="Phone" k="phone" data={data} set={set} />
          <G label="WhatsApp number (digits only)" k="whatsapp" data={data} set={set} />
          <G label="Public email" k="email" data={data} set={set} />
          <G label="Enquiry notification email" k="notificationEmail" data={data} set={set} hint="Contact-form submissions are emailed here." />
          <G label="Street address" k="streetAddress" data={data} set={set} />
          <G label="City" k="city" data={data} set={set} />
          <G label="State / region" k="region" data={data} set={set} />
          <G label="Country code" k="country" data={data} set={set} />
        </div>
      </Card>
      <Card title="Opening hours">
        <div className="grid gap-x-4 md:grid-cols-3">
          <G label="Top bar text" k="openingHours" data={data} set={set} />
          <G label="Contact section text" k="openingHoursShort" data={data} set={set} />
          <G label="Schema format" k="openingHoursSchema" data={data} set={set} hint="e.g. Mo-Su 10:00-20:00" />
        </div>
      </Card>
      <Card title="Footer"><G label="Copyright text" k="copyright" data={data} set={set} /></Card>
      <SaveBar onSave={save} saving={saving} dirty={dirty} />
    </>
  );
}

function Social() {
  const { data, set, save, saving, dirty, loading } = useSettings("social");
  if (loading) return <Spinner />;
  return (
    <>
      <Card title="Social profiles" hint="Shown in the footer and added to structured data (sameAs). Leave blank to hide.">
        {["facebook", "instagram", "youtube", "twitter", "linkedin"].map((k) => (
          <G key={k} label={k[0].toUpperCase() + k.slice(1)} k={k} data={data} set={set} placeholder="https://…" />
        ))}
      </Card>
      <SaveBar onSave={save} saving={saving} dirty={dirty} />
    </>
  );
}

function Scripts() {
  const { data, set, save, saving, dirty, loading } = useSettings("scripts");
  if (loading) return <Spinner />;
  return (
    <>
      <Card title="Analytics & tracking">
        <div className="grid gap-x-4 md:grid-cols-3">
          <G label="Google Analytics ID" k="gaId" data={data} set={set} placeholder="G-XXXXXXXXXX" />
          <G label="Google Tag Manager ID" k="gtmId" data={data} set={set} placeholder="GTM-XXXXXXX" />
          <G label="Meta (Facebook) Pixel ID" k="fbPixelId" data={data} set={set} />
        </div>
      </Card>
      <Card title="Custom code" hint="Advanced. Paste <script>, <meta>, <link> or <style> snippets. Bad code can break your site — only paste code you trust.">
        <Field label="Inside <head>"><Textarea rows={5} className="font-mono text-xs" value={data.headCode} onChange={(e) => set("headCode", e.target.value)} /></Field>
        <Field label="Start of <body>"><Textarea rows={4} className="font-mono text-xs" value={data.bodyStartCode} onChange={(e) => set("bodyStartCode", e.target.value)} /></Field>
        <Field label="End of <body> (footer)"><Textarea rows={4} className="font-mono text-xs" value={data.footerCode} onChange={(e) => set("footerCode", e.target.value)} /></Field>
      </Card>
      <SaveBar onSave={save} saving={saving} dirty={dirty} />
    </>
  );
}

export default function SettingsPage() {
  const [tab, setTab] = useState("general");
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Site Settings" subtitle="Global configuration for the whole website." />
      <Tabs value={tab} onChange={setTab} tabs={[{ key: "general", label: "General" }, { key: "social", label: "Social" }, { key: "scripts", label: "Tracking & code" }]} />
      {tab === "general" && <General />}
      {tab === "social" && <Social />}
      {tab === "scripts" && <Scripts />}
    </div>
  );
}
