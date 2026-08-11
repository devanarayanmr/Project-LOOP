"use client";

import React, { useState, useEffect, useCallback } from "react";
import { 
  TrendingUp, 
  TrendingDown, 
  MessageSquare, 
  AlertCircle, 
  Calendar, 
  Filter, 
  Smile, 
  BarChart4, 
  Activity,
  Loader2,
  RefreshCw
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  BarChart, 
  Bar,
  Legend
} from "recharts";

interface DashboardStats {
  totalFeedback: number;
  negativePercentage: number;
  newThisWeek: number;
  weeklyDelta: number;
}

interface SentimentItem {
  name: string;
  value: number;
  color: string;
}

interface ThemeItem {
  name: string;
  count: number;
  color: string;
}

interface VolumeItem {
  date: string;
  count: number;
}

export default function DashboardPage() {
  // Mount state for Recharts SSR safety
  const [mounted, setMounted] = useState(false);

  // Filters state
  const [channel, setChannel] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Data state
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [sentimentData, setSentimentData] = useState<SentimentItem[]>([]);
  const [themesData, setThemesData] = useState<ThemeItem[]>([]);
  const [volumeData, setVolumeData] = useState<VolumeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (channel) params.append("channel", channel);
      if (startDate) params.append("startDate", startDate);
      if (endDate) params.append("endDate", endDate);

      const res = await fetch(`/api/dashboard?${params.toString()}`);
      if (!res.ok) {
        throw new Error("Failed to load dashboard statistics");
      }
      const data = await res.json();
      setStats(data.stats);
      setSentimentData(data.sentimentBreakdown);
      setThemesData(data.topThemes);
      setVolumeData(data.volumeOverTime);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred loading analytics.");
    } finally {
      setLoading(false);
    }
  }, [channel, startDate, endDate]);

  useEffect(() => {
    setMounted(true);
    fetchDashboardData();
  }, [fetchDashboardData]);

  const resetFilters = () => {
    setChannel("");
    setStartDate("");
    setEndDate("");
  };

  const themeColors: Record<string, string> = {
    indigo: "#6366f1",
    emerald: "#10b981",
    amber: "#f59e0b",
    violet: "#8b5cf6",
    sky: "#0ea5e9",
    slate: "#64748b",
    cyan: "#06b6d4",
    pink: "#ec4899",
    blue: "#3b82f6",
    yellow: "#eab308",
    orange: "#f97316",
  };

  if (!mounted) return null;

  return (
    <div className="space-y-6">
      {/* Header Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Analytics Dashboard</h1>
          <p className="text-sm text-slate-500 font-medium mt-1">
            Real-time visual intelligence on customer satisfaction, trends, and feedback volume.
          </p>
        </div>

        <button
          onClick={fetchDashboardData}
          disabled={loading}
          className="self-start flex items-center gap-2 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-lg text-xs font-semibold shadow-sm transition-colors cursor-pointer"
        >
          <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} /> Refresh Data
        </button>
      </div>

      {/* Filters Bar Card */}
      <Card className="border border-slate-200/50">
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase tracking-wider">
            <Filter className="h-3.5 w-3.5" /> Dashboard Filters
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Channel select */}
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value)}
              className="px-3 py-1.5 bg-slate-50/50 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 text-slate-700 transition-all cursor-pointer"
            >
              <option value="">All Channels</option>
              <option value="Support Ticket">Support Ticket</option>
              <option value="App Store">App Store</option>
              <option value="NPS Survey">NPS Survey</option>
              <option value="Sales Call">Sales Call</option>
              <option value="Community Post">Community Post</option>
            </select>

            {/* Date range picker */}
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-2.5 py-1 bg-slate-50/50 border border-slate-200 rounded-md text-xs text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
              <span className="text-xs text-slate-400">to</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-2.5 py-1 bg-slate-50/50 border border-slate-200 rounded-md text-xs text-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            {/* Reset */}
            {(channel || startDate || endDate) && (
              <button
                onClick={resetFilters}
                className="text-xs text-indigo-600 hover:text-indigo-500 font-semibold cursor-pointer"
              >
                Clear Filters
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2 text-sm">
          <AlertCircle className="h-4.5 w-4.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Total Feedback */}
        <Card className="border border-slate-200/50 relative overflow-hidden shadow-sm">
          <CardHeader className="pb-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total Feedback</span>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-10 w-24 bg-slate-100 rounded animate-pulse"></div>
            ) : (
              <div className="flex items-baseline gap-2.5">
                <span className="text-3xl font-extrabold text-slate-900">
                  {stats?.totalFeedback}
                </span>
                <span className={`text-xs font-bold flex items-center gap-0.5 ${
                  (stats?.weeklyDelta || 0) >= 0 ? "text-emerald-600" : "text-rose-600"
                }`}>
                  {(stats?.weeklyDelta || 0) >= 0 ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {Math.abs(stats?.weeklyDelta || 0)}%
                </span>
                <span className="text-[10px] text-slate-400 font-medium">vs last week</span>
              </div>
            )}
            <p className="text-xs text-slate-500 mt-2 font-medium">Cumulative items matching filters</p>
          </CardContent>
        </Card>

        {/* Negative Feedback Percentage */}
        <Card className="border border-slate-200/50 relative overflow-hidden shadow-sm">
          <CardHeader className="pb-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Negative Sentiment Rate</span>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-10 w-24 bg-slate-100 rounded animate-pulse"></div>
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-slate-900">
                  {stats?.negativePercentage}%
                </span>
                <span className="text-xs text-slate-400 font-semibold">•</span>
                <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Triage Attention</span>
              </div>
            )}
            <p className="text-xs text-slate-500 mt-2 font-medium">Proportion of NEG flagged ratings</p>
          </CardContent>
        </Card>

        {/* New Feedback this Week */}
        <Card className="border border-slate-200/50 relative overflow-hidden shadow-sm">
          <CardHeader className="pb-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">New Ingests (7d)</span>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-10 w-24 bg-slate-100 rounded animate-pulse"></div>
            ) : (
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-slate-900">
                  {stats?.newThisWeek}
                </span>
                <span className="text-[10px] text-slate-400 font-medium">recent items</span>
              </div>
            )}
            <p className="text-xs text-slate-500 mt-2 font-medium">Fresh comments added this week</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Feedback Volume Over Time (Area Chart) */}
        <Card className="border border-slate-200/50 lg:col-span-2 shadow-sm">
          <CardHeader className="border-b border-slate-100 flex-row items-center justify-between">
            <div>
              <CardTitle>Ingestion Volume Over Time</CardTitle>
              <CardDescription>Chronological breakdown of feedback count</CardDescription>
            </div>
            <Activity className="h-4.5 w-4.5 text-indigo-500" />
          </CardHeader>
          <CardContent className="pt-6">
            {loading ? (
              <div className="h-64 bg-slate-50 rounded-xl animate-pulse flex items-center justify-center text-slate-300">
                <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
              </div>
            ) : volumeData.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-xs font-semibold">
                No volume data matches filters
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={volumeData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="date" 
                      tick={{ fontSize: 10, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis 
                      tick={{ fontSize: 10, fill: "#94a3b8" }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#0f172a", borderRadius: "8px", border: "none", color: "#fff", fontSize: "12px" }}
                      itemStyle={{ color: "#818cf8" }}
                    />
                    <Area type="monotone" dataKey="count" name="Feedbacks" stroke="#6366f1" strokeWidth={2.5} fillOpacity={1} fill="url(#colorCount)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Sentiment Distribution (Pie Donut Chart) */}
        <Card className="border border-slate-200/50 shadow-sm">
          <CardHeader className="border-b border-slate-100 flex-row items-center justify-between">
            <div>
              <CardTitle>Sentiment Proportions</CardTitle>
              <CardDescription>Donut split of POS, NEU, and NEG comments</CardDescription>
            </div>
            <Smile className="h-4.5 w-4.5 text-emerald-500" />
          </CardHeader>
          <CardContent className="pt-6">
            {loading ? (
              <div className="h-64 bg-slate-50 rounded-xl animate-pulse flex items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
              </div>
            ) : sentimentData.every(s => s.value === 0) ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-xs font-semibold">
                No sentiment data matches filters
              </div>
            ) : (
              <div className="h-64 w-full relative flex flex-col items-center justify-center">
                <ResponsiveContainer width="100%" height="80%">
                  <PieChart>
                    <Pie
                      data={sentimentData.filter(s => s.value > 0)}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={75}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {sentimentData.filter(s => s.value > 0).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#0f172a", borderRadius: "8px", border: "none", color: "#fff", fontSize: "12px" }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                
                {/* Custom Legend */}
                <div className="flex gap-4 text-xs font-bold text-slate-600 justify-center pb-2">
                  {sentimentData.map((s, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }}></span>
                      <span>{s.name} ({s.value})</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Identified Themes (Horizontal Bar Chart) */}
        <Card className="border border-slate-200/50 lg:col-span-3 shadow-sm">
          <CardHeader className="border-b border-slate-100 flex-row items-center justify-between">
            <div>
              <CardTitle>Top Customer Themes & Areas</CardTitle>
              <CardDescription>Highest volume theme categorizations associated with customer review tags</CardDescription>
            </div>
            <BarChart4 className="h-4.5 w-4.5 text-indigo-500" />
          </CardHeader>
          <CardContent className="pt-6">
            {loading ? (
              <div className="h-64 bg-slate-50 rounded-xl animate-pulse flex items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
              </div>
            ) : themesData.length === 0 ? (
              <div className="h-64 flex flex-col items-center justify-center text-slate-400 text-xs font-semibold py-12">
                No themes associated with filtered feedbacks. Try generating simulated feedback to populate themes.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={themesData} 
                    layout="vertical"
                    margin={{ top: 10, right: 10, left: 10, bottom: 10 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                    <XAxis type="number" tick={{ fontSize: 10, fill: "#94a3b8" }} axisLine={false} tickLine={false} allowDecimals={false} />
                    <YAxis 
                      type="category" 
                      dataKey="name" 
                      tick={{ fontSize: 10, fill: "#475569", fontWeight: "bold" }}
                      axisLine={false}
                      tickLine={false}
                      width={120}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: "#0f172a", borderRadius: "8px", border: "none", color: "#fff", fontSize: "12px" }}
                      cursor={{ fill: "#f8fafc" }}
                    />
                    <Bar dataKey="count" name="Feedbacks Linked" radius={[0, 4, 4, 0]} maxBarSize={28}>
                      {themesData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={themeColors[entry.color] || "#6366f1"} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
