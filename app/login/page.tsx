"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();

    setError("");

    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#050711] px-5 text-white">

      {/* Liquid background */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-blue-500/20 blur-[120px]" />
        <div className="absolute -right-32 top-1/3 h-96 w-96 rounded-full bg-violet-500/20 blur-[120px]" />
        <div className="absolute bottom-[-150px] left-1/3 h-96 w-96 rounded-full bg-pink-500/15 blur-[120px]" />

        <div className="absolute left-[-80px] top-20 h-64 w-64 rounded-full border border-white/10 bg-white/[0.03] shadow-[inset_-20px_-20px_60px_rgba(80,120,255,0.15)] backdrop-blur-3xl" />

        <div className="absolute right-[-100px] bottom-10 h-72 w-72 rounded-full border border-white/10 bg-white/[0.03] shadow-[inset_-20px_-20px_70px_rgba(160,80,255,0.15)] backdrop-blur-3xl" />
      </div>

      {/* Card */}
      <div className="relative z-10 w-full max-w-md">

        {/* Logo */}
        <Link
          href="/"
          className="mb-8 flex items-center justify-center gap-3"
        >
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-white/20 bg-gradient-to-br from-blue-400 via-violet-500 to-pink-500 text-xl shadow-lg shadow-violet-500/30">
            ✦
          </div>

          <span className="text-xl font-semibold">
            Interview
            <span className="bg-gradient-to-r from-blue-400 to-pink-400 bg-clip-text text-transparent">
              AI
            </span>
          </span>
        </Link>

        <div className="rounded-[32px] border border-white/10 bg-white/[0.055] p-7 shadow-2xl shadow-black/40 backdrop-blur-3xl sm:p-9">

          <div className="text-center">
            <h1 className="text-3xl font-semibold">
              Welcome back
            </h1>

            <p className="mt-3 text-sm text-white/40">
              Sign in to continue your interview practice.
            </p>
          </div>

          {/* Google */}
          <button
            type="button"
            className="mt-8 flex w-full items-center justify-center gap-3 rounded-2xl border border-white/10 bg-white/[0.06] py-3.5 text-sm font-medium text-white/80 transition hover:bg-white/10"
          >
            <span className="text-lg">G</span>
            Continue with Google
          </button>

          {/* Divider */}
          <div className="my-7 flex items-center gap-4">
            <div className="h-px flex-1 bg-white/10" />
            <span className="text-xs text-white/25">
              OR
            </span>
            <div className="h-px flex-1 bg-white/10" />
          </div>

          {/* Login Form */}
          <form onSubmit={handleLogin}>

            {/* Email */}
            <label className="text-sm text-white/60">
              Email address
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-2 w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3.5 text-sm text-white outline-none placeholder:text-white/20 transition focus:border-violet-400/50 focus:bg-white/[0.05]"
            />

            {/* Password */}
            <div className="mt-5 flex items-center justify-between">
              <label className="text-sm text-white/60">
                Password
              </label>

              <button
                type="button"
                className="text-xs text-violet-400 hover:text-violet-300"
              >
                Forgot password?
              </button>
            </div>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-2 w-full rounded-2xl border border-white/10 bg-black/20 px-4 py-3.5 text-sm text-white outline-none placeholder:text-white/20 transition focus:border-violet-400/50 focus:bg-white/[0.05]"
            />

            {/* Error */}
            {error && (
              <div className="mt-5 rounded-2xl border border-red-400/20 bg-red-400/10 px-4 py-3 text-sm text-red-300">
                {error}
              </div>
            )}

            {/* Login */}
            <button
              type="submit"
              disabled={loading}
              className="mt-7 w-full rounded-2xl border border-white/20 bg-gradient-to-r from-blue-500 via-violet-500 to-pink-500 py-4 font-semibold shadow-xl shadow-violet-500/20 transition hover:scale-[1.02] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign In →"}
            </button>

          </form>

          <p className="mt-7 text-center text-sm text-white/35">
            Don't have an account?{" "}
            <Link
              href="/signup"
              className="font-medium text-violet-400 hover:text-violet-300"
            >
              Create account
            </Link>
          </p>
        </div>

        <p className="mt-6 text-center text-xs text-white/20">
          By continuing, you agree to our Terms and Privacy Policy.
        </p>
      </div>
    </main>
  );
}