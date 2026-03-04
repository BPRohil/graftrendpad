import React, { useState, useRef } from "react"
import { ChevronDown, Plus, Trash2, ArrowLeft, Download, Upload, GripVertical } from "lucide-react"
import { KELOMPOK_LIST } from "./data.js"

const YEARS = [2020, 2021, 2022, 2023, 2024, 2025, 2026]

const formatIDR = (val) => {
    if (!val && val !== 0) return ""
    return new Intl.NumberFormat("id-ID").format(val)
}

const parseIDR = (str) => {
    const cleaned = str.replace(/\./g, "").replace(/,/g, "").trim()
    const num = Number(cleaned)
    return isNaN(num) ? 0 : num
}

// ── Add/Edit Row Modal ───────────────────────────────────────────────────────
const RowModal = ({ initial, allOPDs, onSave, onClose }) => {
    const [form, setForm] = useState(
        initial || {
            id: "",
            category: "",
            opd: "",
            kelompok: KELOMPOK_LIST[1],
            2020: 0, 2021: 0, 2022: 0, 2023: 0, 2024: 0, 2025: 0, 2026: 0,
        }
    )

    const handleSave = () => {
        if (!form.category.trim()) return alert("Nama kategori tidak boleh kosong")
        if (!form.id) {
            form.id = form.category.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "")
        }
        onSave(form)
    }

    return (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
                <div className="p-6 border-b border-orange-100">
                    <h3 className="text-lg font-bold text-orange-800">
                        {initial ? "Edit Kategori" : "Tambah Kategori Baru"}
                    </h3>
                </div>
                <div className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-semibold text-orange-700 mb-1">Nama Kategori</label>
                        <input
                            value={form.category}
                            onChange={(e) => setForm({ ...form, category: e.target.value })}
                            className="w-full px-3 py-2 border-2 border-orange-200 rounded-xl outline-none focus:border-orange-400 text-sm"
                            placeholder="cth. Pajak Reklame"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-semibold text-orange-700 mb-1">Kelompok</label>
                            <div className="relative">
                                <select
                                    value={form.kelompok}
                                    onChange={(e) => setForm({ ...form, kelompok: e.target.value })}
                                    className="appearance-none w-full px-3 py-2 pr-8 border-2 border-orange-200 rounded-xl outline-none focus:border-orange-400 text-sm cursor-pointer"
                                >
                                    {KELOMPOK_LIST.map((k) => <option key={k} value={k}>{k}</option>)}
                                </select>
                                <ChevronDown className="absolute right-2 top-2.5 h-4 w-4 text-orange-400 pointer-events-none" />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-semibold text-orange-700 mb-1">OPD</label>
                            <input
                                value={form.opd}
                                onChange={(e) => setForm({ ...form, opd: e.target.value })}
                                list="opd-list"
                                className="w-full px-3 py-2 border-2 border-orange-200 rounded-xl outline-none focus:border-orange-400 text-sm"
                                placeholder="Nama OPD"
                            />
                            <datalist id="opd-list">
                                {allOPDs.map((o) => <option key={o} value={o} />)}
                            </datalist>
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-orange-700 mb-2">Nilai per Tahun (IDR)</label>
                        <div className="grid grid-cols-2 gap-3">
                            {YEARS.map((y) => (
                                <div key={y}>
                                    <label className="block text-xs text-orange-500 mb-0.5">{y}</label>
                                    <input
                                        defaultValue={formatIDR(form[y])}
                                        onBlur={(e) => setForm({ ...form, [y]: parseIDR(e.target.value) })}
                                        className="w-full px-3 py-2 border-2 border-orange-200 rounded-xl outline-none focus:border-orange-400 text-sm text-right"
                                        placeholder="0"
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="p-6 border-t border-orange-100 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 rounded-xl border-2 border-orange-200 text-orange-700 text-sm font-medium hover:bg-orange-50 transition-all"
                    >
                        Batal
                    </button>
                    <button
                        onClick={handleSave}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-white text-sm font-medium hover:from-orange-600 hover:to-amber-600 transition-all shadow-md"
                    >
                        Simpan
                    </button>
                </div>
            </div>
        </div>
    )
}

// ── Main DataManager ─────────────────────────────────────────────────────────
const DataManager = ({ rawData, targetData, setRawData, setTargetData, onBack }) => {
    const [activeTab, setActiveTab] = useState("realisasi")
    const [filterKelompok, setFilterKelompok] = useState("Semua")
    const [modal, setModal] = useState(null) // null | { mode: "add" | "edit", item, isTarget }
    const [deleteConfirm, setDeleteConfirm] = useState(null) // id to delete
    const importRef = useRef()
    const [draggingId, setDraggingId] = useState(null)
    const [overId, setOverId] = useState(null)
    const dragIdRef = useRef(null)

    const data = activeTab === "realisasi" ? rawData : targetData
    const setData = activeTab === "realisasi" ? setRawData : setTargetData

    const filtered = filterKelompok === "Semua"
        ? data
        : data.filter((d) => d.kelompok === filterKelompok)

    const allOPDs = [...new Set(rawData.map((d) => d.opd).filter((o) => o && o !== "-"))].sort()

    // ── Inline cell edit ──────────────────────────────────────────────────────
    const handleCellEdit = (id, year, rawValue) => {
        const num = parseIDR(rawValue)
        setData((prev) => prev.map((row) => row.id === id ? { ...row, [year]: num } : row))
    }

    // ── Add / Edit save ───────────────────────────────────────────────────────
    const handleModalSave = (form) => {
        if (modal.mode === "add") {
            setData((prev) => [...prev, form])
            // Mirror new row (with zeros) to the other dataset
            const other = activeTab === "realisasi" ? targetData : rawData
            const setOther = activeTab === "realisasi" ? setTargetData : setRawData
            if (!other.find((r) => r.id === form.id)) {
                setOther((prev) => [...prev, { ...form, 2020: 0, 2021: 0, 2022: 0, 2023: 0, 2024: 0, 2025: 0 }])
            }
        } else {
            setData((prev) => prev.map((r) => r.id === form.id ? form : r))
        }
        setModal(null)
    }

    // ── Delete ────────────────────────────────────────────────────────────────
    const handleDelete = (id) => {
        setRawData((prev) => prev.filter((r) => r.id !== id))
        setTargetData((prev) => prev.filter((r) => r.id !== id))
        setDeleteConfirm(null)
    }

    // ── Drag & Drop reorder ───────────────────────────────────────────────────
    const handleDragStart = (e, id) => {
        dragIdRef.current = id
        setDraggingId(id)
        e.dataTransfer.effectAllowed = "move"
    }

    const handleDragOver = (e, id) => {
        e.preventDefault()
        if (id !== dragIdRef.current) setOverId(id)
    }

    const handleDrop = (e, id) => {
        e.preventDefault()
        const fromId = dragIdRef.current
        if (!fromId || fromId === id) { setDraggingId(null); setOverId(null); return }
        const reorder = (arr) => {
            const result = [...arr]
            const fromIdx = result.findIndex((r) => r.id === fromId)
            const toIdx = result.findIndex((r) => r.id === id)
            if (fromIdx === -1 || toIdx === -1) return arr
            const [item] = result.splice(fromIdx, 1)
            result.splice(toIdx, 0, item)
            return result
        }
        setRawData(reorder)
        setTargetData(reorder)
        setDraggingId(null)
        setOverId(null)
        dragIdRef.current = null
    }

    const handleDragEnd = () => {
        setDraggingId(null)
        setOverId(null)
        dragIdRef.current = null
    }

    // ── Export JSON ───────────────────────────────────────────────────────────
    const handleExport = () => {
        const blob = new Blob(
            [JSON.stringify({ rawData, targetData }, null, 2)],
            { type: "application/json" }
        )
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `pad-data-${new Date().toISOString().slice(0, 10)}.json`
        a.click()
        URL.revokeObjectURL(url)
    }

    // ── Import JSON ───────────────────────────────────────────────────────────
    const handleImport = (e) => {
        const file = e.target.files[0]
        if (!file) return
        const reader = new FileReader()
        reader.onload = (ev) => {
            try {
                const parsed = JSON.parse(ev.target.result)
                if (parsed.rawData && parsed.targetData) {
                    setRawData(parsed.rawData)
                    setTargetData(parsed.targetData)
                    alert("Data berhasil diimport!")
                } else {
                    alert("Format file JSON tidak valid.")
                }
            } catch {
                alert("Gagal membaca file JSON.")
            }
        }
        reader.readAsText(file)
        e.target.value = ""
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-orange-50 via-amber-50 to-yellow-50 p-4 md:p-6">
            <div className="max-w-7xl mx-auto">

                {/* Top bar */}
                <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
                    <button
                        onClick={onBack}
                        className="flex items-center gap-2 px-4 py-2 bg-white border-2 border-orange-200 rounded-xl text-orange-700 font-medium text-sm hover:bg-orange-50 transition-all shadow-sm"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Kembali ke Dashboard
                    </button>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={handleExport}
                            className="flex items-center gap-2 px-4 py-2 bg-white border-2 border-green-300 rounded-xl text-green-700 font-medium text-sm hover:bg-green-50 transition-all shadow-sm"
                        >
                            <Download className="h-4 w-4" />
                            Export JSON
                        </button>
                        <button
                            onClick={() => importRef.current.click()}
                            className="flex items-center gap-2 px-4 py-2 bg-white border-2 border-blue-300 rounded-xl text-blue-700 font-medium text-sm hover:bg-blue-50 transition-all shadow-sm"
                        >
                            <Upload className="h-4 w-4" />
                            Import JSON
                        </button>
                        <input ref={importRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
                    </div>
                </div>

                {/* Card */}
                <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-2xl border border-orange-200 overflow-hidden">
                    {/* Card header */}
                    <div className="px-6 py-4 bg-gradient-to-r from-orange-100 to-amber-100 border-b border-orange-200 flex items-center justify-between flex-wrap gap-3">
                        <h1 className="text-xl font-bold text-orange-800">Kelola Data PAD</h1>
                        <div className="flex items-center gap-2 flex-wrap">
                            {/* Tabs */}
                            <div className="flex rounded-xl border-2 border-orange-200 overflow-hidden">
                                {["realisasi", "target"].map((tab) => (
                                    <button
                                        key={tab}
                                        onClick={() => setActiveTab(tab)}
                                        className={`px-4 py-1.5 text-sm font-semibold transition-all capitalize ${
                                            activeTab === tab
                                                ? "bg-orange-500 text-white"
                                                : "bg-white text-orange-600 hover:bg-orange-50"
                                        }`}
                                    >
                                        {tab === "realisasi" ? "Realisasi" : "Target"}
                                    </button>
                                ))}
                            </div>
                            {/* Kelompok filter */}
                            <div className="relative">
                                <select
                                    value={filterKelompok}
                                    onChange={(e) => setFilterKelompok(e.target.value)}
                                    className="appearance-none pl-3 pr-8 py-2 border-2 border-orange-200 rounded-xl text-orange-800 text-sm font-medium outline-none focus:border-orange-400 cursor-pointer bg-white"
                                >
                                    <option value="Semua">Semua Kelompok</option>
                                    {KELOMPOK_LIST.map((k) => <option key={k} value={k}>{k}</option>)}
                                </select>
                                <ChevronDown className="absolute right-2 top-2.5 h-4 w-4 text-orange-400 pointer-events-none" />
                            </div>
                            {/* Add button */}
                            <button
                                onClick={() => setModal({ mode: "add" })}
                                className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-orange-500 to-amber-500 text-white text-sm font-semibold rounded-xl hover:from-orange-600 hover:to-amber-600 transition-all shadow-md"
                            >
                                <Plus className="h-4 w-4" />
                                Tambah
                            </button>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto">
                        <table className="min-w-full text-sm">
                            <thead className="bg-orange-50 border-b-2 border-orange-200">
                                <tr>
                                    <th className="px-2 py-3 w-8"></th>
                                    <th className="px-4 py-3 text-left text-xs font-bold text-orange-700 uppercase tracking-wide w-36">Kelompok</th>
                                    <th className="px-4 py-3 text-left text-xs font-bold text-orange-700 uppercase tracking-wide w-40">OPD</th>
                                    <th className="px-4 py-3 text-left text-xs font-bold text-orange-700 uppercase tracking-wide min-w-[180px]">Nama Kategori</th>
                                    {YEARS.map((y) => (
                                        <th key={y} className="px-3 py-3 text-right text-xs font-bold text-orange-700 uppercase tracking-wide w-36">{y}</th>
                                    ))}
                                    <th className="px-3 py-3 text-center text-xs font-bold text-orange-700 uppercase tracking-wide w-20">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-orange-100">
                                {filtered.map((row, idx) => (
                                    <tr
                                        key={`${activeTab}-${row.id}`}
                                        draggable
                                        onDragStart={(e) => handleDragStart(e, row.id)}
                                        onDragOver={(e) => handleDragOver(e, row.id)}
                                        onDrop={(e) => handleDrop(e, row.id)}
                                        onDragEnd={handleDragEnd}
                                        className={[
                                            idx % 2 === 0 ? "bg-white" : "bg-orange-50/50",
                                            draggingId === row.id ? "opacity-40" : "",
                                            overId === row.id && draggingId !== row.id ? "border-t-2 border-orange-400 bg-orange-100" : "",
                                            "transition-colors",
                                        ].join(" ")}
                                    >
                                        <td className="px-2 py-2 cursor-grab active:cursor-grabbing text-orange-300 hover:text-orange-400">
                                            <GripVertical className="h-4 w-4" />
                                        </td>
                                        <td className="px-4 py-2">
                                            <span className="inline-block px-2 py-0.5 rounded-lg bg-orange-100 text-orange-700 text-xs font-semibold">
                                                {row.kelompok}
                                            </span>
                                        </td>
                                        <td className="px-4 py-2 text-xs text-gray-600">{row.opd}</td>
                                        <td className="px-4 py-2 font-semibold text-orange-900 text-xs">{row.category}</td>
                                        {YEARS.map((y) => (
                                            <td key={y} className="px-3 py-2">
                                                <input
                                                    defaultValue={formatIDR(row[y])}
                                                    onBlur={(e) => handleCellEdit(row.id, y, e.target.value)}
                                                    className="w-full text-right bg-transparent border-b border-transparent hover:border-orange-300 focus:border-orange-500 outline-none text-xs text-orange-800 font-medium py-0.5 transition-all"
                                                />
                                            </td>
                                        ))}
                                        <td className="px-3 py-2 text-center">
                                            <button
                                                onClick={() => setDeleteConfirm(row.id)}
                                                className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 hover:text-red-600 transition-all"
                                                title="Hapus"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {filtered.length === 0 && (
                                    <tr>
                                        <td colSpan={10} className="px-4 py-8 text-center text-orange-400 text-sm">
                                            Tidak ada data untuk kelompok ini.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <p className="text-center text-xs text-orange-400 mt-4">
                    {data.length} kategori · Klik langsung pada angka untuk mengedit · Perubahan berlaku setelah kembali ke dashboard
                </p>
            </div>

            {/* Add/Edit Modal */}
            {modal && (
                <RowModal
                    initial={modal.mode === "edit" ? modal.item : null}
                    allOPDs={allOPDs}
                    onSave={handleModalSave}
                    onClose={() => setModal(null)}
                />
            )}

            {/* Delete confirm */}
            {deleteConfirm && (
                <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
                    <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm">
                        <h3 className="text-lg font-bold text-red-700 mb-2">Hapus Kategori?</h3>
                        <p className="text-sm text-gray-600 mb-6">
                            Kategori ini akan dihapus dari data Realisasi <strong>dan</strong> Target sekaligus. Tindakan ini tidak bisa dibatalkan.
                        </p>
                        <div className="flex gap-3 justify-end">
                            <button
                                onClick={() => setDeleteConfirm(null)}
                                className="px-4 py-2 rounded-xl border-2 border-gray-200 text-gray-600 text-sm font-medium hover:bg-gray-50"
                            >
                                Batal
                            </button>
                            <button
                                onClick={() => handleDelete(deleteConfirm)}
                                className="px-4 py-2 rounded-xl bg-red-500 text-white text-sm font-medium hover:bg-red-600 transition-all"
                            >
                                Hapus
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export default DataManager
