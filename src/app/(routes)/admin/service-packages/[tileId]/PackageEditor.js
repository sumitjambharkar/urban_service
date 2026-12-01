"use client"
import { useRef, useState } from "react"
import slugify from "slugify"
import api from "@/libs/api"
import { EditorLayout, Panel, PublishBox, SideBox } from "@/admin/DataTable"
import { Field, Input, Textarea, fmtDate, notify, notifyError } from "@/admin/ui"

const toSlug = (s) => slugify(s || "", { lower: true, strict: true })

const emptyForm = {
  title: "",
  slug: "",
  description: "",
  price: "",
  priceOptions: "",
  timing: "",
  phone: "",
  whatsapp: "",
  supportNumber: "",
  freeHomeVisit: true,
  detailsSummary: "We Do",
  detailsBody: "",
  status: "active",
}

// Full-page add / edit screen for a service package (no pop-ups).
export default function PackageEditor({ mode, pkg, tileId, onClose, onDone }) {
  const editing = mode === "edit"
  const [form, setForm] = useState(
    editing
      ? {
          title: pkg.title,
          slug: pkg.slug,
          description: pkg.description || "",
          price: pkg.price || "",
          priceOptions: (pkg.priceOptions || []).join("\n"),
          timing: pkg.timing || "",
          phone: pkg.phone || "",
          whatsapp: pkg.whatsapp || "",
          supportNumber: pkg.supportNumber || "",
          freeHomeVisit: pkg.freeHomeVisit !== false,
          detailsSummary: pkg.detailsSummary || "We Do",
          detailsBody: pkg.detailsBody || "",
          status: pkg.status || "active",
        }
      : emptyForm
  )
  const [slugTouched, setSlugTouched] = useState(editing)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(editing ? pkg.image : null)
  const [dragging, setDragging] = useState(false)
  const [saving, setSaving] = useState(false)
  const inputRef = useRef(null)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const pick = (f) => {
    if (!f || !f.type.startsWith("image/")) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  const save = async () => {
    if (!form.title || !form.slug || (!editing && !file)) return notifyError("Title, slug and an image are required")
    setSaving(true)
    try {
      if (editing) {
        await api.put(`/api/service-packages/${pkg._id}`, {
          ...form,
          priceOptions: form.priceOptions.split("\n").map((l) => l.trim()).filter(Boolean),
        })
        notify("Package updated")
      } else {
        const fd = new FormData()
        fd.append("file", file)
        fd.append("serviceTileId", tileId)
        Object.entries(form).forEach(([k, v]) => fd.append(k, v))
        const res = await api.post("/api/service-packages", fd)
        const created = res.data?.data || res.data
        if (form.status === "inactive" && created?._id) await api.put(`/api/service-packages/${created._id}`, { status: "inactive" })
        notify("Package added")
      }
      onDone()
    } catch (error) {
      notifyError(error?.response?.data?.error || error?.response?.data?.message || error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <EditorLayout
      title={editing ? `Edit package — ${pkg.title}` : "Add new package"}
      backLabel="All packages"
      onBack={onClose}
      main={
        <>
          <Panel title="Basics">
            <div className="grid gap-x-4 md:grid-cols-2">
              <Field label="Title">
                <Input placeholder="Classic - 1 BHK Home Cleaning" value={form.title} onChange={(e) => {
                  const title = e.target.value
                  setForm((f) => ({ ...f, title, slug: slugTouched ? f.slug : toSlug(title) }))
                }} />
              </Field>
              <Field label="URL slug" hint={`/…/${form.slug || "your-slug"}`}>
                <Input value={form.slug} onChange={(e) => { setSlugTouched(true); setForm({ ...form, slug: toSlug(e.target.value) }) }} />
              </Field>
            </div>
            <Field label="Description"><Textarea rows={3} value={form.description} onChange={set("description")} /></Field>
          </Panel>

          <Panel title="Pricing and timing">
            <div className="grid gap-x-4 md:grid-cols-2">
              <Field label="Price"><Input placeholder="₹ 1,800 To ₹ 2,500" value={form.price} onChange={set("price")} /></Field>
              <Field label="Timing"><Input placeholder="3 - 5 Working Hours" value={form.timing} onChange={set("timing")} /></Field>
            </div>
            <Field label="Extra price lines" hint="One per line, e.g. 2BHK : ₹2,499 To ₹2,999">
              <Textarea rows={3} value={form.priceOptions} onChange={set("priceOptions")} />
            </Field>
          </Panel>

          <Panel title="Contact" hint="Shown as Call / WhatsApp buttons on the package page.">
            <div className="grid gap-x-4 md:grid-cols-3">
              <Field label="Phone"><Input placeholder="8097489471" value={form.phone} onChange={set("phone")} /></Field>
              <Field label="WhatsApp"><Input placeholder="918097489471" value={form.whatsapp} onChange={set("whatsapp")} /></Field>
              <Field label="Support number"><Input value={form.supportNumber} onChange={set("supportNumber")} /></Field>
            </div>
          </Panel>

          <Panel title="Details">
            <Field label="Section heading"><Input placeholder="We Do" value={form.detailsSummary} onChange={set("detailsSummary")} /></Field>
            <Field label="What’s included / terms"><Textarea rows={6} value={form.detailsBody} onChange={set("detailsBody")} /></Field>
            <label className="flex items-center gap-2 text-sm font-semibold text-ink">
              <input type="checkbox" checked={form.freeHomeVisit} onChange={(e) => setForm({ ...form, freeHomeVisit: e.target.checked })} />
              Free home visit
            </label>
          </Panel>
        </>
      }
      side={
        <>
          <PublishBox
            status={form.status}
            onStatus={(v) => setForm({ ...form, status: v })}
            statusOptions={[["active", "Live (visible)"], ["inactive", "Hidden"]]}
            meta={editing ? [["Created", fmtDate(pkg.createdAt)]] : []}
            onSave={save}
            saving={saving}
            saveLabel={editing ? "Save changes" : "Add package"}
            onCancel={onClose}
          />
          <SideBox title="Package image">
            <div
              onDragOver={(e) => { if (!editing) { e.preventDefault(); setDragging(true) } }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { if (!editing) { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]) } }}
              onClick={() => !editing && inputRef.current?.click()}
              className={`flex h-40 items-center justify-center overflow-hidden rounded-m border-2 border-dashed text-center transition ${editing ? "border-border" : "cursor-pointer"} ${dragging ? "border-gold bg-gold/10" : "border-border bg-cream/60 hover:border-gold"}`}
            >
              {preview ? (
                <img src={preview} alt="Package" className="h-full w-full object-cover" />
              ) : (
                <div>
                  <p className="text-sm font-semibold text-navy">Upload image</p>
                  <p className="text-xs text-ink-soft">Drop an image or click</p>
                </div>
              )}
              <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files[0])} />
            </div>
            {!editing && preview && <button type="button" onClick={() => inputRef.current?.click()} className="mt-2 text-xs font-semibold text-gold-dark underline">Change image</button>}
            {editing && <p className="mt-2 text-xs text-ink-soft">To use a different image, add a new package and delete this one.</p>}
          </SideBox>
        </>
      }
    />
  )
}
