"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, ExternalLink, Inbox, RefreshCw } from "lucide-react";
import { apiFetch } from "@/lib/api";

type Citation = { url: string; quote: string };
type Status = "review" | "approved" | "dismissed";
type Prospect = {
  id: string; company: string; project: string; service: string; mode: "demo" | "live";
  subject: string; body: string; version: number; status: Status; deal_id: string | null;
  evidence: { request: Citation; company: Citation | null };
};
type Page = { items: Prospect[]; more: boolean };
const tabs: [Status, string][] = [["review", "To review"], ["approved", "Approved"], ["dismissed", "Dismissed"]];
const secondary = "inline-flex items-center justify-center gap-2 text-sm font-medium rounded-lg px-3 py-2 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50";
const primary = "inline-flex items-center justify-center gap-2 text-sm font-semibold rounded-lg px-4 py-2 text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50";

function Evidence({ label, source, demo }: { label: string; source: Citation | null; demo: boolean }) {
  return <div className="space-y-2">
    <h3 className="text-xs font-semibold tracking-wider uppercase text-slate-500 dark:text-slate-400">{label}</h3>
    {source ? <>
      <p className="text-sm leading-6 break-words">“{source.quote}”</p>
      {!demo && <a className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 underline underline-offset-4"
        href={source.url} target="_blank" rel="noopener noreferrer">{new URL(source.url).hostname} <ExternalLink size={12}/></a>}
    </> : <p className="text-sm text-amber-700 dark:text-amber-400">No second source found. Check the company before using this draft.</p>}
  </div>;
}

