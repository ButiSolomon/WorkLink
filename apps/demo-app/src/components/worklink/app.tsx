import { BadgeCheck, Bell, Bookmark, Briefcase, Building2, ChartColumn, ClipboardList, FileText, Flag, GraduationCap, Inbox, LayoutDashboard, Monitor, Moon, Settings2, ShieldCheck, SquarePlus, Sun, UserRound, Wrench } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { Toaster, toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FONT_HREF } from "@/lib/worklink/constants";
import { inboxOf } from "@/lib/worklink/format";
import { t } from "@/lib/worklink/i18n";
import { loadDocs } from "@/lib/worklink/docs";
import { useWorklink } from "@/lib/worklink/store";
import type { Role, TabId, ThemeChoice } from "@/lib/worklink/types";
import { Logo } from "./bits";
import { LearnView } from "./learn";
import { SignupView } from "./signup";
import { AppsView, CvView, JobsView, ProfileView, SavedView } from "./seeker";
import { ListingView, RequestsView } from "./trades";

// Employer and admin screens load only when someone opens them, so job seekers on
// cheap phones download less.
const EmployerBody = lazy(() => import("./employer-body"));
const AdminBody = lazy(() => import("./admin-body"));
import { SheetCtx, type SheetApi, type SheetState } from "./sheet-context";
import { SheetHost } from "./sheets";

const NAV: Record<Role, { id: TabId; label: string; icon: typeof Briefcase }[]> = {
  seeker: [
    { id: "jobs", label: "navJobs", icon: Briefcase },
    { id: "learn", label: "navLearn", icon: GraduationCap },
    { id: "apps", label: "navApps", icon: ClipboardList },
    { id: "saved", label: "navSaved", icon: Bookmark },
    { id: "cv", label: "navCv", icon: FileText },
    { id: "profile", label: "navMe", icon: UserRound },
  ],
  employer: [
    { id: "dash", label: "Dashboard", icon: LayoutDashboard },
    { id: "post", label: "Post a job", icon: SquarePlus },
    { id: "company", label: "Company", icon: Building2 },
  ],
  admin: [
    { id: "review", label: "Review", icon: ShieldCheck },
    { id: "reports", label: "Reports", icon: Flag },
    { id: "verify", label: "Employers", icon: Building2 },
    { id: "badges", label: "Badges", icon: BadgeCheck },
    { id: "overview", label: "Overview", icon: ChartColumn },
  ],
  worker: [
    { id: "requests", label: "navRequests", icon: Inbox },
    { id: "listing", label: "navListing", icon: Wrench },
  ],
};

function useBoot() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        await useWorklink.persist.rehydrate();
      } catch {
        /* keep the seeded demo */
      }
      if (!live) return;
      useWorklink.setState({ docs: loadDocs() });
      setReady(true);
    })();
    return () => {
      live = false;
    };
  }, []);
  return ready;
}

export function Splash() {
  return (
    <div className="min-h-screen bg-bg text-fg">
      <header className="topbar bg-navy text-on-navy">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-3">
          <Logo />
          <span className="grid leading-none">
            <small className="brand-kicker">Lekwa</small>
            <span className="font-display text-xl font-extrabold">WorkLink</span>
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <p className="text-xs font-bold tracking-widest text-teal uppercase">Standerton · Lekwa · Mpumalanga</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold">Lekwa WorkLink</h1>
        <p className="mt-2 text-muted">Jobs, learnerships and internships near you. Free for job seekers.</p>
      </main>
    </div>
  );
}

export function WorklinkRoot() {
  const ready = useBoot();
  if (!ready) return <Splash />;
  return <WorklinkApp />;
}

