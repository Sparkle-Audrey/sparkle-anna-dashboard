"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { RegisterSW } from "./RegisterSW";
import { formatWhen, freshnessFor, waitingLabel } from "@/lib/freshness";
import { formatGoalValue } from "@/lib/goals";
import { t } from "@/lib/i18n";
import type {
  Channel,
  DashboardSnapshot,
  Freshness,
  GoalMetric,
  Lang,
  LeadSourceFilter,
  ScheduleJob,
} from "@/lib/types";

type Tab = "home" | "leads" | "schedule" | "follow" | "checklist";

const FILTERS: LeadSourceFilter[] = ["All", "Quo", "Gmail", "Website / Rebolt", "Meta Ads", "Google LSA", "Other"];

function sourceFor(snapshot: DashboardSnapshot, id: string) {
  return snapshot.sources.find((source) => source.id === id);
}

function badgeClass(value: Freshness) {
  return `badge ${value}`;
}

function channelLabel(channel: Channel, lang: Lang) {
  const text = t(lang);
  if (channel === "PHONE ONLY — DO NOT TEXT") return text.phoneOnly;
  if (channel === "Email") return text.email;
  return text.text;
}

export function Dashboard() {
  const [lang, setLang] = useState<Lang>("en");
  const [tab, setTab] = useState<Tab>("home");
  const [filter, setFilter] = useState<LeadSourceFilter>("All");
  const [snapshot, setSnapshot] = useState<DashboardSnapshot | null>(null);
  const [error, setError] = useState(false);
  const [ready, setReady] = useState(false);
  const [locked, setLocked] = useState(true);
  const [passcode, setPasscode] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const checklistQueue = useRef(Promise.resolve());
  const text = t(lang);

  async function load() {
    setError(false);
    try {
      const response = await fetch("/api/snapshot", { cache: "no-store" });
      if (response.status === 401) {
        setSnapshot(null);
        setLocked(true);
        return;
      }
      if (!response.ok) throw new Error("load failed");
      setSnapshot(await response.json());
      setLocked(false);
    } catch {
      setError(true);
    } finally {
      setReady(true);
    }
  }

  async function login(event: FormEvent) {
    event.preventDefault();
    setLoginBusy(true);
    setLoginError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      if (response.status === 429) {
        setLoginError(text.passcodeLimited);
        return;
      }
      if (response.status === 503) {
        setLoginError(text.passcodeUnset);
        return;
      }
      if (!response.ok) {
        setLoginError(text.passcodeError);
        return;
      }
      setPasscode("");
      setLocked(false);
      await load();
    } catch {
      setLoginError(text.passcodeError);
    } finally {
      setLoginBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    setSnapshot(null);
    setLocked(true);
  }

  useEffect(() => {
    const saved = window.localStorage.getItem("sparkle-lang");
    if (saved === "es" || saved === "en") setLang(saved);
    load();
  }, []);

  useEffect(() => {
    window.localStorage.setItem("sparkle-lang", lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const leads = useMemo(() => {
    if (!snapshot) return [];
    return snapshot.leads.filter((lead) => filter === "All" || lead.source === filter);
  }, [snapshot, filter]);

  async function copyDraft(id: string, body: string) {
    await navigator.clipboard.writeText(body);
    setCopied(id);
    window.setTimeout(() => setCopied(null), 1500);
  }

  function enqueueChecklist(task: () => Promise<void>) {
    const next = checklistQueue.current.then(task, task);
    checklistQueue.current = next.then(
      () => undefined,
      () => undefined,
    );
    return next;
  }

  async function toggle(id: string) {
    await enqueueChecklist(async () => {
      const response = await fetch(`/api/checklist/${encodeURIComponent(id)}/toggle`, { method: "POST" });
      if (!response.ok) return;
      const item = await response.json();
      setSnapshot((current) =>
        current
          ? {
              ...current,
              checklist: current.checklist.map((entry) => (entry.id === item.id ? { ...entry, done: item.done } : entry)),
            }
          : current,
      );
    });
  }

  async function resetDay() {
    await enqueueChecklist(async () => {
      const response = await fetch("/api/checklist/reset", { method: "POST" });
      if (!response.ok) return;
      setSnapshot(await response.json());
    });
  }

  if (!ready) {
    return (
      <main className="app">
        <section className="card"><p>{text.loading}</p></section>
      </main>
    );
  }

  if (locked) {
    return (
      <main className="login-app">
        <section className="card login-card">
          <div className="header-row">
            <div className="brand">
              <img src="/icon.svg" alt="" />
              <div>
                <h1>{text.appName}</h1>
                <p>{text.appSub}</p>
              </div>
            </div>
            <div className="lang" role="group" aria-label={text.language}>
              <button type="button" className={lang === "en" ? "active" : ""} onClick={() => setLang("en")}>EN</button>
              <button type="button" className={lang === "es" ? "active" : ""} onClick={() => setLang("es")}>ES</button>
            </div>
          </div>
          <h2>{text.passcodeTitle}</h2>
          <p className="muted">{text.passcodeHelp}</p>
          <form onSubmit={login}>
            <label className="passcode-label" htmlFor="dashboard-passcode">{text.passcodeLabel}</label>
            <input
              id="dashboard-passcode"
              className="passcode-input"
              type="password"
              autoComplete="current-password"
              value={passcode}
              onChange={(event) => setPasscode(event.target.value)}
            />
            {loginError ? <p className="login-error">{loginError}</p> : null}
            <button className="retry-btn login-btn" type="submit" disabled={loginBusy || !passcode}>
              {text.passcodeSubmit}
            </button>
          </form>
        </section>
      </main>
    );
  }

  if (error) {
    return (
      <main className="app">
        <section className="card">
          <p>{text.error}</p>
          <button className="retry-btn" onClick={load}>{text.retry}</button>
        </section>
      </main>
    );
  }

  if (!snapshot) {
    return (
      <main className="app">
        <section className="card"><p>{text.loading}</p></section>
      </main>
    );
  }

  return (
    <div className="app">
      <RegisterSW />
      <header className="header">
        <div className="header-row">
          <div className="brand">
            <img src="/icon.svg" alt="" />
            <div>
              <h1>{text.appName}</h1>
              <p>{text.appSub}</p>
            </div>
          </div>
          <div className="header-actions">
            <div className="lang" role="group" aria-label={text.language}>
              <button className={lang === "en" ? "active" : ""} onClick={() => setLang("en")}>EN</button>
              <button className={lang === "es" ? "active" : ""} onClick={() => setLang("es")}>ES</button>
            </div>
            <button className="logout-btn" type="button" onClick={logout}>{text.logout}</button>
          </div>
        </div>
        <div className="updated">
          {text.lastUpdated}: {formatWhen(snapshot.updatedAt, lang)} CT
        </div>
      </header>

      <nav className="desktop-nav" aria-label="Desktop">
        <TabButtons tab={tab} setTab={setTab} text={text} />
      </nav>

      <div className="banner">{snapshot.isSample ? text.sampleBanner : text.liveBanner}</div>

      <section className="card">
        <div className="fresh-row">
          {snapshot.isSample ? <span className={badgeClass("SAMPLE")}>{text.sample}</span> : null}
          {snapshot.sources.map((source) => {
            const freshness = freshnessFor(source);
            return (
              <span key={source.id} className={badgeClass(freshness)}>
                {(lang === "es" ? source.labelEs : source.label)} · {text[freshness.toLowerCase() as "live" | "fresh" | "stale" | "failed"]}
              </span>
            );
          })}
        </div>
      </section>

      {tab === "home" ? <HomeTab snapshot={snapshot} lang={lang} copied={copied} onCopy={copyDraft} /> : null}
      {tab === "leads" ? (
        <LeadsTab snapshot={snapshot} lang={lang} filter={filter} setFilter={setFilter} leads={leads} />
      ) : null}
      {tab === "schedule" ? <ScheduleTab snapshot={snapshot} lang={lang} /> : null}
      {tab === "follow" ? <FollowTab snapshot={snapshot} lang={lang} /> : null}
      {tab === "checklist" ? <ChecklistTab snapshot={snapshot} lang={lang} onToggle={toggle} onReset={resetDay} /> : null}

      <nav className="nav" aria-label="Mobile">
        <TabButtons tab={tab} setTab={setTab} text={text} />
      </nav>
    </div>
  );
}

function TabButtons({
  tab,
  setTab,
  text,
}: {
  tab: Tab;
  setTab: (tab: Tab) => void;
  text: ReturnType<typeof t>;
}) {
  function choose(next: Tab) {
    setTab(next);
    window.scrollTo(0, 0);
  }
  const items: Array<[Tab, string]> = [
    ["home", text.home],
    ["leads", text.leads],
    ["schedule", text.schedule],
    ["follow", text.follow],
    ["checklist", text.checklist],
  ];
  return (
    <>
      {items.map(([id, label]) => (
        <button key={id} className={tab === id ? "active" : ""} onClick={() => choose(id)}>
          {label}
        </button>
      ))}
    </>
  );
}

function HomeTab({
  snapshot,
  lang,
  copied,
  onCopy,
}: {
  snapshot: DashboardSnapshot;
  lang: Lang;
  copied: string | null;
  onCopy: (id: string, body: string) => void;
}) {
  const text = t(lang);
  const sofia = sourceFor(snapshot, "sofia");
  return (
    <>
      <section className="goal-strip">
        <div className="section-head">
          <strong>{text.goalsStrip}</strong>
        </div>
        <div className="goal-strip-row">
          {snapshot.goals.map((goal) => (
            <div className="goal-pill" key={goal.id}>
              <span>{lang === "es" ? goal.labelEs : goal.label}</span>
              <strong className={goal.current == null ? "missing" : ""}>
                {goal.current == null ? text.missing : formatGoalValue(goal.current, goal.unit, lang)}
              </strong>
              <small>
                {text.target}: {formatGoalValue(goal.target, goal.unit, lang)}
              </small>
            </div>
          ))}
        </div>
      </section>

      <div className="two-col">
        <section className="card">
          <div className="section-head">
            <h2>{text.sofiaBrief}</h2>
            {sofia ? <span className={badgeClass(freshnessFor(sofia))}>{text[freshnessFor(sofia).toLowerCase() as "live"]}</span> : null}
          </div>
          {snapshot.priorities
            .slice()
            .sort((a, b) => a.rank - b.rank)
            .map((item) => (
              <article className="priority" key={item.id}>
                <div className="rank">{item.rank}</div>
                <div>
                  <strong>{lang === "es" ? item.titleEs : item.title}</strong>
                  <p className="muted">{lang === "es" ? item.detailEs : item.detail}</p>
                </div>
              </article>
            ))}
        </section>

        <section className="card">
          <h2>{text.drafts}</h2>
          {snapshot.drafts.map((draft) => (
            <article className="draft" key={draft.id}>
              <div className="draft-badge">{text.draftOnly}</div>
              <div className="lead-top">
                <strong>{draft.recipient}</strong>
                <span className={`channel ${draft.channel.startsWith("PHONE") ? "phone" : ""}`}>
                  {channelLabel(draft.channel, lang)}
                </span>
              </div>
              <p>{draft.body}</p>
              {lang === "es" ? <p className="muted">{draft.backTranslationEs}</p> : null}
              <button className="copy-btn" onClick={() => onCopy(draft.id, draft.body)}>
                {copied === draft.id ? text.copied : text.copy}
              </button>
            </article>
          ))}
        </section>
      </div>

      <section className="card">
        <h2>{text.goalsCard}</h2>
        <div className="goal-grid">
          {snapshot.goals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} lang={lang} />
          ))}
        </div>
      </section>
    </>
  );
}

