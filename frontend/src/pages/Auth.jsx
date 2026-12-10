
import { useState } from "react";
import {
  Bookmark,
  Eye,
  EyeOff,
  LockKeyhole,
  UserRound,
  ArrowRight,
  Sparkles,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

export default function Auth() {
  const { login, register } = useAuth();

  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");
    setLoading(true);

    try {
      if (isLogin) {
        await login(name.trim(), password);
      } else {
        await register(name.trim(), password);

        setSuccess("Account created successfully! Please sign in.");
        setIsLogin(true);
        setPassword("");
      }
    } catch (err) {
      setError(
        err.response?.data?.error ||
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsLogin((prev) => !prev);
    setError("");
    setSuccess("");
    setPassword("");
  };

  return (
    <div className="min-h-screen bg-[#100D20] text-white flex items-center justify-center px-4 py-6 relative overflow-hidden">

      {/* Background effects */}
      <div className="absolute w-72 h-72 bg-violet-600/10 blur-[100px] rounded-full -top-24 -left-24" />
      <div className="absolute w-72 h-72 bg-orange-500/10 blur-[100px] rounded-full -bottom-24 -right-24" />

      <div className="relative w-full max-w-sm">

        {/* MAIN CARD */}
        <div className="bg-[#1B1730]/95 border border-white/10 rounded-2xl p-6 sm:p-7 shadow-2xl">

          {/* BRANDING INSIDE CARD */}
          <div className="text-center mb-6">

            <div className="mx-auto w-12 h-12 rounded-xl bg-violet-600/15 border border-violet-400/20 flex items-center justify-center mb-3">
              <Bookmark size={25} className="text-orange-300" />
            </div>

            <h1 className="text-3xl font-bold tracking-tight">
              Smart<span className="text-orange-400">Snip</span>
            </h1>

            <p className="text-gray-400 mt-2 text-xs">
              Your personal research and knowledge space.
            </p>

          </div>

          {/* DIVIDER */}
          <div className="border-t border-white/10 mb-5" />

          {/* FORM HEADING */}
          <div className="flex items-center gap-2 text-orange-300 text-[10px] font-semibold tracking-widest mb-2">
            <Sparkles size={13} />
            YOUR KNOWLEDGE SPACE
          </div>

          <h2 className="text-xl font-bold">
            {isLogin ? "Welcome back!" : "Create your account"}
          </h2>

          <p className="text-gray-400 text-xs mt-1 mb-5">
            {isLogin
              ? "Sign in to continue organizing your research."
              : "Start building your personal knowledge library."}
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">

            {/* NAME */}
            <div>
              <label className="block text-xs text-gray-300 mb-1.5">
                Name
              </label>

              <div className="flex items-center bg-[#100D20] border border-white/10 rounded-lg px-3 focus-within:border-orange-500 transition">
                <UserRound size={16} className="text-gray-500" />

                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  autoComplete="username"
                  minLength={3}
                  maxLength={50}
                  required
                  className="w-full bg-transparent outline-none p-2.5 text-sm text-white placeholder:text-gray-600"
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <label className="block text-xs text-gray-300 mb-1.5">
                Password
              </label>

              <div className="flex items-center bg-[#100D20] border border-white/10 rounded-lg px-3 focus-within:border-orange-500 transition">
                <LockKeyhole size={16} className="text-gray-500" />

                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  minLength={8}
                  maxLength={72}
                  required
                  className="w-full bg-transparent outline-none p-2.5 text-sm text-white placeholder:text-gray-600"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-gray-500 hover:text-white"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              {!isLogin && (
                <p className="text-gray-500 text-[11px] mt-1.5">
                  Use at least 8 characters.
                </p>
              )}
            </div>

            {/* FEEDBACK */}
            {error && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-300 text-xs rounded-lg p-2.5">
                {error}
              </div>
            )}

            {success && (
              <div className="bg-green-500/10 border border-green-500/20 text-green-300 text-xs rounded-lg p-2.5">
                {success}
              </div>
            )}

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-400 disabled:opacity-60 disabled:cursor-not-allowed rounded-lg py-3 text-sm font-semibold transition shadow-lg shadow-orange-950/30"
            >
              {loading
                ? "Please wait..."
                : isLogin
                  ? "Sign In"
                  : "Create Account"}

              {!loading && <ArrowRight size={16} />}
            </button>

          </form>

          {/* SWITCH MODE */}
          <div className="text-center mt-5 text-xs text-gray-400">
            {isLogin
              ? "New to SmartSnip?"
              : "Already have an account?"}

            <button
              type="button"
              onClick={switchMode}
              className="ml-2 text-orange-300 hover:text-orange-200 font-semibold"
            >
              {isLogin ? "Create account" : "Sign in"}
            </button>
          </div>

          {/* FOOTER INSIDE CARD */}
          <p className="text-center text-gray-500 text-[10px] mt-5 pt-4 border-t border-white/10">
            Your research. Your knowledge. Your space.
          </p>

        </div>
      </div>
    </div>
  );
}
