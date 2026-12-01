"use client"
import { useEffect, useState } from "react"
import { useParams } from "next/navigation"
import Link from "next/link"
import api from "@/libs/api"
import DataTable from "@/admin/DataTable"
import PackageEditor from "./PackageEditor"
import { Badge, fmtDate, notify, notifyError } from "@/admin/ui"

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

const STATUSES = [
  ["active", "Live"],
  ["inactive", "Hidden"],
]
const isLive = (p) => p.status !== "inactive"
const statusOf = (p) => (isLive(p) ? "active" : "inactive")

export default function AdminServicePackagesPage() {
  const { tileId } = useParams()
  const [tile, setTile] = useState(null)
  const [packages, setPackages] = useState([])
  const [loading, setLoading] = useState(true)
  const [editor, setEditor] = useState(null) // { mode: "add" } | { mode: "edit", pkg }

  const fetchPackages = async () => {
    try {
      const result = await api.get(`/api/service-packages?serviceTileId=${tileId}`)
      setPackages(result.data)
    } catch (error) {
      notifyError(error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    api.get(`/api/service-tiles/${tileId}`).then((r) => setTile(r.data)).catch(notifyError)
    fetchPackages()
  }, [tileId])

  const setStatus = async (ids, status) => {
    await Promise.all(ids.map((id) => api.put(`/api/service-packages/${id}`, { status })))
    await fetchPackages()
  }

  const removeMany = async (ids) => {
    await Promise.all(ids.map((id) => api.delete(`/api/service-packages/${id}`)))
    await fetchPackages()
  }

  const removeOne = async (pkg) => {
    try {
      await removeMany([pkg._id])
      notify("Package deleted")
    } catch (error) {
      notifyError(error)
    }
  }

  const toggleOne = async (pkg) => {
    try {
      await setStatus([pkg._id], isLive(pkg) ? "inactive" : "active")
      notify(isLive(pkg) ? "Package hidden" : "Package is now live")
    } catch (error) {
      notifyError(error)
    }
  }

  const swap = async (a, b) => {
    if (!a || !b) return
    setPackages((prev) => {
      const next = [...prev]
      const i = next.findIndex((t) => t._id === a._id)
      const j = next.findIndex((t) => t._id === b._id)
      ;[next[i], next[j]] = [{ ...next[j], order: a.order }, { ...next[i], order: b.order }]
      return next
    })
    try {
      await Promise.all([
        api.put(`/api/service-packages/${a._id}`, { order: b.order }),
        api.put(`/api/service-packages/${b._id}`, { order: a.order }),
      ])
    } catch (error) {
      notifyError(error)
    } finally {
      fetchPackages()
    }
  }

  const columns = [
    {
      key: "image",
      label: "Image",
      className: "w-24",
      render: (p) => <img src={p.image} alt="" loading="lazy" className="h-14 w-20 rounded-s object-cover ring-1 ring-black/5" />,
    },
    {
      key: "title",
      label: "Title",
      sort: (p) => p.title,
      render: (p) => (
        <div className="min-w-0">
          <button type="button" onClick={() => setEditor({ mode: "edit", pkg: p })} className="text-left font-semibold text-navy hover:text-gold-dark">{p.title}</button>
          <p className="text-xs text-ink-soft">/{tile?.href}/{p.slug}</p>
        </div>
      ),
    },
    { key: "price", label: "Price", sort: (p) => p.price || "", hideOnMobile: true, render: (p) => <span className="text-sm text-navy">{p.price || "—"}</span> },
    { key: "timing", label: "Timing", hideOnMobile: true, render: (p) => <span className="text-xs text-ink-soft">{p.timing || "—"}</span> },
    { key: "status", label: "Status", sort: (p) => statusOf(p), render: (p) => <Badge tone={isLive(p) ? "green" : "gray"}>{isLive(p) ? "Live" : "Hidden"}</Badge> },
    { key: "createdAt", label: "Created", sort: (p) => p.createdAt, hideOnMobile: true, render: (p) => <span className="whitespace-nowrap text-xs text-ink-soft">{fmtDate(p.createdAt)}</span> },
  ]

  return (
    <>
      <div className={editor ? "hidden" : ""}>
      <DataTable
        title={`Packages${tile ? ` — ${tile.title}` : ""}`}
        subtitle={tile ? `Shown on /${tile.href}. Each package has its own detail page.` : "Loading category…"}
        noun="package"
        addLabel="Add New"
        onAdd={() => setEditor({ mode: "add" })}
        headerExtra={<Link href="/admin/service-tiles" className="text-sm font-semibold text-gold-dark no-underline hover:text-navy">← Service Tiles</Link>}
        items={packages}
        loading={loading}
        columns={columns}
        statuses={STATUSES}
        statusOf={statusOf}
        searchText={(p) => `${p.title} ${p.slug} ${p.description || ""} ${p.price || ""}`}
        reorder={{ onSwap: swap }}
        defaultSort={{ key: "order", dir: "asc" }}
        rowActions={(p) => [
          { label: "Edit", onClick: () => setEditor({ mode: "edit", pkg: p }) },
          { label: isLive(p) ? "Hide" : "Make live", onClick: toggleOne },
          ...(tile ? [{ label: "View", href: `/${tile.href}/${p.slug}`, external: true }] : []),
          { label: "Delete", onClick: removeOne, danger: true, confirm: { title: `Delete "${p.title}"?`, text: "This cannot be undone.", button: "Delete" } },
        ]}
        bulkActions={[
          { key: "active", label: "Make live", run: (ids) => setStatus(ids, "active") },
          { key: "inactive", label: "Hide", run: (ids) => setStatus(ids, "inactive") },
          { key: "delete", label: "Delete", run: removeMany, confirm: { title: "Delete {n} package(s)?", text: "This cannot be undone.", button: "Delete" } },
        ]}
      />
      </div>

      {editor && (
        <PackageEditor
          key={editor.pkg?._id || "new"}
          mode={editor.mode}
          pkg={editor.pkg}
          tileId={tileId}
          onClose={() => setEditor(null)}
          onDone={() => { setEditor(null); fetchPackages() }}
        />
      )}
    </>
  )
}
