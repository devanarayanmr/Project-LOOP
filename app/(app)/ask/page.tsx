"use client";

import React, { useState } from "react";
import { 
  Sparkles, 
  Send, 
  HelpCircle, 
  Loader2, 
  AlertCircle, 
  MessageSquare, 
  BookOpen,
  ArrowRight,
  TrendingUp,
  Inbox
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

interface SourceFeedback {
  feedbackId: string;
  content: string;
  channel: string;
  customerLabel: string | null;
  sentiment: "POS" | "NEU" | "NEG";
  createdAt: string;
  similarity: number;
}

export default function AskLoopPage() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [sources, setSources] = useState<SourceFeedback[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sampleQuestions = [
    "What are users saying about onboarding?",
    "Why are customers unhappy?",
    "What features are customers requesting?",
    "What problems are highlighted in mobile experience?",
  ];

  const handleAsk = async (queryText: string) => {
    if (!queryText.trim()) return;

    setQuestion(queryText);
    setLoading(true);
    setAnswer(null);
    setSources([]);
    setError(null);

    try {
      const res = await fetch("/api/insights/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: queryText }),
      });

      const data = await res.json();

      if (res.ok) {
        setAnswer(data.answer);
        setSources(data.sources);
      } else {
        setError(data.error || "Failed to get an answer. Please try again.");
      }
    } catch (err) {
      setError("Failed to connect to the intelligence service.");
    } finally {
      setLoading(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleAsk(question);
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
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2">
          Ask LOOP <Sparkles className="h-6 w-6 text-indigo-500 animate-pulse" />
        </h1>
        <p className="text-sm text-slate-500 font-medium mt-1">
          Ask semantic questions and get answer insights grounded strictly in your customer feedback reviews.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Q&A Console */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="border border-slate-200/50 shadow-sm">
            <CardContent className="p-6">
              <form onSubmit={handleFormSubmit} className="space-y-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="e.g. What are the main complaints about billing?"
                    disabled={loading}
                    className="flex-1 px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 disabled:opacity-50 transition-all"
                  />
                  <button
                    type="submit"
                    disabled={loading || !question.trim()}
                    className="px-5 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-semibold flex items-center gap-2 hover-lift shadow-md disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        Ask <Send className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>

                {/* Predefined query bubbles */}
                <div className="flex flex-wrap gap-2 items-center">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Suggestions:</span>
                  {sampleQuestions.map((q, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setQuestion(q);
                        handleAsk(q);
                      }}
                      disabled={loading}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200/40 text-slate-600 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </form>
            </CardContent>
          </Card>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl flex items-center gap-2 text-sm">
              <AlertCircle className="h-4.5 w-4.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Answer Display */}
          {answer && (
            <Card className="border border-slate-200/50 shadow-sm overflow-hidden bg-white">
              <div className="px-6 py-4.5 bg-slate-900 text-white flex items-center gap-2 border-b border-slate-800">
                <Sparkles className="h-4 w-4 text-indigo-400" />
                <span className="text-xs font-bold uppercase tracking-wider">AI Insight Narrative</span>
              </div>
              <CardContent className="p-6 space-y-4">
                <div className="text-slate-700 text-sm leading-relaxed whitespace-pre-wrap font-medium">
                  {answer}
                </div>
                <div className="text-[10px] text-slate-400 font-bold uppercase border-t border-slate-100 pt-3 flex items-center gap-1">
                  <BookOpen className="h-3.5 w-3.5" /> Grounded Q&A citations generated by Claude 3.5 Sonnet
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Evidence Side Panel */}
        <div className="space-y-4">
          <Card className="border border-slate-200/50 shadow-sm h-full">
            <CardHeader className="border-b border-slate-100">
              <CardTitle className="flex items-center gap-2 text-slate-800">
                <MessageSquare className="h-4.5 w-4.5 text-indigo-500" /> Grounding Evidence
              </CardTitle>
              <CardDescription>
                Retrieved customer feedback items used as factual constraints.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-5 space-y-4.5 max-h-[500px] overflow-y-auto">
              {loading ? (
                <div className="py-12 text-center text-slate-400 text-xs font-semibold flex flex-col items-center justify-center gap-2">
                  <Loader2 className="h-6 w-6 animate-spin" />
                  <span>Searching vector embeddings...</span>
                </div>
              ) : sources.length === 0 ? (
                <div className="py-16 text-center text-slate-400 text-xs font-medium flex flex-col items-center justify-center gap-2">
                  <Inbox className="h-8 w-8 text-slate-300" />
                  <span>No reference sources loaded yet. Ask a question first.</span>
                </div>
              ) : (
                sources.map((item, idx) => (
                  <div 
                    key={item.feedbackId} 
                    className="border border-slate-200/80 rounded-xl p-4 bg-slate-50/20 space-y-2 shadow-sm relative"
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      <span>Source {idx + 1} ({item.channel})</span>
                      <span className={`px-1.5 py-0.5 border rounded text-[9px] ${
                        sentimentBadges[item.sentiment]
                      }`}>
                        {item.sentiment}
                      </span>
                    </div>

                    <p className="text-slate-700 text-xs font-medium leading-relaxed italic">
                      "{item.content}"
                    </p>

                    <div className="flex items-center justify-between text-[9px] text-slate-400 font-semibold pt-1">
                      <span>Ref: {item.feedbackId.substring(4, 9)}</span>
                      <span>Similarity: {Math.round(item.similarity * 100)}%</span>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}
