"use client";

import {
  Suspense,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Interview = {
  id: string;
  interview_type: string | null;
  target_role: string | null;
  difficulty: string | null;
  duration_minutes: number | null;
  status: string | null;
  overall_score: number | null;
  communication_score: number | null;
  technical_score: number | null;
  confidence_score: number | null;
  relevance_score: number | null;
  started_at: string | null;
  completed_at: string | null;
  created_at: string | null;
};

type Answer = {
  id: string;
  question_number: number;
  question: string;
  answer: string | null;
  relevance_score: number | null;
  communication_score: number | null;
  technical_score: number | null;
  confidence_score: number | null;
  ai_feedback: string | null;
  round_number: number | null;
  round_name: string | null;
};

function formatDate(date: string | null) {
  if (!date) return "Unknown date";

  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatTime(date: string | null) {
  if (!date) return "";

  return new Date(date).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatLabel(value: string | null) {
  if (!value) return "Not specified";

  return value.charAt(0).toUpperCase() + value.slice(1);
}

function scoreValue(value: number | null | undefined) {
  return Math.round(Number(value ?? 0));
}

function getPerformance(score: number) {
  if (score >= 85) return "Excellent Performance";
  if (score >= 70) return "Good Performance";
  if (score >= 50) return "Needs Improvement";
  return "Keep Practicing";
}

function getPerformanceColor(score: number) {
  if (score >= 85) return "text-emerald-300";
  if (score >= 70) return "text-blue-300";
  if (score >= 50) return "text-orange-300";
  return "text-red-300";
}

function ResultsContent() {
  const searchParams = useSearchParams();
  const interviewId = searchParams.get("id");

  const [interview, setInterview] =
    useState<Interview | null>(null);

  const [answers, setAnswers] = useState<Answer[]>([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  useEffect(() => {
    async function loadResults() {
      try {
        setLoading(true);
        setError("");

        if (!interviewId) {
          setError("Interview ID is missing.");
          return;
        }

        const supabase = createClient();

        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setError(
            "Please login to view this interview report."
          );
          return;
        }

        // --------------------------------------------------
        // LOAD INTERVIEW
        // --------------------------------------------------

        const {
          data: interviewData,
          error: interviewError,
        } = await supabase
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
              communication_score,
              technical_score,
              confidence_score,
              relevance_score,
              started_at,
              completed_at,
              created_at
            `
          )
          .eq("id", interviewId)
          .eq("user_id", user.id)
          .maybeSingle();

        if (interviewError) {
          console.log(
            "Interview load error:",
            interviewError
          );

          setError(
            interviewError.message ||
              "Unable to load interview report."
          );

          return;
        }

        if (!interviewData) {
          setError(
            "Interview not found. Please open the report from Interview History."
          );

          return;
        }

        // --------------------------------------------------
        // LOAD ANSWERS
        // --------------------------------------------------

        const {
          data: answerData,
          error: answerError,
        } = await supabase
          .from("interview_answers")
          .select(
            `
              id,
              question_number,
              question,
              answer,
              relevance_score,
              communication_score,
              technical_score,
              confidence_score,
              ai_feedback,
              round_number,
              round_name
            `
          )
          .eq("interview_id", interviewId)
          .order("question_number", {
            ascending: true,
          });

        if (answerError) {
          console.log(
            "Answer load error:",
            answerError
          );

          setError(
            answerError.message ||
              "Unable to load interview answers."
          );

          return;
        }

        setInterview(interviewData);
        setAnswers(answerData ?? []);
      } catch (err) {
        console.log("Results page error:", err);

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading the report."
        );
      } finally {
        setLoading(false);
      }
    }

    loadResults();
  }, [interviewId]);

  // --------------------------------------------------
  // OVERALL SCORE
  // --------------------------------------------------

  const overallScore = scoreValue(
    interview?.overall_score
  );

  // --------------------------------------------------
  // CATEGORY SCORES
  // --------------------------------------------------

  const categories = useMemo(
    () => [
      {
        name: "Communication",
        score: scoreValue(
          interview?.communication_score
        ),
        icon: "💬",
      },
      {
        name: "Technical Accuracy",
        score: scoreValue(
          interview?.technical_score
        ),
        icon: "💻",
      },
      {
        name: "Confidence",
        score: scoreValue(
          interview?.confidence_score
        ),
        icon: "🎯",
      },
      {
        name: "Relevance",
        score: scoreValue(
          interview?.relevance_score
        ),
        icon: "✨",
      },
    ],
    [interview]
  );

  // --------------------------------------------------
  // ROUND GROUPS
  // --------------------------------------------------

  const roundGroups = useMemo(() => {
    const groups: Record<
      string,
      {
        name: string;
        roundNumber: number;
        answers: Answer[];
      }
    > = {};

    answers.forEach((answer) => {
      const roundNumber =
        answer.round_number ?? 1;

      const key = String(roundNumber);

      if (!groups[key]) {
        groups[key] = {
          name:
            answer.round_name ||
            `Round ${roundNumber}`,
          roundNumber,
          answers: [],
        };
      }

      groups[key].answers.push(answer);
    });

    return Object.values(groups).sort(
      (a, b) =>
        a.roundNumber - b.roundNumber
    );
  }, [answers]);

  // --------------------------------------------------
  // LATEST AI FEEDBACK
  // --------------------------------------------------

  const latestFeedback = useMemo(() => {
    const feedbackAnswers = answers
      .filter(
        (item) =>
          item.ai_feedback &&
          item.ai_feedback.trim()
      )
      .sort(
        (a, b) =>
          b.question_number -
          a.question_number
      );

    return (
      feedbackAnswers[0]?.ai_feedback ||
      "Complete more interviews to receive detailed AI feedback."
    );
  }, [answers]);

  // --------------------------------------------------
  // STRENGTHS
  // --------------------------------------------------

  const strengths = useMemo(() => {
    const items: string[] = [];

    if (
      scoreValue(
        interview?.communication_score
      ) >= 70
    ) {
      items.push(
        "Clear and understandable communication"
      );
    }

    if (
      scoreValue(
        interview?.technical_score
      ) >= 70
    ) {
      items.push(
        "Good understanding of technical concepts"
      );
    }

    if (
      scoreValue(
        interview?.relevance_score
      ) >= 70
    ) {
      items.push(
        "Answers were relevant to the questions"
      );
    }

    if (
      scoreValue(
        interview?.confidence_score
      ) >= 70
    ) {
      items.push(
        "Good confidence while answering"
      );
    }

    if (items.length === 0) {
      items.push(
        "You completed the interview and gained useful practice"
      );
    }

    return items.slice(0, 4);
  }, [interview]);

  // --------------------------------------------------
  // IMPROVEMENTS
  // --------------------------------------------------

  const improvements = useMemo(() => {
    const items: string[] = [];

    if (
      scoreValue(
        interview?.communication_score
      ) < 70
    ) {
      items.push(
        "Work on making your answers clearer and more structured"
      );
    }

    if (
      scoreValue(
        interview?.technical_score
      ) < 70
    ) {
      items.push(
        "Strengthen your technical explanations with examples"
      );
    }

    if (
      scoreValue(
        interview?.relevance_score
      ) < 70
    ) {
      items.push(
        "Focus on answering exactly what the interviewer asks"
      );
    }

    if (
      scoreValue(
        interview?.confidence_score
      ) < 70
    ) {
      items.push(
        "Practice answering with more confidence and clarity"
      );
    }

    if (items.length === 0) {
      items.push(
        "Use more specific examples from your projects"
      );

      items.push(
        "Explain your reasoning step-by-step"
      );
    }

    return items.slice(0, 4);
  }, [interview]);

  // --------------------------------------------------
  // LOADING
  // --------------------------------------------------

  if (loading) {
    return (
      <main className="min-h-screen bg-[#050711] text-white">
        <div className="flex min-h-screen items-center justify-center px-5">
          <div className="rounded-[28px] border border-white/10 bg-white/[0.05] px-8 py-7 text-center backdrop-blur-2xl">
            <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-blue-400" />

            <p className="text-sm text-white/60">
              Loading your interview report...
            </p>
          </div>
        </div>
      </main>
    );
  }

  // --------------------------------------------------
  // ERROR
  // --------------------------------------------------

  if (error || !interview) {
    return (
      <main className="min-h-screen bg-[#050711] text-white">
        <div className="flex min-h-screen items-center justify-center px-5">
          <div className="max-w-md rounded-[28px] border border-red-400/10 bg-white/[0.05] p-8 text-center backdrop-blur-2xl">
            <div className="mb-4 text-4xl">
              ⚠️
            </div>

            <h1 className="text-lg font-semibold">
              Report unavailable
            </h1>

            <p className="mt-2 text-sm leading-6 text-white/40">
              {error ||
                "We couldn't find this interview."}
            </p>

            <Link
              href="/dashboard"
              className="mt-6 inline-flex rounded-2xl border border-white/10 bg-white/[0.07] px-5 py-3 text-xs text-white/70 transition hover:bg-white/10"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // --------------------------------------------------
  // MAIN PAGE
  // --------------------------------------------------

  return (
    <main className="min-h-screen overflow-hidden bg-[#050711] text-white">
      {/* Liquid Background */}

      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[450px] w-[450px] rounded-full bg-blue-500/20 blur-[140px]" />

        <div className="absolute right-[-160px] top-10 h-[500px] w-[500px] rounded-full bg-violet-500/20 blur-[150px]" />

        <div className="absolute bottom-[-200px] left-1/3 h-[450px] w-[450px] rounded-full bg-pink-500/10 blur-[150px]" />
      </div>

      {/* Navbar */}

      <nav className="relative z-10 border-b border-white/[0.07] bg-white/[0.025] backdrop-blur-2xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <Link
            href="/dashboard"
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08]">
              ✦
            </div>

            <div>
              <p className="font-semibold">
                InterviewAI
              </p>

              <p className="text-[10px] text-white/40">
                Interview Report
              </p>
            </div>
          </Link>

          <Link
            href="/dashboard"
            className="rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-xs text-white/50 backdrop-blur-xl transition hover:bg-white/10"
          >
            ← Dashboard
          </Link>
        </div>
      </nav>

      {/* Content */}

      <section className="relative z-10 mx-auto max-w-6xl px-5 py-8 lg:px-8 lg:py-12">
        {/* Header */}

        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-emerald-400/20 bg-emerald-400/10 text-2xl shadow-lg shadow-emerald-500/10">
            ✓
          </div>

          <p className="text-sm text-emerald-300/70">
            Interview Completed
          </p>

          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
            Your AI Interview Report
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm text-white/40">
            Here&apos;s how you performed and what you can improve before your
            next interview.
          </p>
        </div>

        {/* Interview Information */}

        <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4 backdrop-blur-xl">
            <p className="text-[10px] uppercase tracking-wider text-white/25">
              Role
            </p>

            <p className="mt-2 text-sm font-medium text-white/80">
              {interview.target_role ||
                "Software Developer"}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4 backdrop-blur-xl">
            <p className="text-[10px] uppercase tracking-wider text-white/25">
              Interview Type
            </p>

            <p className="mt-2 text-sm font-medium text-white/80">
              {formatLabel(
                interview.interview_type
              )}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4 backdrop-blur-xl">
            <p className="text-[10px] uppercase tracking-wider text-white/25">
              Difficulty
            </p>

            <p className="mt-2 text-sm font-medium text-white/80">
              {formatLabel(
                interview.difficulty
              )}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-4 backdrop-blur-xl">
            <p className="text-[10px] uppercase tracking-wider text-white/25">
              Completed
            </p>

            <p className="mt-2 text-sm font-medium text-white/80">
              {formatDate(
                interview.completed_at ||
                  interview.created_at
              )}
            </p>

            <p className="mt-1 text-[10px] text-white/30">
              {formatTime(
                interview.completed_at ||
                  interview.created_at
              )}
            </p>
          </div>
        </div>

        {/* Main Score */}

        <div className="rounded-[32px] border border-white/10 bg-gradient-to-br from-blue-500/[0.10] via-white/[0.045] to-violet-500/[0.10] p-6 shadow-2xl shadow-black/20 backdrop-blur-2xl sm:p-8">
          <div className="grid items-center gap-8 md:grid-cols-[0.7fr_1.3fr]">
            {/* Score */}

            <div className="flex flex-col items-center justify-center">
              <div className="relative flex h-48 w-48 items-center justify-center rounded-full border-[14px] border-white/[0.07]">
                <div className="absolute inset-[-14px] rotate-[20deg] rounded-full border-[14px] border-transparent border-r-violet-400 border-t-blue-400" />

                <div className="text-center">
                  <p className="text-6xl font-semibold tracking-tight">
                    {overallScore}
                  </p>

                  <p className="mt-1 text-xs text-white/35">
                    Overall Score
                  </p>
                </div>
              </div>

              <div
                className={`mt-5 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-xs ${getPerformanceColor(
                  overallScore
                )}`}
              >
                {getPerformance(
                  overallScore
                )}
              </div>
            </div>

            {/* Summary */}

            <div>
              <div className="mb-6">
                <p className="text-[10px] uppercase tracking-[0.2em] text-white/25">
                  Interview Summary
                </p>

                <h2 className="mt-2 text-xl font-semibold">
                  {interview.target_role
                    ? `${formatLabel(
                        interview.target_role
                      )} Interview`
                    : `${formatLabel(
                        interview.interview_type
                      )} Interview`}
                </h2>

                <p className="mt-2 text-xs text-white/35">
                  {answers.length} questions •{" "}
                  {interview.duration_minutes ||
                    0}{" "}
                  minutes • AI evaluated
                </p>
              </div>

              <div className="space-y-5">
                {categories.map(
                  (item) => (
                    <div
                      key={item.name}
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span>
                            {item.icon}
                          </span>

                          <span className="text-xs text-white/50">
                            {item.name}
                          </span>
                        </div>

                        <span className="text-xs font-medium">
                          {item.score}%
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-400 to-violet-400 transition-all"
                          style={{
                            width: `${Math.min(
                              Math.max(
                                item.score,
                                0
                              ),
                              100
                            )}%`,
                          }}
                        />
                      </div>
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </div>

        {/* AI Feedback */}

        <div className="mt-6 rounded-[28px] border border-white/10 bg-white/[0.045] p-6 shadow-2xl shadow-black/20 backdrop-blur-2xl sm:p-7">
          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-blue-400/20 bg-blue-400/[0.08]">
              🤖
            </div>

            <div>
              <h2 className="text-base font-semibold">
                AI Interviewer Feedback
              </h2>

              <p className="mt-1 text-[10px] text-white/30">
                Personalized feedback based on your answers
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/15 p-5">
            <p className="text-sm leading-7 text-white/55">
              {latestFeedback}
            </p>
          </div>
        </div>

        {/* Strengths / Improvements */}

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {/* Strengths */}

          <div className="rounded-[28px] border border-emerald-400/10 bg-emerald-400/[0.035] p-6 backdrop-blur-2xl">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-400/20 bg-emerald-400/10">
                ✓
              </div>

              <div>
                <h2 className="text-sm font-semibold">
                  Your Strengths
                </h2>

                <p className="text-[10px] text-white/30">
                  Things you did well
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {strengths.map(
                (item) => (
                  <div
                    key={item}
                    className="flex gap-3 rounded-xl border border-white/5 bg-white/[0.025] p-3"
                  >
                    <span className="text-emerald-300">
                      ✓
                    </span>

                    <p className="text-xs leading-5 text-white/45">
                      {item}
                    </p>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Improvements */}

          <div className="rounded-[28px] border border-orange-400/10 bg-orange-400/[0.035] p-6 backdrop-blur-2xl">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-orange-400/20 bg-orange-400/10">
                💡
              </div>

              <div>
                <h2 className="text-sm font-semibold">
                  Areas to Improve
                </h2>

                <p className="text-[10px] text-white/30">
                  Focus on these next
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {improvements.map(
                (item) => (
                  <div
                    key={item}
                    className="flex gap-3 rounded-xl border border-white/5 bg-white/[0.025] p-3"
                  >
                    <span className="text-orange-300">
                      →
                    </span>

                    <p className="text-xs leading-5 text-white/45">
                      {item}
                    </p>
                  </div>
                )
              )}
            </div>
          </div>
        </div>

        {/* Round Breakdown */}

        {roundGroups.length > 0 && (
          <div className="mt-6 rounded-[28px] border border-white/10 bg-white/[0.045] p-6 backdrop-blur-2xl sm:p-7">
            <div className="mb-6">
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/25">
                Performance Breakdown
              </p>

              <h2 className="mt-2 text-lg font-semibold">
                Round-wise Performance
              </h2>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {roundGroups.map(
                (round) => {
                  const values =
                    round.answers.flatMap(
                      (answer) => [
                        scoreValue(
                          answer.relevance_score
                        ),
                        scoreValue(
                          answer.communication_score
                        ),
                        scoreValue(
                          answer.technical_score
                        ),
                        scoreValue(
                          answer.confidence_score
                        ),
                      ]
                    );

                  const roundScore =
                    values.length > 0
                      ? Math.round(
                          values.reduce(
                            (
                              sum,
                              value
                            ) =>
                              sum +
                              value,
                            0
                          ) /
                            values.length
                        )
                      : 0;

                  return (
                    <div
                      key={
                        round.roundNumber
                      }
                      className="rounded-2xl border border-white/10 bg-black/10 p-5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[10px] text-white/30">
                            Round{" "}
                            {
                              round.roundNumber
                            }
                          </p>

                          <h3 className="mt-1 text-sm font-semibold">
                            {
                              round.name
                            }
                          </h3>
                        </div>

                        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-sm font-semibold">
                          {
                            roundScore
                          }
                        </div>
                      </div>

                      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-blue-400 to-violet-400"
                          style={{
                            width: `${Math.min(
                              Math.max(
                                roundScore,
                                0
                              ),
                              100
                            )}%`,
                          }}
                        />
                      </div>

                      <p className="mt-3 text-[10px] text-white/30">
                        {
                          round.answers
                            .length
                        }{" "}
                        questions
                      </p>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        )}

        {/* Question Breakdown */}

        {answers.length > 0 && (
          <div className="mt-6 rounded-[28px] border border-white/10 bg-white/[0.045] p-6 backdrop-blur-2xl sm:p-7">
            <div className="mb-6">
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/25">
                Detailed Analysis
              </p>

              <h2 className="mt-2 text-lg font-semibold">
                Question-by-Question Review
              </h2>
            </div>

            <div className="space-y-4">
              {answers.map(
                (answer) => {
                  const questionScores =
                    [
                      scoreValue(
                        answer.relevance_score
                      ),
                      scoreValue(
                        answer.communication_score
                      ),
                      scoreValue(
                        answer.technical_score
                      ),
                      scoreValue(
                        answer.confidence_score
                      ),
                    ];

                  const questionScore =
                    Math.round(
                      questionScores.reduce(
                        (
                          sum,
                          value
                        ) =>
                          sum +
                          value,
                        0
                      ) /
                        questionScores.length
                    );

                  return (
                    <details
                      key={
                        answer.id
                      }
                      className="group rounded-2xl border border-white/10 bg-black/10"
                    >
                      <summary className="cursor-pointer list-none p-5">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex gap-3">
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.05] text-xs text-white/50">
                              {
                                answer.question_number
                              }
                            </div>

                            <div>
                              <p className="text-sm font-medium text-white/80">
                                {
                                  answer.question
                                }
                              </p>

                              {answer.round_name && (
                                <p className="mt-1 text-[10px] text-white/25">
                                  {
                                    answer.round_name
                                  }
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="shrink-0 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs">
                            {
                              questionScore
                            }
                            %
                          </div>
                        </div>
                      </summary>

                      <div className="border-t border-white/[0.06] px-5 pb-5 pt-4">
                        <p className="text-[10px] uppercase tracking-wider text-white/25">
                          Your Answer
                        </p>

                        <p className="mt-2 text-xs leading-6 text-white/45">
                          {answer.answer?.trim()
                            ? answer.answer
                            : "No answer provided."}
                        </p>

                        {answer.ai_feedback && (
                          <div className="mt-5 rounded-xl border border-blue-400/10 bg-blue-400/[0.035] p-4">
                            <p className="text-[10px] uppercase tracking-wider text-blue-300/50">
                              AI Feedback
                            </p>

                            <p className="mt-2 text-xs leading-6 text-white/45">
                              {
                                answer.ai_feedback
                              }
                            </p>
                          </div>
                        )}

                        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <div className="rounded-xl border border-white/5 bg-white/[0.025] p-3">
                            <p className="text-[9px] text-white/25">
                              Relevance
                            </p>

                            <p className="mt-1 text-sm font-medium">
                              {
                                scoreValue(
                                  answer.relevance_score
                                )
                              }
                            </p>
                          </div>

                          <div className="rounded-xl border border-white/5 bg-white/[0.025] p-3">
                            <p className="text-[9px] text-white/25">
                              Communication
                            </p>

                            <p className="mt-1 text-sm font-medium">
                              {
                                scoreValue(
                                  answer.communication_score
                                )
                              }
                            </p>
                          </div>

                          <div className="rounded-xl border border-white/5 bg-white/[0.025] p-3">
                            <p className="text-[9px] text-white/25">
                              Technical
                            </p>

                            <p className="mt-1 text-sm font-medium">
                              {
                                scoreValue(
                                  answer.technical_score
                                )
                              }
                            </p>
                          </div>

                          <div className="rounded-xl border border-white/5 bg-white/[0.025] p-3">
                            <p className="text-[9px] text-white/25">
                              Confidence
                            </p>

                            <p className="mt-1 text-sm font-medium">
                              {
                                scoreValue(
                                  answer.confidence_score
                                )
                              }
                            </p>
                          </div>
                        </div>
                      </div>
                    </details>
                  );
                }
              )}
            </div>
          </div>
        )}

        {/* Recommendation */}

        <div className="mt-6 rounded-[28px] border border-white/10 bg-gradient-to-r from-blue-500/[0.08] to-violet-500/[0.08] p-6 backdrop-blur-2xl">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-blue-300/50">
                Keep Practicing
              </p>

              <h2 className="mt-2 text-lg font-semibold">
                Ready for another interview?
              </h2>

              <p className="mt-2 max-w-2xl text-xs leading-5 text-white/35">
                Practice again and compare your future scores with this
                interview to track your progress.
              </p>
            </div>

            <Link
              href="/interview/setup"
              className="shrink-0 rounded-2xl border border-white/15 bg-gradient-to-r from-blue-500/80 to-violet-500/80 px-6 py-3.5 text-center text-xs font-medium shadow-xl shadow-blue-500/10 transition hover:scale-[1.02]"
            >
              Practice Again →
            </Link>
          </div>
        </div>

        {/* Actions */}

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Link
            href="/dashboard"
            className="rounded-2xl border border-white/10 bg-white/[0.05] px-6 py-3 text-center text-xs text-white/60 backdrop-blur-xl transition hover:bg-white/10"
          >
            ← Back to Dashboard
          </Link>

          <Link
            href="/history"
            className="rounded-2xl border border-white/10 bg-white/[0.05] px-6 py-3 text-center text-xs text-white/60 backdrop-blur-xl transition hover:bg-white/10"
          >
            View History
          </Link>
        </div>
      </section>
    </main>
  );
}

// --------------------------------------------------
// SUSPENSE WRAPPER
// Required by Next.js for useSearchParams()
// --------------------------------------------------

export default function ResultsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#050711] text-white">
          <div className="flex min-h-screen items-center justify-center px-5">
            <div className="rounded-[28px] border border-white/10 bg-white/[0.05] px-8 py-7 text-center backdrop-blur-2xl">
              <div className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-2 border-white/10 border-t-blue-400" />

              <p className="text-sm text-white/60">
                Loading your interview report...
              </p>
            </div>
          </div>
        </main>
      }
    >
      <ResultsContent />
    </Suspense>
  );
}