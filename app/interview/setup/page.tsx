"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const interviewTypes = [
  {
    id: "hr",
    icon: "👤",
    title: "HR Interview",
    description: "Common HR, introduction and career questions",
  },
  {
    id: "technical",
    icon: "💻",
    title: "Technical",
    description: "Questions based on your technical skills",
  },
  {
    id: "coding",
    icon: "⌨️",
    title: "Coding",
    description: "Programming and problem-solving questions",
  },
  {
    id: "behavioral",
    icon: "🎯",
    title: "Behavioral",
    description: "Real-world workplace situations",
  },
  {
    id: "mock",
    icon: "🎙️",
    title: "Full Mock Interview",
    description: "Complete interview simulation",
  },
];

const MAX_FILE_SIZE = 500 * 1024; // 500 KB

export default function InterviewSetup() {
  const router = useRouter();
  const supabase = createClient();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [type, setType] = useState("hr");
  const [targetRole, setTargetRole] = useState("Software Developer");
  const [difficulty, setDifficulty] = useState("medium");
  const [duration, setDuration] = useState("15");

  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [resumeUploaded, setResumeUploaded] = useState(false);

  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  function openFilePicker() {
    setError("");
    fileInputRef.current?.click();
  }

  async function handleResumeUpload(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file) return;

    setError("");
    setResumeUploaded(false);

    // PDF validation
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      setError("Please upload a PDF file only.");
      event.target.value = "";
      return;
    }

    // 500 KB validation
    if (file.size > MAX_FILE_SIZE) {
      setError("Resume PDF must be 500 KB or smaller.");
      event.target.value = "";
      return;
    }

    try {
      setUploadingResume(true);

      // Check logged-in user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.push("/login");
        return;
      }

      // Unique file name
      const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

      const filePath = `${user.id}/${Date.now()}-${safeFileName}`;

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from("resumes")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: false,
          contentType: "application/pdf",
        });

      if (uploadError) {
        console.log("Resume upload error:", uploadError);
        setError(uploadError.message);
        return;
      }

      // Save resume information in database
      const { error: resumeDbError } = await supabase
        .from("resumes")
        .insert({
          user_id: user.id,
          file_name: file.name,
          file_url: filePath,
        });

      if (resumeDbError) {
        console.log("Resume database error:", resumeDbError);

        // Remove uploaded file if DB save failed
        await supabase.storage.from("resumes").remove([filePath]);

        setError(resumeDbError.message);
        return;
      }

      setResumeFile(file);
      setResumeUploaded(true);
    } catch (err) {
      console.log("Resume upload failed:", err);
      setError("Something went wrong while uploading your resume.");
    } finally {
      setUploadingResume(false);

      if (event.target) {
        event.target.value = "";
      }
    }
  }

  function removeSelectedResume() {
    setResumeFile(null);
    setResumeUploaded(false);
    setError("");
  }

  async function handleStartInterview() {
    if (starting) return;

    setStarting(true);
    setError("");

    // Validate target role
    if (!targetRole.trim()) {
      setError("Please enter your target role.");
      setStarting(false);
      return;
    }

    // Don't start while resume is uploading
    if (uploadingResume) {
      setError("Please wait until your resume finishes uploading.");
      setStarting(false);
      return;
    }

    try {
      // Check logged-in user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        router.push("/login");
        return;
      }

      // Create interview session in Supabase
      const { data, error: insertError } = await supabase
        .from("interviews")
        .insert({
          user_id: user.id,
          target_role: targetRole.trim(),
          interview_type: type,
          difficulty: difficulty,
          duration_minutes: Number(duration),
          status: "in_progress",
          started_at: new Date().toISOString(),
        })
        .select("id")
        .single();

      if (insertError) {
        console.log("Interview creation error:", insertError);
        setError(insertError.message);
        return;
      }

      // Send interview ID to interview room
      router.push(`/interview?id=${data.id}`);
    } catch (err) {
      console.log("Start interview error:", err);
      setError("Something went wrong. Please try again.");
    } finally {
      setStarting(false);
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#050711] text-white">
      {/* Liquid background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[450px] w-[450px] rounded-full bg-blue-500/20 blur-[140px]" />

        <div className="absolute right-[-150px] top-20 h-[500px] w-[500px] rounded-full bg-violet-500/20 blur-[150px]" />

        <div className="absolute bottom-[-200px] left-1/3 h-[450px] w-[450px] rounded-full bg-pink-500/10 blur-[150px]" />
      </div>

      {/* Navbar */}
      <nav className="relative z-10 border-b border-white/[0.07] bg-white/[0.025] backdrop-blur-2xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link href="/dashboard" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.08]">
              ✦
            </div>

            <div>
              <p className="font-semibold">InterviewAI</p>

              <p className="text-[10px] text-white/40">
                AI Interview Trainer
              </p>
            </div>
          </Link>

          <Link
            href="/dashboard"
            className="rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-xs text-white/50 backdrop-blur-xl transition hover:bg-white/10 hover:text-white"
          >
            ← Dashboard
          </Link>
        </div>
      </nav>

      {/* Content */}
      <section className="relative z-10 mx-auto max-w-5xl px-5 py-8 sm:py-12">
        {/* Header */}
        <div className="mb-8 text-center">
          <p className="mb-3 text-sm text-blue-300/70">
            AI Interview Setup
          </p>

          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            What would you like to practice?
          </h1>

          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-white/40">
            Customize your interview and let AI create a realistic interview
            experience for you.
          </p>
        </div>

        {/* Interview Types */}
        <div className="mb-8">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-medium text-white/70">
              Interview Type
            </h2>

            <span className="text-[10px] text-white/30">
              Choose one
            </span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {interviewTypes.map((item) => {
              const selected = type === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setType(item.id)}
                  className={`group rounded-[24px] border p-5 text-left backdrop-blur-2xl transition ${
                    selected
                      ? "border-blue-400/40 bg-blue-500/[0.10] shadow-xl shadow-blue-500/10"
                      : "border-white/10 bg-white/[0.035] hover:bg-white/[0.07]"
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-2xl border text-xl ${
                        selected
                          ? "border-blue-400/30 bg-blue-400/10"
                          : "border-white/10 bg-white/[0.05]"
                      }`}
                    >
                      {item.icon}
                    </div>

                    <div
                      className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                        selected
                          ? "border-blue-400 bg-blue-400"
                          : "border-white/15"
                      }`}
                    >
                      {selected && (
                        <span className="text-[10px] text-black">✓</span>
                      )}
                    </div>
                  </div>

                  <h3 className="mt-5 text-sm font-medium">
                    {item.title}
                  </h3>

                  <p className="mt-1 text-xs leading-5 text-white/35">
                    {item.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Target Role */}
        <div className="mb-5 rounded-[28px] border border-white/10 bg-white/[0.045] p-6 backdrop-blur-2xl">
          <div className="mb-5">
            <h2 className="text-sm font-medium">
              Target Role
            </h2>

            <p className="mt-1 text-xs text-white/35">
              AI will generate questions specifically for this role.
            </p>
          </div>

          <input
            type="text"
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="Example: Software Developer"
            className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3 text-sm text-white outline-none placeholder:text-white/25 transition focus:border-blue-400/40 focus:bg-white/[0.07]"
          />

          <div className="mt-3 flex flex-wrap gap-2">
            {[
              "Software Developer",
              "Java Developer",
              "Python Developer",
              "Frontend Developer",
              "Full Stack Developer",
              "Data Analyst",
            ].map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => setTargetRole(role)}
                className={`rounded-full border px-3 py-1.5 text-[10px] transition ${
                  targetRole === role
                    ? "border-blue-400/30 bg-blue-400/10 text-blue-200"
                    : "border-white/10 bg-white/[0.03] text-white/40 hover:bg-white/[0.07] hover:text-white/70"
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        {/* Settings */}
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Difficulty */}
          <div className="rounded-[28px] border border-white/10 bg-white/[0.045] p-6 backdrop-blur-2xl">
            <div className="mb-5">
              <h2 className="text-sm font-medium">
                Difficulty
              </h2>

              <p className="mt-1 text-xs text-white/35">
                How challenging should the questions be?
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {["easy", "medium", "hard"].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setDifficulty(item)}
                  className={`rounded-xl border px-3 py-3 text-xs capitalize transition ${
                    difficulty === item
                      ? "border-blue-400/40 bg-blue-400/10 text-blue-200"
                      : "border-white/10 bg-white/[0.03] text-white/40 hover:bg-white/[0.06]"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {/* Duration */}
          <div className="rounded-[28px] border border-white/10 bg-white/[0.045] p-6 backdrop-blur-2xl">
            <div className="mb-5">
              <h2 className="text-sm font-medium">
                Interview Duration
              </h2>

              <p className="mt-1 text-xs text-white/35">
                Select how long you want to practice.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {["10", "15", "30"].map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setDuration(item)}
                  className={`rounded-xl border px-3 py-3 text-xs transition ${
                    duration === item
                      ? "border-violet-400/40 bg-violet-400/10 text-violet-200"
                      : "border-white/10 bg-white/[0.03] text-white/40 hover:bg-white/[0.06]"
                  }`}
                >
                  {item} min
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Resume */}
        <div className="mt-5 rounded-[28px] border border-white/10 bg-white/[0.045] p-6 backdrop-blur-2xl">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] text-xl">
                📄
              </div>

              <div>
                <h2 className="text-sm font-medium">
                  Use your resume
                </h2>

                <p className="mt-1 text-xs text-white/35">
                  PDF only • Maximum 500 KB
                </p>
              </div>
            </div>

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              onChange={handleResumeUpload}
              className="hidden"
            />

            <button
              type="button"
              onClick={openFilePicker}
              disabled={uploadingResume}
              className="rounded-xl border border-white/10 bg-white/[0.05] px-5 py-2.5 text-xs text-white/60 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {uploadingResume
                ? "Uploading..."
                : resumeUploaded
                ? "Change Resume"
                : "Upload Resume"}
            </button>
          </div>

          {/* Selected resume */}
          {resumeFile && resumeUploaded && (
            <div className="mt-5 flex items-center justify-between gap-4 rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.06] px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/10">
                  📄
                </div>

                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-emerald-200">
                    {resumeFile.name}
                  </p>

                  <p className="mt-0.5 text-[10px] text-white/35">
                    {(resumeFile.size / 1024).toFixed(1)} KB • Uploaded
                    successfully
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={removeSelectedResume}
                className="shrink-0 rounded-lg px-3 py-1.5 text-[10px] text-white/40 transition hover:bg-white/10 hover:text-white"
              >
                Remove
              </button>
            </div>
          )}
        </div>

        {/* Selected Summary */}
        <div className="mt-5 rounded-[28px] border border-white/10 bg-gradient-to-r from-blue-500/[0.08] to-violet-500/[0.08] p-6 backdrop-blur-2xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/30">
                Your session
              </p>

              <h3 className="mt-2 text-base font-medium">
                {interviewTypes.find((x) => x.id === type)?.title}
              </h3>

              <div className="mt-2 flex flex-wrap gap-2 text-[10px] text-white/40">
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1">
                  {targetRole}
                </span>

                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1">
                  {difficulty}
                </span>

                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1">
                  {duration} minutes
                </span>

                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1">
                  {resumeUploaded ? "Resume Added" : "No Resume"}
                </span>

                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1">
                  AI Interviewer
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleStartInterview}
              disabled={starting || uploadingResume}
              className="rounded-2xl border border-white/15 bg-gradient-to-r from-blue-500/80 to-violet-500/80 px-7 py-3.5 text-center text-sm font-medium shadow-xl shadow-blue-500/20 transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
            >
              {starting
                ? "Starting..."
                : uploadingResume
                ? "Uploading Resume..."
                : "Start Interview →"}
            </button>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mt-4 rounded-2xl border border-red-400/20 bg-red-500/10 px-4 py-3 text-center text-xs text-red-300">
            {error}
          </div>
        )}
      </section>
    </main>
  );
}