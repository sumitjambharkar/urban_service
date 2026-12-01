"use client";
import { useState } from "react";
import { PageHeader, Card, Field, Toggle, Btn, Spinner, SaveBar, Tabs, useSettings } from "@/admin/ui";
import { PRESETS, FONT_OPTIONS, deriveAccent, deriveDark, themeVars } from "@/libs/theme";
import { DEFAULT_SETTINGS } from "@/libs/defaults";

// Segmented button group
const Seg = ({ value, options, onChange }) => (
  <div className="inline-flex flex-wrap gap-1 rounded-s bg-cream p-1">
    {options.map(([v, label]) => (
      <button
        key={String(v)}
        type="button"
        onClick={() => onChange(v)}
        className={`rounded-s px-3 py-1.5 text-xs font-semibold transition ${value === v ? "bg-navy text-white shadow-s" : "text-ink-soft hover:text-navy"}`}
      >
        {label}
      </button>
    ))}
  </div>
);

const Pick = ({ label, value, onChange }) => (
  <label className="flex items-center gap-3 rounded-s border border-border bg-white p-2.5">
    <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-9 w-12 cursor-pointer rounded border-0 bg-transparent p-0" />
    <span className="text-sm">
      <span className="block font-semibold text-navy">{label}</span>
      <span className="text-xs uppercase text-ink-soft">{value}</span>
    </span>
  </label>
);

const selectClass = "w-full rounded-s border border-border bg-white px-3 py-2 text-sm";

// Miniature site that reacts to the unsaved settings
function Preview({ a }) {
  const sec = a.sections;
  const center = sec.hero.align === "center";
  const cols = Number(a.layout.servicesColumns) || 4;
  const svcBg = sec.services.bg === "cream" ? "bg-cream" : sec.services.bg === "white" ? "bg-white" : "bg-gradient-to-b from-white to-cream";
  const footBg = a.footer.bg === "dark" ? "bg-navy" : a.footer.bg === "accent" ? "bg-gold-dark" : "bg-navy-deep";
  return (
    <div style={themeVars(a)} className="overflow-hidden rounded-m border border-border bg-white font-body text-[10px] shadow-m">
      {a.header.topBar && <div className="bg-navy-deep px-3 py-1 text-white/80">Mon-Sun 10am-8pm · support@example.com</div>}
      <div className="flex items-center justify-between border-b border-border bg-white px-3 py-2">
        <b className="font-heading text-sm text-navy">Brand</b>
        <span className="text-ink-soft">Home · About · Services</span>
        <span className="rounded-full bg-navy px-2 py-0.5 text-white">Call</span>
      </div>
      <div className={`bg-gradient-to-br from-navy to-navy-deep px-4 py-6 ${center ? "text-center" : ""}`}>
        <span className="rounded-full bg-gold/20 px-2 py-0.5 font-bold uppercase tracking-wider text-gold">Eyebrow</span>
        <p className="mt-2 font-heading text-lg font-bold leading-tight text-white">Trusted home services.</p>
        <span className="mt-2 inline-block rounded-full bg-gradient-to-r from-gold to-gold-dark px-3 py-1 font-bold text-white">Get a quote</span>
      </div>
      <div className={`${svcBg} px-3`} style={{ paddingTop: "calc(var(--section-y) / 3)", paddingBottom: "calc(var(--section-y) / 3)" }}>
        <p className={`mb-2 font-heading text-sm font-bold text-navy ${sec.services.align === "left" ? "" : "text-center"}`}>Our Services</p>
        <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
          {Array.from({ length: cols }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-border/70 bg-white p-2 shadow-s">
              <div className="mb-1 h-5 w-5 rounded-xl bg-gold/25" />
              <p className="font-heading font-bold text-navy">Service</p>
              <p className="text-ink-soft">Short text</p>
            </div>
          ))}
        </div>
      </div>
      <div className={`px-3 py-3 text-white/80 ${footBg} ${a.footer.align === "center" ? "text-center" : ""}`}>Footer</div>
    </div>
  );
}

