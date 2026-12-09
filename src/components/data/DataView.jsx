import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  Database,
  HardDrive,
  Image as ImageIcon,
  Loader2,
  RefreshCcw,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { del, get, post } from "../../lib/api";
import { TZ, formatBytes, formatDate } from "../../lib/format";

function StorageCard({ icon, label, value, sub, tone = "indigo" }) {
  const Icon = icon;

  const tones = {
    indigo: "bg-indigo-50 text-indigo-600",
    sky: "bg-sky-50 text-sky-600",
    emerald: "bg-emerald-50 text-emerald-600",
    slate: "bg-slate-100 text-slate-500",
  };

  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
          {label}
        </p>

        <span
          className={`w-8 h-8 rounded-xl flex items-center justify-center ${tones[tone]}`}
        >
          <Icon size={16} />
        </span>
      </div>

      <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>

      <p className="text-[11px] text-slate-400 mt-1">{sub}</p>
    </div>
  );
}

export default function DataView() {
  const [storage, setStorage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [shotDays, setShotDays] = useState(7);
  const [archiveDays, setArchiveDays] = useState(30);
  const [archiveScreenshots, setArchiveScreenshots] = useState(true);

  const load = async () => {
    setLoading(true);

    try {
      const result = await get("/api/storage");
      setStorage(result);
      setError(null);
    } catch (err) {
      setError(err.message || "Failed to load storage stats");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const run = async (label, action) => {
    setBusy(label);
    setMessage(null);
    setError(null);

    try {
      const result = await action();

      setMessage(result || "Done");
      await load();
    } catch (err) {
      setError(err.message || "Action failed");
    } finally {
      setBusy(null);
    }
  };

  const purgeScreenshots = () => {
    const confirmed = window.confirm(
      `Delete screenshots older than ${shotDays} days?\n\nYour activity events, durations, and reports stay intact.`
    );

    if (!confirmed) return;

    run("screenshots", async () => {
      const result = await post(
        "/api/maintenance/purge-screenshots",
        { olderThanDays: Number(shotDays) }
      );

      return `Deleted ${result.deletedScreenshots} screenshots. Activity history kept.`;
    });
  };

  const archiveOlderThan = () => {
    const confirmed = window.confirm(
      `Summarize and delete raw events older than ${archiveDays} days?` +
        (archiveScreenshots ? "\n\nScreenshots will also be deleted." : "") +
        "\n\nReports for those days are kept in daily summaries."
    );

    if (!confirmed) return;

    run("archive", async () => {
      const result = await post("/api/maintenance/archive", {
        tz: TZ,
        olderThanDays: Number(archiveDays),
        deleteEvents: true,
        deleteScreenshots: archiveScreenshots,
      });

      return `Archived ${result.summarizedDays} days, deleted ${result.deletedEvents} events and ${result.deletedScreenshots} screenshots.`;
    });
  };

  const clearRaw = () => {
    const confirmed = window.confirm(
      "Delete ALL raw events and screenshots?\n\nDays that are not summarized yet will be summarized first, so reports keep working. Daily summaries are kept."
    );

    if (!confirmed) return;

    run("clearRaw", async () => {
      const result = await del("/api/data", {
        tz: TZ,
        keepSummaries: true,
      });

      return `Archived ${result.summarizedDays} days, deleted ${result.deletedEvents} events and ${result.deletedScreenshots} screenshots (${formatBytes(
        result.freedScreenshotBytes
      )}). Summaries kept.`;
    });
  };

  const clearSummaries = () => {
    const confirmed = window.confirm(
      "Delete ALL daily summaries?\n\nThis erases your weekly/monthly report history permanently."
    );

    if (!confirmed) return;

    run("clearSummaries", async () => {
      const result = await del("/api/summaries");

      return `Deleted ${result.deletedSummaries} daily summaries.`;
    });
  };

  const clearEverything = () => {
    const confirmed = window.confirm(
      "Delete EVERYTHING (raw events, screenshots, and daily summaries)?\n\nThis cannot be undone."
    );

    if (!confirmed) return;

    run("clearAll", async () => {
      const result = await del("/api/data", {
        tz: TZ,
        keepSummaries: false,
      });

      return `Deleted ${result.deletedEvents} events, ${result.deletedScreenshots} screenshots, and ${result.deletedSummaries} summaries.`;
    });
  };

  const logs = storage?.logs;
  const screenshots = storage?.screenshots;
  const summaries = storage?.summaries;

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-700">
              Dataset & storage
            </h2>
            <p className="text-[11px] text-slate-400 mt-1 max-w-xl">
              Screenshots take the most space. Raw events are small, and
              daily summaries are tiny (~1–2 KB per day) — they keep your
              weekly and monthly reports alive even after you clear
              everything else.
            </p>
          </div>

          <button
            onClick={load}
            disabled={loading}
            className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:border-indigo-300 transition disabled:opacity-50"
          >
            <RefreshCcw
              size={14}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </div>
      )}

      {storage && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StorageCard
              icon={Database}
              label="Raw events"
              value={(logs?.count || 0).toLocaleString()}
              sub={`${formatBytes(logs?.bytes)} · ${
                logs?.screenshotsLinked || 0
              } with screenshots`}
              tone="indigo"
            />

            <StorageCard
              icon={ImageIcon}
              label="Screenshots"
              value={(screenshots?.count || 0).toLocaleString()}
              sub={formatBytes(screenshots?.bytes)}
              tone="sky"
            />

            <StorageCard
              icon={CalendarDays}
              label="Daily summaries"
              value={(summaries?.count || 0).toLocaleString()}
              sub={formatBytes(summaries?.bytes)}
              tone="emerald"
            />

            <StorageCard
              icon={HardDrive}
              label="Range"
              value={
                logs?.oldest ? formatDate(logs.oldest) : "No data"
              }
              sub={
                logs?.newest
                  ? `to ${formatDate(logs.newest)}`
                  : "waiting for events"
              }
              tone="slate"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <ImageIcon size={15} className="text-sky-500" />
                <h3 className="text-sm font-bold text-slate-700">
                  Clear screenshots only
                </h3>
              </div>

              <p className="text-[11px] text-slate-400 mt-1">
                Best default. Removes images, keeps every activity event
                and duration so reports stay exact. Leave empty days and
                the monitor keeps running normally.
              </p>

              <div className="flex flex-wrap items-center gap-2 mt-4">
                <span className="text-[11px] text-slate-500">
                  Older than
                </span>
                <input
                  type="number"
                  min="0"
                  value={shotDays}
                  onChange={(event) =>
                    setShotDays(event.target.value)
                  }
                  className="w-20 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-indigo-400"
                />
                <span className="text-[11px] text-slate-500">days</span>

                <button
                  onClick={purgeScreenshots}
                  disabled={busy !== null}
                  className="ml-auto flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white hover:bg-sky-700 disabled:opacity-50 transition"
                >
                  {busy === "screenshots" ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Trash2 size={13} />
                  )}
                  Purge
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <ShieldCheck size={15} className="text-indigo-500" />
                <h3 className="text-sm font-bold text-slate-700">
                  Archive & clear old raw events
                </h3>
              </div>

              <p className="text-[11px] text-slate-400 mt-1">
                Rolls each day into a tiny summary, then removes the raw
                rows. Summaries are sealed and never change after this.
              </p>

              <div className="flex flex-wrap items-center gap-2 mt-4">
                <span className="text-[11px] text-slate-500">
                  Older than
                </span>
                <input
                  type="number"
                  min="0"
                  value={archiveDays}
                  onChange={(event) =>
                    setArchiveDays(event.target.value)
                  }
                  className="w-20 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs outline-none focus:border-indigo-400"
                />
                <span className="text-[11px] text-slate-500">days</span>

                <label className="flex items-center gap-1.5 text-[11px] text-slate-500 ml-2">
                  <input
                    type="checkbox"
                    checked={archiveScreenshots}
                    onChange={(event) =>
                      setArchiveScreenshots(event.target.checked)
                    }
                    className="w-3.5 h-3.5 rounded border-slate-300 text-indigo-600"
                  />
                  screenshots too
                </label>

                <button
                  onClick={archiveOlderThan}
                  disabled={busy !== null}
                  className="ml-auto flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 transition"
                >
                  {busy === "archive" ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <ArchiveIcon />
                  )}
                  Archive
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div className="flex items-center gap-2">
              <AlertTriangle size={15} className="text-amber-500" />
              <h3 className="text-sm font-bold text-slate-700">
                Clear the whole dataset
              </h3>
            </div>

            <p className="text-[11px] text-slate-400 mt-1">
              Use this when you want a fresh start. The first option keeps
              your report history forever in daily summaries.
            </p>

            <div className="flex flex-wrap items-center gap-2 mt-4">
              <button
                onClick={clearRaw}
                disabled={busy !== null}
                className="flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-900 disabled:opacity-50 transition"
              >
                {busy === "clearRaw" ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Trash2 size={13} />
                )}
                Clear raw data, keep summaries
              </button>

              <button
                onClick={clearSummaries}
                disabled={busy !== null}
                className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-100 disabled:opacity-50 transition"
              >
                {busy === "clearSummaries" ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <CalendarDays size={13} />
                )}
                Delete summaries
              </button>

              <button
                onClick={clearEverything}
                disabled={busy !== null}
                className="ml-auto flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50 transition"
              >
                {busy === "clearAll" ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Trash2 size={13} />
                )}
                Delete everything
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function ArchiveIcon() {
  return <Database size={13} />;
}