export default function Prospects() {
  const [status, setStatus] = useState<Status>("review");
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState<Page>({ items: [], more: false });
  const [active, setActive] = useState<Prospect | null>(null);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");
  const [refresh, setRefresh] = useState(0);
  const load = useCallback(() => setRefresh(x => x + 1), []);

  useEffect(() => {
    let cancelled = false;
    setWorking(true);
    apiFetch<Page>(`/api/prospects?status=${status}&offset=${offset}`)
      .then(data => {
        if (cancelled) return;
        if (!data.items.length && offset) { setOffset(Math.max(0, offset - 25)); return; }
        setPage(data);
        setActive(data.items[0] ?? null);
      })
      .catch(() => { if (!cancelled) { setActive(null); setPage({items: [], more: false}); setMessage("Could not load prospects. Check the API and refresh."); } })
      .finally(() => { if (!cancelled) setWorking(false); });
    return () => { cancelled = true; };
  }, [status, offset, refresh]);

  const original = page.items.find(item => item.id === active?.id);
  const dirty = original?.subject !== active?.subject || original?.body !== active?.body;
  const canLeave = () => !dirty || confirm("Discard unsaved draft changes?");

  async function demo() {
    if (!canLeave()) return;
    setWorking(true);
    try {
      const result = await apiFetch<{ added: number }>("/api/prospects/demo", { method: "POST" });
      setMessage(result.added ? "Fictional requests loaded. No external calls were made." : "Samples already loaded. Check approved and dismissed prospects too.");
      setStatus("review"); setOffset(0); load();
    } catch { setMessage("Could not load samples. Check the API."); }
    finally { setWorking(false); }
  }

  async function review(action: "save" | "approve" | "dismiss" | "restore") {
    if (!active) return;
    setWorking(true);
    try {
      const { subject, body, version } = active;
      const saved = await apiFetch<Prospect>(`/api/prospects/${active.id}/review`, {
        method: "POST", body: JSON.stringify({ action, subject, body, version }),
      });
      if (action === "save") {
        setPage(prev => ({ ...prev, items: prev.items.map(item => item.id === saved.id ? saved : item) }));
        setActive(saved); setMessage("Draft saved.");
      } else {
        setMessage(action === "approve" ? "Deal created. Open Approved to copy the draft or view the deal. Nothing was sent."
          : action === "dismiss" ? "Moved to Dismissed." : "Restored to the review queue.");
        load();
      }
    } catch { setMessage("Could not save. Keep a copy of your draft and refresh to check for changes."); }
    finally { setWorking(false); }
  }

  const invalid = working || !active?.subject.trim() || !active?.body.trim();
  return <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 text-slate-900 dark:text-slate-100">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div><h1 className="text-3xl font-semibold tracking-tight">Prospects</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Verify the buyer and the request before creating a deal.</p></div>
      <div className="flex gap-2">
        <button className={secondary} disabled={working} onClick={demo}>Load sample leads</button>
        <button className={secondary} disabled={working} aria-label="Refresh prospects" onClick={() => { if (canLeave()) { setMessage(""); load(); } }}><RefreshCw size={15}/></button>
      </div>
    </div>
    <div className="mt-6 flex gap-6 border-b border-slate-200 dark:border-slate-800">
      {tabs.map(([id, label]) => <button key={id} aria-pressed={status === id} disabled={working}
        onClick={() => { if (status !== id && canLeave()) { setMessage(""); setOffset(0); setStatus(id); } }}
        className={`pb-3 text-sm font-medium border-b-2 ${status === id ? "border-emerald-600 text-emerald-700 dark:text-emerald-400" : "border-transparent text-slate-500"}`}>{label}</button>)}
    </div>
    <p role="status" className="py-3 text-sm">{working ? "Updating…" : message}</p>
    {active ? <div className="grid items-start gap-6 md:grid-cols-[17rem_1fr]">
      <aside className="grid gap-2">
        {page.items.map(row => <button key={row.id} disabled={working} aria-pressed={active.id === row.id}
          onClick={() => { if (active.id !== row.id && canLeave()) { setActive(row); setMessage(""); } }}
          className={`rounded-xl border p-4 text-left min-w-0 ${row.id === active.id ? "border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50" : "border-slate-200 dark:border-slate-800"}`}>
          <span className="block font-semibold truncate">{row.company}</span>
          <span className="mt-1 block text-sm truncate text-slate-500 dark:text-slate-400">{row.project}</span>
          <span className="mt-3 block text-xs text-emerald-700 dark:text-emerald-400">{row.mode === "demo" ? "Sample · " : ""}{row.service}</span>
        </button>)}
        <div className="flex justify-between">
          {offset > 0 && <button disabled={working} className={secondary} onClick={() => canLeave() && setOffset(offset - 25)}>Previous</button>}
          {page.more && <button disabled={working} className={secondary} onClick={() => canLeave() && setOffset(offset + 25)}>Next</button>}
        </div>
      </aside>
      <article className="min-w-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7">
        <h2 className="text-xl font-semibold break-words">{active.company}</h2>
        <p className="text-sm mt-1 text-slate-500">{active.project}</p>
        <div className="my-5 grid gap-5 border-y border-slate-200 dark:border-slate-800 py-5 lg:grid-cols-2">
          <Evidence label="Buying signal" source={active.evidence.request} demo={active.mode === "demo"}/>
          <Evidence label="Company research" source={active.evidence.company} demo={active.mode === "demo"}/>
        </div>
        <h3 className="mb-3 font-semibold">Outreach draft</h3>
        <input aria-label="Subject" maxLength={250} readOnly={status !== "review" || working}
          className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-3 py-2 font-medium text-sm"
          value={active.subject} onChange={e => setActive({...active, subject: e.target.value})}/>
        <textarea aria-label="Message" maxLength={4000} rows={10} readOnly={status !== "review" || working}
          className="mt-3 w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent p-3 text-sm leading-6"
          value={active.body} onChange={e => setActive({...active, body: e.target.value})}/>
        <p className="my-3 text-xs text-slate-500 dark:text-slate-400">Approval creates a deal for qualification. No email is sent.</p>
        <div className="flex flex-wrap justify-end gap-2">
          {status === "review" && <>
            <button className={secondary + " mr-auto"} disabled={invalid} onClick={() => review("dismiss")}>Dismiss</button>
            <button className={secondary} disabled={invalid || !dirty} onClick={() => review("save")}>Save draft</button>
            <button className={primary} disabled={invalid} onClick={() => review("approve")}><Check size={16}/>Approve &amp; create deal</button>
          </>}
          {status === "dismissed" && <button className={secondary} disabled={working} onClick={() => review("restore")}>Restore</button>}
          {status === "approved" && <>
            <button className={secondary} onClick={async () => {
              try { await navigator.clipboard.writeText(active.subject + "\n\n" + active.body); setMessage("Draft copied."); }
              catch { setMessage("Select the text and copy it manually."); }
            }}><Copy size={14}/>Copy draft</button>
            <Link className={primary} href={`/deals/${active.deal_id}`}>Open deal <ArrowRight size={16}/></Link>
          </>}
        </div>
      </article>
    </div> : !working && <div className="rounded-xl border border-dashed border-slate-300 py-16 text-center">
      <Inbox className="mx-auto mb-3 text-emerald-600"/><h2 className="font-semibold">No prospects here yet</h2>
      <p className="mt-2 text-sm text-slate-500">{status === "review" ? "Run the discovery worker or load sample leads to try the workflow." : "Reviewed prospects will appear here."}</p>
    </div>}
  </main>;
}
