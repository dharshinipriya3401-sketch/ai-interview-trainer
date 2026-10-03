"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Loader2,
  Mic,
  Sparkles,
  Trophy,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type Question = {
  question: string;
};

type AnswerItem = {
  questionNumber: number;
  question: string;
  answer: string;
  roundNumber: number;
  roundName: string;
};

type EvaluationItem = {
  questionNumber: number;
  relevance_score: number;
  communication_score: number;
  technical_score: number;
  confidence_score: number;
  overall_score: number;
  feedback: string;
};

const TOTAL_ROUNDS = 3;
const QUESTIONS_PER_ROUND = 5;
const TOTAL_QUESTIONS = 15;

const ROUND_NAMES: Record<number, string> = {
  1: "Introduction & Fundamentals",
  2: "Technical & Problem Solving",
  3: "Behavioral & Situational",
};

/* ============================================================
   MAIN INTERVIEW CONTENT
   ============================================================ */

function InterviewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const interviewId = searchParams.get("id");

  const supabase = useMemo(() => createClient(), []);

  const [loading, setLoading] = useState(true);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [finishing, setFinishing] = useState(false);

  const [error, setError] = useState("");

  const [userName, setUserName] = useState("Candidate");

  const [role, setRole] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [interviewType, setInterviewType] =
    useState("Full Mock");

  const [timeLeft, setTimeLeft] = useState(15 * 60);

  const [roundNumber, setRoundNumber] = useState(1);

  const [questions, setQuestions] = useState<Question[]>(
    []
  );

  const [currentQuestionIndex, setCurrentQuestionIndex] =
    useState(0);

  const [currentAnswer, setCurrentAnswer] = useState("");

  const [allAnswers, setAllAnswers] = useState<
    AnswerItem[]
  >([]);

  const [showRoundComplete, setShowRoundComplete] =
    useState(false);

  const [completedRound, setCompletedRound] = useState(0);

  /* ============================================================
     GENERATE QUESTIONS
     ============================================================ */

  const generateQuestions = useCallback(
    async (
      targetRole: string,
      targetDifficulty: string,
      targetInterviewType: string,
      targetRound: number
    ) => {
      try {
        setLoadingQuestions(true);
        setError("");

        if (!targetRole.trim()) {
          throw new Error(
            "Target role is missing. Please start a new interview."
          );
        }

        const response = await fetch(
          "/api/generate-questions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              role: targetRole,
              difficulty: targetDifficulty,
              interviewType: targetInterviewType,
              roundNumber: targetRound,
              roundName: ROUND_NAMES[targetRound],
            }),
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data?.error ||
              "Failed to generate interview questions."
          );
        }

        if (
          !Array.isArray(data.questions) ||
          data.questions.length !== 5
        ) {
          throw new Error(
            "AI did not generate exactly 5 questions."
          );
        }

        const validQuestions = data.questions.every(
          (item: unknown) =>
            typeof item === "object" &&
            item !== null &&
            "question" in item &&
            typeof (item as { question: unknown }).question ===
              "string" &&
            (item as { question: string }).question.trim()
              .length > 0
        );

        if (!validQuestions) {
          throw new Error(
            "AI returned an invalid question format."
          );
        }

        setQuestions(
          data.questions.map(
            (item: { question: string }) => ({
              question: item.question.trim(),
            })
          )
        );

        setCurrentQuestionIndex(0);
        setCurrentAnswer("");
      } catch (err) {
        console.error(
          "QUESTION GENERATION ERROR:",
          err
        );

        setError(
          err instanceof Error
            ? err.message
            : "Unable to generate questions."
        );
      } finally {
        setLoadingQuestions(false);
      }
    },
    []
  );

  /* ============================================================
     LOAD INTERVIEW
     ============================================================ */

  useEffect(() => {
    async function loadInterview() {
      if (!interviewId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          router.push("/login");
          return;
        }

        setUserName(
          user.user_metadata?.full_name ||
            user.email?.split("@")[0] ||
            "Candidate"
        );

        const {
          data: interview,
          error: interviewError,
        } = await supabase
          .from("interviews")
          .select(
            "id, target_role, difficulty, interview_type, duration_minutes, status"
          )
          .eq("id", interviewId)
          .eq("user_id", user.id)
          .single();

        if (interviewError || !interview) {
          throw new Error(
            interviewError?.message ||
              "Interview session not found."
          );
        }

        const targetRole =
          interview.target_role?.trim() || "";

        if (!targetRole) {
          throw new Error(
            "Target role is missing from this interview."
          );
        }

        const targetDifficulty =
          interview.difficulty || "medium";

        const targetInterviewType =
          interview.interview_type || "Full Mock";

        const duration =
          interview.duration_minutes || 15;

        setRole(targetRole);
        setDifficulty(targetDifficulty);
        setInterviewType(targetInterviewType);
        setTimeLeft(duration * 60);

        await generateQuestions(
          targetRole,
          targetDifficulty,
          targetInterviewType,
          1
        );
      } catch (err) {
        console.error(
          "LOAD INTERVIEW ERROR:",
          err
        );

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load interview."
        );
      } finally {
        setLoading(false);
      }
    }

    loadInterview();
  }, [
    interviewId,
    router,
    supabase,
    generateQuestions,
  ]);

  /* ============================================================
     TIMER
     ============================================================ */

  useEffect(() => {
    if (
      loading ||
      loadingQuestions ||
      finishing ||
      showRoundComplete
    ) {
      return;
    }

    if (timeLeft <= 0) {
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((previous) => {
        if (previous <= 1) {
          clearInterval(timer);
          return 0;
        }

        return previous - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [
    loading,
    loadingQuestions,
    finishing,
    showRoundComplete,
    timeLeft,
  ]);

  /* ============================================================
     TIME
     ============================================================ */

  const minutes = Math.floor(timeLeft / 60)
    .toString()
    .padStart(2, "0");

  const seconds = (timeLeft % 60)
    .toString()
    .padStart(2, "0");

  /* ============================================================
     CURRENT QUESTION
     ============================================================ */

  const currentQuestion =
    questions[currentQuestionIndex];

  const globalQuestionNumber =
    (roundNumber - 1) *
      QUESTIONS_PER_ROUND +
    currentQuestionIndex +
    1;

  const questionInRound =
    currentQuestionIndex + 1;

  const overallProgress =
    (globalQuestionNumber /
      TOTAL_QUESTIONS) *
    100;

  const roundProgress =
    (questionInRound /
      QUESTIONS_PER_ROUND) *
    100;

  /* ============================================================
     CREATE CURRENT ANSWER
     ============================================================ */

  function createCurrentAnswer(): AnswerItem | null {
    if (!currentQuestion) {
      return null;
    }

    const text = currentAnswer.trim();

    if (!text) {
      return null;
    }

    return {
      questionNumber: globalQuestionNumber,
      question: currentQuestion.question,
      answer: text,
      roundNumber,
      roundName: ROUND_NAMES[roundNumber],
    };
  }

  /* ============================================================
     SAVE CURRENT ANSWER
     ============================================================ */

  function saveCurrentAnswer(): boolean {
    const answer = createCurrentAnswer();

    if (!answer) {
      setError(
        "Please answer the question before continuing."
      );

      return false;
    }

    setAllAnswers((previous) => {
      const filtered = previous.filter(
        (item) =>
          item.questionNumber !==
          answer.questionNumber
      );

      return [...filtered, answer].sort(
        (a, b) =>
          a.questionNumber -
          b.questionNumber
      );
    });

    return true;
  }

  /* ============================================================
     NEXT QUESTION
     ============================================================ */

  function handleNext() {
    if (finishing) return;

    setError("");

    const saved = saveCurrentAnswer();

    if (!saved) {
      return;
    }

    if (
      currentQuestionIndex <
      QUESTIONS_PER_ROUND - 1
    ) {
      setCurrentQuestionIndex(
        (previous) => previous + 1
      );

      setCurrentAnswer("");

      return;
    }

    setCompletedRound(roundNumber);
    setShowRoundComplete(true);
  }

  /* ============================================================
     NEXT ROUND
     ============================================================ */

  async function continueToNextRound() {
    if (loadingQuestions) return;

    setError("");

    const nextRound =
      roundNumber + 1;

    if (nextRound > TOTAL_ROUNDS) {
      return;
    }

    const latestAnswer =
      createCurrentAnswer();

    if (latestAnswer) {
      setAllAnswers((previous) => {
        const filtered = previous.filter(
          (item) =>
            item.questionNumber !==
            latestAnswer.questionNumber
        );

        return [...filtered, latestAnswer].sort(
          (a, b) =>
            a.questionNumber -
            b.questionNumber
        );
      });
    }

    setRoundNumber(nextRound);
    setShowRoundComplete(false);

    await generateQuestions(
      role,
      difficulty,
      interviewType,
      nextRound
    );
  }

  /* ============================================================
     FINISH INTERVIEW
     ============================================================ */

  async function finishInterview() {
    console.log(
      "🔥 FINISH BUTTON CLICKED"
    );

    if (finishing) {
      console.log(
        "Already finishing..."
      );
      return;
    }

    setError("");
    setFinishing(true);

    try {
      console.log(
        "Step 1: Starting finish..."
      );

      if (!interviewId) {
        throw new Error(
          "Interview ID is missing."
        );
      }

      if (!role.trim()) {
        throw new Error(
          "Target role is missing."
        );
      }

      if (!currentQuestion) {
        throw new Error(
          "Final question is missing."
        );
      }

      /* ----------------------------------------------------------
         FINAL ANSWER
         ---------------------------------------------------------- */

      const finalText =
        currentAnswer.trim();

      if (!finalText) {
        setFinishing(false);

        setError(
          "Please answer the final question before generating the report."
        );

        return;
      }

      const lastAnswer: AnswerItem = {
        questionNumber:
          globalQuestionNumber,

        question:
          currentQuestion.question,

        answer:
          finalText,

        roundNumber,

        roundName:
          ROUND_NAMES[roundNumber],
      };

      /* ----------------------------------------------------------
         COMBINE ALL ANSWERS
         ---------------------------------------------------------- */

      const answerMap =
        new Map<number, AnswerItem>();

      for (const answer of allAnswers) {
        answerMap.set(
          answer.questionNumber,
          answer
        );
      }

      answerMap.set(
        lastAnswer.questionNumber,
        lastAnswer
      );

      const finalAnswers =
        Array.from(
          answerMap.values()
        ).sort(
          (a, b) =>
            a.questionNumber -
            b.questionNumber
        );

      console.log(
        "Step 2: Final answer count:",
        finalAnswers.length
      );

      console.log(
        "FINAL ANSWERS:",
        finalAnswers
      );

      /* ----------------------------------------------------------
         CHECK 15 ANSWERS
         ---------------------------------------------------------- */

      if (
        finalAnswers.length !==
        TOTAL_QUESTIONS
      ) {
        throw new Error(
          `Only ${finalAnswers.length}/15 answers were captured.`
        );
      }

      for (
        let i = 1;
        i <= TOTAL_QUESTIONS;
        i++
      ) {
        if (
          !finalAnswers.some(
            (answer) =>
              answer.questionNumber === i
          )
        ) {
          throw new Error(
            `Question ${i} answer is missing.`
          );
        }
      }

      /* ----------------------------------------------------------
         CALL GEMINI
         ---------------------------------------------------------- */

      console.log(
        "Step 3: Calling final-evaluate API..."
      );

      const response = await fetch(
        "/api/final-evaluate",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({
            role,
            difficulty,
            interviewType,
            answers: finalAnswers,
          }),
        }
      );

      console.log(
        "Step 4: API status:",
        response.status
      );

      const data =
        await response.json();

      console.log(
        "FINAL AI RESPONSE:",
        data
      );

      if (!response.ok) {
        throw new Error(
          data?.error ||
            "Final AI evaluation failed."
        );
      }

      if (
        !Array.isArray(
          data.evaluations
        )
      ) {
        throw new Error(
          "AI did not return evaluations."
        );
      }

      if (
        data.evaluations.length !==
        TOTAL_QUESTIONS
      ) {
        throw new Error(
          `AI returned ${data.evaluations.length} evaluations instead of 15.`
        );
      }

      /* ----------------------------------------------------------
         CREATE DB ROWS
         ---------------------------------------------------------- */

      console.log(
        "Step 5: Preparing answer rows..."
      );

      const answerRows =
        finalAnswers.map(
          (item) => {
            const evaluation =
              data.evaluations.find(
                (
                  evaluation: EvaluationItem
                ) =>
                  Number(
                    evaluation.questionNumber
                  ) ===
                  item.questionNumber
              );

            if (!evaluation) {
              throw new Error(
                `Evaluation missing for question ${item.questionNumber}.`
              );
            }

            return {
              interview_id:
                interviewId,

              question_number:
                item.questionNumber,

              question:
                item.question,

              answer:
                item.answer,

              round_number:
                item.roundNumber,

              round_name:
                item.roundName,

              relevance_score:
                Math.round(
                  Number(
                    evaluation.relevance_score
                  ) || 0
                ),

              communication_score:
                Math.round(
                  Number(
                    evaluation.communication_score
                  ) || 0
                ),

              technical_score:
                Math.round(
                  Number(
                    evaluation.technical_score
                  ) || 0
                ),

              confidence_score:
                Math.round(
                  Number(
                    evaluation.confidence_score
                  ) || 0
                ),

              ai_feedback:
                evaluation.feedback ||
                "",
            };
          }
        );

      /* ----------------------------------------------------------
         DELETE OLD ANSWERS
         ---------------------------------------------------------- */

      console.log(
        "Step 6: Clearing old answers..."
      );

      const {
        error: deleteError,
      } = await supabase
        .from("interview_answers")
        .delete()
        .eq(
          "interview_id",
          interviewId
        );

      if (deleteError) {
        throw new Error(
          `Delete error: ${deleteError.message}`
        );
      }

      /* ----------------------------------------------------------
         INSERT ANSWERS
         ---------------------------------------------------------- */

      console.log(
        "Step 7: Saving answers..."
      );

      const {
        error: insertError,
      } = await supabase
        .from("interview_answers")
        .insert(answerRows);

      if (insertError) {
        throw new Error(
          `Insert error: ${insertError.message}`
        );
      }

      /* ----------------------------------------------------------
         UPDATE INTERVIEW
         ---------------------------------------------------------- */

      console.log(
        "Step 8: Updating interview..."
      );

      const {
        error: updateError,
      } = await supabase
        .from("interviews")
        .update({
          status: "completed",

          overall_score:
            Math.round(
              Number(
                data.overall_score
              ) || 0
            ),

          relevance_score:
            Math.round(
              Number(
                data.relevance_score
              ) || 0
            ),

          communication_score:
            Math.round(
              Number(
                data.communication_score
              ) || 0
            ),

          technical_score:
            Math.round(
              Number(
                data.technical_score
              ) || 0
            ),

          confidence_score:
            Math.round(
              Number(
                data.confidence_score
              ) || 0
            ),

          completed_at:
            new Date().toISOString(),
        })
        .eq(
          "id",
          interviewId
        );

      if (updateError) {
        throw new Error(
          `Update error: ${updateError.message}`
        );
      }

      /* ----------------------------------------------------------
         SUCCESS
         ---------------------------------------------------------- */

      console.log(
        "🎉 INTERVIEW COMPLETED!"
      );

      console.log(
        "Redirecting to report..."
      );

      router.push(
        `/interview/results?id=${interviewId}`
      );
    } catch (err) {
      console.error(
        "❌ FINAL INTERVIEW ERROR:",
        err
      );

      setFinishing(false);

      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete interview."
      );
    }
  }

  /* ============================================================
     LOADING
     ============================================================ */

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#050711] px-5 text-white">
        <div className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-10 text-center backdrop-blur-2xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10">
            <Loader2 className="h-7 w-7 animate-spin text-cyan-300" />
          </div>

          <h2 className="mt-5 text-xl font-semibold">
            Preparing Interview...
          </h2>

          <p className="mt-2 text-sm text-white/40">
            AI is preparing your questions.
          </p>
        </div>
      </main>
    );
  }

  /* ============================================================
     NO ID
     ============================================================ */

  if (!interviewId) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#050711] px-5 text-white">
        <div className="w-full max-w-md rounded-[2rem] border border-white/10 bg-white/[0.05] p-8 text-center backdrop-blur-2xl">
          <AlertCircle className="mx-auto h-10 w-10 text-red-300" />

          <h1 className="mt-5 text-xl font-semibold">
            Interview not found
          </h1>

          <Link
            href="/interview/setup"
            className="mt-6 inline-flex rounded-2xl bg-white px-6 py-3 text-sm font-semibold text-black"
          >
            Start New Interview
          </Link>
        </div>
      </main>
    );
  }

  /* ============================================================
     ROUND COMPLETE
     ============================================================ */

  if (showRoundComplete) {
    return (
      <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050711] px-5 text-white">
        <div className="pointer-events-none fixed inset-0">
          <div className="absolute -left-40 -top-40 h-[450px] w-[450px] rounded-full bg-cyan-500/15 blur-[140px]" />

          <div className="absolute -bottom-40 -right-40 h-[450px] w-[450px] rounded-full bg-violet-500/15 blur-[140px]" />
        </div>

        <div className="relative z-10 w-full max-w-lg rounded-[2rem] border border-white/10 bg-white/[0.06] p-8 text-center shadow-2xl backdrop-blur-2xl sm:p-10">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full border border-cyan-300/20 bg-cyan-300/10">
            <CheckCircle2 className="h-9 w-9 text-cyan-300" />
          </div>

          <p className="mt-6 text-xs uppercase tracking-[0.25em] text-cyan-300">
            Round {completedRound} Complete
          </p>

          <h1 className="mt-3 text-3xl font-bold">
            Great work,{" "}
            {userName.split(" ")[0]}!
          </h1>

          <p className="mt-4 text-sm leading-7 text-white/45">
            You completed all 5 questions
            in this round.
          </p>

          <div className="mt-7 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
            <p className="text-sm text-white/40">
              Overall Progress
            </p>

            <p className="mt-2 text-3xl font-bold">
              {completedRound * 5}/15
            </p>

            <div className="mt-4 h-2 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-violet-400"
                style={{
                  width: `${
                    (completedRound /
                      TOTAL_ROUNDS) *
                    100
                  }%`,
                }}
              />
            </div>
          </div>

          {completedRound <
          TOTAL_ROUNDS ? (
            <button
              type="button"
              onClick={
                continueToNextRound
              }
              disabled={loadingQuestions}
              className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-white px-6 py-4 text-sm font-bold text-black disabled:opacity-50"
            >
              {loadingQuestions ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  AI Preparing...
                </>
              ) : (
                <>
                  Continue to Round{" "}
                  {completedRound + 1}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          ) : (
            <>
              {error && (
                <div className="mt-5 flex gap-3 rounded-2xl border border-red-400/20 bg-red-500/10 p-4 text-left">
                  <AlertCircle className="h-5 w-5 shrink-0 text-red-300" />

                  <p className="break-words text-xs leading-5 text-red-200/80">
                    {error}
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  console.log(
                    "🔥 BUTTON ONCLICK FIRED"
                  );

                  finishInterview();
                }}
                disabled={finishing}
                className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-300 to-violet-400 px-6 py-4 text-sm font-bold text-black transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {finishing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating Final Report...
                  </>
                ) : (
                  <>
                    <Trophy className="h-4 w-4" />
                    Finish & Generate Report
                  </>
                )}
              </button>

              {finishing && (
                <p className="mt-4 text-center text-xs text-cyan-300/60">
                  AI is evaluating all 15 answers.
                  Please wait...
                </p>
              )}
            </>
          )}
        </div>
      </main>
    );
  }

  /* ============================================================
     MAIN INTERVIEW
     ============================================================ */

  return (
    <main className="min-h-screen overflow-hidden bg-[#050711] text-white">
      {/* Background */}

      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[450px] w-[450px] rounded-full bg-cyan-500/10 blur-[140px]" />

        <div className="absolute right-[-150px] top-20 h-[500px] w-[500px] rounded-full bg-violet-500/10 blur-[150px]" />

        <div className="absolute bottom-[-200px] left-1/3 h-[450px] w-[450px] rounded-full bg-pink-500/10 blur-[150px]" />
      </div>

      {/* Navbar */}

      <nav className="relative z-10 border-b border-white/[0.07] bg-white/[0.025] backdrop-blur-2xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-5">
          <Link
            href="/dashboard"
            className="flex items-center gap-3"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08]">
              <Sparkles className="h-5 w-5 text-cyan-300" />
            </div>

            <div>
              <p className="font-semibold">
                InterviewAI
              </p>

              <p className="text-[10px] text-white/40">
                AI Interview Trainer
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <div
              className={`flex items-center gap-2 rounded-full border px-3 py-2 text-xs ${
                timeLeft < 60
                  ? "border-red-400/30 bg-red-400/10 text-red-300"
                  : "border-white/10 bg-white/[0.05] text-white/60"
              }`}
            >
              <Clock3 className="h-3.5 w-3.5" />

              {minutes}:{seconds}
            </div>

            <Link
              href="/dashboard"
              className="rounded-full border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-white/40"
            >
              Exit
            </Link>
          </div>
        </div>
      </nav>

      {/* Content */}

      <section className="relative z-10 mx-auto max-w-6xl px-4 py-6 sm:px-5 sm:py-8">
        {/* Info */}

        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xl">
            <p className="text-[10px] uppercase tracking-[0.18em] text-white/30">
              Target Role
            </p>

            <p className="mt-2 truncate text-sm font-medium text-white/80">
              {role}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xl">
            <p className="text-[10px] uppercase tracking-[0.18em] text-white/30">
              Interview Type
            </p>

            <p className="mt-2 text-sm font-medium text-white/80">
              {interviewType}
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-xl">
            <p className="text-[10px] uppercase tracking-[0.18em] text-white/30">
              Difficulty
            </p>

            <p className="mt-2 text-sm font-medium text-white/80">
              {difficulty}
            </p>
          </div>
        </div>

        {/* Round Header */}

        <div className="mb-5 rounded-3xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur-xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-cyan-300">
                Round {roundNumber} of{" "}
                {TOTAL_ROUNDS}
              </p>

              <h1 className="mt-1 text-xl font-bold">
                {ROUND_NAMES[roundNumber]}
              </h1>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-xs text-white/30">
                Round Progress
              </p>

              <p className="mt-1 text-sm font-semibold">
                {questionInRound} / 5
              </p>
            </div>
          </div>

          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-violet-400 transition-all"
              style={{
                width: `${roundProgress}%`,
              }}
            />
          </div>
        </div>

        {/* Overall */}

        <div className="mb-6">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs text-white/40">
              Overall Progress
            </p>

            <p className="text-xs text-cyan-300/70">
              {globalQuestionNumber} / 15
            </p>
          </div>

          <div className="h-1 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-300 via-violet-400 to-pink-400"
              style={{
                width: `${overallProgress}%`,
              }}
            />
          </div>
        </div>

        {/* Error */}

        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-400/20 bg-red-500/10 p-4">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-300" />

            <div>
              <p className="text-sm font-medium text-red-300">
                Something went wrong
              </p>

              <p className="mt-1 break-words text-xs leading-5 text-red-200/70">
                {error}
              </p>
            </div>
          </div>
        )}

        {/* Loading */}

        {loadingQuestions ? (
          <div className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-10 text-center backdrop-blur-2xl">
            <Sparkles className="mx-auto h-10 w-10 animate-pulse text-cyan-300" />

            <h2 className="mt-6 text-xl font-semibold">
              AI is preparing Round{" "}
              {roundNumber}
            </h2>

            <p className="mt-3 text-sm text-white/40">
              Generating questions for{" "}
              {role}.
            </p>

            <Loader2 className="mx-auto mt-6 h-5 w-5 animate-spin text-white/30" />
          </div>
        ) : currentQuestion ? (
          <div className="grid gap-5 lg:grid-cols-[280px_1fr]">
            {/* AI */}

            <div className="rounded-[28px] border border-white/10 bg-white/[0.045] p-6 backdrop-blur-2xl">
              <div className="text-center">
                <div className="relative mx-auto flex h-24 w-24 items-center justify-center rounded-full border border-cyan-300/20 bg-gradient-to-br from-cyan-500/10 to-violet-500/10 text-4xl">
                  🤖

                  <span className="absolute bottom-1 right-1 h-4 w-4 rounded-full border-2 border-[#080a14] bg-green-400" />
                </div>

                <h2 className="mt-5 text-base font-medium">
                  AI Interviewer
                </h2>

                <p className="mt-1 text-xs text-white/35">
                  Interviewing{" "}
                  {userName}
                </p>

                <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-left">
                  <p className="text-[10px] uppercase tracking-[0.15em] text-white/25">
                    Current Round
                  </p>

                  <p className="mt-2 text-sm text-white/70">
                    {
                      ROUND_NAMES[
                        roundNumber
                      ]
                    }
                  </p>

                  <p className="mt-1 text-xs text-white/30">
                    Question{" "}
                    {questionInRound}{" "}
                    of 5
                  </p>
                </div>

                <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-left">
                  <p className="text-[10px] uppercase tracking-[0.15em] text-white/25">
                    Total Interview
                  </p>

                  <p className="mt-2 text-sm text-white/70">
                    3 Rounds
                  </p>

                  <p className="mt-1 text-xs text-white/30">
                    15 questions
                  </p>
                </div>
              </div>
            </div>

            {/* Question */}

            <div className="rounded-[28px] border border-white/10 bg-white/[0.045] p-5 backdrop-blur-2xl sm:p-8">
              <div className="flex items-center justify-between">
                <div className="rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1.5 text-xs text-cyan-300">
                  Round {roundNumber}
                </div>

                <p className="text-xs text-white/30">
                  Question{" "}
                  {globalQuestionNumber}
                </p>
              </div>

              <h2 className="mt-6 text-2xl font-semibold leading-relaxed sm:text-3xl">
                {currentQuestion.question}
              </h2>

              <p className="mt-3 text-sm text-white/35">
                Give a clear and structured
                answer.
              </p>

              <textarea
                value={currentAnswer}
                onChange={(event) => {
                  setCurrentAnswer(
                    event.target.value
                  );
                  setError("");
                }}
                disabled={finishing}
                placeholder="Type your answer here..."
                className="mt-7 min-h-[220px] w-full resize-none rounded-2xl border border-white/10 bg-black/20 p-5 text-sm leading-7 text-white outline-none placeholder:text-white/20 focus:border-cyan-400/40 disabled:opacity-60"
              />

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  disabled
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white/40"
                >
                  <Mic className="h-4 w-4" />

                  Voice Answer

                  <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px]">
                    Soon
                  </span>
                </button>

                <p className="text-xs text-white/25">
                  AI evaluation happens after
                  all 15 questions.
                </p>
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-3.5 text-sm text-white/50"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Exit
                </Link>

                {currentQuestionIndex <
                QUESTIONS_PER_ROUND - 1 ? (
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={finishing}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-7 py-3.5 text-sm font-bold text-black disabled:opacity-50"
                  >
                    Next Question

                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleNext}
                    disabled={finishing}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-300 to-violet-400 px-7 py-3.5 text-sm font-bold text-black disabled:opacity-50"
                  >
                    Complete Round

                    <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-10 text-center backdrop-blur-2xl">
            <AlertCircle className="mx-auto h-8 w-8 text-red-300" />

            <h2 className="mt-4 text-lg font-semibold">
              No question available
            </h2>

            <button
              type="button"
              onClick={() =>
                generateQuestions(
                  role,
                  difficulty,
                  interviewType,
                  roundNumber
                )
              }
              className="mt-6 rounded-2xl bg-white px-6 py-3 text-sm font-semibold text-black"
            >
              Generate Again
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

/* ============================================================
   SUSPENSE FALLBACK
   ============================================================ */

function InterviewLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#050711] px-5 text-white">
      <div className="rounded-[2rem] border border-white/10 bg-white/[0.05] p-10 text-center backdrop-blur-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10">
          <Loader2 className="h-7 w-7 animate-spin text-cyan-300" />
        </div>

        <h2 className="mt-5 text-xl font-semibold">
          Loading Interview...
        </h2>

        <p className="mt-2 text-sm text-white/40">
          Preparing your interview session.
        </p>
      </div>
    </main>
  );
}

/* ============================================================
   PAGE WRAPPER
   ============================================================ */

export default function InterviewPage() {
  return (
    <Suspense fallback={<InterviewLoading />}>
      <InterviewContent />
    </Suspense>
  );
}