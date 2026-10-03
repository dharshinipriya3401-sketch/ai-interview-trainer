"use client";

const interviewTypes = [
  {
    icon: "💼",
    title: "HR Interview",
    description: "Practice common HR questions and company culture discussions.",
  },
  {
    icon: "</>",
    title: "Technical",
    description: "Role-based technical questions and core concepts.",
  },
  {
    icon: "⌘",
    title: "Coding",
    description: "Solve coding problems and explain your approach.",
  },
  {
    icon: "✦",
    title: "Behavioral",
    description: "Build stronger answers with real-world examples.",
  },
  {
    icon: "◎",
    title: "Mock Interview",
    description: "Experience a complete interview with AI feedback.",
  },
];

const features = [
  ["🤖", "AI Interviewer", "Realistic questions with intelligent follow-up questions."],
  ["📄", "Resume Analysis", "Generate interview questions directly from your resume."],
  ["🎤", "Voice Practice", "Answer naturally using your voice."],
  ["📊", "Smart Evaluation", "Get detailed scores and actionable feedback."],
  ["📈", "Progress Tracking", "Track your improvement across interviews."],
  ["💡", "Personal Coach", "Know exactly what you need to improve."],
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#050711] text-white">
      {/* Ambient liquid lights */}
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-80 w-80 rounded-full bg-blue-500/20 blur-[100px]" />
        <div className="absolute right-[-120px] top-[25%] h-96 w-96 rounded-full bg-purple-500/20 blur-[120px]" />
        <div className="absolute bottom-[-150px] left-[20%] h-96 w-96 rounded-full bg-pink-500/10 blur-[120px]" />

        {/* Water bubbles */}
        <div className="absolute left-[-80px] top-20 h-64 w-64 rounded-full border border-white/10 bg-gradient-to-br from-blue-400/20 via-purple-500/10 to-transparent shadow-[inset_-20px_-20px_60px_rgba(80,120,255,0.15)] backdrop-blur-3xl" />

        <div className="absolute right-[-100px] top-[38%] h-72 w-72 rounded-full border border-white/10 bg-gradient-to-br from-purple-400/20 via-blue-500/10 to-transparent shadow-[inset_-20px_-20px_70px_rgba(160,80,255,0.2)] backdrop-blur-3xl" />
      </div>

      {/* NAVBAR */}
      <nav className="relative z-10 mx-auto mt-5 flex max-w-7xl items-center justify-between rounded-[28px] border border-white/10 bg-white/[0.06] px-5 py-3 shadow-2xl shadow-black/20 backdrop-blur-2xl lg:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-gradient-to-br from-blue-400 via-violet-500 to-pink-500 text-xl shadow-lg shadow-violet-500/30">
            ✦
          </div>

          <span className="text-xl font-semibold tracking-tight">
            Interview<span className="bg-gradient-to-r from-blue-400 to-pink-400 bg-clip-text text-transparent">AI</span>
          </span>
        </div>

        <div className="hidden items-center gap-8 text-sm text-white/60 md:flex">
          <a className="transition hover:text-white" href="#features">
            Features
          </a>
          <a className="transition hover:text-white" href="#how">
            How it works
          </a>
          <a className="transition hover:text-white" href="#interviews">
            Interviews
          </a>
        </div>

        <div className="flex items-center gap-2">
          <a
  href="/login"
  className="rounded-full border border-white/10 bg-white/[0.05] px-5 py-2.5 text-sm text-white/80 backdrop-blur-xl transition hover:bg-white/10"
>
  Login
</a>

          <button className="rounded-full border border-white/20 bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-2.5 text-sm font-semibold shadow-lg shadow-violet-500/20 transition hover:scale-105">
            Get Started
          </button>
        </div>
      </nav>

      {/* HERO */}
      <section className="relative z-10 mx-auto flex max-w-7xl flex-col items-center px-6 pb-20 pt-24 text-center lg:pt-32">
        <div className="rounded-full border border-white/15 bg-white/[0.07] px-5 py-2.5 text-sm text-white/80 shadow-lg shadow-blue-500/10 backdrop-blur-xl">
          ✨ AI-powered interview preparation
        </div>

        <h1 className="mt-8 max-w-5xl text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
          Practice interviews.
          <br />
          <span className="bg-gradient-to-r from-blue-400 via-violet-400 to-pink-400 bg-clip-text text-transparent">
            Get interview-ready.
          </span>
        </h1>

        <p className="mt-7 max-w-2xl text-base leading-7 text-white/55 sm:text-lg">
          Practice realistic interviews with an AI interviewer, get instant
          feedback, improve your answers, and build confidence before the real
          interview.
        </p>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row">
          <button className="rounded-2xl border border-white/20 bg-gradient-to-r from-blue-500 via-violet-500 to-pink-500 px-7 py-4 font-semibold shadow-[0_15px_50px_rgba(100,80,255,0.3)] backdrop-blur-xl transition hover:scale-105">
            ✦ Start Free Interview →
          </button>

          <button className="rounded-2xl border border-white/10 bg-white/[0.07] px-7 py-4 font-semibold text-white/80 shadow-xl backdrop-blur-xl transition hover:bg-white/10">
            Explore Features
          </button>
        </div>

        <p className="mt-4 text-xs text-white/30">
          No credit card required
        </p>

        {/* AI INTERVIEW GLASS WINDOW */}
        <div className="mt-20 w-full max-w-5xl rounded-[32px] border border-white/10 bg-white/[0.045] p-2 shadow-[0_30px_100px_rgba(0,0,0,0.4)] backdrop-blur-3xl">
          <div className="rounded-[26px] border border-white/10 bg-black/20 p-5 backdrop-blur-2xl sm:p-8">
            <div className="mb-7 flex items-center justify-between">
              <div className="flex gap-2">
                <span className="h-3 w-3 rounded-full bg-red-400/70" />
                <span className="h-3 w-3 rounded-full bg-yellow-400/70" />
                <span className="h-3 w-3 rounded-full bg-green-400/70" />
              </div>

              <div className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs text-white/50">
                ● AI Interview Room
              </div>

              <div className="text-xs text-white/30">
                04 / 10
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-[1fr_280px]">
              <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-6 text-left backdrop-blur-xl">
                <p className="text-xs font-medium tracking-widest text-blue-400">
                  AI QUESTION
                </p>

                <h2 className="mt-4 text-xl font-semibold leading-8 sm:text-2xl">
                  Tell me about a challenging project you worked on and how you
                  solved the problem.
                </h2>

                <div className="mt-7 rounded-2xl border border-white/10 bg-black/20 p-5">
                  <p className="text-xs text-white/30">
                    Your answer
                  </p>

                  <p className="mt-3 text-sm leading-7 text-white/60">
                    During my final year project, I faced a technical challenge
                    where...
                  </p>
                </div>

                <div className="mt-5 flex gap-3">
                  <button className="rounded-xl bg-gradient-to-r from-blue-500 to-violet-500 px-5 py-3 text-sm font-semibold shadow-lg shadow-violet-500/20">
                    🎤 Answer
                  </button>

                  <button className="rounded-xl border border-white/10 bg-white/5 px-5 py-3 text-sm text-white/60">
                    Skip
                  </button>
                </div>
              </div>

              <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-6 text-left backdrop-blur-xl">
                <p className="text-sm text-white/40">
                  AI Analysis
                </p>

                <div className="mt-5 text-center">
                  <div className="text-5xl font-semibold bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
                    84
                  </div>
                  <p className="mt-1 text-xs text-white/30">
                    Overall Score
                  </p>
                </div>

                <div className="mt-7 space-y-5">
                  {[
                    ["Relevance", "90%", "90%"],
                    ["Communication", "82%", "82%"],
                    ["Confidence", "78%", "78%"],
                  ].map(([label, score, width]) => (
                    <div key={label}>
                      <div className="mb-2 flex justify-between text-xs">
                        <span className="text-white/40">{label}</span>
                        <span className="text-white/60">{score}</span>
                      </div>

                      <div className="h-1.5 rounded-full bg-white/10">
                        <div
                          className="h-1.5 rounded-full bg-gradient-to-r from-blue-400 to-violet-500"
                          style={{ width }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTERVIEW TYPES */}
      <section id="interviews" className="relative z-10 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-blue-400">
              Practice your way
            </p>

            <h2 className="mt-4 text-3xl font-semibold sm:text-4xl">
              Every interview. One platform.
            </h2>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {interviewTypes.map((item) => (
              <div
                key={item.title}
                className="group rounded-[26px] border border-white/10 bg-white/[0.045] p-6 shadow-xl backdrop-blur-2xl transition duration-300 hover:-translate-y-2 hover:border-blue-400/30 hover:bg-white/[0.07]"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-gradient-to-br from-blue-500/30 to-violet-500/30 text-lg text-blue-200 shadow-inner">
                  {item.icon}
                </div>

                <h3 className="mt-5 font-semibold">
                  {item.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-white/40">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section id="features" className="relative z-10 border-t border-white/5 py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-violet-400">
              Powerful features
            </p>

            <h2 className="mt-4 text-3xl font-semibold sm:text-4xl">
              Your personal AI interview coach.
            </h2>

            <p className="mt-5 leading-7 text-white/40">
              Everything you need to practise, analyse, and improve your
              interview performance.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {features.map(([icon, title, description]) => (
              <div
                key={title}
                className="rounded-[26px] border border-white/10 bg-white/[0.04] p-7 backdrop-blur-2xl transition hover:border-violet-400/30 hover:bg-white/[0.065]"
              >
                <div className="text-3xl">{icon}</div>

                <h3 className="mt-5 text-lg font-semibold">
                  {title}
                </h3>

                <p className="mt-3 text-sm leading-7 text-white/40">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="how" className="relative z-10 px-6 py-24">
        <div className="mx-auto max-w-5xl rounded-[36px] border border-white/10 bg-gradient-to-br from-blue-500/10 via-violet-500/10 to-pink-500/10 px-6 py-16 text-center shadow-2xl backdrop-blur-3xl sm:px-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/10 text-2xl shadow-lg">
            ✦
          </div>

          <h2 className="mt-7 text-3xl font-semibold sm:text-5xl">
            Ready for your next interview?
          </h2>

          <p className="mx-auto mt-5 max-w-xl leading-7 text-white/40">
            Start practising today and turn every interview into an
            opportunity to improve.
          </p>

          <button className="mt-8 rounded-2xl border border-white/20 bg-gradient-to-r from-blue-500 to-violet-500 px-7 py-4 font-semibold shadow-xl shadow-violet-500/20 transition hover:scale-105">
            Start Your First Interview →
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="relative z-10 border-t border-white/5 py-8">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 px-6 text-sm text-white/25 sm:flex-row">
          <p>© 2026 InterviewAI</p>
          <p>AI-powered interview preparation.</p>
        </div>
      </footer>
    </main>
  );
}