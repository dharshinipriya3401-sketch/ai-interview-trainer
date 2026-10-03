"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

const quickStart = [
  {
    title: "HR Interview",
    description: "Practice common HR questions",
    icon: "👤",
    href: "/interview/setup?type=hr",
  },
  {
    title: "Technical",
    description: "Test your technical knowledge",
    icon: "💻",
    href: "/interview/setup?type=technical",
  },
  {
    title: "Coding",
    description: "Practice coding interview problems",
    icon: "⌨️",
    href: "/interview/setup?type=coding",
  },
  {
    title: "Behavioral",
    description: "Improve your behavioral answers",
    icon: "🎯",
    href: "/interview/setup?type=behavioral",
  },
];

type Interview = {
  id: string;
  interview_type: string;
  target_role: string | null;
  difficulty: string | null;
  duration_minutes: number | null;
  status: string | null;
  overall_score: number | null;
  relevance_score: number | null;
  communication_score: number | null;
  technical_score: number | null;
  confidence_score: number | null;
  created_at: string;
  completed_at: string | null;
};

function formatInterviewType(type: string) {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

function formatRelativeDate(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();

  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 1) return "Just now";
  if (diffMinutes < 60) return `${diffMinutes} min ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function calculatePracticeStreak(interviews: Interview[]) {
  const completed = interviews
    .filter((item) => item.status === "completed")
    .map((item) => new Date(item.completed_at || item.created_at));

  if (completed.length === 0) return 0;

  const uniqueDays = new Set(
    completed.map((date) => getDateKey(date))
  );

  const today = new Date();

  const todayKey = getDateKey(today);

  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  const yesterdayKey = getDateKey(yesterday);

  let currentDate = new Date(today);

  if (!uniqueDays.has(todayKey)) {
    if (!uniqueDays.has(yesterdayKey)) {
      return 0;
    }

    currentDate = yesterday;
  }

  let streak = 0;

  while (uniqueDays.has(getDateKey(currentDate))) {
    streak++;

    currentDate.setDate(currentDate.getDate() - 1);
  }

  return streak;
}

function getMonthPracticeTime(interviews: Interview[]) {
  const now = new Date();

  return interviews
    .filter((item) => {
      const date = new Date(item.completed_at || item.created_at);

      return (
        item.status === "completed" &&
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear()
      );
    })
    .reduce(
      (total, item) => total + (item.duration_minutes || 0),
      0
    );
}

function average(values: (number | null)[]) {
  const valid = values.filter(
    (value): value is number =>
      typeof value === "number" && !Number.isNaN(value)
  );

  if (valid.length === 0) return 0;

  return Math.round(
    valid.reduce((sum, value) => sum + value, 0) / valid.length
  );
}

export default function DashboardPage() {
  const router = useRouter();

  const [loggingOut, setLoggingOut] = useState(false);
  const [loading, setLoading] = useState(true);

  const [userName, setUserName] = useState("User");
  const [userEmail, setUserEmail] = useState("");

  const [interviews, setInterviews] = useState<Interview[]>([]);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          router.push("/login");
          return;
        }

        const name =
          user.user_metadata?.full_name ||
          user.email?.split("@")[0] ||
          "User";

        setUserName(name);
        setUserEmail(user.email || "");

        const { data, error } = await supabase
          .from("interviews")
          .select(
            `
              id,
              interview_type,
              target_role,
              difficulty,
              duration_minutes,
              status,
              overall_score,
              relevance_score,
              communication_score,
              technical_score,
              confidence_score,
              created_at,
              completed_at
            `
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false });

        if (error) {
          throw error;
        }

        setInterviews(data || []);
      } catch (error) {
        console.error("Dashboard loading error:", error);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [router]);

  const handleLogout = async () => {
    setLoggingOut(true);

    await supabase.auth.signOut();

    router.push("/login");
    router.refresh();
  };

  const completedInterviews = interviews.filter(
    (item) => item.status === "completed"
  );

  const totalInterviews = completedInterviews.length;

  const averageScore = average(
    completedInterviews.map((item) => item.overall_score)
  );

  const practiceStreak = calculatePracticeStreak(
    completedInterviews
  );

  const practiceMinutes = getMonthPracticeTime(
    completedInterviews
  );

  const practiceHours = practiceMinutes / 60;

  const monthlyPracticeHours =
    practiceHours === 0
      ? "0h"
      : practiceHours < 10
      ? `${practiceHours.toFixed(1)}h`
      : `${Math.round(practiceHours)}h`;

  const communication = average(
    completedInterviews.map(
      (item) => item.communication_score
    )
  );

  const technical = average(
    completedInterviews.map(
      (item) => item.technical_score
    )
  );

  const confidence = average(
    completedInterviews.map(
      (item) => item.confidence_score
    )
  );

  const relevance = average(
    completedInterviews.map(
      (item) => item.relevance_score
    )
  );

  const recentInterviews = completedInterviews.slice(0, 5);

  return (
    <main className="min-h-screen overflow-hidden bg-[#050711] text-white">
      {/* Background Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-blue-600/20 blur-[120px]" />

        <div className="absolute right-[-120px] top-40 h-96 w-96 rounded-full bg-violet-600/20 blur-[120px]" />

        <div className="absolute bottom-[-150px] left-1/3 h-96 w-96 rounded-full bg-pink-600/10 blur-[120px]" />
      </div>

      {/* Navbar */}
      <nav className="relative z-10 border-b border-white/[0.08] bg-white/[0.02] backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

          <Link
            href="/dashboard"
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.08] shadow-lg shadow-blue-500/10 backdrop-blur-xl">
              <span className="text-lg">✦</span>
            </div>

            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                Interview<span className="text-blue-400">AI</span>
              </h1>

              <p className="text-[10px] uppercase tracking-[0.2em] text-white/30">
                Interview Trainer
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/history"
              className="hidden rounded-full border border-white/10 bg-white/[0.04] px-5 py-2.5 text-sm text-white/70 backdrop-blur-xl transition hover:bg-white/[0.08] hover:text-white sm:block"
            >
              History
            </Link>

            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded-full border border-white/10 bg-white/[0.05] px-5 py-2.5 text-sm text-white/80 backdrop-blur-xl transition hover:bg-white/[0.1] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loggingOut ? "Logging out..." : "Logout"}
            </button>

            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-gradient-to-br from-blue-500/30 to-violet-500/30 text-sm font-semibold shadow-lg shadow-blue-500/10">
              {userName.charAt(0).toUpperCase()}
            </div>
          </div>
        </div>
      </nav>

      {/* Main */}
      <section className="relative z-10 mx-auto max-w-7xl px-6 py-10">

        {/* Welcome */}
        <div className="mb-10 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="mb-2 text-sm text-blue-300/80">
              Welcome back 👋
            </p>

            <h2 className="text-4xl font-semibold tracking-tight sm:text-5xl">
              Good morning, {userName} 👋
            </h2>

            {userEmail && (
              <p className="mt-2 text-sm text-white/30">
                {userEmail}
              </p>
            )}

            <p className="mt-3 max-w-xl text-white/45">
              Keep practicing and become more confident for your next
              interview.
            </p>
          </div>

          <Link
            href="/interview/setup"
            className="group inline-flex items-center justify-center gap-3 rounded-full bg-gradient-to-r from-blue-500 to-violet-500 px-6 py-3.5 text-sm font-medium shadow-xl shadow-blue-500/20 transition hover:scale-[1.02] hover:shadow-blue-500/30"
          >
            <span>Start New Interview</span>

            <span className="transition-transform group-hover:translate-x-1">
              →
            </span>
          </Link>
        </div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

          <StatCard
            title="Total Interviews"
            value={loading ? "—" : String(totalInterviews)}
            subtitle={
              loading
                ? "Loading..."
                : `${completedInterviews.length} completed`
            }
            icon="🎤"
          />

          <StatCard
            title="Average Score"
            value={loading ? "—" : `${averageScore}%`}
            subtitle={
              totalInterviews > 0
                ? "Across completed interviews"
                : "Complete your first interview"
            }
            icon="📈"
          />

          <StatCard
            title="Practice Streak"
            value={
              loading
                ? "—"
                : `${practiceStreak} ${
                    practiceStreak === 1 ? "day" : "days"
                  }`
            }
            subtitle={
              practiceStreak > 0
                ? "Keep it going 🔥"
                : "Start practicing today"
            }
            icon="🔥"
          />

          <StatCard
            title="Practice Time"
            value={loading ? "—" : monthlyPracticeHours}
            subtitle="This month"
            icon="⏱️"
          />
        </div>

        {/* Quick Start */}
        <div className="mt-10">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-white/30">
                Practice
              </p>

              <h3 className="mt-1 text-2xl font-semibold">
                Quick Start
              </h3>
            </div>

            <Link
              href="/interview/setup"
              className="text-sm text-blue-400 transition hover:text-blue-300"
            >
              View all →
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {quickStart.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                className="group rounded-3xl border border-white/[0.08] bg-white/[0.045] p-5 shadow-2xl shadow-black/10 backdrop-blur-2xl transition hover:-translate-y-1 hover:border-white/[0.14] hover:bg-white/[0.07]"
              >
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] text-xl shadow-lg">
                  {item.icon}
                </div>

                <h4 className="font-medium text-white">
                  {item.title}
                </h4>

                <p className="mt-2 text-sm leading-6 text-white/40">
                  {item.description}
                </p>

                <div className="mt-5 text-sm text-blue-400 opacity-70 transition group-hover:translate-x-1 group-hover:opacity-100">
                  Practice →
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Progress + Resume */}
        <div className="mt-10 grid gap-6 lg:grid-cols-2">

          {/* Progress */}
          <div className="rounded-[2rem] border border-white/[0.08] bg-white/[0.045] p-6 shadow-2xl shadow-black/10 backdrop-blur-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-white/30">
                  Your progress
                </p>

                <h3 className="mt-1 text-xl font-semibold">
                  Interview Readiness
                </h3>
              </div>

              <div className="flex h-20 w-20 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
                <div className="text-center">
                  <p className="text-xl font-semibold">
                    {loading ? "—" : `${averageScore}%`}
                  </p>

                  <p className="text-[9px] text-white/30">
                    READY
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-8 space-y-5">
              <ProgressBar
                label="Communication"
                value={communication}
              />

              <ProgressBar
                label="Technical Accuracy"
                value={technical}
              />

              <ProgressBar
                label="Confidence"
                value={confidence}
              />

              <ProgressBar
                label="Relevance"
                value={relevance}
              />
            </div>
          </div>

          {/* Resume */}
          <div className="relative overflow-hidden rounded-[2rem] border border-white/[0.08] bg-white/[0.045] p-6 shadow-2xl shadow-black/10 backdrop-blur-2xl">
            <div className="absolute -right-20 -top-20 h-48 w-48 rounded-full bg-blue-500/10 blur-[70px]" />

            <div className="relative">
              <p className="text-xs uppercase tracking-[0.2em] text-white/30">
                Resume
              </p>

              <h3 className="mt-1 text-xl font-semibold">
                Your interview profile
              </h3>

              <div className="mt-6 rounded-2xl border border-white/[0.08] bg-black/10 p-5">
                <div className="flex items-center gap-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-xl">
                    📄
                  </div>

                  <div className="min-w-0">
                    <p className="truncate font-medium">
                      Resume.pdf
                    </p>

                    <p className="mt-1 text-xs text-white/35">
                      Resume upload integration coming next
                    </p>
                  </div>

                  <span className="ml-auto rounded-full border border-yellow-400/20 bg-yellow-400/10 px-3 py-1 text-xs text-yellow-300">
                    Setup
                  </span>
                </div>
              </div>

              <Link
                href="/interview/setup"
                className="mt-5 inline-flex rounded-full border border-white/10 bg-white/[0.05] px-5 py-2.5 text-sm text-white/70 transition hover:bg-white/[0.09] hover:text-white"
              >
                Update Resume
              </Link>
            </div>
          </div>
        </div>

        {/* Recent Interviews */}
        <div className="mt-10">
          <div className="mb-5 flex items-end justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-white/30">
                Activity
              </p>

              <h3 className="mt-1 text-2xl font-semibold">
                Recent Interviews
              </h3>
            </div>

            <Link
              href="/history"
              className="text-sm text-blue-400 transition hover:text-blue-300"
            >
              View history →
            </Link>
          </div>

          <div className="overflow-hidden rounded-[2rem] border border-white/[0.08] bg-white/[0.04] backdrop-blur-2xl">

            {loading ? (
              <div className="p-8 text-center text-sm text-white/30">
                Loading recent interviews...
              </div>
            ) : recentInterviews.length === 0 ? (
              <div className="p-10 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-2xl">
                  🎤
                </div>

                <h4 className="mt-4 font-semibold">
                  No completed interviews yet
                </h4>

                <p className="mt-2 text-sm text-white/30">
                  Start your first AI interview and your results will appear
                  here.
                </p>

                <Link
                  href="/interview/setup"
                  className="mt-5 inline-flex rounded-full bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2.5 text-sm font-medium"
                >
                  Start Interview →
                </Link>
              </div>
            ) : (
              recentInterviews.map((interview, index) => (
                <div
                  key={interview.id}
                  className={`flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between ${
                    index !== recentInterviews.length - 1
                      ? "border-b border-white/[0.06]"
                      : ""
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05]">
                      🎙️
                    </div>

                    <div>
                      <p className="font-medium">
                        {formatInterviewType(
                          interview.interview_type
                        )}{" "}
                        Interview
                      </p>

                      <p className="mt-1 text-xs text-white/35">
                        {formatRelativeDate(
                          interview.completed_at ||
                            interview.created_at
                        )}{" "}
                        •{" "}
                        {interview.duration_minutes
                          ? `${interview.duration_minutes} min`
                          : "Duration unavailable"}
                      </p>

                      {interview.target_role && (
                        <p className="mt-1 text-[11px] text-blue-300/50">
                          {interview.target_role}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-5">
                    <div className="text-right">
                      <p className="text-lg font-semibold">
                        {interview.overall_score ?? 0}%
                      </p>

                      <p className="text-[10px] uppercase tracking-wider text-white/25">
                        Score
                      </p>
                    </div>

                    <Link
                      href={`/interview/results?id=${interview.id}`}
                      className="rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-xs text-white/60 transition hover:bg-white/[0.09] hover:text-white"
                    >
                      View Report
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Bottom CTA */}
        <div className="relative mt-10 overflow-hidden rounded-[2rem] border border-white/[0.08] bg-gradient-to-r from-blue-500/10 via-violet-500/10 to-pink-500/10 p-8 text-center backdrop-blur-2xl">
          <div className="absolute left-1/2 top-[-100px] h-64 w-64 -translate-x-1/2 rounded-full bg-blue-500/10 blur-[90px]" />

          <div className="relative">
            <p className="text-xs uppercase tracking-[0.25em] text-blue-300/60">
              Keep improving
            </p>

            <h3 className="mt-3 text-2xl font-semibold sm:text-3xl">
              Ready for your next interview?
            </h3>

            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-white/40">
              Practice with our AI interviewer and get detailed feedback
              after every session.
            </p>

            <Link
              href="/interview/setup"
              className="mt-6 inline-flex rounded-full bg-gradient-to-r from-blue-500 to-violet-500 px-6 py-3 text-sm font-medium shadow-xl shadow-blue-500/20 transition hover:scale-[1.02]"
            >
              Start Practicing →
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-white/[0.06] px-6 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 text-xs text-white/25 sm:flex-row">
          <p>© 2026 InterviewAI. All rights reserved.</p>

          <p>AI-powered interview practice</p>
        </div>
      </footer>
    </main>
  );
}

/* ---------------- Components ---------------- */

function StatCard({
  title,
  value,
  subtitle,
  icon,
}: {
  title: string;
  value: string;
  subtitle: string;
  icon: string;
}) {
  return (
    <div className="rounded-3xl border border-white/[0.08] bg-white/[0.045] p-5 shadow-2xl shadow-black/10 backdrop-blur-2xl transition hover:bg-white/[0.06]">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-white/35">
            {title}
          </p>

          <p className="mt-3 text-3xl font-semibold tracking-tight">
            {value}
          </p>

          <p className="mt-2 text-xs text-white/30">
            {subtitle}
          </p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06]">
          {icon}
        </div>
      </div>
    </div>
  );
}

function ProgressBar({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  const safeValue = Math.max(
    0,
    Math.min(100, value)
  );

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="text-white/55">
          {label}
        </span>

        <span className="text-white/70">
          {safeValue}%
        </span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className="h-full rounded-full bg-gradient-to-r from-blue-500 to-violet-500 transition-all"
          style={{
            width: `${safeValue}%`,
          }}
        />
      </div>
    </div>
  );
}