export default function AppearancePage() {
  const { data, set, replace, save, saving, dirty, loading } = useSettings("appearance");
  const [tab, setTab] = useState("theme");
  const [advanced, setAdvanced] = useState(false);
  if (loading) return <Spinner />;

  const c = data.colors;
  const setColors = (patch) => replace({ ...data, colors: { ...c, ...patch } });
  const reset = () => replace(DEFAULT_SETTINGS.appearance);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Appearance"
        subtitle="Change colours, fonts, spacing, header, footer and section layout. No code needed."
        actions={<Btn variant="ghost" onClick={reset}>Reset to defaults</Btn>}
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <div>
          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              { key: "theme", label: "Theme" },
              { key: "layout", label: "Layout" },
              { key: "chrome", label: "Header & Footer" },
              { key: "sections", label: "Homepage sections" },
            ]}
          />

          {tab === "theme" && (
            <>
              <Card title="Colour palette" hint="Pick a preset or choose your own colours.">
                <div className="mb-5 flex flex-wrap gap-2">
                  {PRESETS.map((p) => (
                    <button key={p.name} type="button" onClick={() => setColors(p.colors)} className="flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold text-navy transition hover:border-gold">
                      <span className="flex">
                        {[p.colors.dark, p.colors.accent, p.colors.soft].map((h) => (
                          <span key={h} className="-ml-1 h-4 w-4 rounded-full border border-white first:ml-0" style={{ background: h }} />
                        ))}
                      </span>
                      {p.name}
                    </button>
                  ))}
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Pick label="Accent (buttons)" value={c.accent} onChange={(v) => setColors(deriveAccent(v))} />
                  <Pick label="Dark (headings)" value={c.dark} onChange={(v) => setColors(deriveDark(v))} />
                  <Pick label="Soft background" value={c.soft} onChange={(v) => setColors({ soft: v })} />
                </div>
                <button type="button" onClick={() => setAdvanced(!advanced)} className="mt-4 text-xs font-semibold text-gold-dark underline">
                  {advanced ? "Hide" : "Fine-tune"} shades
                </button>
                {advanced && (
                  <div className="mt-3 grid gap-3 sm:grid-cols-3">
                    <Pick label="Accent hover" value={c.accentDark} onChange={(v) => setColors({ accentDark: v })} />
                    <Pick label="Accent light" value={c.accentLight} onChange={(v) => setColors({ accentLight: v })} />
                    <Pick label="Dark (alt)" value={c.dark2} onChange={(v) => setColors({ dark2: v })} />
                    <Pick label="Darkest (top bar)" value={c.darkDeep} onChange={(v) => setColors({ darkDeep: v })} />
                  </div>
                )}
              </Card>
              <Card title="Typography">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Heading font">
                    <select className={selectClass} value={data.fonts.heading} onChange={(e) => set("fonts.heading", e.target.value)}>
                      {FONT_OPTIONS.heading.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </Field>
                  <Field label="Body font">
                    <select className={selectClass} value={data.fonts.body} onChange={(e) => set("fonts.body", e.target.value)}>
                      {FONT_OPTIONS.body.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  </Field>
                </div>
              </Card>
              <Card title="Shape and depth">
                <Field label="Corner roundness">
                  <Seg value={data.shape.radius} onChange={(v) => set("shape.radius", v)} options={[["sharp", "Sharp"], ["normal", "Default"], ["round", "Extra round"]]} />
                </Field>
                <Field label="Card style" hint="Soft shadow, flat (no shadow) or lifted (stronger shadow).">
                  <Seg value={data.shape.cardStyle} onChange={(v) => set("shape.cardStyle", v)} options={[["soft", "Soft shadow"], ["flat", "Flat"], ["lifted", "Lifted"]]} />
                </Field>
              </Card>
            </>
          )}

          {tab === "layout" && (
            <Card title="Page layout">
              <Field label="Content width">
                <Seg value={data.layout.width} onChange={(v) => set("layout.width", v)} options={[["narrow", "Narrow"], ["normal", "Standard"], ["wide", "Wide"]]} />
              </Field>
              <Field label="Section spacing" hint="Vertical gap between homepage sections.">
                <Seg value={data.layout.spacing} onChange={(v) => set("layout.spacing", v)} options={[["compact", "Compact"], ["normal", "Comfortable"], ["spacious", "Spacious"]]} />
              </Field>
              <Field label="Service cards per row (desktop)">
                <Seg value={Number(data.layout.servicesColumns)} onChange={(v) => set("layout.servicesColumns", v)} options={[[2, "2"], [3, "3"], [4, "4"]]} />
              </Field>
            </Card>
          )}

          {tab === "chrome" && (
            <>
              <Card title="Header">
                <Toggle label="Show top info bar" hint="Opening hours, email and phone strip above the menu (desktop)." checked={data.header.topBar} onChange={(v) => set("header.topBar", v)} />
                <Toggle label="Sticky navigation" hint="Keep the menu visible while scrolling." checked={data.header.sticky} onChange={(v) => set("header.sticky", v)} />
                <Field label="Navigation style">
                  <Seg value={data.header.style} onChange={(v) => set("header.style", v)} options={[["glass", "Frosted glass"], ["solid", "Solid white"]]} />
                </Field>
                <Field label="Logo size">
                  <Seg value={data.header.logoSize} onChange={(v) => set("header.logoSize", v)} options={[["sm", "Small"], ["md", "Medium"], ["lg", "Large"]]} />
                </Field>
              </Card>
              <Card title="Footer">
                <Field label="Background">
                  <Seg value={data.footer.bg} onChange={(v) => set("footer.bg", v)} options={[["darkDeep", "Darkest"], ["dark", "Dark"], ["accent", "Accent"]]} />
                </Field>
                <Field label="Text alignment">
                  <Seg value={data.footer.align} onChange={(v) => set("footer.align", v)} options={[["left", "Left"], ["center", "Centre"]]} />
                </Field>
              </Card>
            </>
          )}

          {tab === "sections" && (
            <>
              <Card title="Hero banner" hint="Order and text are in Homepage and About.">
                <Field label="Text alignment">
                  <Seg value={data.sections.hero.align} onChange={(v) => set("sections.hero.align", v)} options={[["left", "Left"], ["center", "Centre"]]} />
                </Field>
                <Field label="Height">
                  <Seg value={data.sections.hero.height} onChange={(v) => set("sections.hero.height", v)} options={[["sm", "Short"], ["md", "Medium"], ["lg", "Tall"]]} />
                </Field>
                <Field label="Image darkness" right={`${data.sections.hero.overlay}%`}>
                  <input type="range" min="30" max="95" value={data.sections.hero.overlay} onChange={(e) => set("sections.hero.overlay", Number(e.target.value))} className="w-full" />
                </Field>
              </Card>
              {[["services", "Services"], ["about", "About"], ["gallery", "Gallery"]].map(([k, label]) => (
                <Card key={k} title={label}>
                  <Field label="Background">
                    <Seg value={data.sections[k].bg} onChange={(v) => set(`sections.${k}.bg`, v)} options={[["white", "White"], ["cream", "Soft"], ["gradient", "Gradient"]]} />
                  </Field>
                  <Field label="Heading alignment">
                    <Seg value={data.sections[k].align} onChange={(v) => set(`sections.${k}.align`, v)} options={[["center", "Centre"], ["left", "Left"]]} />
                  </Field>
                  {k === "about" && (
                    <Field label="Image position">
                      <Seg value={data.sections.about.imageSide} onChange={(v) => set("sections.about.imageSide", v)} options={[["left", "Left"], ["right", "Right"]]} />
                    </Field>
                  )}
                </Card>
              ))}
            </>
          )}
        </div>

        <div className="lg:sticky lg:top-6">
          <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-soft">Live preview</p>
          <Preview a={data} />
          <p className="mt-2 text-xs text-ink-soft">Save to publish. Public pages refresh within a minute.</p>
          <a href="/" target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs font-semibold text-gold-dark underline">Open website</a>
        </div>
      </div>
      <SaveBar onSave={save} saving={saving} dirty={dirty} />
    </div>
  );
}