function GoalCard({ goal, lang }: { goal: GoalMetric; lang: Lang }) {
  const text = t(lang);
  const missing = goal.current == null;
  const pct = (() => {
    if (missing || goal.target == null || goal.target === 0 || goal.current == null) return 0;
    if (goal.unit === "minutes") {
      return Math.max(0, Math.min(100, Math.round((goal.target / Math.max(goal.current, 1)) * 100)));
    }
    return Math.max(0, Math.min(100, Math.round((goal.current / goal.target) * 100)));
  })();
  return (
    <article className="goal">
      <strong>{lang === "es" ? goal.labelEs : goal.label}</strong>
      <div className="goal-meta">
        <span>
          {text.current}:{" "}
          <span className={missing ? "missing" : ""}>
            {missing ? text.missing : formatGoalValue(goal.current, goal.unit, lang)}
          </span>
        </span>
        <span>
          {text.target}: {formatGoalValue(goal.target, goal.unit, lang)}
        </span>
      </div>
      <div className="muted">{lang === "es" ? goal.periodEs : goal.period}</div>
      {!missing ? (
        <div className="bar" aria-hidden="true">
          <span style={{ width: `${pct}%` }} />
        </div>
      ) : null}
    </article>
  );
}

function LeadsTab({
  snapshot,
  lang,
  filter,
  setFilter,
  leads,
}: {
  snapshot: DashboardSnapshot;
  lang: Lang;
  filter: LeadSourceFilter;
  setFilter: (filter: LeadSourceFilter) => void;
  leads: DashboardSnapshot["leads"];
}) {
  const text = t(lang);
  const source = sourceFor(snapshot, "leads");
  return (
    <section className="card">
      <div className="section-head">
        <h2>{text.leadsTitle}</h2>
        {source ? <span className={badgeClass(freshnessFor(source))}>{text[freshnessFor(source).toLowerCase() as "live"]}</span> : null}
      </div>
      <p className="muted">{text.leadsHelp}</p>
      <div className="chip-row">
        {FILTERS.map((item) => (
          <button key={item} className={`chip ${filter === item ? "active" : ""}`} onClick={() => setFilter(item)}>
            {item === "All" ? text.all : item === "Other" ? text.other : item}
          </button>
        ))}
      </div>
      {leads.length === 0 ? <p>{text.empty}</p> : null}
      {leads.map((lead) => (
        <article className="lead" key={lead.id}>
          <div className="lead-top">
            <div>
              <strong>{lead.clientName}</strong>
              <div className="muted">{lead.town} · {lang === "es" ? lead.serviceTypeEs : lead.serviceType}</div>
            </div>
            <span className="source-badge" aria-label={`${text.source}: ${lead.source === "Other" ? text.other : lead.source}`}>
              {text.source}: {lead.source === "Other" ? text.other : lead.source}
            </span>
          </div>
          <div className="stack">
            <span className={`channel ${lead.preferredChannel.startsWith("PHONE") ? "phone" : ""}`}>
              {channelLabel(lead.preferredChannel, lang)}
            </span>
            <span>{text.waiting}: {waitingLabel(lead.waitingMinutes, lang)}</span>
            <span>{text.nextStep}: {lang === "es" ? lead.nextStepEs : lead.nextStep}</span>
            {lead.needsDirectNumber ? <span className="badge stale">{text.directNumber}</span> : null}
          </div>
        </article>
      ))}
    </section>
  );
}

