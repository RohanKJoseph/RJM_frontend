import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowUp,
  Camera,
  Clock,
  Image as ImageIcon,
  ImageOff,
  Maximize2,
  Monitor,
  RefreshCcw,
  Trash2,
  X,
} from "lucide-react";
import { del, get, screenshotUrl } from "../../lib/api";
import {
  formatDate,
  formatDuration,
  formatTime,
} from "../../lib/format";
import { categoryMeta } from "../../lib/categories";

const PAGE_SIZE = 50;

const FeedView = () => {
  const [logs, setLogs] = useState([]);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [selectedLogs, setSelectedLogs] = useState([]);
  const [selectedScreenshot, setSelectedScreenshot] = useState(null);
  const [error, setError] = useState(null);
  const [categoryLabels, setCategoryLabels] = useState({});
  const [systemStatus, setSystemStatus] = useState(null);
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const updateScrollTopVisibility = () => {
      setShowScrollTop(window.scrollY > 300);
    };

    updateScrollTopVisibility();
    window.addEventListener("scroll", updateScrollTopVisibility, { passive: true });

    return () => {
      window.removeEventListener("scroll", updateScrollTopVisibility);
    };
  }, []);

  useEffect(() => {
    let alive = true;

    get("/api/categories")
      .then((result) => {
        if (!alive) return;

        const map = {};

        for (const category of result.categories || []) {
          map[category.key] = {
            label: category.label,
            color: category.color,
          };
        }

        setCategoryLabels(map);
      })
      .catch(() => {
        // Labels are cosmetic; the default palette still works.
      });

    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    const refreshStatus = async () => {
      try {
        const result = await get("/api/system-status");
        if (alive) setSystemStatus(result);
      } catch {
        if (alive) setSystemStatus({ online: false, state: "unavailable" });
      }
    };
    refreshStatus();
    const timer = window.setInterval(refreshStatus, 15000);
    return () => { alive = false; window.clearInterval(timer); };
  }, []);

  const loadPage = async ({ reset }) => {
    if (reset) {
      setIsRefreshing(true);
    } else {
      setIsLoadingMore(true);
    }

    try {
      const params = new URLSearchParams({ limit: PAGE_SIZE });

      if (!reset && nextCursor) {
        params.set("before", nextCursor.before);
        params.set("beforeId", nextCursor.beforeId);
      }

      const result = await get(`/api/logs?${params.toString()}`);
      const page = Array.isArray(result) ? result : result?.data;

      if (!Array.isArray(page)) {
        throw new Error("Activity API returned an invalid response");
      }

      setLogs((current) => reset ? page : [...current, ...page]);
      setHasMore(Array.isArray(result) ? false : Boolean(result.hasMore));
      setNextCursor(Array.isArray(result) ? null : result.next || null);
      setError(null);

      if (reset) {
        setSelectedLogs([]);
      }
    } catch (err) {
      console.error("Fetch failed:", err);
      setError(err.message || "Failed to load activity");
    } finally {
      setIsRefreshing(false);
      setIsLoadingMore(false);
    }
  };

  useEffect(() => {
    loadPage({ reset: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const removeLogsLocally = (ids) => {
    const idSet = new Set(ids.map(String));

    setLogs((current) =>
      current.filter((log) => !idSet.has(String(log._id)))
    );

    setSelectedLogs((current) =>
      current.filter((id) => !idSet.has(String(id)))
    );

    if (
      selectedScreenshot &&
      idSet.has(String(selectedScreenshot.logId))
    ) {
      setSelectedScreenshot(null);
    }
  };

  const deleteLog = async (logId) => {
    if (!logId) return;

    const confirmed = window.confirm(
      "Delete this activity and its screenshot?\n\nThis cannot be undone."
    );

    if (!confirmed) return;

    try {
      await del(`/api/logs/${logId}`);
      removeLogsLocally([logId]);
    } catch (err) {
      console.error("Delete failed:", err);
      setError(err.message || "Delete failed");
    }
  };

  const removeScreenshot = async (logId) => {
    if (!logId) return;
    const confirmed = window.confirm(
      "Delete only this screenshot? The activity title, timestamp, duration, and reports will be preserved."
    );
    if (!confirmed) return;
    try {
      await del(`/api/logs/${logId}/screenshot`);
      setLogs((current) => current.map((log) =>
        String(log._id) === String(logId)
          ? { ...log, screenshot_id: null, screenshot_removed: true }
          : log
      ));
      if (selectedScreenshot && String(selectedScreenshot.logId) === String(logId)) {
        setSelectedScreenshot(null);
      }
    } catch (err) {
      console.error("Screenshot delete failed:", err);
      setError(err.message || "Screenshot delete failed");
    }
  };

  const selectedScreenshotIds = logs
    .filter((log) =>
      selectedLogs.includes(String(log._id)) && log.screenshot_id
    )
    .map((log) => String(log._id));

  const removeSelectedScreenshots = async () => {
    if (selectedScreenshotIds.length === 0) return;

    const confirmed = window.confirm(
      `Remove ${selectedScreenshotIds.length} selected ${
        selectedScreenshotIds.length === 1 ? "image" : "images"
      }? Activity history and report data will be preserved.`
    );

    if (!confirmed) return;

    try {
      await del("/api/logs/screenshots", { ids: selectedScreenshotIds });
      const removedIds = new Set(selectedScreenshotIds);
      setLogs((current) => current.map((log) =>
        removedIds.has(String(log._id))
          ? { ...log, screenshot_id: null, screenshot_removed: true }
          : log
      ));
      setSelectedLogs((current) =>
        current.filter((id) => !removedIds.has(String(id)))
      );
      if (
        selectedScreenshot &&
        removedIds.has(String(selectedScreenshot.logId))
      ) {
        setSelectedScreenshot(null);
      }
    } catch (err) {
      console.error("Bulk screenshot delete failed:", err);
      setError(err.message || "Failed to remove selected images");
    }
  };

  const deleteSelectedLogs = async () => {
    if (selectedLogs.length === 0) return;

    const confirmed = window.confirm(
      `Delete ${selectedLogs.length} selected ${
        selectedLogs.length === 1 ? "activity" : "activities"
      } and their screenshots?\n\nThis cannot be undone.`
    );

    if (!confirmed) return;

    try {
      await del("/api/logs", { ids: selectedLogs });
      removeLogsLocally(selectedLogs);
    } catch (err) {
      console.error("Batch delete failed:", err);
      setError(err.message || "Delete failed");
    }
  };

  const toggleLogSelection = (logId) => {
    setSelectedLogs((current) =>
      current.includes(logId)
        ? current.filter((id) => id !== logId)
        : [...current, logId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedLogs.length === logs.length) {
      setSelectedLogs([]);
      return;
    }

    setSelectedLogs(logs.map((log) => String(log._id)));
  };

  const privateCount = logs.filter((log) => log.is_incognito).length;
  const screenshotCount = logs.filter(
    (log) => log.screenshot_id
  ).length;

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Loaded Events
          </p>

          <div className="flex items-end gap-2 mt-1">
            <span className="text-2xl font-bold">{logs.length}</span>
            <span className="text-xs text-green-500 mb-1 font-medium">
              Windows
            </span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Screenshots
          </p>

          <div className="flex items-end gap-2 mt-1">
            <span className="text-2xl font-bold text-indigo-600">
              {screenshotCount}
            </span>
            <Camera size={16} className="text-indigo-500 mb-1.5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Private Sessions
          </p>

          <div className="flex items-end gap-2 mt-1">
            <span className="text-2xl font-bold text-red-600">
              {privateCount}
            </span>
            <AlertCircle size={16} className="text-red-500 mb-1.5" />
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError(null)}>
            <X size={15} />
          </button>
        </div>
      )}

      {logs.length > 0 && (
        <div className="mb-4 bg-white border border-slate-200 rounded-2xl p-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-3 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={
                  logs.length > 0 &&
                  selectedLogs.length === logs.length
                }
                onChange={toggleSelectAll}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />

              <div>
                <p className="text-sm font-semibold text-slate-700">
                  Select all loaded
                </p>
                <p className="text-[11px] text-slate-400">
                  {selectedLogs.length} of {logs.length} selected
                </p>
              </div>
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                onClick={removeSelectedScreenshots}
                disabled={selectedScreenshotIds.length === 0}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all bg-slate-800 text-white hover:bg-slate-900 disabled:bg-slate-100 disabled:text-slate-300 disabled:cursor-not-allowed"
              >
                <ImageOff size={15} />
                Remove Selected Images
                {selectedScreenshotIds.length > 0 && (
                  <span className="bg-white/20 px-1.5 py-0.5 rounded-md text-xs">
                    {selectedScreenshotIds.length}
                  </span>
                )}
              </button>

              <button
                onClick={deleteSelectedLogs}
                disabled={selectedLogs.length === 0}
                className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all bg-red-600 text-white hover:bg-red-700 disabled:bg-slate-100 disabled:text-slate-300 disabled:cursor-not-allowed"
              >
                <Trash2 size={15} />
                Delete Selected
                {selectedLogs.length > 0 && (
                  <span className="bg-white/20 px-1.5 py-0.5 rounded-md text-xs">
                    {selectedLogs.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-4 px-1">
        <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest">
          Live Activity Feed
        </h2>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5" title={systemStatus?.lastHeartbeat ? `Last heartbeat: ${new Date(systemStatus.lastHeartbeat).toLocaleString()}` : "Waiting for agent heartbeat"}>
            <span className={`relative inline-flex h-2 w-2 rounded-full ${systemStatus?.online ? "bg-green-500" : "bg-slate-300"}`} />
            <span className="text-[11px] font-medium text-slate-500">
              {systemStatus?.online ? `Monitor ${systemStatus.state === "idle" ? "Idle" : "Online"}` : "Monitor Unavailable"}
            </span>
          </div>

          <button
            onClick={() => loadPage({ reset: true })}
            disabled={isRefreshing}
            title="Refresh activity"
            className="p-2 rounded-full hover:bg-slate-100 transition-all disabled:opacity-50"
          >
            <RefreshCcw
              size={18}
              className={`text-slate-500 ${
                isRefreshing ? "animate-spin" : ""
              }`}
            />
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {logs.map((log, index) => {
          const url = screenshotUrl(log.screenshot_id);
          const meta = {
            ...categoryMeta(log.category),
            ...(categoryLabels[log.category] || {}),
          };
          const estimated = log.duration_estimated;
          const duration =
            log.duration_seconds !== null &&
            log.duration_seconds !== undefined
              ? log.duration_seconds
              : null;

          return (
            <div
              key={log._id || index}
              className={`group relative bg-white border rounded-2xl overflow-hidden transition-all hover:shadow-xl hover:shadow-indigo-500/5 ${
                selectedLogs.includes(String(log._id))
                  ? "border-indigo-400 ring-2 ring-indigo-100"
                  : "border-slate-200 hover:border-indigo-300"
              }`}
            >
              <div className="absolute top-4 left-4 z-20">
                <label
                  className="flex items-center justify-center w-8 h-8 rounded-lg bg-white/90 backdrop-blur-sm shadow-sm border border-slate-200 cursor-pointer hover:border-indigo-400 transition"
                  onClick={(event) => event.stopPropagation()}
                >
                  <input
                    type="checkbox"
                    checked={selectedLogs.includes(String(log._id))}
                    onChange={() =>
                      toggleLogSelection(String(log._id))
                    }
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                </label>
              </div>

              {url ? (
                <div className="relative bg-slate-100 border-b border-slate-100">
                  <img
                    src={url}
                    alt={`Screenshot of ${log.window_title}`}
                    loading="lazy"
                    className="w-full max-h-[420px] object-contain bg-slate-100"
                  />

                  <div className="absolute top-3 right-3 flex items-center gap-2">
                    <button
                      onClick={() =>
                        setSelectedScreenshot({
                          logId: log._id,
                          url,
                          title: log.window_title,
                          timestamp: log.timestamp,
                          isIncognito: log.is_incognito,
                        })
                      }
                      className="flex items-center gap-1.5 bg-black/60 hover:bg-black/75 backdrop-blur-sm text-white px-3 py-2 rounded-lg transition"
                    >
                      <Maximize2 size={14} />
                      <span className="text-[11px] font-semibold">
                        View
                      </span>
                    </button>

                    <button
                      onClick={() => removeScreenshot(log._id)}
                      title="Delete screenshot only; keep activity history"
                      className="flex items-center gap-1.5 bg-slate-800/80 hover:bg-slate-900 text-white px-3 py-2 rounded-lg transition"
                    >
                      <ImageOff size={14} />
                      <span className="text-[11px] font-semibold">Remove image</span>
                    </button>

                    <button
                      onClick={() => deleteLog(log._id)}
                      title="Delete activity and screenshot"
                      className="flex items-center gap-1.5 bg-red-600/90 hover:bg-red-700 text-white px-3 py-2 rounded-lg transition"
                    >
                      <Trash2 size={14} />
                      <span className="text-[11px] font-semibold">
                        Delete event
                      </span>
                    </button>
                  </div>
                </div>
              ) : !log.screenshot_removed ? (
                <div className="h-28 bg-slate-50 border-b border-slate-100 flex flex-col items-center justify-center text-slate-300">
                  <ImageIcon size={24} />
                  <span className="text-[11px] mt-2 font-medium">
                    Screenshot unavailable
                  </span>
                  {log.screenshot_error && (
                    <span
                      className="text-[10px] text-red-400 mt-1 max-w-md truncate px-4"
                      title={log.screenshot_error}
                    >
                      {log.screenshot_error}
                    </span>
                  )}
                </div>
              ) : null}

              <div className="p-4">
                <div className="flex items-start gap-4">
                  <div
                    className={`mt-1 p-2 rounded-xl ${
                      log.is_incognito
                        ? "bg-amber-50 text-amber-600"
                        : "bg-indigo-50 text-indigo-600"
                    }`}
                  >
                    <Monitor size={18} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[14px] font-semibold text-slate-800 leading-tight truncate pr-4">
                          {log.window_title || "Unknown Window"}
                        </p>

                        {log.app_name && (
                          <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                            {log.app_name}
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 flex items-center gap-1.5">
                        {log.category && (
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md uppercase ${meta.chip}`}
                          >
                            {meta.label}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-3 text-slate-400">
                      <div className="flex items-center gap-1">
                        <Clock size={12} />
                        <span className="text-[11px] font-medium">
                          {formatTime(log.timestamp)}
                        </span>
                      </div>

                      <span className="text-slate-200">•</span>

                      <span className="text-[11px] font-medium">
                        {formatDate(log.timestamp)}
                      </span>

                      {duration !== null && (
                        <>
                          <span className="text-slate-200">•</span>
                          <span className="text-[11px] font-medium text-slate-500">
                            {estimated ? "~" : ""}
                            {formatDuration(duration)} active
                          </span>
                        </>
                      )}

                      {log.screenshot_id && (
                        <>
                          <span className="text-slate-200">•</span>
                          <div className="flex items-center gap-1 text-indigo-400">
                            <Camera size={11} />
                            <span className="text-[11px] font-medium">
                              Screenshot
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {logs.length > 0 && hasMore && (
          <div className="flex justify-center pt-2">
            <button
              onClick={() => loadPage({ reset: false })}
              disabled={isLoadingMore}
              className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-600 transition disabled:opacity-50"
            >
              {isLoadingMore ? "Loading..." : "Load older activity"}
            </button>
          </div>
        )}

        {logs.length === 0 && !isRefreshing && (
          <div className="py-20 flex flex-col items-center justify-center bg-white rounded-3xl border-2 border-dashed border-slate-200">
            <div className="w-12 h-12 bg-slate-50 rounded-full flex items-center justify-center mb-3">
              <Monitor className="text-slate-300" />
            </div>
            <p className="text-slate-400 text-sm font-medium">
              Waiting for laptop activity...
            </p>
          </div>
        )}
      </div>

      {selectedScreenshot && (
        <div
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          onClick={() => setSelectedScreenshot(null)}
        >
          <div
            className="relative max-w-7xl w-full max-h-full"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3 text-white">
              <div className="min-w-0 pr-4">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-sm truncate">
                    {selectedScreenshot.title}
                  </p>

                  {selectedScreenshot.isIncognito && (
                    <span className="text-[9px] font-bold uppercase bg-amber-500 px-2 py-0.5 rounded">
                      Private
                    </span>
                  )}
                </div>

                <p className="text-white/50 text-xs mt-1">
                  {formatDate(selectedScreenshot.timestamp)}
                  {" • "}
                  {formatTime(selectedScreenshot.timestamp)}
                </p>
              </div>

              <button
                onClick={() => setSelectedScreenshot(null)}
                className="shrink-0 w-9 h-9 bg-white/10 hover:bg-white/20 rounded-full flex items-center justify-center transition"
              >
                <X size={20} />
              </button>
            </div>

            <div className="bg-black rounded-xl overflow-hidden">
              <img
                src={selectedScreenshot.url}
                alt={selectedScreenshot.title}
                className="w-full max-h-[85vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}

      {showScrollTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          aria-label="Scroll to top"
          title="Scroll to top"
          className="fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-900/20 transition hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-200"
        >
          <ArrowUp size={20} />
        </button>
      )}
    </>
  );
};

export default FeedView;
