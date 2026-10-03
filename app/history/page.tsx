"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Interview = {
  id: string;
  interview_type: string;
  difficulty: string | null;
  duration_minutes: number | null;
  overall_score: number | null;
  communication_score: number | null;
  technical_score: number | null;
  confidence_score: number | null;
  relevance_score: number | null;
  status: string | null;
  target_role: string | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string;
};

const filters = [
  "All",
  "HR",
  "Technical",
  "Coding",
  "Behavioral",
  "Mock",
];

const typeStyles: Record<string, string> = {
  HR: "bg-blue-500/15 text-blue-300 border-blue-400/20",
  Technical: "bg-purple-500/15 text-purple-300 border-purple-400/20",
  Coding: "bg-emerald-500/15 text-emerald-300 border-emerald-400/20",
  Behavioral: "bg-pink-500/15 text-pink-300 border-pink-400/20",
  Mock: "bg-orange-500/15 text-orange-300 border-orange-400/20",
};

function formatDate(date: string | null) {
  if (!date) return "Unknown date";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTime(date: string | null) {
  if (!date) return "";

  return new Date(date).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getScoreLabel(score: number | null) {
  if (score === null) return "Not scored";
  if (score >= 80) return "Excellent";
  if (score >= 60) return "Good";
  if (score >= 40) return "Needs Practice";
  return "Keep Practicing";
}

export default function HistoryPage() {
  const supabase = createClient();

  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    loadHistory();
  }, []);

  async function loadHistory() {
    setLoading(true);
    setError("");

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("Please login to view your interview history.");
        setLoading(false);
        return;
      }

      const { data, error: historyError } = await supabase
        .from("interviews")
        .select(
          `
          id,
          interview_type,
          difficulty,
          duration_minutes,
          overall_score,
          communication_score,
          technical_score,
          confidence_score,
          relevance_score,
          status,
          target_role,
          started_at,
          completed_at,
          created_at
        `
        )
        .eq("user_id", user.id)
        .eq("status", "completed")
        .order("created_at", { ascending: false });

      if (historyError) {
        console.log("History error:", historyError);
        setError(historyError.message);
        setLoading(false);
        return;
      }

      setInterviews(data || []);
    } catch (err) {
      console.log("History loading error:", err);
      setError("Unable to load interview history.");
    } finally {
      setLoading(false);
    }
  }

  const filteredInterviews = useMemo(() => {
    return interviews.filter((interview) => {
      const matchesFilter =
        activeFilter === "All" ||
        interview.interview_type?.toLowerCase() ===
          activeFilter.toLowerCase();

      const searchText = search.toLowerCase().trim();

      const matchesSearch =
        !searchText ||
        interview.interview_type?.toLowerCase().includes(searchText) ||
        interview.target_role?.toLowerCase().includes(searchText) ||
        interview.difficulty?.toLowerCase().includes(searchText);

      return matchesFilter && matchesSearch;
    });
  }, [interviews, activeFilter, search]);

  const stats = useMemo(() => {
    const total = interviews.length;

    const scored = interviews.filter(
      (item) => item.overall_score !== null
    );

    const average =
      scored.length > 0
        ? Math.round(
            scored.reduce(
              (sum, item) => sum + (item.overall_score || 0),
              0
            ) / scored.length
          )
        : 0;

    const totalMinutes = interviews.reduce(
      (sum, item) => sum + (item.duration_minutes || 0),
      0
    );

    const best =
      scored.length > 0
        ? Math.max(...scored.map((item) => item.overall_score || 0))
        : 0;

    return {
      total,
      average,
      totalMinutes,
      best,
    };
  }, [interviews]);

  return (
    <main className="min-h-screen bg-[#050711] text-white overflow-hidden relative">
      {/* Background glow */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-40 -left-40 w-[500px] h-[500px] bg-blue-600/20 blur-[140px] rounded-full" />
        <div className="absolute top-1/3 -right-40 w-[500px] h-[500px] bg-purple-600/20 blur-[140px] rounded-full" />
        <div className="absolute bottom-0 left-1/3 w-[450px] h-[400px] bg-pink-500/10 blur-[150px] rounded-full" />
      </div>

      {/* Navbar */}
      <nav className="relative z-10 border-b border-white/10 bg-white/[0.03] backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shadow-xl">
              ✨
            </div>

            <div>
              <h1 className="font-semibold tracking-tight">
                Interview<span className="text-blue-400">AI</span>
              </h1>
              <p className="text-[10px] text-white/40 uppercase tracking-widest">
                Interview Trainer
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="px-4 py-2 rounded-xl text-sm text-white/60 hover:text-white hover:bg-white/10 transition"
            >
              Dashboard
            </Link>

            <Link
              href="/interview/setup"
              className="px-4 py-2 rounded-xl bg-white text-black text-sm font-medium hover:bg-white/90 transition"
            >
              + New Interview
            </Link>
          </div>
        </div>
      </nav>

      <section className="relative z-10 max-w-7xl mx-auto px-6 py-10">
        {/* Header */}
        <div className="mb-8">
          <p className="text-blue-400 text-sm font-medium mb-2">
            Your Progress
          </p>

          <h2 className="text-4xl md:text-5xl font-semibold tracking-tight">
            Interview History
          </h2>

          <p className="text-white/45 mt-3 max-w-2xl">
            Review your previous interviews, scores, and performance over time.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard
            icon="🎯"
            label="Total Interviews"
            value={loading ? "—" : stats.total.toString()}
          />

          <StatCard
            icon="📈"
            label="Average Score"
            value={loading ? "—" : `${stats.average}%`}
          />

          <StatCard
            icon="🏆"
            label="Best Score"
            value={loading ? "—" : `${stats.best}%`}
          />

          <StatCard
            icon="⏱️"
            label="Practice Time"
            value={
              loading
                ? "—"
                : stats.totalMinutes >= 60
                ? `${Math.floor(stats.totalMinutes / 60)}h ${
                    stats.totalMinutes % 60
                  }m`
                : `${stats.totalMinutes}m`
            }
          />
        </div>

        {/* Main glass card */}
        <div className="rounded-[28px] border border-white/10 bg-white/[0.045] backdrop-blur-2xl shadow-2xl overflow-hidden">
          {/* Search + filters */}
          <div className="p-5 md:p-6 border-b border-white/10">
            <div className="flex flex-col lg:flex-row gap-4 lg:items-center lg:justify-between">
              {/* Filters */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                {filters.map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setActiveFilter(filter)}
                    className={`whitespace-nowrap px-4 py-2 rounded-xl text-sm border transition ${
                      activeFilter === filter
                        ? "bg-white text-black border-white"
                        : "bg-white/[0.04] text-white/55 border-white/10 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {filter}
                  </button>
                ))}
              </div>

              {/* Search */}
              <div className="relative w-full lg:w-72">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-white/35">
                  🔎
                </span>

                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search interviews..."
                  className="w-full bg-black/20 border border-white/10 rounded-xl py-2.5 pl-11 pr-4 text-sm text-white placeholder:text-white/30 outline-none focus:border-blue-400/40"
                />
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-5 md:p-6">
            {loading ? (
              <div className="py-20 text-center">
                <div className="inline-flex items-center gap-3 text-white/50">
                  <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                  Loading interview history...
                </div>
              </div>
            ) : error ? (
              <div className="py-16 text-center">
                <div className="text-4xl mb-4">⚠️</div>
                <p className="text-red-300 mb-2">
                  Unable to load history
                </p>
                <p className="text-white/35 text-sm mb-5">{error}</p>

                <button
                  onClick={loadHistory}
                  className="px-5 py-2.5 rounded-xl bg-white text-black text-sm font-medium"
                >
                  Try Again
                </button>
              </div>
            ) : filteredInterviews.length === 0 ? (
              <div className="py-20 text-center">
                <div className="text-5xl mb-5">📝</div>

                <h3 className="text-xl font-medium mb-2">
                  {interviews.length === 0
                    ? "No interviews yet"
                    : "No matching interviews"}
                </h3>

                <p className="text-white/40 text-sm max-w-md mx-auto mb-6">
                  {interviews.length === 0
                    ? "Complete your first AI interview and your results will appear here."
                    : "Try changing the filter or search term."}
                </p>

                {interviews.length === 0 && (
                  <Link
                    href="/interview/setup"
                    className="inline-flex px-6 py-3 rounded-xl bg-white text-black text-sm font-semibold hover:bg-white/90 transition"
                  >
                    Start Your First Interview
                  </Link>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredInterviews.map((interview) => {
                  const score = interview.overall_score;

                  return (
                    <div
                      key={interview.id}
                      className="group rounded-2xl border border-white/10 bg-white/[0.025] hover:bg-white/[0.06] transition p-4 md:p-5"
                    >
                      <div className="flex flex-col md:flex-row md:items-center gap-5">
                        {/* Icon */}
                        <div className="w-12 h-12 rounded-2xl bg-white/[0.06] border border-white/10 flex items-center justify-center text-xl shrink-0">
                          {interview.interview_type === "HR"
                            ? "👥"
                            : interview.interview_type === "Technical"
                            ? "💻"
                            : interview.interview_type === "Coding"
                            ? "⌨️"
                            : interview.interview_type === "Behavioral"
                            ? "🧠"
                            : "🎤"}
                        </div>

                        {/* Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-2">
                            <span
                              className={`px-2.5 py-1 rounded-lg border text-xs ${
                                typeStyles[interview.interview_type] ||
                                "bg-white/10 text-white/60 border-white/10"
                              }`}
                            >
                              {interview.interview_type}
                            </span>

                            {interview.difficulty && (
                              <span className="text-xs text-white/35 capitalize">
                                {interview.difficulty}
                              </span>
                            )}
                          </div>

                          <h3 className="font-medium text-white truncate">
                            {interview.target_role ||
                              `${interview.interview_type} Interview`}
                          </h3>

                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-white/35">
                            <span>
                              📅 {formatDate(interview.completed_at || interview.created_at)}
                            </span>

                            {formatTime(
                              interview.completed_at || interview.created_at
                            ) && (
                              <span>
                                🕐{" "}
                                {formatTime(
                                  interview.completed_at ||
                                    interview.created_at
                                )}
                              </span>
                            )}

                            {interview.duration_minutes && (
                              <span>
                                ⏱️ {interview.duration_minutes} min
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Score */}
                        <div className="flex items-center gap-5">
                          <div className="text-right">
                            <div
                              className={`text-2xl font-semibold ${
                                score !== null
                                  ? score >= 80
                                    ? "text-emerald-300"
                                    : score >= 60
                                    ? "text-blue-300"
                                    : "text-orange-300"
                                  : "text-white/30"
                              }`}
                            >
                              {score !== null ? `${score}%` : "—"}
                            </div>

                            <p className="text-[11px] text-white/35">
                              {getScoreLabel(score)}
                            </p>
                          </div>

                          <Link
                            href={`/interview/results?id=${interview.id}`}
                            className="px-4 py-2.5 rounded-xl bg-white/[0.07] border border-white/10 text-sm text-white/70 hover:bg-white hover:text-black transition"
                          >
                            View Report →
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Bottom progress */}
        {!loading && interviews.length > 0 && (
          <div className="mt-6 rounded-[24px] border border-white/10 bg-white/[0.035] backdrop-blur-xl p-6">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div>
                <p className="text-sm text-white/40 mb-1">
                  Keep practicing
                </p>

                <h3 className="text-xl font-medium">
                  Your average score is{" "}
                  <span className="text-blue-300">{stats.average}%</span>
                </h3>
              </div>

              <Link
                href="/interview/setup"
                className="px-5 py-3 rounded-xl bg-white text-black text-sm font-semibold hover:bg-white/90 transition text-center"
              >
                Start Another Interview
              </Link>
            </div>

            <div className="mt-5 h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-white transition-all"
                style={{
                  width: `${Math.min(stats.average, 100)}%`,
                }}
              />
            </div>
          </div>
        )}
      </section>
    </main>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: string;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.045] backdrop-blur-xl p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="text-xl">{icon}</div>
        <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_12px_rgba(52,211,153,0.7)]" />
      </div>

      <div className="text-2xl font-semibold">{value}</div>

      <p className="text-xs text-white/35 mt-1">{label}</p>
    </div>
  );
}