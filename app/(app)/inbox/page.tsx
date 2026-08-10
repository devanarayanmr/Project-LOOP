"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { 
  Inbox, 
  Search, 
  Filter, 
  Plus, 
  Upload, 
  Play, 
  ChevronLeft, 
  ChevronRight, 
  Loader2, 
  AlertCircle,
  TrendingUp,
  X,
  FileText,
  Calendar,
  CheckCircle,
  HelpCircle,
  Trash2,
  RefreshCw
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription, 
  DialogFooter 
} from "@/components/ui/dialog";

interface Theme {
  id: string;
  name: string;
  color: string;
}

interface FeedbackTheme {
  theme: Theme;
  confidence: number;
}

interface FeedbackItem {
  id: string;
  content: string;
  channel: string;
  sourceRef: string | null;
  customerLabel: string | null;
  sentiment: "POS" | "NEU" | "NEG";
  sentimentScore: number;
  status: "NEW" | "REVIEWED" | "ACTIONED";
  createdAt: string;
  themes: FeedbackTheme[];
}

export default function InboxPage() {
  const { data: session } = useSession();
  const isViewer = session?.user?.role === "VIEWER";

  // Data state
  const [feedback, setFeedback] = useState<FeedbackItem[]>([]);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalItems, setTotalItems] = useState(0);

  // Pagination state
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 10;

  // Filter state
  const [search, setSearch] = useState("");
  const [channel, setChannel] = useState("");
  const [sentiment, setSentiment] = useState("");
  const [status, setStatus] = useState("");
  const [themeFilter, setThemeFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Modals state
  const [isManualOpen, setIsManualOpen] = useState(false);
  const [isCsvOpen, setIsCsvOpen] = useState(false);
  const [isSimulateOpen, setIsSimulateOpen] = useState(false);
  const [selectedFeedback, setSelectedFeedback] = useState<FeedbackItem | null>(null);

  // Form states
  const [manualContent, setManualContent] = useState("");
  const [manualChannel, setManualChannel] = useState("Support Ticket");
  const [manualLabel, setManualLabel] = useState("");
  const [manualRef, setManualRef] = useState("");
  const [manualDate, setManualDate] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  // CSV states
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvResult, setCsvResult] = useState<{ successCount: number; failCount: number; errors: any[] } | null>(null);

  // Simulation states
  const [simCount, setSimCount] = useState(5);
  const [simChannel, setSimChannel] = useState("All");

  // Notifications/Toasts
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const showToast = (message: string, type: "success" | "error") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Fetch Themes
  const fetchThemes = async () => {
    try {
      const res = await fetch("/api/themes");
      if (res.ok) {
        const data = await res.json();
        setThemes(data);
      }
    } catch (err) {
      console.error("Error loading themes:", err);
    }
  };

  // Fetch Feedback
  const fetchFeedback = useCallback(async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        search,
        channel,
        sentiment,
        status,
        theme: themeFilter,
        startDate,
        endDate,
      });

      const res = await fetch(`/api/feedback?${queryParams.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setFeedback(data.items);
        setTotalPages(data.pagination.totalPages);
        setTotalItems(data.pagination.total);
      } else {
        showToast("Failed to fetch feedback", "error");
      }
    } catch (err) {
      console.error("Error loading feedback:", err);
      showToast("Error loading feedback items", "error");
    } finally {
      setLoading(false);
    }
  }, [page, search, channel, sentiment, status, themeFilter, startDate, endDate]);

  useEffect(() => {
    fetchThemes();
  }, []);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  // Handle page resets when filters change
  const handleFilterChange = (setter: any, value: any) => {
    setter(value);
    setPage(1);
  };

  const resetFilters = () => {
    setSearch("");
    setChannel("");
    setSentiment("");
    setStatus("");
    setThemeFilter("");
    setStartDate("");
    setEndDate("");
    setPage(1);
    showToast("Filters reset successfully", "success");
  };

  // Ingest manual feedback
  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualContent || !manualChannel) {
      showToast("Content and Channel are required", "error");
      return;
    }

    setFormLoading(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: manualContent,
          channel: manualChannel,
          customerLabel: manualLabel || null,
          sourceRef: manualRef || null,
          createdAt: manualDate || null,
        }),
      });

      if (res.ok) {
        showToast("Feedback record added successfully", "success");
        setIsManualOpen(false);
        setManualContent("");
        setManualLabel("");
        setManualRef("");
        setManualDate("");
        fetchFeedback();
      } else {
        const errData = await res.json();
        showToast(errData.error || "Failed to add feedback", "error");
      }
    } catch (err) {
      showToast("An error occurred during submission", "error");
    } finally {
      setFormLoading(false);
    }
  };

  // CSV Import
  const handleCsvSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvFile) {
      showToast("Please choose a CSV file", "error");
      return;
    }

    setFormLoading(true);
    setCsvResult(null);

    const formData = new FormData();
    formData.append("file", csvFile);

    try {
      const res = await fetch("/api/feedback/import", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok) {
        setCsvResult(data);
        showToast(`Successfully processed CSV import`, "success");
        fetchFeedback();
      } else {
        showToast(data.error || "Failed to upload CSV file", "error");
      }
    } catch (err) {
      showToast("Failed to connect to import server", "error");
    } finally {
      setFormLoading(false);
    }
  };

  // Run simulation
  const handleSimulateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const res = await fetch("/api/feedback/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ count: simCount }),
      });

      const data = await res.json();
      if (res.ok) {
        showToast(data.message, "success");
        setIsSimulateOpen(false);
        fetchFeedback();
      } else {
        showToast(data.error || "Simulation run failed", "error");
      }
    } catch (err) {
      showToast("Failed to execute channel simulation", "error");
    } finally {
      setFormLoading(false);
    }
  };

  // Inline Status Toggle
  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/feedback/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        setFeedback(prev => prev.map(item => item.id === id ? { ...item, status: newStatus as any } : item));
        showToast(`Triage status updated to ${newStatus}`, "success");
      } else {
        const errData = await res.json();
        showToast(errData.error || "Failed to update status", "error");
      }
    } catch (err) {
      showToast("Error updating feedback status", "error");
    }
  };

  // Delete feedback
  const [reclassifyLoading, setReclassifyLoading] = useState(false);

  const handleReclassify = async (id: string) => {
    setReclassifyLoading(true);
    try {
      const res = await fetch("/api/feedback/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feedbackId: id }),
      });

      const data = await res.json();
      if (res.ok) {
        setSelectedFeedback(data);
        showToast("Feedback re-classified successfully by Claude", "success");
        fetchFeedback();
      } else {
        showToast(data.error || "Re-classification failed", "error");
      }
    } catch (err) {
      showToast("Error connecting to classification service", "error");
    } finally {
      setReclassifyLoading(false);
    }
  };

  const handleDeleteFeedback = async (id: string) => {
    if (!confirm("Are you sure you want to delete this feedback item? This action is permanent.")) return;
    
    try {
      const res = await fetch(`/api/feedback/${id}`, { method: "DELETE" });
      if (res.ok) {
        showToast("Feedback item deleted successfully", "success");
        setSelectedFeedback(null);
        fetchFeedback();
      } else {
        const errData = await res.json();
        showToast(errData.error || "Failed to delete item", "error");
      }
    } catch (err) {
      showToast("Error deleting item", "error");
    }
  };

  // Color mappings for sentiments
  const sentimentBadges = {
    POS: "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20",
    NEU: "bg-slate-100 text-slate-600 border border-slate-200",
    NEG: "bg-rose-500/10 text-rose-600 border border-rose-500/20",
  };

  const channelBadges: Record<string, string> = {
    "Support Ticket": "bg-blue-50 text-blue-700 border-blue-200",
    "App Store": "bg-indigo-50 text-indigo-700 border-indigo-200",
    "NPS Survey": "bg-teal-50 text-teal-700 border-teal-200",
    "Sales Call": "bg-amber-50 text-amber-700 border-amber-200",
    "Community Post": "bg-purple-50 text-purple-700 border-purple-200",
  };

  const themeColorBadges: Record<string, string> = {
    indigo: "bg-indigo-50 text-indigo-700 border-indigo-100",
    emerald: "bg-emerald-50 text-emerald-700 border-emerald-100",
    amber: "bg-amber-50 text-amber-700 border-amber-100",
    violet: "bg-violet-50 text-violet-700 border-violet-100",
    sky: "bg-sky-50 text-sky-700 border-sky-100",
    slate: "bg-slate-50 text-slate-700 border-slate-100",
    cyan: "bg-cyan-50 text-cyan-700 border-cyan-100",
    pink: "bg-pink-50 text-pink-700 border-pink-100",
    blue: "bg-blue-50 text-blue-700 border-blue-100",
    yellow: "bg-yellow-50 text-yellow-700 border-yellow-100",
    orange: "bg-orange-50 text-orange-700 border-orange-100",
  };

  return (
    <div className="space-y-6">
      {/* Toast Alert */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 rounded-xl border shadow-xl animate-in fade-in slide-in-from-top-4 duration-300 ${
          toast.type === "success" 
            ? "bg-slate-900 text-white border-slate-800" 
            : "bg-red-500/10 border-red-500/20 text-red-500"
        }`}>
          {toast.type === "success" ? (
            <CheckCircle className="h-4.5 w-4.5 text-emerald-400" />
          ) : (
            <AlertCircle className="h-4.5 w-4.5" />
          )}
          <span className="text-sm font-semibold">{toast.message}</span>
        </div>
      )}

      {/* Title Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Feedback Inbox</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            Browse, triage, and filter customer feedback reviews.
          </p>
        </div>

        {/* Action Controls */}
        {!isViewer && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setIsManualOpen(true)}
              className="flex items-center gap-2 px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-lg hover-lift shadow-sm cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Add Feedback
            </button>
            <button
              onClick={() => setIsCsvOpen(true)}
              className="flex items-center gap-2 px-4 py-2 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-lg hover-lift shadow-sm cursor-pointer"
            >
              <Upload className="h-4 w-4" /> Import CSV
            </button>
            <button
              onClick={() => setIsSimulateOpen(true)}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold rounded-lg hover-lift shadow-sm cursor-pointer"
            >
              <Play className="h-4 w-4" /> Simulate Feed
            </button>
          </div>
        )}
      </div>

      {/* Filter Panel Card */}
      <Card className="border border-slate-200/50">
        <CardContent className="p-5 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
            <Filter className="h-3.5 w-3.5" /> Filter Parameters
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {/* Search Input */}
            <div className="relative md:col-span-2">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search feedback text..."
                value={search}
                onChange={(e) => handleFilterChange(setSearch, e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50/50 border border-slate-200 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
              />
            </div>

            {/* Channel Filter */}
            <select
              value={channel}
              onChange={(e) => handleFilterChange(setChannel, e.target.value)}
              className="px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-700 font-medium transition-all"
            >
              <option value="">All Channels</option>
              <option value="Support Ticket">Support Ticket</option>
              <option value="App Store">App Store</option>
              <option value="NPS Survey">NPS Survey</option>
              <option value="Sales Call">Sales Call</option>
              <option value="Community Post">Community Post</option>
            </select>

            {/* Sentiment Filter */}
            <select
              value={sentiment}
              onChange={(e) => handleFilterChange(setSentiment, e.target.value)}
              className="px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-700 font-medium transition-all"
            >
              <option value="">All Sentiments</option>
              <option value="POS">Positive</option>
              <option value="NEU">Neutral</option>
              <option value="NEG">Negative</option>
            </select>

            {/* Status Filter */}
            <select
              value={status}
              onChange={(e) => handleFilterChange(setStatus, e.target.value)}
              className="px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-700 font-medium transition-all"
            >
              <option value="">All Statuses</option>
              <option value="NEW">New</option>
              <option value="REVIEWED">Reviewed</option>
              <option value="ACTIONED">Actioned</option>
            </select>

            {/* Theme Filter */}
            <select
              value={themeFilter}
              onChange={(e) => handleFilterChange(setThemeFilter, e.target.value)}
              className="px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-slate-700 font-medium transition-all"
            >
              <option value="">All Themes</option>
              {themes.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </div>

          {/* Date controls and reset */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-slate-400" />
              <span className="text-xs text-slate-500 font-medium">Date Range:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => handleFilterChange(setStartDate, e.target.value)}
                className="px-2 py-1 bg-slate-50/50 border border-slate-200 rounded-md text-xs text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => handleFilterChange(setEndDate, e.target.value)}
                className="px-2 py-1 bg-slate-50/50 border border-slate-200 rounded-md text-xs text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <button
              onClick={resetFilters}
              className="px-3.5 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Main Feedback List */}
      <div className="space-y-4">
        {loading ? (
          // Loading skeleton state
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-24 bg-white border border-slate-200 rounded-xl animate-pulse flex items-center justify-between px-6">
                <div className="space-y-2.5 w-2/3">
                  <div className="h-4 bg-slate-200 rounded w-1/4"></div>
                  <div className="h-3 bg-slate-200 rounded w-3/4"></div>
                </div>
                <div className="h-8 bg-slate-200 rounded w-24"></div>
              </div>
            ))}
          </div>
        ) : feedback.length === 0 ? (
          // Empty state
          <Card className="border border-dashed border-slate-300 py-16 text-center">
            <CardContent className="flex flex-col items-center justify-center gap-3">
              <div className="p-4 bg-slate-100 rounded-full border border-slate-200 text-slate-400">
                <Inbox className="h-10 w-10" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mt-2">Inbox is clear</h3>
              <p className="text-sm text-slate-500 max-w-sm">
                No customer feedback items match your selected filters. Try adjusting your filter parameters or simulate new entries.
              </p>
              <button
                onClick={resetFilters}
                className="mt-2 px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Reset Filter Filters
              </button>
            </CardContent>
          </Card>
        ) : (
          // Data list view
          <div className="space-y-3">
            {feedback.map((item) => (
              <div
                key={item.id}
                onClick={() => setSelectedFeedback(item)}
                className="group relative bg-white border border-slate-200/80 rounded-xl p-5 hover:border-slate-300 transition-all duration-150 cursor-pointer shadow-sm hover:shadow flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-2 flex-1 min-w-0">
                  {/* Meta headers */}
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider ${
                      channelBadges[item.channel] || "bg-slate-100 text-slate-700 border-slate-200"
                    }`}>
                      {item.channel}
                    </span>
                    {item.customerLabel && (
                      <span className="text-slate-400 font-semibold">• {item.customerLabel}</span>
                    )}
                    <span className="text-slate-400">• {new Date(item.createdAt).toLocaleDateString(undefined, {
                      month: "short",
                      day: "numeric",
                      year: "numeric"
                    })}</span>
                    {item.sourceRef && (
                      <span className="text-slate-400">• Ref: {item.sourceRef}</span>
                    )}
                  </div>

                  {/* Snippet Content */}
                  <p className="text-slate-800 text-sm font-medium line-clamp-2 pr-4 leading-relaxed">
                    {item.content}
                  </p>

                  {/* Associated Themes */}
                  {item.themes.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {item.themes.map((ft) => (
                        <span
                          key={ft.theme.id}
                          className={`text-[10px] px-2 py-0.5 border rounded-full font-bold uppercase tracking-wider ${
                            themeColorBadges[ft.theme.color] || "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          {ft.theme.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Badges & Status update */}
                <div className="flex items-center gap-3.5 flex-shrink-0" onClick={e => e.stopPropagation()}>
                  {/* Sentiment Badge */}
                  <span className={`text-[10px] font-bold px-2 py-1 border rounded-lg uppercase tracking-wider ${
                    sentimentBadges[item.sentiment] || "bg-slate-100 text-slate-500 border-slate-200"
                  }`}>
                    {item.sentiment} ({item.sentimentScore})
                  </span>

                  {/* Status Dropdown */}
                  <select
                    value={item.status}
                    disabled={isViewer}
                    onChange={(e) => handleStatusChange(item.id, e.target.value)}
                    className={`text-xs px-2.5 py-1.5 border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-semibold cursor-pointer ${
                      item.status === "NEW" 
                        ? "border-blue-200 bg-blue-50/50 text-blue-600" 
                        : item.status === "REVIEWED"
                          ? "border-amber-200 bg-amber-50/50 text-amber-600"
                          : "border-emerald-200 bg-emerald-50/50 text-emerald-600"
                    }`}
                  >
                    <option value="NEW">New</option>
                    <option value="REVIEWED">Reviewed</option>
                    <option value="ACTIONED">Actioned</option>
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Pagination Navigation */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-4">
            <span className="text-xs text-slate-500 font-semibold">
              Showing {(page - 1) * limit + 1} - {Math.min(page * limit, totalItems)} of {totalItems} items
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={page === 1}
                onClick={() => setPage(prev => Math.max(1, prev - 1))}
                className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500 disabled:opacity-40 transition-all cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="text-xs font-bold text-slate-700 px-3">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page === totalPages}
                onClick={() => setPage(prev => Math.min(totalPages, prev + 1))}
                className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-500 disabled:opacity-40 transition-all cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 1. Modal Manual Ingest */}
      <Dialog isOpen={isManualOpen} onClose={() => setIsManualOpen(false)}>
        <form onSubmit={handleManualSubmit}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Customer Feedback</DialogTitle>
              <DialogDescription>
                Ingest a single customer feedback item manually into the platform workspace database.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 my-2 text-slate-700">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Feedback Content
                </label>
                <textarea
                  required
                  rows={4}
                  value={manualContent}
                  onChange={(e) => setManualContent(e.target.value)}
                  placeholder="Paste what the customer said here..."
                  className="w-full px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Channel Source
                  </label>
                  <select
                    value={manualChannel}
                    onChange={(e) => setManualChannel(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="Support Ticket">Support Ticket</option>
                    <option value="App Store">App Store</option>
                    <option value="NPS Survey">NPS Survey</option>
                    <option value="Sales Call">Sales Call</option>
                    <option value="Community Post">Community Post</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Customer Label / Type
                  </label>
                  <input
                    type="text"
                    value={manualLabel}
                    onChange={(e) => setManualLabel(e.target.value)}
                    placeholder="e.g. Free Trial, Pro User"
                    className="w-full px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Source Reference
                  </label>
                  <input
                    type="text"
                    value={manualRef}
                    onChange={(e) => setManualRef(e.target.value)}
                    placeholder="e.g. TKT-10294"
                    className="w-full px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                    Date Received
                  </label>
                  <input
                    type="date"
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setIsManualOpen(false)}
                className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={formLoading}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-55 text-white text-sm font-semibold rounded-lg shadow-sm flex items-center gap-2 cursor-pointer"
              >
                {formLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Add Record
              </button>
            </DialogFooter>
          </DialogContent>
        </form>
      </Dialog>

      {/* 2. Modal CSV Import */}
      <Dialog isOpen={isCsvOpen} onClose={() => { setIsCsvOpen(false); setCsvResult(null); setCsvFile(null); }}>
        <form onSubmit={handleCsvSubmit}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Import Bulk Feedback</DialogTitle>
              <DialogDescription>
                Upload a CSV spreadsheet file containing columns: <code className="bg-slate-100 text-indigo-600 px-1 py-0.5 rounded font-bold">content, channel, customer_label, created_at</code>.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 my-2 text-slate-700">
              <div className="border-2 border-dashed border-slate-200 rounded-xl p-6 text-center hover:bg-slate-50/30 transition-colors">
                <input
                  type="file"
                  accept=".csv"
                  required
                  id="csv-upload-input"
                  onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
                <label htmlFor="csv-upload-input" className="cursor-pointer flex flex-col items-center justify-center gap-2">
                  <div className="p-3 bg-indigo-50 rounded-full border border-indigo-100 text-indigo-500">
                    <Upload className="h-6 w-6" />
                  </div>
                  <span className="text-sm font-bold text-slate-800">
                    {csvFile ? csvFile.name : "Choose CSV File"}
                  </span>
                  <span className="text-xs text-slate-400">
                    {csvFile ? `${(csvFile.size / 1024).toFixed(1)} KB` : "Click to browse local files"}
                  </span>
                </label>
              </div>

              {/* Upload Result Report */}
              {csvResult && (
                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-center">
                      <span className="block text-2xl font-extrabold text-emerald-600">{csvResult.successCount}</span>
                      <span className="text-[10px] font-bold uppercase text-emerald-500 tracking-wider">Rows Imported</span>
                    </div>
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 text-center">
                      <span className="block text-2xl font-extrabold text-red-600">{csvResult.failCount}</span>
                      <span className="text-[10px] font-bold uppercase text-red-500 tracking-wider">Rows Failed</span>
                    </div>
                  </div>

                  {csvResult.errors.length > 0 && (
                    <div className="max-h-36 overflow-y-auto border border-slate-100 rounded-lg p-3.5 bg-slate-50 space-y-1.5">
                      <span className="text-xs font-bold text-slate-500 block mb-1">Validation Failure Log:</span>
                      {csvResult.errors.slice(0, 10).map((err, idx) => (
                        <div key={idx} className="text-[10px] text-red-600 leading-tight">
                          • Row {err.row}: {err.errors.join(", ")}
                        </div>
                      ))}
                      {csvResult.errors.length > 10 && (
                        <div className="text-[9px] text-slate-400 pt-1">
                          And {csvResult.errors.length - 10} more row errors...
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            <DialogFooter>
              <button
                type="button"
                onClick={() => { setIsCsvOpen(false); setCsvResult(null); setCsvFile(null); }}
                className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
              >
                Close
              </button>
              {!csvResult && (
                <button
                  type="submit"
                  disabled={formLoading || !csvFile}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-55 text-white text-sm font-semibold rounded-lg shadow-sm flex items-center gap-2 cursor-pointer"
                >
                  {formLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                  Upload & Process
                </button>
              )}
            </DialogFooter>
          </DialogContent>
        </form>
      </Dialog>

      {/* 3. Modal Channel Simulation */}
      <Dialog isOpen={isSimulateOpen} onClose={() => setIsSimulateOpen(false)}>
        <form onSubmit={handleSimulateSubmit}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Simulate Feedback Feed</DialogTitle>
              <DialogDescription>
                Populate your workspace with realistic, synthetic customer comments across various channels.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 my-2 text-slate-700">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Volume of Feedback
                </label>
                <select
                  value={simCount}
                  onChange={(e) => setSimCount(parseInt(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="5">5 items</option>
                  <option value="10">10 items</option>
                  <option value="20">20 items</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Ingestion Channel Type
                </label>
                <select
                  value={simChannel}
                  onChange={(e) => setSimChannel(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50/50 border border-slate-200 rounded-lg text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="All">All Channels (Support, App Store, NPS, Sales Logs)</option>
                </select>
              </div>

              <div className="bg-indigo-50/40 border border-indigo-100 rounded-xl p-4 text-xs text-indigo-700 leading-relaxed">
                <strong>How it works:</strong> The simulator pulls pre-defined templates covering onboarding, performance, integrations, and pricing; adds randomized timestamps, customer personas, and mock source references; then inserts them directly into your database.
              </div>
            </div>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setIsSimulateOpen(false)}
                className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={formLoading}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-55 text-white text-sm font-semibold rounded-lg shadow-sm flex items-center gap-2 cursor-pointer"
              >
                {formLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Trigger Ingest
              </button>
            </DialogFooter>
          </DialogContent>
        </form>
      </Dialog>

      {/* 4. Modal Detail Drawer */}
      <Dialog isOpen={!!selectedFeedback} onClose={() => setSelectedFeedback(null)}>
        {selectedFeedback && (
          <DialogContent className="text-slate-800">
            <DialogHeader>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase tracking-wider ${
                  channelBadges[selectedFeedback.channel] || "bg-slate-100 text-slate-700 border-slate-200"
                }`}>
                  {selectedFeedback.channel}
                </span>
                {selectedFeedback.customerLabel && (
                  <span className="text-slate-400 font-semibold">• {selectedFeedback.customerLabel}</span>
                )}
                {selectedFeedback.sourceRef && (
                  <span className="text-slate-400">• Ref: {selectedFeedback.sourceRef}</span>
                )}
              </div>
              <DialogTitle className="mt-2.5">Feedback Analysis Detail</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 my-2 text-sm leading-relaxed">
              <div className="border border-slate-100 rounded-xl p-4 bg-slate-50/50">
                <p className="text-slate-700 font-medium whitespace-pre-wrap">{selectedFeedback.content}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 border border-slate-100 rounded-xl bg-slate-50/20">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Classification</span>
                  <span className={`inline-block mt-1.5 text-xs font-bold px-2 py-0.5 border rounded-lg uppercase tracking-wider ${
                    sentimentBadges[selectedFeedback.sentiment]
                  }`}>
                    {selectedFeedback.sentiment} ({selectedFeedback.sentimentScore})
                  </span>
                </div>

                <div className="p-3 border border-slate-100 rounded-xl bg-slate-50/20">
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider">Received Date</span>
                  <span className="block mt-2 text-xs font-semibold text-slate-700">
                    {new Date(selectedFeedback.createdAt).toLocaleString(undefined, {
                      dateStyle: "medium",
                      timeStyle: "short"
                    })}
                  </span>
                </div>
              </div>

              {selectedFeedback.themes.length > 0 && (
                <div>
                  <span className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Identified Themes</span>
                  <div className="flex flex-wrap gap-2">
                    {selectedFeedback.themes.map((ft) => (
                      <div 
                        key={ft.theme.id}
                        className={`flex items-center gap-1.5 px-3 py-1 border rounded-full text-xs font-semibold uppercase tracking-wider ${
                          themeColorBadges[ft.theme.color] || "bg-slate-50 text-slate-700 border-slate-200"
                        }`}
                      >
                        <TrendingUp className="h-3 w-3" />
                        {ft.theme.name}
                        <span className="text-[10px] opacity-75 font-normal">({Math.round(ft.confidence * 100)}%)</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <DialogFooter className="flex-row-reverse sm:justify-between items-center bg-slate-50/30 -mx-6 -mb-6 px-6 py-4 border-t border-slate-100">
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedFeedback(null)}
                  className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
              
              {!isViewer && (
                <div className="flex gap-2">
                  <button
                    onClick={() => handleReclassify(selectedFeedback.id)}
                    disabled={reclassifyLoading}
                    className="flex items-center gap-1.5 px-3 py-2 hover:bg-indigo-50 text-indigo-600 rounded-lg text-xs font-semibold border border-transparent hover:border-indigo-100 transition-colors disabled:opacity-40 cursor-pointer"
                  >
                    {reclassifyLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3.5 w-3.5" />
                    )}
                    Re-classify
                  </button>
                  {session?.user?.role === "ADMIN" && (
                    <button
                      onClick={() => handleDeleteFeedback(selectedFeedback.id)}
                      className="flex items-center gap-1.5 px-3 py-2 hover:bg-rose-50 text-rose-600 rounded-lg text-xs font-semibold border border-transparent hover:border-rose-100 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  )}
                </div>
              )}
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
