"use client";

import React, { useEffect, useState, useRef, useMemo } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  UploadCloud,
  FileSpreadsheet,
  Download,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRight,
  History,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { getApiBaseUrl, getAdminAuthHeaders } from "@/lib/apiBase";

const API = getApiBaseUrl();
const BATCH_SIZE = 50;

type FieldDef = {
  key: string;
  label: string;
  required: boolean;
  type: string;
};

type ImportMode = "create" | "update" | "upsert";

type PreviewRow = {
  row: number;
  sku: string;
  title: string;
  action: "create" | "update" | "skip";
  status: "valid" | "warning" | "error";
  errors: string[];
  warnings: string[];
  reasons: string[];
};

type ImportResultRow = {
  row: number;
  sku: string;
  title: string;
  outcome: "created" | "updated" | "skipped" | "failed";
  reasons: string[];
};

type ImportLogEntry = {
  _id: string;
  adminEmail: string;
  adminName: string;
  filename: string;
  fileType: string;
  mode: string;
  validOnly: boolean;
  totalRows: number;
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  failedCount: number;
  createdAt: string;
};

function csvSafeCell(val: unknown) {
  const s = val === null || val === undefined ? "" : String(val);
  const needsPrefix = /^[=+\-@\t\r]/.test(s);
  const safe = needsPrefix ? `'${s}` : s;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export default function AdminBulkProductsPage() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [dragActive, setDragActive] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [validating, setValidating] = useState(false);
  const [importing, setImporting] = useState(false);

  // Parsed file state
  const [filename, setFilename] = useState("");
  const [fileType, setFileType] = useState<"xlsx" | "csv" | "json">("xlsx");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, unknown>[]>([]);
  const [fields, setFields] = useState<FieldDef[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});

  // Validation / preview state
  const [mode, setMode] = useState<ImportMode>("upsert");
  const [validOnly, setValidOnly] = useState(true);
  const [previewRows, setPreviewRows] = useState<PreviewRow[]>([]);
  const [previewSummary, setPreviewSummary] = useState({
    total: 0,
    valid: 0,
    warning: 0,
    error: 0,
  });
  const [previewFilter, setPreviewFilter] = useState<"all" | "valid" | "warning" | "error">("all");

  // Import execution / result report
  const [progress, setProgress] = useState(0);
  const [resultCounts, setResultCounts] = useState({
    created: 0,
    updated: 0,
    skipped: 0,
    failed: 0,
  });
  const [resultRows, setResultRows] = useState<ImportResultRow[]>([]);

  // Import logs
  const [logs, setLogs] = useState<ImportLogEntry[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [showLogs, setShowLogs] = useState(false);

  const loadLogs = async () => {
    setLoadingLogs(true);
    try {
      const res = await fetch(`${API}/api/admin/products/bulk/logs`, {
        credentials: "include",
        headers: { ...getAdminAuthHeaders() },
      });
      if (res.ok) {
        const data = await res.json();
        setLogs(Array.isArray(data) ? data : []);
      }
    } catch {
      // silent
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const duplicateTargets = useMemo(() => {
    const counts: Record<string, number> = {};
    Object.values(mapping).forEach((val) => {
      if (val) counts[val] = (counts[val] || 0) + 1;
    });
    return new Set(Object.keys(counts).filter((k) => counts[k] > 1));
  }, [mapping]);

  const downloadTemplate = async (format: "xlsx" | "csv") => {
    try {
      const res = await fetch(
        `${API}/api/admin/products/bulk/template?format=${format}`,
        {
          credentials: "include",
          headers: { ...getAdminAuthHeaders() },
        }
      );
      if (!res.ok) {
        throw new Error("Failed to download template");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ionyx-products-template.${format}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${format.toUpperCase()} template`);
    } catch (err: any) {
      toast.error(err?.message || "Template download failed");
    }
  };

  const handleFile = async (file: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("File exceeds 5 MB limit");
      return;
    }

    const ext = file.name.split(".").pop()?.toLowerCase() || "";
    if (!["xlsx", "csv", "json"].includes(ext)) {
      toast.error("Please upload an .xlsx, .csv, or .json file");
      return;
    }

    setParsing(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`${API}/api/admin/products/bulk/parse`, {
        method: "POST",
        credentials: "include",
        headers: { ...getAdminAuthHeaders() },
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || "Failed to parse file");
      }

      setFilename(data.filename || file.name);
      setFileType(data.fileType || (ext as "xlsx" | "csv" | "json"));
      setHeaders(data.headers || []);
      setRawRows(data.rows || []);
      setFields(data.fields || []);
      setMapping(data.suggestedMapping || {});
      setPreviewRows([]);
      setResultRows([]);
      setStep(2);
      toast.success(`Parsed ${data.totalRows} rows from ${file.name}`);
    } catch (err: any) {
      toast.error(err?.message || "Could not read file");
    } finally {
      setParsing(false);
    }
  };

  const runValidation = async (targetMode: ImportMode = mode) => {
    if (duplicateTargets.size > 0) {
      toast.error("Each schema field can only be mapped to one column");
      return;
    }

    setValidating(true);
    try {
      const res = await fetch(`${API}/api/admin/products/bulk/validate`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...getAdminAuthHeaders(),
        },
        body: JSON.stringify({
          rows: rawRows,
          mapping,
          mode: targetMode,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.message || "Validation failed");
      }

      setPreviewRows(data.rows || []);
      setPreviewSummary(data.summary || { total: 0, valid: 0, warning: 0, error: 0 });
      setPreviewFilter("all");
      setStep(3);
    } catch (err: any) {
      toast.error(err?.message || "Failed to validate rows");
    } finally {
      setValidating(false);
    }
  };

  const handleModeChange = async (nextMode: ImportMode) => {
    setMode(nextMode);
    if (step === 3) {
      await runValidation(nextMode);
    }
  };

  const runImport = async () => {
    const actionable = validOnly
      ? previewSummary.valid + previewSummary.warning
      : previewSummary.total;
    if (actionable === 0) {
      toast.error("No valid rows to import");
      return;
    }

    setImporting(true);
    setProgress(0);
    setStep(4);

    const totals = { created: 0, updated: 0, skipped: 0, failed: 0 };
    const collected: ImportResultRow[] = [];

    try {
      for (let i = 0; i < rawRows.length; i += BATCH_SIZE) {
        const chunk = rawRows.slice(i, i + BATCH_SIZE);
        const res = await fetch(`${API}/api/admin/products/bulk/import`, {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            ...getAdminAuthHeaders(),
          },
          body: JSON.stringify({
            rows: chunk,
            mapping,
            mode,
            validOnly,
            rowOffset: i,
          }),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.message || `Batch starting at row ${i + 1} failed`);
        }

        totals.created += data.counts?.created || 0;
        totals.updated += data.counts?.updated || 0;
        totals.skipped += data.counts?.skipped || 0;
        totals.failed += data.counts?.failed || 0;
        if (Array.isArray(data.results)) {
          collected.push(...data.results);
        }

        setResultCounts({ ...totals });
        setResultRows([...collected]);
        setProgress(Math.min(100, Math.round(((i + chunk.length) / rawRows.length) * 100)));
      }

      // Record ImportLog in MongoDB
      const rowErrors = collected
        .filter((r) => r.outcome === "skipped" || r.outcome === "failed")
        .map((r) => ({
          row: r.row,
          sku: r.sku,
          title: r.title,
          status: r.outcome === "failed" ? "failed" : "skipped",
          reasons: r.reasons,
        }));

      await fetch(`${API}/api/admin/products/bulk/logs`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...getAdminAuthHeaders(),
        },
        body: JSON.stringify({
          filename,
          fileType,
          mode,
          validOnly,
          totalRows: rawRows.length,
          createdCount: totals.created,
          updatedCount: totals.updated,
          skippedCount: totals.skipped,
          failedCount: totals.failed,
          rowErrors,
        }),
      });

      await loadLogs();
      toast.success(
        `Import complete: ${totals.created} created, ${totals.updated} updated`
      );
    } catch (err: any) {
      toast.error(err?.message || "Import interrupted");
    } finally {
      setImporting(false);
    }
  };

  const downloadErrorCsv = () => {
    const failedOrSkipped = resultRows.filter(
      (r) => r.outcome === "failed" || r.outcome === "skipped"
    );
    if (failedOrSkipped.length === 0) {
      toast("No skipped or failed rows to export");
      return;
    }

    const lines = [
      ["Row", "SKU", "Title", "Outcome", "Reasons"].map(csvSafeCell).join(","),
      ...failedOrSkipped.map((r) =>
        [r.row, r.sku, r.title, r.outcome, r.reasons.join(" | ")]
          .map(csvSafeCell)
          .join(",")
      ),
    ];

    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `import-errors-${Date.now()}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const resetAll = () => {
    setStep(1);
    setFilename("");
    setHeaders([]);
    setRawRows([]);
    setMapping({});
    setPreviewRows([]);
    setResultRows([]);
    setProgress(0);
    setResultCounts({ created: 0, updated: 0, skipped: 0, failed: 0 });
  };

  const filteredPreview = useMemo(() => {
    if (previewFilter === "all") return previewRows;
    return previewRows.filter((r) => r.status === previewFilter);
  }, [previewRows, previewFilter]);

  const errorExportCount = resultRows.filter(
    (r) => r.outcome === "failed" || r.outcome === "skipped"
  ).length;

  return (
    <div className="storefront-theme luxury-mocha-bg text-text min-h-[calc(100vh-2rem)] rounded-[24px] p-5 sm:p-8 border border-border space-y-6">
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border-divider pb-5">
        <div className="space-y-1.5">
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-text-muted hover:text-heading transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Products
          </Link>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-heading tracking-tight">
            Bulk Product Upload
          </h1>
          <p className="text-xs sm:text-sm text-text/80">
            Import multiple products from Excel (.xlsx), CSV, or JSON with column mapping, dry-run validation, and audit logs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowLogs((v) => !v)}
          className="liquid-glass-pill inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 rounded-full text-xs font-semibold text-heading hover:border-accent/65 transition cursor-pointer self-start sm:self-auto"
        >
          <History className="h-4 w-4 text-accent" />
          <span>{showLogs ? "Hide" : "Show"} Import Log ({logs.length})</span>
        </button>
      </div>

      {/* STEPPER */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { num: 1, label: "Upload File" },
          { num: 2, label: "Map Columns" },
          { num: 3, label: "Preview & Mode" },
          { num: 4, label: "Import Report" },
        ].map((s) => {
          const active = step === s.num;
          const done = step > s.num;
          return (
            <div
              key={s.num}
              className={`rounded-[16px] px-4 py-3 border text-xs font-semibold flex items-center gap-2.5 transition ${
                active
                  ? "bg-accent/20 border-accent text-heading"
                  : done
                  ? "bg-surface border-border-strong text-heading/90"
                  : "bg-surface-glass border-border-subtle text-text-muted"
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                  active
                    ? "bg-btn-primary text-btn-primary-fg"
                    : done
                    ? "bg-success/25 text-success border border-success/40"
                    : "bg-surface-soft text-text-muted border border-border"
                }`}
              >
                {s.num}
              </span>
              <span className="truncate">{s.label}</span>
            </div>
          );
        })}
      </div>

      {/* ================= IMPORT HISTORY LOG PANEL ================= */}
      {showLogs && (
        <div className="liquid-glass-card p-5 space-y-4">
          <div className="relative z-10 flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-heading">
              Import History
            </h2>
            <button
              type="button"
              onClick={loadLogs}
              className="liquid-glass-pill px-3 py-1.5 rounded-full text-xs text-heading inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingLogs ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
          {logs.length === 0 ? (
            <p className="relative z-10 text-xs text-text-muted">No bulk imports logged yet.</p>
          ) : (
            <div className="relative z-10 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-text-muted uppercase tracking-wider">
                    <th className="py-2.5 pr-4">When</th>
                    <th className="py-2.5 pr-4">Admin</th>
                    <th className="py-2.5 pr-4">Filename</th>
                    <th className="py-2.5 pr-4">Mode</th>
                    <th className="py-2.5 pr-4">Created</th>
                    <th className="py-2.5 pr-4">Updated</th>
                    <th className="py-2.5 pr-4">Skipped</th>
                    <th className="py-2.5">Failed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {logs.map((log) => (
                    <tr key={log._id} className="text-text/90">
                      <td className="py-2.5 pr-4 whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 pr-4">{log.adminEmail}</td>
                      <td className="py-2.5 pr-4 font-medium text-heading">{log.filename}</td>
                      <td className="py-2.5 pr-4 uppercase">{log.mode}</td>
                      <td className="py-2.5 pr-4 text-success font-semibold">{log.createdCount}</td>
                      <td className="py-2.5 pr-4 text-heading font-semibold">{log.updatedCount}</td>
                      <td className="py-2.5 pr-4 text-accent font-semibold">{log.skippedCount}</td>
                      <td className="py-2.5 text-error font-semibold">{log.failedCount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ================= STEP 1: UPLOAD & TEMPLATES ================= */}
      {step === 1 && (
        <div className="liquid-glass-card p-6 sm:p-10 space-y-6">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-heading">
                1. Upload Product Spreadsheet or JSON
              </h2>
              <p className="text-xs text-text-muted mt-1">
                Accepted: .xlsx (Excel), .csv, .json • Max 5 MB • Max 1,000 rows • Verified by file content signature
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => downloadTemplate("xlsx")}
                className="liquid-glass-pill inline-flex items-center gap-2 px-4 py-2 rounded-[12px] text-xs font-semibold text-heading hover:border-accent/65 transition cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-accent" /> Excel Template
              </button>
              <button
                type="button"
                onClick={() => downloadTemplate("csv")}
                className="liquid-glass-pill inline-flex items-center gap-2 px-4 py-2 rounded-[12px] text-xs font-semibold text-heading hover:border-accent/65 transition cursor-pointer"
              >
                <Download className="h-3.5 w-3.5 text-accent" /> CSV Template
              </button>
            </div>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              const f = e.dataTransfer.files?.[0];
              if (f) handleFile(f);
            }}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") fileInputRef.current?.click();
            }}
            className={`relative z-10 rounded-[20px] border-2 border-dashed p-10 sm:p-16 text-center transition cursor-pointer ${
              dragActive
                ? "border-accent bg-accent/15"
                : "border-border-strong bg-surface-soft hover:border-accent/70 hover:bg-surface"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.csv,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFile(f);
                e.target.value = "";
              }}
            />
            {parsing ? (
              <div className="flex flex-col items-center gap-3">
                <Loader2 className="h-10 w-10 text-accent animate-spin" />
                <p className="text-sm font-semibold text-heading">
                  Validating file signature &amp; parsing rows...
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-accent/20 border border-border-strong flex items-center justify-center text-accent">
                  <UploadCloud className="h-7 w-7" />
                </div>
                <p className="font-serif text-lg font-semibold text-heading">
                  Drag &amp; drop your file here, or click to browse
                </p>
                <p className="text-xs text-text-muted max-w-md">
                  Templates include all real Product schema columns (sku, title, description, price, mrp, actualCost, brand, category, stock, soldCount, images, status, isFeatured, countryOfOrigin, netQuantity, manufacturer, hsnCode) plus 2 sample rows.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= STEP 2: COLUMN MAPPING ================= */}
      {step === 2 && (
        <div className="liquid-glass-card p-6 sm:p-8 space-y-6">
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-heading flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-accent" />
                2. Map Columns — {filename}
              </h2>
              <p className="text-xs text-text-muted mt-1">
                {rawRows.length} rows detected ({fileType.toUpperCase()}). Headers were auto-matched — adjust any dropdown or choose Ignore.
              </p>
            </div>
            <button
              type="button"
              onClick={resetAll}
              className="liquid-glass-pill px-4 py-2 rounded-[12px] text-xs text-heading cursor-pointer"
            >
              Upload Different File
            </button>
          </div>

          {duplicateTargets.size > 0 && (
            <div className="relative z-10 rounded-[14px] border border-error/45 bg-error/15 px-4 py-3 text-xs text-error font-semibold">
              Duplicate mapping detected for: {Array.from(duplicateTargets).join(", ")}. Each field can only be mapped once.
            </div>
          )}

          <div className="relative z-10 overflow-x-auto border border-border rounded-[16px]">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-elevated border-b border-border text-text-muted uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">File Column</th>
                  <th className="py-3 px-4">Sample Value (Row 1)</th>
                  <th className="py-3 px-4">Maps To Schema Field</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {headers.map((header) => {
                  const sampleVal = rawRows[0]?.[header];
                  const selectedTarget = mapping[header] || "";
                  const isDup = Boolean(selectedTarget && duplicateTargets.has(selectedTarget));

                  return (
                    <tr key={header} className="bg-surface-soft/50">
                      <td className="py-3 px-4 font-semibold text-heading whitespace-nowrap">
                        {header}
                      </td>
                      <td className="py-3 px-4 text-text/80 max-w-xs truncate">
                        {sampleVal !== undefined && sampleVal !== null && String(sampleVal) !== ""
                          ? String(sampleVal)
                          : "—"}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={selectedTarget}
                          onChange={(e) =>
                            setMapping((prev) => ({ ...prev, [header]: e.target.value }))
                          }
                          className={`w-full sm:w-72 rounded-[10px] border px-3 py-2 text-xs bg-surface-elevated text-text focus:outline-none focus:ring-2 focus:ring-accent ${
                            isDup ? "border-error" : "border-border"
                          }`}
                        >
                          <option value="">— Ignore Column —</option>
                          {fields.map((f) => (
                            <option key={f.key} value={f.key}>
                              {f.label} {f.required ? "*" : ""}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              disabled={validating || duplicateTargets.size > 0}
              onClick={() => runValidation(mode)}
              className="amber-shine-btn inline-flex items-center gap-2 min-h-[44px] px-6 py-2.5 rounded-[14px] bg-btn-primary hover:bg-btn-primary-hover text-btn-primary-fg text-sm font-bold disabled:opacity-50 cursor-pointer shadow-cta-sm"
            >
              {validating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>Validate &amp; Preview Rows</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* ================= STEP 3: PREVIEW & IMPORT MODE ================= */}
      {step === 3 && (
        <div className="liquid-glass-card p-6 sm:p-8 space-y-6">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-heading">
                3. Preview &amp; Validation (Nothing Saved Yet)
              </h2>
              <p className="text-xs text-text-muted mt-1">
                Review every row before committing. Blank cells on existing SKUs leave current values unchanged.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="liquid-glass-pill px-4 py-2 rounded-[12px] text-xs text-heading cursor-pointer self-start"
            >
              ← Edit Mapping
            </button>
          </div>

          {/* MODE SELECTOR */}
          <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { id: "upsert" as ImportMode, title: "Create + Update (Default)", desc: "New SKU creates; existing SKU updates non-blank fields." },
              { id: "create" as ImportMode, title: "Create Only", desc: "Rejects/skips rows whose SKU already exists." },
              { id: "update" as ImportMode, title: "Update Only", desc: "Updates matching SKUs only; skips unknown/blank SKUs." },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleModeChange(m.id)}
                className={`text-left rounded-[16px] p-4 border transition cursor-pointer ${
                  mode === m.id
                    ? "bg-accent/20 border-accent text-heading"
                    : "bg-surface-soft border-border text-text hover:border-border-strong"
                }`}
              >
                <p className="text-xs font-bold text-heading">{m.title}</p>
                <p className="text-[11px] text-text-muted mt-1">{m.desc}</p>
              </button>
            ))}
          </div>

          {/* SUMMARY COUNTERS + FILTER */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: "all" as const, label: `All (${previewSummary.total})` },
                { key: "valid" as const, label: `Valid (${previewSummary.valid})` },
                { key: "warning" as const, label: `Warnings (${previewSummary.warning})` },
                { key: "error" as const, label: `Errors (${previewSummary.error})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setPreviewFilter(tab.key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                    previewFilter === tab.key
                      ? "bg-btn-primary text-btn-primary-fg border-accent"
                      : "bg-surface-soft text-text border-border hover:border-border-strong"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-text cursor-pointer select-none">
              <input
                type="checkbox"
                checked={validOnly}
                onChange={(e) => setValidOnly(e.target.checked)}
                className="accent-accent w-4 h-4 rounded"
              />
              <span>Import valid &amp; warning rows only (skip errors)</span>
            </label>
          </div>

          {/* PREVIEW TABLE */}
          <div className="relative z-10 max-h-[420px] overflow-auto border border-border rounded-[16px]">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-surface-elevated border-b border-border text-text-muted uppercase tracking-wider z-10">
                <tr>
                  <th className="py-3 px-4">Row</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Reasons</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {filteredPreview.map((r) => (
                  <tr key={r.row} className="bg-surface-soft/40">
                    <td className="py-3 px-4 text-text-muted font-mono">#{r.row}</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {r.status === "valid" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success/20 text-success border border-success/40 font-semibold">
                          <CheckCircle2 className="h-3 w-3" /> Valid
                        </span>
                      )}
                      {r.status === "warning" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-accent/20 text-heading border border-accent/45 font-semibold">
                          <AlertTriangle className="h-3 w-3 text-accent" /> Warning
                        </span>
                      )}
                      {r.status === "error" && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-error/20 text-error border border-error/45 font-semibold">
                          <XCircle className="h-3 w-3" /> Error
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 uppercase font-semibold text-heading/85">
                      {r.action}
                    </td>
                    <td className="py-3 px-4 font-mono text-text/90">{r.sku || "—"}</td>
                    <td className="py-3 px-4 font-medium text-heading max-w-[200px] truncate">
                      {r.title || "—"}
                    </td>
                    <td className="py-3 px-4 text-text/85">
                      {r.reasons.length > 0 ? r.reasons.join(" • ") : "Ready to import"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              disabled={importing || previewSummary.valid + previewSummary.warning === 0}
              onClick={runImport}
              className="amber-shine-btn inline-flex items-center gap-2 min-h-[46px] px-7 py-2.5 rounded-[14px] bg-btn-primary hover:bg-btn-primary-hover text-btn-primary-fg text-sm font-bold disabled:opacity-50 cursor-pointer shadow-cta-sm"
            >
              <span>
                Import {previewSummary.valid + previewSummary.warning} Ready Row
                {previewSummary.valid + previewSummary.warning === 1 ? "" : "s"}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ================= STEP 4: PROGRESS & RESULT REPORT ================= */}
      {step === 4 && (
        <div className="liquid-glass-card p-6 sm:p-8 space-y-6">
          <div className="relative z-10 space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-serif text-xl font-semibold text-heading">
                {importing ? "Importing Products..." : "Import Complete"}
              </h2>
              <span className="text-sm font-bold text-heading">{progress}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-surface-soft border border-border overflow-hidden">
              <div
                className="h-full bg-accent transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: "Created", value: resultCounts.created, cls: "text-success border-success/40 bg-success/15" },
              { label: "Updated", value: resultCounts.updated, cls: "text-heading border-border-strong bg-surface" },
              { label: "Skipped", value: resultCounts.skipped, cls: "text-accent border-accent/45 bg-accent/15" },
              { label: "Failed", value: resultCounts.failed, cls: "text-error border-error/45 bg-error/15" },
            ].map((card) => (
              <div key={card.label} className={`rounded-[16px] border p-4 ${card.cls}`}>
                <p className="text-[11px] uppercase tracking-[0.16em] font-semibold opacity-85">
                  {card.label}
                </p>
                <p className="font-serif text-3xl font-semibold mt-1">{card.value}</p>
              </div>
            ))}
          </div>

          <div className="relative z-10 max-h-[380px] overflow-auto border border-border rounded-[16px]">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-surface-elevated border-b border-border text-text-muted uppercase tracking-wider">
                <tr>
                  <th className="py-3 px-4">Row</th>
                  <th className="py-3 px-4">Outcome</th>
                  <th className="py-3 px-4">SKU</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Notes / Reasons</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {resultRows.map((r) => (
                  <tr key={`${r.row}-${r.sku}`} className="bg-surface-soft/40">
                    <td className="py-3 px-4 font-mono text-text-muted">#{r.row}</td>
                    <td className="py-3 px-4 uppercase font-bold">
                      <span
                        className={
                          r.outcome === "created"
                            ? "text-success"
                            : r.outcome === "updated"
                            ? "text-heading"
                            : r.outcome === "skipped"
                            ? "text-accent"
                            : "text-error"
                        }
                      >
                        {r.outcome}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-text/90">{r.sku || "—"}</td>
                    <td className="py-3 px-4 text-heading font-medium">{r.title || "—"}</td>
                    <td className="py-3 px-4 text-text/85">
                      {r.reasons.length > 0 ? r.reasons.join(" • ") : "OK"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {errorExportCount > 0 && (
                <button
                  type="button"
                  onClick={downloadErrorCsv}
                  className="liquid-glass-pill inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] text-xs font-semibold text-heading hover:border-accent/65 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-accent" />
                  Download Error CSV ({errorExportCount})
                </button>
              )}
              <button
                type="button"
                onClick={resetAll}
                className="liquid-glass-pill px-4 py-2.5 rounded-[12px] text-xs font-semibold text-heading cursor-pointer"
              >
                Import Another File
              </button>
            </div>

            <Link
              href="/admin/products"
              className="amber-shine-btn inline-flex items-center gap-2 px-6 py-2.5 rounded-[14px] bg-btn-primary hover:bg-btn-primary-hover text-btn-primary-fg text-sm font-bold shadow-cta-sm"
            >
              View Products List
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