function ScheduleTab({ snapshot, lang }: { snapshot: DashboardSnapshot; lang: Lang }) {
  const text = t(lang);
  const source = sourceFor(snapshot, "schedule");
  return (
    <section className="card">
      <div className="section-head">
        <h2>{text.scheduleTitle}</h2>
        {source ? <span className={badgeClass(freshnessFor(source))}>{text[freshnessFor(source).toLowerCase() as "live"]}</span> : null}
      </div>
      <h3>{text.today}</h3>
      {snapshot.scheduleToday.map((job) => <JobCard key={job.id} job={job} lang={lang} />)}
      <h3>{text.tomorrow}</h3>
      {snapshot.scheduleTomorrow.map((job) => <JobCard key={job.id} job={job} lang={lang} />)}
    </section>
  );
}

function JobCard({ job, lang }: { job: ScheduleJob; lang: Lang }) {
  const text = t(lang);
  const confirmation =
    job.confirmation === "confirmed" ? text.confirmed : job.confirmation === "pending" ? text.pending : text.unconfirmed;
  return (
    <article className={`job ${job.unassigned ? "unassigned" : ""}`}>
      <div className="job-top">
        <strong>{job.timeWindow}</strong>
        {job.unassigned ? <span className="badge failed">{text.unassigned}</span> : <span className="badge fresh">{confirmation}</span>}
      </div>
      <div>{job.clientName}</div>
      <div className="muted">
        {lang === "es" ? job.serviceTypeEs : job.serviceType} · {job.kind === "commercial" ? text.commercial : text.residential}
      </div>
      <div>{text.specialist}: {job.specialist ?? text.unassigned}</div>
    </article>
  );
}