function WorklinkApp() {
  const data = useWorklink();
  const setRole = useWorklink((s) => s.setRole);
  const setPrefs = useWorklink((s) => s.setPrefs);
  const reset = useWorklink((s) => s.reset);
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const [armed, setArmed] = useState(false);
  const [dark, setDark] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const lang = data.prefs.lang;
  const role = data.role;
  const tab = data.tab[role];
  const unread = inboxOf(data).filter((n) => !n.read).length;
  const openReports =
    new Set(data.reports.filter((r) => r.status === "open").map((r) => r.jobId)).size +
    data.flags.filter((f) => f.status === "open").length;
  const countPending = (b: { basic: string; id: string; police: string; papers: string }) => Object.values(b).filter((v) => v === "pending").length;
  const openBadges =
    data.trades.filter((tr) => !tr.banned).reduce((n, tr) => n + countPending(tr.badges), 0) +
    (data.myTrade.signedUp ? countPending(data.myTrade.badges) : 0);

  useEffect(() => {
    document.documentElement.lang = lang === "en" ? "en-ZA" : lang;
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle("lite", data.prefs.dataSaver);
    const id = "brand-fonts";
    if (data.prefs.dataSaver) document.getElementById(id)?.remove();
    else if (!document.getElementById(id)) {
      const link = document.createElement("link");
      link.id = id;
      link.rel = "stylesheet";
      link.href = FONT_HREF;
      document.head.appendChild(link);
    }
  }, [data.prefs.dataSaver]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const choice = data.prefs.theme;
      const isDark = choice === "dark" || (choice === "system" && mq.matches);
      setDark(isDark);
      document.documentElement.dataset.theme = isDark ? "dark" : "light";
    };
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [data.prefs.theme]);

  const api = useMemo<SheetApi>(() => ({
    openJob: (id) => setSheet({ kind: "job", id }),
    openApply: (id) => setSheet({ kind: "apply", id }),
    openReport: (id) => setSheet({ kind: "report", id }),
    openQuick: () => setSheet({ kind: "quick" }),
    openNotes: () => setSheet({ kind: "notes" }),
    openApplicants: (id) => setSheet({ kind: "applicants", id }),
    openCv: (appId) => setSheet({ kind: "cv", appId }),
    openReject: (id) => setSheet({ kind: "reject", id }),
    openTrade: (id) => setSheet({ kind: "trade", id }),
    openNeed: (trade) => setSheet({ kind: "need", trade }),
    openFlag: (target, refId, label) => setSheet({ kind: "flag", target, refId, label }),
    openWa: (jobId) => setSheet({ kind: "wa", jobId }),
    openCourse: (id) => setSheet({ kind: "course", id }),
    close: () => setSheet(null),
    go: (next) => {
      const current = useWorklink.getState().role;
      useWorklink.getState().setTab(current, next);
      setSheet(null);
      window.scrollTo({ top: 0 });
    },
  }), []);

  const nav = NAV[role];
  const labelFor = (item: (typeof nav)[number]) => (role === "seeker" || role === "worker" ? t(lang, item.label as "navJobs") : item.label);

  return (
    <SheetCtx.Provider value={api}>
      <div className="min-h-screen bg-bg text-fg">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-card focus:p-3">Skip to content</a>
        <header className="topbar sticky top-0 z-20 bg-navy text-on-navy">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-2.5">
            <button type="button" className="flex items-center gap-2" aria-label={t(lang, "home")} onClick={() => api.go(nav[0]!.id)}>
              <Logo />
              <span className="grid leading-none text-left">
                <small className="brand-kicker">Lekwa</small>
                <span className="font-display text-xl font-extrabold">WorkLink</span>
              </span>
            </button>
            <div className="flex items-center gap-2">
              <span className="hidden text-xs font-bold tracking-widest text-teal-hi uppercase sm:inline">{t(lang, "demo")}</span>
              <label className="sr-only" htmlFor="role">{t(lang, "viewAs")}</label>
              <select
                id="role"
                aria-label={t(lang, "viewAs")}
                className="max-w-36 rounded-xl border border-white/30 bg-navy-2 px-2 py-2 text-sm text-on-navy"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value as Role);
                  setSheet(null);
                  window.scrollTo({ top: 0 });
                }}
              >
                <option value="seeker">{t(lang, "roleSeeker")}</option>
                <option value="employer">{t(lang, "roleEmployer")}</option>
                <option value="worker">{t(lang, "roleWorker")}</option>
                <option value="admin">{t(lang, "roleAdmin")}</option>
              </select>
              <button type="button" className="relative grid size-11 place-items-center" aria-label={unread ? `${t(lang, "notifications")}, ${unread}` : t(lang, "notifications")} onClick={() => api.openNotes()}>
                <Bell className="size-5" aria-hidden="true" />
                {unread ? <b className="absolute top-1 right-1 grid h-4 min-w-4 place-items-center rounded-full bg-teal-hi px-1 text-xs text-navy">{unread}</b> : null}
              </button>
            </div>
          </div>
          <div className="hidden border-t border-white/10 md:block">
            <div className="mx-auto flex max-w-3xl gap-1 overflow-x-auto px-2" role="tablist" aria-label="Sections">
              {nav.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-current={tab === item.id ? "page" : undefined}
                  onClick={() => api.go(item.id)}
                  className={tab === item.id ? "border-b-2 border-teal-hi px-3 py-3 font-semibold text-on-navy" : "border-b-2 border-transparent px-3 py-3 font-semibold text-on-navy/70"}
                >
                  {labelFor(item)}{item.id === "reports" && openReports ? ` (${openReports})` : ""}{item.id === "badges" && openBadges ? ` (${openBadges})` : ""}
                </button>
              ))}
            </div>
          </div>
        </header>
        <div className="border-b border-line bg-card">
          <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-2">
            <div className="inline-flex min-w-0 overflow-x-auto rounded-xl border border-line" role="group" aria-label={t(lang, "lang")}>
              {([["en", "English"], ["zu", "isiZulu"], ["st", "Sesotho"], ["af", "Afrikaans"]] as const).map(([key, label]) => (
                <button key={key} type="button" aria-pressed={lang === key} className={lang === key ? "min-h-11 shrink-0 bg-teal px-2.5 text-sm font-semibold text-on-teal" : "min-h-11 shrink-0 px-2.5 text-sm font-semibold text-muted"} onClick={() => setPrefs({ lang: key })}>
                  {label}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={showSettings ? "ml-auto grid size-11 place-items-center rounded-xl border border-teal bg-teal-soft text-teal" : "ml-auto grid size-11 place-items-center rounded-xl border border-line text-muted"}
              aria-expanded={showSettings}
              aria-controls="settings-panel"
              aria-label={t(lang, "settings")}
              onClick={() => setShowSettings((v) => !v)}
            >
              <Settings2 className="size-5" aria-hidden="true" />
            </button>
          </div>
          {showSettings ? (
            <div id="settings-panel" className="mx-auto flex max-w-3xl flex-wrap items-center gap-3 px-4 pb-3">
              <div className="inline-flex overflow-hidden rounded-xl border border-line" role="group" aria-label={t(lang, "theme")}>
                {(["system", "light", "dark"] as ThemeChoice[]).map((choice) => (
                  <button key={choice} type="button" aria-pressed={data.prefs.theme === choice} aria-label={t(lang, choice === "system" ? "system" : choice)} className={data.prefs.theme === choice ? "grid size-11 place-items-center bg-teal text-on-teal" : "grid size-11 place-items-center text-muted"} onClick={() => setPrefs({ theme: choice })}>
                    {choice === "system" ? <Monitor className="size-4" /> : choice === "light" ? <Sun className="size-4" /> : <Moon className="size-4" />}
                  </button>
                ))}
              </div>
              <label className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
                <input
                  type="checkbox"
                  className="size-5 accent-teal"
                  checked={data.prefs.dataSaver}
                  onChange={(e) => {
                    setPrefs({ dataSaver: e.target.checked });
                    toast(t(lang, e.target.checked ? "saverOn" : "saverOff"));
                  }}
                />
                {t(lang, "saver")}
              </label>
            </div>
          ) : null}
          {lang !== "en" ? <p className="mx-auto max-w-3xl px-4 pb-2 text-xs text-muted">{t(lang, "draft")}</p> : null}
        </div>
        <main id="main" className="app-pad">
          <RoleBody role={role} tab={tab} />
          <footer>
            <div className="mx-auto grid max-w-3xl gap-2 px-4 py-8 text-sm text-muted">
              <p>{t(lang, "footer1")}</p>
              <p>{t(lang, "footer2")}</p>
              <p>
                <Button
                  variant="link"
                  onClick={() => {
                    if (!armed) {
                      setArmed(true);
                      window.setTimeout(() => setArmed(false), 4000);
                      return;
                    }
                    reset();
                    setArmed(false);
                    setSheet(null);
                    toast(t(lang, "resetDone"));
                  }}
                >
                  {armed ? t(lang, "resetSure") : t(lang, "reset")}
                </Button>
              </p>
            </div>
          </footer>
        </main>
        <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-card md:hidden" style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }} aria-label="Sections">
          <div className="mx-auto flex max-w-3xl">
            {nav.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button key={item.id} type="button" aria-current={active ? "page" : undefined} onClick={() => api.go(item.id)} className={active ? "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold text-teal" : "flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold text-muted"}>
                  <Icon className="size-5" aria-hidden="true" />
                  <span>{labelFor(item)}{item.id === "reports" && openReports ? ` ${openReports}` : ""}{item.id === "badges" && openBadges ? ` ${openBadges}` : ""}</span>
                </button>
              );
            })}
          </div>
        </nav>
        {sheet ? <SheetHost sheet={sheet} /> : null}
      </div>
      <Toaster position="top-center" theme={dark ? "dark" : "light"} />
    </SheetCtx.Provider>
  );
}

function Loading() {
  return <p className="mx-auto max-w-3xl px-4 py-8 text-muted">Loading…</p>;
}

function RoleBody({ role, tab }: { role: Role; tab: TabId }) {
  if (role === "employer") return <Suspense fallback={<Loading />}><EmployerBody tab={tab} /></Suspense>;
  if (role === "admin") return <Suspense fallback={<Loading />}><AdminBody tab={tab} /></Suspense>;
  if (role === "worker") {
    if (!useWorklink.getState().myTrade.signedUp) return <SignupView />;
    if (tab === "listing") return <ListingView />;
    return <RequestsView />;
  }
  if (tab === "learn") return <LearnView />;
  if (tab === "apps") return <AppsView />;
  if (tab === "saved") return <SavedView />;
  if (tab === "cv") return <CvView />;
  if (tab === "profile") return <ProfileView />;
  return <JobsView />;
}
