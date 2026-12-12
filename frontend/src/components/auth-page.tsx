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
  const { theme, toggleTheme, setName } = useDemo();
  const navigate = useNavigate();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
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
      if (form.password.length < 8) {
        setError("Use at least 8 characters for your demo password.");
        return;
      }
      if (form.password !== form.confirm) {
        setError("Passwords do not match.");
        return;
      }
      if (!form.terms) {
        setError("Please accept the demo terms to continue.");
        return;
      }
    }
    setBusy(true);
    await new Promise((resolve) => setTimeout(resolve, 650));
    setBusy(false);
    setForm((prev) => ({ ...prev, password: "", confirm: "" }));
    if (mode === "forgot") {
      setDone(true);
      return;
    }
    if (mode === "register") setName(form.name);
    toast.success(
      mode === "login"
        ? "Demo workspace opened. No authentication was performed."
        : "Demo account created for this session only.",
    );
    await navigate({ to: "/" });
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
            Delegate the everyday. Review every proposal. Let your intent lead, while your money
            stays yours.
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
          THRYVORA · Frontend-only demonstration · No real payments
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
              <h2 className="text-2xl font-semibold">Request demonstrated</h2>
              <p className="subtext mt-4">
                In a connected product, a reset link would be sent to your email. This prototype
                does not send emails or reset passwords.
              </p>
              <Button asChild className="mt-6 w-full">
                <Link to="/login">
                  Back to demo login <ArrowRight />
                </Link>
              </Button>
            </>
          ) : (
            <>
              <span className="status text-primary mb-4">Demo experience</span>
              <h2 className="text-[28px] font-semibold">
                {mode === "login"
                  ? "Welcome back"
                  : mode === "register"
                    ? "Create your account"
                    : "Forgot your password?"}
              </h2>
              <p className="text-muted-foreground mt-3 text-sm">
                {mode === "login"
                  ? "Your financial command centre awaits."
                  : mode === "register"
                    ? "Start with intent. Stay in control."
                    : "Let’s get you back to your workspace."}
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
                          placeholder="Enter a demo password"
                          autoComplete="off"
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
                          autoComplete="off"
                          required
                          className="block w-full mt-2"
                          placeholder="Re-enter demo password"
                          value={form.confirm}
                          onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                        />
                      </label>
                    )}
                    {mode === "login" ? (
                      <div className="flex justify-between text-xs">
                        <label className="flex items-center gap-2 text-muted-foreground">
                          <input type="checkbox" />
                          Remember me (demo)
                        </label>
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
                        <span>I accept the demo terms. No real account is created.</span>
                      </label>
                    )}
                  </>
                )}
                {error && (
                  <p role="alert" className="text-destructive text-xs">
                    {error}
                  </p>
                )}
                <Button type="submit" className="w-full h-11" disabled={busy}>
                  {busy ? (
                    <LoaderCircle className="animate-spin" />
                  ) : (
                    <>
                      {mode === "login"
                        ? "Log in to demo"
                        : mode === "register"
                          ? "Create demo account"
                          : "Demonstrate reset request"}
                      <ArrowRight />
                    </>
                  )}
                </Button>
              </form>
              <p className="text-xs text-center mt-6 text-muted-foreground">
                {mode === "login" ? (
                  <>
                    New to THRYVORA?{" "}
                    <Link className="text-primary" to="/register">
                      Create a demo account
                    </Link>
                  </>
                ) : (
                  <>
                    Already have a demo account?{" "}
                    <Link className="text-primary" to="/login">
                      Log in
                    </Link>
                  </>
                )}
              </p>
              {mode === "login" && (
                <Button variant="link" asChild className="w-full mt-3 text-xs">
                  <Link to="/">
                    Explore the demo without logging in <ArrowRight />
                  </Link>
                </Button>
              )}
              <p className="subtext text-[10px] text-center mt-8 border-t border-border pt-5">
                Frontend demo only. No authentication, verification, or emails.
                <br />
                Use made-up details, never your real password.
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