function FollowTab({ snapshot, lang }: { snapshot: DashboardSnapshot; lang: Lang }) {
  const text = t(lang);
  const source = sourceFor(snapshot, "followups");
  return (
    <section className="card">
      <div className="section-head">
        <h2>{text.followTitle}</h2>
        {source ? <span className={badgeClass(freshnessFor(source))}>{text[freshnessFor(source).toLowerCase() as "live"]}</span> : null}
      </div>
      {snapshot.followUps.map((item) => (
        <article className="follow" key={item.id}>
          <strong>{lang === "es" ? item.titleEs : item.title}</strong>
          <p className="muted">{lang === "es" ? item.detailEs : item.detail}</p>
          <p>{text.nextStep}: {lang === "es" ? item.nextStepEs : item.nextStep}</p>
        </article>
      ))}
    </section>
  );
}

function ChecklistTab({
  snapshot,
  lang,
  onToggle,
  onReset,
}: {
  snapshot: DashboardSnapshot;
  lang: Lang;
  onToggle: (id: string) => void;
  onReset: () => void;
}) {
  const text = t(lang);
  const groups: Array<["morning" | "midday" | "endOfDay", string]> = [
    ["morning", text.morning],
    ["midday", text.midday],
    ["endOfDay", text.endOfDay],
  ];
  return (
    <section className="card">
      <h2>{text.checklistTitle}</h2>
      {groups.map(([group, label]) => (
        <div key={group}>
          <h3>{label}</h3>
          {snapshot.checklist.filter((item) => item.group === group).map((item) => (
            <label className={`check ${item.done ? "done" : ""}`} key={item.id}>
              <input type="checkbox" checked={item.done} onChange={() => onToggle(item.id)} />
              <span>{lang === "es" ? item.labelEs : item.label}</span>
            </label>
          ))}
        </div>
      ))}
      <button className="reset-btn" onClick={onReset}>{text.resetDay}</button>
    </section>
  );
}
