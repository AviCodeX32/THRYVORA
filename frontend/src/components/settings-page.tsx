import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { User, Bell, ShieldCheck, Sun, Moon, Save, LogOut, Info } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "./app-shell";
import { useDemo } from "./demo-provider";
import { Button } from "./ui/button";
import { Switch } from "./ui/switch";
import { DemoNotice } from "./payment-ui";
export function SettingsPage() {
  const {
    name,
    setName,
    user,
    updateUserProfile,
    logout,
    theme,
    toggleTheme,
    preferences: prefs,
    setPreferences: setPrefs,
  } = useDemo();
  const [profile, setProfile] = useState({
    name: user?.name || name,
    email: user?.email || "demo@thryvora.ai",
  });
  useEffect(() => {
    if (user) {
      setProfile({ name: user.name, email: user.email });
    }
  }, [user]);
  return (
    <AppShell>
      <div className="mb-7">
        <div className="eyebrow mb-2">Made for you</div>
        <h1 className="text-[28px] font-semibold">Settings</h1>
        <p className="text-muted-foreground mt-2 text-sm">
          Your profile, preferences, and demo workspace.
        </p>
      </div>
      <DemoNotice />
      <div className="grid lg:grid-cols-2 gap-6 mt-6">
        <div>
          <section className="panel p-6 mb-6">
            <h2 className="section-title flex items-center gap-2">
              <User size={17} className="text-primary" />
              Profile information
            </h2>
            <div className="flex items-center gap-4 my-6">
              <span className="icon-box teal h-14 w-14 text-lg font-semibold">
                {(user?.name || name || "TH")
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((p) => p[0]?.toUpperCase() || "")
                  .join("") || "TH"}
              </span>
              <div>
                <p className="font-semibold">{user?.name || name}</p>
                <p className="subtext">
                  {user?.isDemo ? "Auto-logged Demo Account" : user ? user.email : "Personal account"}
                </p>
              </div>
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!profile.name.trim()) {
                  toast.error("Please enter your name.");
                  return;
                }
                if (user) {
                  try {
                    await updateUserProfile({
                      name: profile.name.trim(),
                      email: profile.email.trim(),
                    });
                    toast.success("Profile saved to database.");
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : "Failed to save profile");
                  }
                } else {
                  setName(profile.name.trim());
                  toast.success("Profile updated.");
                }
              }}
              className="space-y-5"
            >
              <label className="block text-xs text-muted-foreground">
                Full name
                <input
                  className="block w-full mt-2"
                  required
                  value={profile.name}
                  maxLength={80}
                  onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                />
              </label>
              <label className="block text-xs text-muted-foreground">
                Email address
                <input
                  type="email"
                  className="block w-full mt-2"
                  required
                  value={profile.email}
                  onChange={(e) => setProfile({ ...profile, email: e.target.value })}
                />
              </label>
              <div className="flex gap-3">
                <label className="block text-xs text-muted-foreground flex-1">
                  Currency
                  <select className="block w-full mt-2" aria-label="Currency">
                    <option>INR — Indian Rupee</option>
                  </select>
                </label>
                <label className="block text-xs text-muted-foreground flex-1">
                  Language
                  <select className="block w-full mt-2" aria-label="Language">
                    <option>English</option>
                  </select>
                </label>
              </div>
              <Button type="submit">
                <Save />
                Save profile
              </Button>
            </form>
          </section>
          <section className="panel p-6">
            <h2 className="section-title">Appearance</h2>
            <p className="subtext mt-2 mb-5">
              Choose your view. Your preference stays on this device.
            </p>
            <div className="flex gap-3">
              <Button
                variant={theme === "dark" ? "default" : "outline"}
                className="flex-1"
                onClick={() => {
                  if (theme !== "dark") toggleTheme();
                }}
              >
                <Moon />
                Dark mode
              </Button>
              <Button
                variant={theme === "light" ? "default" : "outline"}
                className="flex-1"
                onClick={() => {
                  if (theme !== "light") toggleTheme();
                }}
              >
                <Sun />
                Light mode
              </Button>
            </div>
          </section>
        </div>
        <div>
          <section className="panel p-6 mb-6">
            <h2 className="section-title flex gap-2 items-center">
              <Bell size={17} className="text-primary" />
              Notifications
            </h2>
            {["Payment proposals", "Transaction updates", "Budget alerts", "Weekly summary"].map(
              (p) => (
                <div key={p} className="switch-label">
                  <span className="text-xs">{p}</span>
                  <Switch
                    aria-label={p}
                    checked={prefs[p] ?? false}
                    onCheckedChange={(v) => setPrefs({ ...prefs, [p]: v })}
                  />
                </div>
              ),
            )}
            <p className="subtext text-[10px] mt-4">
              Demo preferences only. No emails or push notifications are sent.
            </p>
          </section>
          <section className="panel p-6 mb-6">
            <h2 className="section-title flex gap-2 items-center">
              <ShieldCheck size={17} className="text-primary" />
              Security preferences
            </h2>
            <div className="switch-label">
              <span className="text-xs">Require approval for every payment</span>
              <Switch aria-label="Require approval for every payment" checked disabled />
            </div>
            <div className="switch-label">
              <span className="text-xs">Show permission warnings</span>
              <Switch
                aria-label="Show permission warnings"
                checked={prefs["Show permission warnings"] ?? true}
                onCheckedChange={(v) => setPrefs({ ...prefs, "Show permission warnings": v })}
              />
            </div>
            <p className="subtext mt-4 text-[10px]">
              Explicit approval is mandatory in this prototype. These settings do not manage real
              account security.
            </p>
          </section>
          <section className="panel p-6">
            <h2 className="section-title flex gap-2 items-center">
              <Info size={17} />
              Application information
            </h2>
            <p className="subtext mt-3">
              THRYVORA · Prototype v1.0
              <br />
              Delegate. Approve. Pay.
              <br />
              Frontend-only hackathon demonstration.
            </p>
            <Button asChild variant="outline" className="mt-5">
              <Link to="/login" onClick={() => logout()}>
                <LogOut />
                Sign out
              </Link>
            </Button>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
