import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ShieldCheck,
  Sparkles,
  ArrowRight,
  Eye,
  EyeOff,
  Sun,
  Moon,
  LoaderCircle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "./ui/button";
import { Brand } from "./brand";
import { useDemo } from "./demo-provider";
import { toast } from "sonner";

export function AuthPage({ mode }: { mode: "login" | "register" | "forgot" }) {
  const { theme, toggleTheme, loginWithEmail, registerWithEmail, loginAsDemo } = useDemo();
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [demoBusy, setDemoBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
    terms: false,
  });

  const submit = async () => {
    setError("");
    if (mode === "register") {
      if (form.password.length < 6) {
        setError("Use at least 6 characters for your password.");
        return;
      }
      if (form.password !== form.confirm) {
        setError("Passwords do not match.");
        return;
      }
      if (!form.terms) {
        setError("Please accept the terms to continue.");
        return;
      }
    }

    setBusy(true);
    try {
      if (mode === "forgot") {
        setDone(true);
        return;
      }

      if (mode === "login") {
        const loggedUser = await loginWithEmail(form.email, form.password);
        toast.success(`Signed in as ${loggedUser.name}`);
      } else {
        const createdUser = await registerWithEmail(form.name, form.email, form.password);
        toast.success(`Account created and saved for ${createdUser.name}`);
      }
      setForm((prev) => ({ ...prev, password: "", confirm: "" }));
      await navigate({ to: "/" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async () => {
    setError("");
    setDemoBusy(true);
    try {
      const demoUser = await loginAsDemo();
      toast.success(`Logged into ${demoUser.name} (${demoUser.email})`);
      await navigate({ to: "/" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed");
    } finally {
      setDemoBusy(false);
    }
  };

  return (
    <div className="auth-layout">
      <section className="auth-art">
        <Brand className="w-72 h-auto" />
        <div>
          <div className="auth-orbit">
            <ShieldCheck size={86} className="text-primary" />
          </div>
          <div className="eyebrow text-primary mb-4">Your intent. Your approval. Your money.</div>
          <h1 className="text-4xl font-semibold leading-tight">
            Intelligent payments.
            <br />
            Uncompromising control.
          </h1>
          <p className="text-muted-foreground mt-5 max-w-md leading-7">
            Delegate research and budgeted payments to GuardPay AI while your Policy Firewall and
            explicit approval keep every dollar protected.
          </p>
          <div className="flex gap-6 mt-8 text-xs text-muted-foreground">
            <span className="flex items-center gap-2">
              <Sparkles size={16} className="text-primary" />
              AI proposes
            </span>
            <span className="flex items-center gap-2">
              <ShieldCheck size={16} className="text-primary" />
              You authorise
            </span>
          </div>
        </div>
        <p className="subtext text-[10px]">
          THRYVORA × GuardPay AI · Email &amp; Password Auth + Instant Demo Account
        </p>
      </section>
      <section className="flex flex-col px-7 sm:px-16 py-8">
        <div className="flex justify-end">
          <Button variant="ghost" size="icon" aria-label="Toggle theme" onClick={toggleTheme}>
            {theme === "dark" ? <Sun /> : <Moon />}
          </Button>
        </div>
        <div className="w-full max-w-sm m-auto py-12">
          <div className="lg:hidden mb-10">
            <Brand className="w-60 h-auto" />
          </div>
          {done ? (
            <>
              <CheckCircle2 size={40} className="text-primary mb-5" />
              <h2 className="text-2xl font-semibold">Reset guidance</h2>
              <p className="subtext mt-4">
                Email-based password reset delivery is not enabled in this hackathon build. You can
                create a new account or sign in instantly with the Demo Account.
              </p>
              <Button asChild className="mt-6 w-full">
                <Link to="/login">
                  Back to login <ArrowRight />
                </Link>
              </Button>
            </>
          ) : (
            <>
              <span className="status text-primary mb-4">Email &amp; Password Authentication</span>
              <h2 className="text-[28px] font-semibold">
                {mode === "login"
                  ? "Welcome back"
                  : mode === "register"
                    ? "Create your account"
                    : "Forgot your password?"}
              </h2>
              <p className="text-muted-foreground mt-3 text-sm">
                {mode === "login"
                  ? "Sign in with your email and password, or use the Demo Account."
                  : mode === "register"
                    ? "Your account and sessions are saved in the database."
                    : "Return to login or continue with the Demo Account."}
              </p>
              <form
                className="mt-8 space-y-5"
                onSubmit={(e) => {
                  e.preventDefault();
                  void submit();
                }}
              >
                {mode === "register" && (
                  <label className="block text-xs font-medium">
                    Full name
                    <input
                      className="block w-full mt-2"
                      placeholder="Your full name"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                    />
                  </label>
                )}
                <label className="block text-xs font-medium">
                  Email address
                  <input
                    type="email"
                    className="block w-full mt-2"
                    placeholder="you@example.com"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </label>
                {mode !== "forgot" && (
                  <>
                    <label className="block text-xs font-medium">
                      Password
                      <div className="relative mt-2">
                        <input
                          className="w-full pr-12"
                          type={show ? "text" : "password"}
                          placeholder="Enter your password"
                          autoComplete={mode === "login" ? "current-password" : "new-password"}
                          required
                          value={form.password}
                          onChange={(e) => setForm({ ...form, password: e.target.value })}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute right-1 top-1"
                          aria-label={show ? "Hide password" : "Show password"}
                          onClick={() => setShow(!show)}
                        >
                          {show ? <EyeOff size={16} /> : <Eye size={16} />}
                        </Button>
                      </div>
                    </label>
                    {mode === "register" && (
                      <label className="block text-xs font-medium">
                        Confirm password
                        <input
                          type={show ? "text" : "password"}
                          autoComplete="new-password"
                          required
                          className="block w-full mt-2"
                          placeholder="Re-enter password"
                          value={form.confirm}
                          onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                        />
                      </label>
                    )}
                    {mode === "login" ? (
                      <div className="flex justify-end text-xs">
                        <Link to="/forgot-password" className="text-primary">
                          Forgot password?
                        </Link>
                      </div>
                    ) : (
                      <label className="flex gap-2 text-xs text-muted-foreground items-start">
                        <input
                          type="checkbox"
                          required
                          checked={form.terms}
                          onChange={(e) => setForm({ ...form, terms: e.target.checked })}
                        />
                        <span>I accept the terms and want my account stored in the database.</span>
                      </label>
                    )}
                  </>
                )}
                {error && (
                  <p role="alert" className="text-destructive text-xs">
                    {error}
                  </p>
                )}
                <Button type="submit" className="w-full h-11" disabled={busy || demoBusy}>
                  {busy ? (
                    <LoaderCircle className="animate-spin" />
                  ) : (
                    <>
                      {mode === "login"
                        ? "Sign in with email"
                        : mode === "register"
                          ? "Create account"
                          : "Continue"}
                      <ArrowRight />
                    </>
                  )}
                </Button>
              </form>

              {mode !== "forgot" && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full h-11 mt-3"
                  disabled={busy || demoBusy}
                  onClick={() => void handleDemoLogin()}
                >
                  {demoBusy ? (
                    <LoaderCircle className="animate-spin" />
                  ) : (
                    <>
                      <Sparkles size={15} className="text-primary" />
                      Continue with Demo Account
                    </>
                  )}
                </Button>
              )}

              <p className="text-xs text-center mt-6 text-muted-foreground">
                {mode === "login" ? (
                  <>
                    New to THRYVORA?{" "}
                    <Link className="text-primary" to="/register">
                      Create an account
                    </Link>
                  </>
                ) : (
                  <>
                    Already have an account?{" "}
                    <Link className="text-primary" to="/login">
                      Sign in
                    </Link>
                  </>
                )}
              </p>
              <p className="subtext text-[10px] text-center mt-8 border-t border-border pt-5">
                Demo account (`demo@thryvora.ai`) logs in automatically on first visit and persists
                sessions in the database.
              </p>
            </>
          )}
        </div>
        <p className="text-[10px] text-muted-foreground text-center">
          © 2026 THRYVORA. Delegate. Approve. Pay.
        </p>
      </section>
    </div>
  );
}
