"use client";

import React, { useState, useEffect, useCallback } from "react";
import { 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight, 
  HelpCircle, 
  MessageSquare, 
  Loader2, 
  AlertCircle,
  Clock,
  Sparkles,
  Inbox
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";

interface TrendTheme {
  id: string;
  name: string;
  description: string | null;
  color: string;
  totalFeedback: number;
  currentVolume: number;
  previousVolume: number;
  trendDelta: number;
  averageConfidence: number;
  sentiment: {
    POS: number;
    NEU: number;
    NEG: number;
  };
}

interface DrilledFeedback {
  id: string;
  content: string;
  channel: string;
  customerLabel: string | null;
  sentiment: "POS" | "NEU" | "NEG";
  createdAt: string;
}

export default function TrendsPage() {
  const [trends, setTrends] = useState<TrendTheme[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Drill down state
  const [selectedTheme, setSelectedTheme] = useState<TrendTheme | null>(null);
  const [drillFeedbacks, setDrillFeedbacks] = useState<DrilledFeedback[]>([]);
  const [drillLoading, setDrillLoading] = useState(false);

  const fetchTrends = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/trends");
      if (!res.ok) {
        throw new Error("Failed to load trends data");
      }
      const data = await res.json();
      setTrends(data);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred fetching theme trend logs.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrends();
  }, []);

  const handleThemeClick = async (theme: TrendTheme) => {
    setSelectedTheme(theme);
    setDrillLoading(true);
    try {
      const res = await fetch(`/api/feedback?theme=${theme.id}&limit=50`);
      if (res.ok) {
        const data = await res.json();
        setDrillFeedbacks(data.items);
      }
    } catch (err) {
      console.error("Error loading drill-down reviews:", err);
    } finally {
      setDrillLoading(false);
    }
  };

  const themeColors: Record<string, string> = {
    indigo: "border-indigo-200 bg-indigo-50/30 hover:border-indigo-300",
    emerald: "border-emerald-200 bg-emerald-50/30 hover:border-emerald-300",
    amber: "border-amber-200 bg-amber-50/30 hover:border-amber-300",
    violet: "border-violet-200 bg-violet-50/30 hover:border-violet-300",
    sky: "border-sky-200 bg-sky-50/30 hover:border-sky-300",
    slate: "border-slate-200 bg-slate-50/30 hover:border-slate-300",
    cyan: "border-cyan-200 bg-cyan-50/30 hover:border-cyan-300",
    pink: "border-pink-200 bg-pink-50/30 hover:border-pink-300",
    blue: "border-blue-200 bg-blue-50/30 hover:border-blue-300",
    yellow: "border-yellow-200 bg-yellow-50/30 hover:border-yellow-300",
    orange: "border-orange-200 bg-orange-50/30 hover:border-orange-300",
  };

  const themeTextColors: Record<string, string> = {
    indigo: "text-indigo-600",
    emerald: "text-emerald-600",
    amber: "text-amber-600",
    violet: "text-violet-600",
    sky: "text-sky-600",
    slate: "text-slate-600",
    cyan: "text-cyan-600",
    pink: "text-pink-600",
    blue: "text-blue-600",
    yellow: "text-yellow-600",
    orange: "text-orange-600",
  };

  const sentimentBadges = {
    POS: "bg-emerald-50 text-emerald-700 border-emerald-100",
    NEU: "bg-slate-50 text-slate-600 border-slate-200",
    NEG: "bg-rose-50 text-rose-700 border-rose-100",
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Themes & Trends</h1>
        <p className="text-sm text-slate-500 font-medium mt-1">
          Automatically clustered customer topics, tracking volume growth and sentiment shifts.
        </p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2 text-sm">
          <AlertCircle className="h-4.5 w-4.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Themes Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-56 bg-white border border-slate-200 rounded-xl animate-pulse p-6 space-y-4">
              <div className="h-6 bg-slate-200 rounded w-1/3"></div>
              <div className="h-4 bg-slate-200 rounded w-3/4"></div>
              <div className="h-10 bg-slate-100 rounded-lg"></div>
            </div>
          ))}
        </div>
      ) : trends.length === 0 ? (
        <Card className="border border-dashed border-slate-300 py-16 text-center">
          <CardContent className="flex flex-col items-center justify-center gap-3">
            <div className="p-4 bg-slate-100 rounded-full border border-slate-200 text-slate-400">
              <TrendingUp className="h-10 w-10" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mt-2">No themes clustered yet</h3>
            <p className="text-sm text-slate-500 max-w-sm">
              Themes are created during manual ingestion or simulations. Go to the Feedback Inbox to simulate feedback reviews.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {trends.map((theme) => {
            const hasGrowth = theme.trendDelta > 0;
            const hasDecline = theme.trendDelta < 0;
            const isZero = theme.trendDelta === 0;

            return (
              <div
                key={theme.id}
                onClick={() => handleThemeClick(theme)}
                className={`border rounded-xl p-5 hover:shadow-md transition-all duration-150 cursor-pointer flex flex-col justify-between h-60 bg-white ${
                  themeColors[theme.color] || "border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="space-y-2.5">
                  {/* Card Title & Trend Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <h3 className={`text-base font-bold truncate ${themeTextColors[theme.color] || "text-slate-900"}`}>
                      {theme.name}
                    </h3>

                    {/* Growth delta badge */}
                    <span className={`flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 border rounded-lg uppercase tracking-wider ${
                      hasGrowth 
                        ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" 
                        : hasDecline 
                          ? "bg-rose-500/10 text-rose-600 border-rose-500/20" 
                          : "bg-slate-100 text-slate-500 border-slate-200"
                    }`}>
                      {hasGrowth && <ArrowUpRight className="h-3 w-3" />}
                      {hasDecline && <ArrowDownRight className="h-3 w-3" />}
                      {theme.trendDelta}%
                    </span>
                  </div>

                  {/* Description */}
                  <p className="text-slate-500 text-xs font-medium line-clamp-2 leading-relaxed h-8">
                    {theme.description || "No description provided."}
                  </p>
                </div>

                {/* Sentiment composition and metadata */}
                <div className="space-y-4 pt-4 border-t border-slate-200/40">
                  {/* Mini Segment Progress Bar */}
                  <div>
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 mb-1.5 uppercase tracking-wider">
                      <span>Sentiment Distribution</span>
                      <span className="text-slate-500">{theme.currentVolume} this period</span>
                    </div>
                    {theme.currentVolume > 0 ? (
                      <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden flex">
                        <div 
                          className="bg-emerald-500 h-full" 
                          style={{ width: `${(theme.sentiment.POS / theme.currentVolume) * 100}%` }}
                        />
                        <div 
                          className="bg-slate-400 h-full" 
                          style={{ width: `${(theme.sentiment.NEU / theme.currentVolume) * 100}%` }}
                        />
                        <div 
                          className="bg-rose-500 h-full" 
                          style={{ width: `${(theme.sentiment.NEG / theme.currentVolume) * 100}%` }}
                        />
                      </div>
                    ) : (
                      <div className="h-2 w-full rounded-full bg-slate-100 flex items-center justify-center text-[8px] text-slate-400 font-bold uppercase">
                        No recent volume
                      </div>
                    )}
                  </div>

                  {/* Footer details */}
                  <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {theme.totalFeedback} Total
                    </span>
                    <span className="flex items-center gap-1">
                      <Sparkles className="h-3 w-3" /> {Math.round(theme.averageConfidence * 100)}% Conf.
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Drill-down Drawer Modal */}
      <Dialog isOpen={!!selectedTheme} onClose={() => setSelectedTheme(null)}>
        {selectedTheme && (
          <DialogContent className="max-w-2xl text-slate-800">
            <DialogHeader>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-bold px-2 py-0.5 border rounded-lg uppercase tracking-wider ${
                  themeColors[selectedTheme.color]
                }`}>
                  Theme Cluster
                </span>
                <span className="text-slate-400 font-bold">• {selectedTheme.totalFeedback} Total Reviews</span>
              </div>
              <DialogTitle className="mt-2 text-xl">{selectedTheme.name}</DialogTitle>
              <DialogDescription className="mt-1">
                {selectedTheme.description || "Explore associated feedback records clustered under this theme."}
              </DialogDescription>
            </DialogHeader>

            {/* drill down list container */}
            <div className="my-4 space-y-3 max-h-96 overflow-y-auto pr-1">
              {drillLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2">
                  <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                  <span className="text-xs text-slate-500 font-medium">Clustering feedbacks...</span>
                </div>
              ) : drillFeedbacks.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs font-semibold">
                  No feedback items found linked to this theme.
                </div>
              ) : (
                drillFeedbacks.map((item) => (
                  <div 
                    key={item.id}
                    className="border border-slate-200/80 rounded-xl p-4 bg-slate-50/30 space-y-2 shadow-sm"
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <div className="flex items-center gap-1.5">
                        <span className="bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded text-[9px] text-slate-700">{item.channel}</span>
                        {item.customerLabel && <span>• {item.customerLabel}</span>}
                      </div>
                      <span>{new Date(item.createdAt).toLocaleDateString(undefined, { dateStyle: "medium" })}</span>
                    </div>

                    <p className="text-slate-700 text-xs font-medium leading-relaxed whitespace-pre-wrap">
                      {item.content}
                    </p>

                    <div className="flex justify-end pt-1">
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 border rounded uppercase tracking-wider ${
                        sentimentBadges[item.sentiment] || "bg-slate-100 text-slate-600"
                      }`}>
                        {item.sentiment}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

            <DialogFooter>
              <button
                onClick={() => setSelectedTheme(null)}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-lg shadow-sm transition-colors cursor-pointer"
              >
                Close Drawer
              </button>
            </DialogFooter>
          </DialogContent>
        )}
      </Dialog>
    </div>
  );
}
