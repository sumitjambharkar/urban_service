"use client"
import { useEffect, useRef, useState } from "react"
import api from "@/libs/api"
import DataTable, { EditorLayout, Panel, PublishBox } from "@/admin/DataTable"
import { Field, Input, Badge, fmtDate, notify, notifyError } from "@/admin/ui"

const isLive = (img) => img.status !== "inactive"
const statusOf = (img) => (isLive(img) ? "active" : "inactive")
const STATUSES = [
  ["active", "Published"],
  ["inactive", "Hidden"],
]

export default function AdminGalleryPage() {
  const [images, setImages] = useState([])
  const [loading, setLoading] = useState(true)
  const [editor, setEditor] = useState(null) // { mode: "add" } | { mode: "edit", img }

  const fetchImages = async () => {
    try {
      const result = await api.get("/api/gallery")
      setImages(result.data)
    } catch (error) {
      notifyError(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchImages()
  }, [])

  const setStatus = async (ids, status) => {
    await Promise.all(ids.map((id) => api.put(`/api/gallery/${id}`, { status })))
    await fetchImages()
  }

  const removeMany = async (ids) => {
    await Promise.all(ids.map((id) => api.delete(`/api/gallery/${id}`)))
    await fetchImages()
  }

  const removeOne = async (img) => {
    try {
      await removeMany([img._id])
      notify("Photo deleted")
    } catch (error) {
      notifyError(error)
    }
  }

  const toggleOne = async (img) => {
    try {
      await setStatus([img._id], isLive(img) ? "inactive" : "active")
      notify(isLive(img) ? "Photo hidden" : "Photo published")
    } catch (error) {
      notifyError(error)
    }
  }

  const swap = async (a, b) => {
    if (!a || !b) return
    setImages((prev) => {
      const next = [...prev]
      const i = next.findIndex((t) => t._id === a._id)
      const j = next.findIndex((t) => t._id === b._id)
      ;[next[i], next[j]] = [{ ...next[j], order: a.order }, { ...next[i], order: b.order }]
      return next
    })
    try {
      await Promise.all([
        api.put(`/api/gallery/${a._id}`, { order: b.order }),
        api.put(`/api/gallery/${b._id}`, { order: a.order }),
      ])
    } catch (error) {
      notifyError(error)
    } finally {
      fetchImages()
    }
  }

  const columns = [
    {
      key: "image",
      label: "Image",
      className: "w-28",
      render: (img) => (
        <button type="button" onClick={() => setEditor({ mode: "edit", img })} aria-label="Open">
          <img src={img.image} alt={img.alt || ""} loading="lazy" className="h-14 w-20 rounded-s object-cover ring-1 ring-black/5" />
        </button>
      ),
    },
    {
      key: "title",
      label: "Caption",
      sort: (img) => img.alt || "",
      render: (img) => (
        <button type="button" onClick={() => setEditor({ mode: "edit", img })} className="text-left font-semibold text-navy hover:text-gold-dark">
          {img.alt || "(no caption)"}
        </button>
      ),
    },
    { key: "status", label: "Status", sort: (img) => statusOf(img), render: (img) => <Badge tone={isLive(img) ? "green" : "gray"}>{isLive(img) ? "Published" : "Hidden"}</Badge> },
    { key: "createdAt", label: "Uploaded", sort: (img) => img.createdAt, hideOnMobile: true, render: (img) => <span className="whitespace-nowrap text-xs text-ink-soft">{fmtDate(img.createdAt)}</span> },
  ]

  return (
    <>
      <div className={editor ? "hidden" : ""}>
        <DataTable
          title="Gallery"
          subtitle="Photos shown on the homepage gallery and the Gallery page."
          noun="photo"
          addLabel="Add New"
          onAdd={() => setEditor({ mode: "add" })}
          items={images}
          loading={loading}
          columns={columns}
          statuses={STATUSES}
          statusOf={statusOf}
          searchText={(img) => img.alt || ""}
          reorder={{ onSwap: swap }}
          defaultSort={{ key: "order", dir: "asc" }}
          rowActions={(img) => [
            { label: "Edit", onClick: () => setEditor({ mode: "edit", img }) },
            { label: isLive(img) ? "Hide" : "Publish", onClick: toggleOne },
            { label: "Delete", onClick: removeOne, danger: true, confirm: { title: "Delete this photo?", text: "It will disappear from the public gallery.", button: "Delete" } },
          ]}
          bulkActions={[
            { key: "active", label: "Publish", run: (ids) => setStatus(ids, "active") },
            { key: "inactive", label: "Hide", run: (ids) => setStatus(ids, "inactive") },
            { key: "delete", label: "Delete", run: removeMany, confirm: { title: "Delete {n} photo(s)?", text: "This cannot be undone.", button: "Delete" } },
          ]}
        />
      </div>

      {editor?.mode === "add" && <AddEditor onClose={() => setEditor(null)} onDone={() => { setEditor(null); fetchImages() }} />}
      {editor?.mode === "edit" && (
        <EditEditor
          key={editor.img._id}
          img={editor.img}
          onClose={() => setEditor(null)}
          onSaved={() => { setEditor(null); fetchImages() }}
        />
      )}
    </>
  )
}

function AddEditor({ onClose, onDone }) {
  const [queue, setQueue] = useState([]) // { id, file, preview, alt, state }
  const [status, setStatus] = useState("active")
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const inputRef = useRef(null)

  const add = (list) => {
    const files = Array.from(list || []).filter((f) => f.type.startsWith("image/"))
    setQueue((q) => [...q, ...files.map((file) => ({ id: `${file.name}-${file.size}-${Math.random()}`, file, preview: URL.createObjectURL(file), alt: "", state: "ready" }))])
  }

  const uploadAll = async () => {
    if (!queue.length) return notifyError("Add at least one photo")
    setUploading(true)
    let ok = 0
    for (const item of queue) {
      setQueue((q) => q.map((x) => (x.id === item.id ? { ...x, state: "uploading" } : x)))
      try {
        const fd = new FormData()
        fd.append("file", item.file)
        fd.append("alt", item.alt)
        const res = await api.post("/api/gallery", fd)
        const created = res.data?.data
        if (status === "inactive" && created?._id) await api.put(`/api/gallery/${created._id}`, { status: "inactive" })
        ok++
        setQueue((q) => q.filter((x) => x.id !== item.id))
      } catch (error) {
        setQueue((q) => q.map((x) => (x.id === item.id ? { ...x, state: "error" } : x)))
      }
    }
    setUploading(false)
    if (ok) {
      notify(`${ok} photo${ok > 1 ? "s" : ""} added`)
      onDone()
    } else {
      notifyError("Upload failed. Please try again.")
    }
  }

  return (
    <EditorLayout
      title="Add new photos"
      backLabel="All photos"
      onBack={onClose}
      main={
        <Panel title="Photos" hint="Drag and drop images, or browse. You can add several at once.">
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); add(e.dataTransfer.files) }}
            onClick={() => inputRef.current?.click()}
            className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-m border-2 border-dashed px-6 py-10 text-center transition ${dragging ? "border-gold bg-gold/10" : "border-border bg-cream/60 hover:border-gold"}`}
          >
            <p className="text-sm font-semibold text-navy">Drop images here or <span className="text-gold-dark underline">browse</span></p>
            <p className="text-xs text-ink-soft">JPG, PNG or WebP</p>
            <input ref={inputRef} type="file" accept="image/*" multiple hidden onChange={(e) => { add(e.target.files); e.target.value = "" }} />
          </div>

          {queue.length > 0 && (
            <ul className="mt-5 divide-y divide-border rounded-m border border-border">
              {queue.map((item) => (
                <li key={item.id} className="flex items-center gap-3 p-3">
                  <img src={item.preview} alt="" className="h-14 w-20 rounded-s object-cover" />
                  <Input placeholder="Caption (optional)" value={item.alt} disabled={uploading} onChange={(e) => setQueue((q) => q.map((x) => (x.id === item.id ? { ...x, alt: e.target.value } : x)))} />
                  <span className="w-24 shrink-0 text-right text-xs text-ink-soft">
                    {item.state === "uploading" ? "Uploading…" : item.state === "error" ? <span className="text-danger">Failed — retry</span> : "Ready"}
                  </span>
                  {!uploading && <button type="button" aria-label="Remove" onClick={() => setQueue((q) => q.filter((x) => x.id !== item.id))} className="text-xl leading-none text-ink-soft hover:text-danger">×</button>}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      }
      side={
        <PublishBox
          status={status}
          onStatus={setStatus}
          statusOptions={[["active", "Published (visible)"], ["inactive", "Hidden"]]}
          meta={[["Photos queued", String(queue.length)]]}
          onSave={uploadAll}
          saving={uploading}
          canSave={queue.length > 0}
          saveLabel={`Upload${queue.length ? ` ${queue.length}` : ""}`}
          onCancel={onClose}
        />
      }
    />
  )
}

function EditEditor({ img, onClose, onSaved }) {
  const [form, setForm] = useState({ alt: img.alt || "", status: img.status || "active" })
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setSaving(true)
    try {
      await api.put(`/api/gallery/${img._id}`, form)
      notify("Photo updated")
      onSaved()
    } catch (error) {
      notifyError(error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <EditorLayout
      title="Edit photo"
      backLabel="All photos"
      onBack={onClose}
      main={
        <>
          <Panel title="Preview">
            <img src={img.image} alt={form.alt} className="max-h-[480px] w-full rounded-m bg-cream object-contain" />
          </Panel>
          <Panel title="Details">
            <Field label="Caption / alt text" hint="Describes the photo for accessibility and search engines.">
              <Input value={form.alt} onChange={(e) => setForm({ ...form, alt: e.target.value })} />
            </Field>
          </Panel>
        </>
      }
      side={
        <PublishBox
          status={form.status}
          onStatus={(v) => setForm({ ...form, status: v })}
          statusOptions={[["active", "Published (visible)"], ["inactive", "Hidden"]]}
          meta={[["Uploaded", fmtDate(img.createdAt)]]}
          onSave={save}
          saving={saving}
          saveLabel="Save changes"
          onCancel={onClose}
        />
      }
    />
  )
}
