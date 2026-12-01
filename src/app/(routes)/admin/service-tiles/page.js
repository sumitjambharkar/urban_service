"use client"
import { useEffect, useRef, useState } from "react"
import api from "@/libs/api"
import DataTable, { EditorLayout, Panel, PublishBox, SideBox } from "@/admin/DataTable"
import { Field, Input, Textarea, Badge, fmtDate, notify, notifyError } from "@/admin/ui"

const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
const isLive = (t) => t.status !== "inactive"
const statusOf = (t) => (isLive(t) ? "active" : "inactive")
const STATUSES = [
  ["active", "Live"],
  ["inactive", "Hidden"],
]

export default function AdminServiceTilesPage() {
  const [tiles, setTiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [editor, setEditor] = useState(null) // { mode: "add" } | { mode: "edit", tile }

  const fetchTiles = async () => {
    try {
      const result = await api.get("/api/service-tiles")
      setTiles(result.data)
    } catch (error) {
      notifyError(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTiles()
  }, [])

  const setStatus = async (ids, status) => {
    await Promise.all(ids.map((id) => api.put(`/api/service-tiles/${id}`, { status })))
    await fetchTiles()
  }

  const removeMany = async (ids) => {
    await Promise.all(ids.map((id) => api.delete(`/api/service-tiles/${id}`)))
    await fetchTiles()
  }

  const removeOne = async (tile) => {
    try {
      await removeMany([tile._id])
      notify("Service deleted")
    } catch (error) {
      notifyError(error)
    }
  }

  const toggleOne = async (tile) => {
    try {
      await setStatus([tile._id], isLive(tile) ? "inactive" : "active")
      notify(isLive(tile) ? "Service hidden from website" : "Service is now live")
    } catch (error) {
      notifyError(error)
    }
  }

  const swap = async (a, b) => {
    if (!a || !b) return
    setTiles((prev) => {
      const next = [...prev]
      const i = next.findIndex((t) => t._id === a._id)
      const j = next.findIndex((t) => t._id === b._id)
      ;[next[i], next[j]] = [{ ...next[j], order: a.order }, { ...next[i], order: b.order }]
      return next
    })
    try {
      await Promise.all([
        api.put(`/api/service-tiles/${a._id}`, { order: b.order }),
        api.put(`/api/service-tiles/${b._id}`, { order: a.order }),
      ])
    } catch (error) {
      notifyError(error)
    } finally {
      fetchTiles()
    }
  }

  const columns = [
    {
      key: "icon",
      label: "Icon",
      className: "w-20",
      render: (t) => <img src={t.icon} alt="" className="h-12 w-12 rounded-xl bg-gradient-to-br from-cream to-gold/20 object-contain p-2 ring-1 ring-gold/20" />,
    },
    {
      key: "title",
      label: "Title",
      sort: (t) => t.title,
      render: (t) => (
        <div className="min-w-0">
          <button type="button" onClick={() => setEditor({ mode: "edit", tile: t })} className="text-left font-semibold text-navy hover:text-gold-dark">{t.title}</button>
          <p className="text-xs text-ink-soft">/{t.href}</p>
        </div>
      ),
    },
    { key: "description", label: "Description", hideOnMobile: true, className: "max-w-[280px]", render: (t) => <p className="line-clamp-2 text-ink-soft">{t.description}</p> },
    { key: "status", label: "Status", sort: (t) => statusOf(t), render: (t) => <Badge tone={isLive(t) ? "green" : "gray"}>{isLive(t) ? "Live" : "Hidden"}</Badge> },
    { key: "createdAt", label: "Created", sort: (t) => t.createdAt, hideOnMobile: true, render: (t) => <span className="whitespace-nowrap text-xs text-ink-soft">{fmtDate(t.createdAt)}</span> },
  ]

  const closeEditor = () => setEditor(null)

  return (
    <>
      <div className={editor ? "hidden" : ""}>
        <DataTable
          title="Service Tiles"
          subtitle="The services shown on the homepage and Services page."
          noun="service"
          addLabel="Add New"
          onAdd={() => setEditor({ mode: "add" })}
          items={tiles}
          loading={loading}
          columns={columns}
          statuses={STATUSES}
          statusOf={statusOf}
          searchText={(t) => `${t.title} ${t.description} ${t.href}`}
          reorder={{ onSwap: swap }}
          defaultSort={{ key: "order", dir: "asc" }}
          rowActions={(t) => [
            { label: "Edit", onClick: () => setEditor({ mode: "edit", tile: t }) },
            { label: isLive(t) ? "Hide" : "Make live", onClick: toggleOne },
            { label: "Packages", href: `/admin/service-packages/${t._id}` },
            { label: "View", href: `/${t.href}`, external: true },
            { label: "Delete", onClick: removeOne, danger: true, confirm: { title: `Delete "${t.title}"?`, text: "Its packages will no longer be reachable. This cannot be undone.", button: "Delete" } },
          ]}
          bulkActions={[
            { key: "active", label: "Make live", run: (ids) => setStatus(ids, "active") },
            { key: "inactive", label: "Hide", run: (ids) => setStatus(ids, "inactive") },
            { key: "delete", label: "Delete", run: removeMany, confirm: { title: "Delete {n} service(s)?", text: "This cannot be undone.", button: "Delete" } },
          ]}
        />
      </div>

      {editor && (
        <TileEditor
          key={editor.tile?._id || "new"}
          mode={editor.mode}
          tile={editor.tile}
          onClose={closeEditor}
          onDone={() => { closeEditor(); fetchTiles() }}
        />
      )}
    </>
  )
}

function TileEditor({ mode, tile, onClose, onDone }) {
  const editing = mode === "edit"
  const [form, setForm] = useState({
    title: tile?.title || "",
    description: tile?.description || "",
    href: tile?.href || "",
    status: tile?.status || "active",
  })
  const [slugTouched, setSlugTouched] = useState(editing)
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(editing ? tile.icon : null)
  const [dragging, setDragging] = useState(false)
  const [saving, setSaving] = useState(false)
  const inputRef = useRef(null)

  const pick = (f) => {
    if (!f || !f.type.startsWith("image/")) return
    setFile(f)
    setPreview(URL.createObjectURL(f))
  }

  const save = async () => {
    if (!form.title || !form.description || !form.href || (!editing && !file)) {
      return notifyError(editing ? "Title, description and slug are required" : "Please add an icon and fill in every field")
    }
    setSaving(true)
    try {
      if (editing) {
        await api.put(`/api/service-tiles/${tile._id}`, form)
        notify("Service updated")
      } else {
        const fd = new FormData()
        fd.append("file", file)
        fd.append("title", form.title)
        fd.append("description", form.description)
        fd.append("href", form.href)
        const res = await api.post("/api/service-tiles", fd)
        const created = res.data?.data || res.data
        if (form.status === "inactive" && created?._id) await api.put(`/api/service-tiles/${created._id}`, { status: "inactive" })
        notify("Service added")
      }
      onDone()
    } catch (error) {
      notifyError(error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <EditorLayout
      title={editing ? `Edit service — ${tile.title}` : "Add new service"}
      backLabel="All services"
      onBack={onClose}
      main={
        <Panel title="Service details" hint="Shown as a card on the homepage and Services page.">
          <Field label="Title">
            <Input placeholder="e.g. Chandelier Cleaning" value={form.title} onChange={(e) => {
              const title = e.target.value
              setForm((f) => ({ ...f, title, href: slugTouched ? f.href : slugify(title) }))
            }} />
          </Field>
          <Field label="Short description" hint="One or two lines shown on the card.">
            <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <Field label="URL slug" hint={`Page address: /${form.href || "your-slug"}${editing ? " — changing this changes the page address." : ""}`}>
            <Input value={form.href} onChange={(e) => { setSlugTouched(true); setForm({ ...form, href: slugify(e.target.value) }) }} />
          </Field>
        </Panel>
      }
      side={
        <>
          <PublishBox
            status={form.status}
            onStatus={(v) => setForm({ ...form, status: v })}
            statusOptions={[["active", "Live (visible)"], ["inactive", "Hidden"]]}
            meta={editing ? [["Created", fmtDate(tile.createdAt)]] : []}
            onSave={save}
            saving={saving}
            saveLabel={editing ? "Save changes" : "Add service"}
            onCancel={onClose}
          />
          <SideBox title="Icon">
            <div
              onDragOver={(e) => { if (!editing) { e.preventDefault(); setDragging(true) } }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { if (!editing) { e.preventDefault(); setDragging(false); pick(e.dataTransfer.files[0]) } }}
              onClick={() => !editing && inputRef.current?.click()}
              className={`flex h-36 flex-col items-center justify-center gap-1 rounded-m border-2 border-dashed text-center transition ${editing ? "border-border" : "cursor-pointer"} ${dragging ? "border-gold bg-gold/10" : "border-border bg-cream/60 hover:border-gold"}`}
            >
              {preview ? (
                <img src={preview} alt="Icon" className="h-24 w-24 rounded-2xl bg-white object-contain p-3 shadow-s" />
              ) : (
                <>
                  <span className="text-sm font-semibold text-navy">Upload icon</span>
                  <span className="text-xs text-ink-soft">Drop an image or click</span>
                </>
              )}
              <input ref={inputRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files[0])} />
            </div>
            {!editing && preview && <button type="button" onClick={() => inputRef.current?.click()} className="mt-2 text-xs font-semibold text-gold-dark underline">Change image</button>}
            {editing && <p className="mt-2 text-xs text-ink-soft">To use a different icon, add a new service and delete this one.</p>}
          </SideBox>
        </>
      }
    />
  )
}
