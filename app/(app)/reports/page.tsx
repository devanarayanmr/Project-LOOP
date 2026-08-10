"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  FileText, 
  Plus, 
  Calendar, 
  Trash2, 
  Copy, 
  Check, 
  Download, 
  Loader2, 
  AlertCircle,
  Inbox,
  Sparkles,
  ArrowRight,
  TrendingUp,
  User
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

interface Report {
  id: string;
  title: string;
  periodStart: string;
  periodEnd: string;
  contentJson: any; // { markdown: string, stats: { totalFeedback, posCount, etc } }
  createdAt: string;
  generatedBy: string;
}

export default function ReportsPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "ADMIN";
  const isViewer = session?.user?.role === "VIEWER";

  // Data state
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modals state
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  // Form state
  const [reportTitle, setReportTitle] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // UI state
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
  const [copied, setCopied] = useState(false);

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const fetchReports = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/reports");
      if (!res.ok) throw new Error("Failed to load reports");
      const data = await res.json();
      setReports(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to load reports archive.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTitle || !startDate || !endDate) {
      setFormError("All fields are required");
      return;
    }

    setFormLoading(true);
    setFormError(null);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: reportTitle,
          periodStart: startDate,
          periodEnd: endDate,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        showToast("Executive VoC Report generated successfully", "success");
        setIsGenerateOpen(false);
        setReportTitle("");
        setStartDate("");
        setEndDate("");
        setSelectedReport(data); // Open details immediately
        fetchReports();
      } else {
        setFormError(data.error || "Failed to generate report");
      }
    } catch (err) {
      setFormError("Connection timeout. Failed to generate report.");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this report? This action is permanent.")) return;

    try {
      const res = await fetch(`/api/reports/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        showToast("Report deleted successfully", "success");
        setSelectedReport(null);
        fetchReports();
      } else {
        const errData = await res.json();
        showToast(errData.error || "Failed to delete report", "error");
      }
    } catch (err) {
      showToast("Error connection to server", "error");
    }
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    showToast("Report markdown copied to clipboard", "success");
  };

  const handleDownload = (report: Report) => {
    const element = document.createElement("a");
    const file = new Blob([report.contentJson.markdown], { type: "text/plain" });
    element.href = URL.createObjectURL(file);
    element.download = `${report.title.toLowerCase().replace(/\s+/g, "_")}_report.md`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
    showToast("Markdown report file download initiated", "success");
  };

  // Custom lightweight dependency-free Markdown renderer
  const renderMarkdown = (markdownText: string) => {
    if (!markdownText) return null;
    return markdownText.split("\n").map((line, idx) => {
      const text = line.trim();
      
      if (text.startsWith("# ")) {
        return (
          <h2 key={idx} className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2 mt-6 mb-3">
            {text.substring(2)}
          </h2>
        );
      }
      if (text.startsWith("## ")) {
        return (
          <h3 key={idx} className="text-base font-bold text-slate-800 mt-5 mb-2.5">
            {text.substring(3)}
          </h3>
        );
      }
      if (text.startsWith("- ") || text.startsWith("* ")) {
        return (
          <li key={idx} className="text-slate-600 text-xs ml-5 mb-1.5 list-disc leading-relaxed">
            {text.substring(2)}
          </li>
        );
      }
      if (text === "") {
        return <div key={idx} className="h-2"></div>;
      }

      // Simple bold matching
      const boldRegex = /\*\*(.*?)\*\*/g;
      const parts = [];
      let lastIndex = 0;
      let match;
      
      while ((match = boldRegex.exec(text)) !== null) {
        if (match.index > lastIndex) {
          parts.push(text.substring(lastIndex, match.index));
        }
        parts.push(
          <strong key={match.index} className="font-bold text-slate-950">
            {match[1]}
          </strong>
        );
        lastIndex = boldRegex.lastIndex;
      }
      
      if (lastIndex < text.length) {
        parts.push(text.substring(lastIndex));
      }

      return (
        <p key={idx} className="text-slate-600 text-xs leading-relaxed mb-3.5 font-medium">
          {parts.length > 0 ? parts : text}
        </p>
      );
    });
  };

  return (
    <div className="space-y-6">
      {/* Toast alert */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl border shadow-xl animate-in fade-in slide-in-from-top-4 duration-300 bg-slate-900 text-white border-slate-800`}>
          <Check className="h-4.5 w-4.5 text-emerald-400" />
          <span className="text-sm font-semibold">{toast.message}</span>
        </div>
      )}

      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Voice of Customer Reports</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            Aggregate feedback metrics and generate AI executive summaries for your team.
          </p>
        </div>

        {!isViewer && (
          <button
            onClick={() => setIsGenerateOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-lg hover-lift shadow-sm cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Create VoC Report
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2 text-sm">
          <AlertCircle className="h-4.5 w-4.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Reports List */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-48 bg-white border border-slate-200 rounded-xl animate-pulse p-6 space-y-4">
              <div className="h-5 bg-slate-200 rounded w-2/3"></div>
              <div className="h-4 bg-slate-200 rounded w-1/2"></div>
              <div className="h-10 bg-slate-100 rounded-lg"></div>
            </div>
          ))}
        </div>
      ) : reports.length === 0 ? (
        <Card className="border border-dashed border-slate-300 py-16 text-center">
          <CardContent className="flex flex-col items-center justify-center gap-3">
            <div className="p-4 bg-slate-100 rounded-full border border-slate-200 text-slate-400">
              <FileText className="h-10 w-10" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mt-2">No reports generated</h3>
            <p className="text-sm text-slate-500 max-w-sm">
              Generate a board-ready Voice-of-Customer report combining feedback aggregates and AI analysis.
            </p>
            {!isViewer && (
              <button
                onClick={() => setIsGenerateOpen(true)}
                className="mt-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Create First Report
              </button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {reports.map((report) => (
            <div
              key={report.id}
              onClick={() => setSelectedReport(report)}
              className="border border-slate-200 bg-white rounded-xl p-5 hover:border-slate-300 hover:shadow-md transition-all duration-150 cursor-pointer flex flex-col justify-between h-48 group shadow-sm"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-500 uppercase tracking-wider">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>
                    {new Date(report.periodStart).toLocaleDateString(undefined, { dateStyle: "short" })} - {new Date(report.periodEnd).toLocaleDateString(undefined, { dateStyle: "short" })}
                  </span>
                </div>
                
                <h3 className="text-sm font-bold text-slate-900 line-clamp-2 leading-snug group-hover:text-indigo-600 transition-colors">
                  {report.title}
                </h3>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <span className="flex items-center gap-1">
                  <FileText className="h-3.5 w-3.5 text-slate-300" />
                  {report.contentJson?.stats?.totalFeedback || 0} Feedbacks
                </span>
                <span className="flex items-center gap-1">
                  <User className="h-3.5 w-3.5 text-slate-300" />
                  {report.generatedBy.split("@")[0]}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 1. Modal Create Report */}
      <Dialog isOpen={isGenerateOpen} onClose={() => setIsGenerateOpen(false)}>
        <form onSubmit={handleGenerate}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Generate Voice-of-Customer Report</DialogTitle>
              <DialogDescription>
                Select a feedback period and title. We will run mathematical aggregates and feed the facts to Claude to compile the narrative.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 my-2 text-slate-700">
              {formError && (
                <div className="bg-red-50 border border-red-200 text-red-600 text-xs px-3 py-2 rounded-lg flex items-center gap-1.5 font-medium">
                  <AlertCircle className="h-4 w-4" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Report Title
                </label>
                <input
                  type="text"
                  required
                  value={reportTitle}
                  onChange={(e) => setReportTitle(e.target.value)}
                  placeholder="e.g. Q3 Customer Satisfaction & Themes Report"
                  className="w-full px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Period Start Date
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Period End Date
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setIsGenerateOpen(false)}
                className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={formLoading}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-55 text-white text-sm font-semibold rounded-lg shadow-sm flex items-center gap-2 cursor-pointer"
              >
                {formLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Compiling AI Report...
                  </>
                ) : (
                  <>
                    Generate Report <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </DialogFooter>
          </DialogContent>
        </form>
      </Dialog>

      {/* 2. Modal Report Viewer Drawer */}
      <Dialog isOpen={!!selectedReport} onClose={() => setSelectedReport(null)}>
        {selectedReport && (
          <DialogContent className="max-w-3xl text-slate-800">
            <DialogHeader className="border-b border-slate-100 pb-4">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1 text-[10px] font-bold text-indigo-500 uppercase tracking-wider">
                  <Calendar className="h-3.5 w-3.5" />
                  {new Date(selectedReport.periodStart).toLocaleDateString(undefined, { dateStyle: "medium" })} - {new Date(selectedReport.periodEnd).toLocaleDateString(undefined, { dateStyle: "medium" })}
                </span>
                
                <div className="flex gap-1.5" onClick={e => e.stopPropagation()}>
                  <button
                    onClick={() => handleDownload(selectedReport)}
                    className="p-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-xs font-semibold flex items-center gap-1 shadow-sm transition-colors cursor-pointer"
                    title="Download Markdown File"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </button>
                  <button
                    onClick={() => handleCopy(selectedReport.contentJson.markdown)}
                    className="p-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-xs font-semibold flex items-center gap-1 shadow-sm transition-colors cursor-pointer"
                    title="Copy Markdown"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    Copy
                  </button>
                </div>
              </div>

              <DialogTitle className="mt-3 text-xl">{selectedReport.title}</DialogTitle>
              <DialogDescription className="mt-1">
                Generated on {new Date(selectedReport.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })} by {selectedReport.generatedBy}
              </DialogDescription>
            </DialogHeader>

            {/* Main content pane */}
            <div className="my-4 grid grid-cols-1 md:grid-cols-4 gap-5">
              
              {/* Sidebar stats panel */}
              <div className="md:col-span-1 space-y-4 border-r border-slate-100 pr-4 h-96 overflow-y-auto hidden md:block">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Calculated Metrics</span>
                
                <div className="space-y-3.5">
                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="block text-[9px] font-bold uppercase text-slate-400 tracking-wider">Ingests</span>
                    <span className="text-lg font-extrabold text-slate-800">{selectedReport.contentJson.stats?.totalFeedback}</span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                    <span className="block text-[9px] font-bold uppercase text-slate-400 tracking-wider">Avg score</span>
                    <span className="text-lg font-extrabold text-slate-800">{selectedReport.contentJson.stats?.avgScore}</span>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl space-y-1.5">
                    <span className="block text-[9px] font-bold uppercase text-slate-400 tracking-wider">Sentiment Split</span>
                    <div className="flex items-center justify-between text-[10px] font-semibold text-slate-500">
                      <span className="text-emerald-600">POS: {selectedReport.contentJson.stats?.posCount}</span>
                      <span className="text-slate-500">NEU: {selectedReport.contentJson.stats?.neuCount}</span>
                      <span className="text-rose-600">NEG: {selectedReport.contentJson.stats?.negCount}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Narrative markdown scroll block */}
              <div className="md:col-span-3 h-96 overflow-y-auto pr-2 border-b border-slate-100 md:border-b-0 pb-4">
                <div className="prose prose-slate max-w-none">
                  {renderMarkdown(selectedReport.contentJson.markdown)}
                </div>
              </div>
            </div>

            <DialogFooter className="flex-row-reverse sm:justify-between items-center bg-slate-50/30 -mx-6 -mb-6 px-6 py-4 border-t border-slate-100">
              <button
                onClick={() => setSelectedReport(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Close Report
              </button>

              {isAdmin && !isViewer && (
                <button
                  onClick={() => handleDelete(selectedReport.id)}
                  className="flex items-center gap-1.5 px-3 py-2 hover:bg-rose-50 text-rose-600 rounded-lg text-xs font-semibold border border-transparent hover:border-rose-100 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete Report
                </button>
              )}
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
