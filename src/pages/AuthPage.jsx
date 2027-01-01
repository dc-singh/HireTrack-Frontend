import { useState } from "react";
import { Briefcase, CheckCircle2, CircleAlert, Lock, Mail, User } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { Button, Field, Input } from "../components/ui.jsx";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FEATURES = [
  "Every application and status change in one place",
  "Status history on every update",
  "Follow-up alerts for applications going quiet",
];

export default function AuthPage() {
  const { signIn, signUp } = useAuth();
  const { notify } = useToast();

  const [mode, setMode] = useState("login");
  // These values live here, not inside each tab, so switching between
  // "Sign in" and "Create account" keeps what you already typed.
  const [form, setForm] = useState({ fullName: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [busy, setBusy] = useState(false);

  const isLogin = mode === "login";

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const switchMode = (next) => {
    setMode(next);
    setErrors({});
    setServerError("");
  };

  const validate = () => {
    const next = {};
    if (!EMAIL_RE.test(form.email.trim())) next.email = "Enter a valid email address.";
    if (isLogin) {
      if (!form.password) next.password = "Enter your password.";
    } else {
      if (form.password.length < 8) next.password = "Use at least 8 characters.";
      if (form.password.length > 72) next.password = "Use at most 72 characters.";
      if (!form.fullName.trim()) next.fullName = "Enter your full name.";
    }
    return next;
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;

    setBusy(true);
    try {
      const email = form.email.trim();
      if (isLogin) {
        await signIn(email, form.password);
        notify("Welcome back!");
      } else {
        await signUp({ email, full_name: form.fullName.trim(), password: form.password });
        notify("Account created. Welcome to HireTrack!");
      }
    } catch (err) {
      setServerError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const tabClass = (active) =>
    `flex-1 rounded-lg px-3 py-2 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
      active ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
    }`;

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel: large screens only */}
      <aside className="hidden flex-col justify-between bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 p-10 text-white lg:flex xl:p-14">
        <div className="flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 text-lg font-bold">H</span>
          <span className="text-xl font-bold tracking-tight">HireTrack</span>
        </div>
        <div className="max-w-md">
          <h1 className="text-4xl font-bold leading-tight xl:text-5xl">Know what to follow up on.</h1>
          <p className="mt-4 text-indigo-100">
            Track every application, status change and follow-up so nothing goes stale because you forgot it existed.
          </p>
          <ul className="mt-8 space-y-3">
            {FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-3 text-indigo-50">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-300" />
                <span>{f}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-indigo-200">Your records are private to your account.</p>
      </aside>

      {/* Form panel */}
      <main className="flex items-center justify-center px-4 py-10 sm:px-6">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center justify-center gap-2.5 lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-lg font-bold text-white">H</span>
            <span className="text-xl font-bold tracking-tight">HireTrack</span>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <div role="tablist" aria-label="Account" className="mb-6 flex gap-1 rounded-xl bg-slate-100 p-1">
              <button
                role="tab"
                type="button"
                aria-selected={isLogin}
                className={tabClass(isLogin)}
                onClick={() => switchMode("login")}
              >
                Sign in
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={!isLogin}
                className={tabClass(!isLogin)}
                onClick={() => switchMode("register")}
              >
                Create account
              </button>
            </div>

            <div className="mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {isLogin ? "Welcome back" : "Create your account"}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {isLogin ? "Sign in to continue to your dashboard." : "It takes less than a minute."}
              </p>
            </div>

            {serverError && (
              <div role="alert" className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700">
                <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={onSubmit} noValidate className="space-y-4">
              {!isLogin && (
                <Field label="Full name" htmlFor="fullName" error={errors.fullName}>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      id="fullName"
                      name="name"
                      autoComplete="name"
                      placeholder="Aarav Sharma"
                      className="pl-9"
                      value={form.fullName}
                      onChange={update("fullName")}
                      error={errors.fullName}
                    />
                  </div>
                </Field>
              )}

              <Field label="Email" htmlFor="email" error={errors.email}>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="pl-9"
                    value={form.email}
                    onChange={update("email")}
                    error={errors.email}
                  />
                </div>
              </Field>

              <Field
                label="Password"
                htmlFor="password"
                error={errors.password}
                hint={!isLogin ? "At least 8 characters." : undefined}
              >
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete={isLogin ? "current-password" : "new-password"}
                    placeholder="••••••••"
                    className="pl-9"
                    value={form.password}
                    onChange={update("password")}
                    error={errors.password}
                  />
                </div>
              </Field>

              <Button type="submit" disabled={busy} className="mt-2 w-full py-2.5">
                {busy ? (isLogin ? "Signing in…" : "Creating account…") : isLogin ? "Sign in" : "Create account"}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              {isLogin ? "New to HireTrack?" : "Already have an account?"}{" "}
              <button
                type="button"
                onClick={() => switchMode(isLogin ? "register" : "login")}
                className="font-semibold text-indigo-600 hover:text-indigo-700"
              >
                {isLogin ? "Create an account" : "Sign in"}
              </button>
            </p>
          </div>

          <p className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-400">
            <Briefcase className="h-3.5 w-3.5" /> HireTrack · Application tracker
          </p>
        </div>
      </main>
    </div>
  );
}
