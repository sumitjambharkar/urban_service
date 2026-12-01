"use client";
import { PageHeader, Card, Field, Input, Textarea, Toggle, Btn, Spinner, StringList, SaveBar, useSettings, Tabs } from "@/admin/ui";
import { ImageField } from "@/admin/MediaPicker";
import { useState } from "react";

const SECTION_LABELS = { hero: "Hero banner", services: "Services", about: "About", gallery: "Gallery", contact: "Contact / enquiry form" };

export default function HomepageSettings() {
  const { data, set, save, saving, dirty, loading } = useSettings("home");
  const [tab, setTab] = useState("layout");
  if (loading) return <Spinner />;

  const move = (i, dir) => {
    const order = [...data.sectionOrder];
    const j = i + dir;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    set("sectionOrder", order);
  };
  const toggleHidden = (key) => set("hidden", data.hidden.includes(key) ? data.hidden.filter((k) => k !== key) : [...data.hidden, key]);

  const h = data.hero;
  const a = data.about;
  const c = data.contact;

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Homepage & About" subtitle="Edit the text, images and layout of your homepage sections. The About section also powers the /about page."
        actions={<a href="/" target="_blank" rel="noreferrer"><Btn variant="ghost">View site</Btn></a>} />
      <Tabs value={tab} onChange={setTab} tabs={[
        { key: "layout", label: "Layout" }, { key: "hero", label: "Hero" }, { key: "services", label: "Services & Gallery" },
        { key: "about", label: "About" }, { key: "contact", label: "Contact" },
      ]} />

      {tab === "layout" && (
        <Card title="Section order & visibility" hint="Reorder sections or hide them from the homepage.">
          {data.sectionOrder.map((key, i) => (
            <div key={key} className="mb-2 flex items-center gap-3 rounded-s border border-border bg-cream px-3 py-2">
              <span className="flex-1 text-sm font-semibold text-navy">{SECTION_LABELS[key] || key}</span>
              <label className="flex items-center gap-1.5 text-xs text-ink-soft">
                <input type="checkbox" checked={!data.hidden.includes(key)} onChange={() => toggleHidden(key)} /> Visible
              </label>
              <Btn variant="ghost" small disabled={i === 0} onClick={() => move(i, -1)}>↑</Btn>
              <Btn variant="ghost" small disabled={i === data.sectionOrder.length - 1} onClick={() => move(i, 1)}>↓</Btn>
            </div>
          ))}
        </Card>
      )}

      {tab === "hero" && (
        <Card title="Hero banner">
          <Field label="Small heading (eyebrow)"><Input value={h.eyebrow} onChange={(e) => set("hero.eyebrow", e.target.value)} /></Field>
          <Field label="Main headline"><Textarea rows={2} value={h.title} onChange={(e) => set("hero.title", e.target.value)} /></Field>
          <Field label="Description"><Textarea value={h.text} onChange={(e) => set("hero.text", e.target.value)} /></Field>
          <ImageField label="Background image" value={h.image} onChange={(v) => set("hero.image", v)} />
          <div className="grid gap-x-4 md:grid-cols-2">
            <Field label="Primary button label"><Input value={h.primaryLabel} onChange={(e) => set("hero.primaryLabel", e.target.value)} /></Field>
            <Field label="Primary button link"><Input value={h.primaryLink} onChange={(e) => set("hero.primaryLink", e.target.value)} /></Field>
            <Field label="Secondary button label"><Input value={h.secondaryLabel} onChange={(e) => set("hero.secondaryLabel", e.target.value)} /></Field>
            <Field label="Secondary button link"><Input value={h.secondaryLink} onChange={(e) => set("hero.secondaryLink", e.target.value)} /></Field>
          </div>
          <Field label="Trust badges"><StringList value={h.badges} onChange={(v) => set("hero.badges", v)} addLabel="Add badge" /></Field>
        </Card>
      )}

      {tab === "services" && (
        <>
          <Card title="Services section" hint="The tiles themselves are managed under Service Tiles.">
            <Field label="Section title"><Input value={data.servicesTitle} onChange={(e) => set("servicesTitle", e.target.value)} /></Field>
          </Card>
          <Card title="Gallery section" hint="Photos are managed under Gallery.">
            <Field label="Section title"><Input value={data.galleryTitle} onChange={(e) => set("galleryTitle", e.target.value)} /></Field>
            <Field label="Photos shown on homepage"><Input type="number" min="1" max="40" value={data.galleryCount} onChange={(e) => set("galleryCount", Number(e.target.value) || 8)} /></Field>
          </Card>
        </>
      )}

      {tab === "about" && (
        <Card title="About section">
          <Field label="Section title"><Input value={a.title} onChange={(e) => set("about.title", e.target.value)} /></Field>
          <Field label="Eyebrow"><Input value={a.eyebrow} onChange={(e) => set("about.eyebrow", e.target.value)} /></Field>
          <Field label="Heading"><Input value={a.heading} onChange={(e) => set("about.heading", e.target.value)} /></Field>
          <Field label="Lead paragraph"><Textarea rows={4} value={a.lead} onChange={(e) => set("about.lead", e.target.value)} /></Field>
          <Field label="More paragraphs"><StringList multiline value={a.paragraphs} onChange={(v) => set("about.paragraphs", v)} addLabel="Add paragraph" /></Field>
          <ImageField label="Image" value={a.image} onChange={(v) => set("about.image", v)} />
          <Field label="Image alt text"><Input value={a.imageAlt} onChange={(e) => set("about.imageAlt", e.target.value)} /></Field>
          <Field label="Feature checklist"><StringList value={a.features} onChange={(v) => set("about.features", v)} addLabel="Add feature" /></Field>
          <div className="grid gap-x-4 md:grid-cols-2">
            <Field label="Button label"><Input value={a.ctaLabel} onChange={(e) => set("about.ctaLabel", e.target.value)} /></Field>
            <Field label="Button link"><Input value={a.ctaLink} onChange={(e) => set("about.ctaLink", e.target.value)} /></Field>
          </div>
        </Card>
      )}

      {tab === "contact" && (
        <Card title="Contact / enquiry section" hint="Phone, email and hours come from Site Settings → General.">
          <Field label="Eyebrow"><Input value={c.eyebrow} onChange={(e) => set("contact.eyebrow", e.target.value)} /></Field>
          <Field label="Heading"><Textarea rows={2} value={c.heading} onChange={(e) => set("contact.heading", e.target.value)} /></Field>
          <Field label="Text"><Textarea value={c.text} onChange={(e) => set("contact.text", e.target.value)} /></Field>
          <ImageField label="Background image" value={c.image} onChange={(v) => set("contact.image", v)} />
          <div className="grid gap-x-4 md:grid-cols-2">
            <Field label="Form title"><Input value={c.formTitle} onChange={(e) => set("contact.formTitle", e.target.value)} /></Field>
            <Field label="Submit button label"><Input value={c.buttonLabel} onChange={(e) => set("contact.buttonLabel", e.target.value)} /></Field>
          </div>
          <Field label="Success message"><Input value={c.successMessage} onChange={(e) => set("contact.successMessage", e.target.value)} /></Field>
        </Card>
      )}
      <SaveBar onSave={save} saving={saving} dirty={dirty} />
    </div>
  );
}
