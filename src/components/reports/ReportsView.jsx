import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Loader2,
  Settings,
  Target,
  TrendingDown,
  TrendingUp,
  Zap,
} from "lucide-react";
import { get } from "../../lib/api";
import {
  PRESETS,
  TZ,
  formatDay,
  formatDuration,
  formatRangeLabel,
  getPresetRange,
  inputDateToEnd,
  inputDateToStart,
  percentChange,
  shiftRange,
  toInputDate,
} from "../../lib/format";
import { categoryMeta } from "../../lib/categories";
import CategorySettings from "./CategorySettings";

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 backdrop-blur px-3 py-2 shadow-lg">
      <p className="text-[11px] font-semibold text-slate-500 mb-1">
        {label || payload[0].name}
      </p>

      {payload.map((item, index) => (
        <div
          key={`${item.name}-${index}`}
          className="flex items-center justify-between gap-4 text-[11px]"
        >
          <span style={{ color: item.color || item.payload?.color }}>
            {item.name}
          </span>
          <span className="font-semibold text-slate-700">
            {formatDuration(item.value)}
          </span>
        </div>
      ))}
    </div>
  );
}

function Delta({ value, suffix = "%" }) {
  if (value === null || value === undefined || Number.isNaN(value)) {
    return null;
  }

  const positive = value >= 0;
  const Icon = positive ? TrendingUp : TrendingDown;

  return (
    <span
      className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
        positive ? "text-emerald-600" : "text-red-500"
      }`}
    >
      <Icon size={11} />
      {positive ? "+" : ""}
      {value}
      {suffix}
    </span>
  );
}

const TONES = {
  indigo: "bg-indigo-50 text-indigo-600",
  emerald: "bg-emerald-50 text-emerald-600",
  red: "bg-red-50 text-red-600",
  amber: "bg-amber-50 text-amber-600",
  sky: "bg-sky-50 text-sky-600",
  slate: "bg-slate-100 text-slate-500",
};

function StatCard({ label, value, sub, icon, tone = "indigo", delta }) {
  const Icon = icon;

  return (
    <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
          {label}
        </p>

        <span
          className={`w-8 h-8 rounded-xl flex items-center justify-center ${TONES[tone]}`}
        >
          <Icon size={16} />
        </span>
      </div>

      <p className="text-2xl font-bold text-slate-800 mt-1">{value}</p>

      <div className="flex items-center gap-2 mt-1">
        {delta}
        {sub && <span className="text-[11px] text-slate-400">{sub}</span>}
      </div>
    </div>
  );
}

export default function ReportsView() {
  const [preset, setPreset] = useState("week");
  const [range, setRange] = useState(() => getPresetRange("week"));
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [refreshToken, setRefreshToken] = useState(0);

  const rangeKey = `${range.from.getTime()}-${range.to.getTime()}`;

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);

      try {
        const params = new URLSearchParams({
          from: range.from.toISOString(),
          to: range.to.toISOString(),
          tz: TZ,
        });

        const result = await get(`/api/reports?${params.toString()}`);

        if (!cancelled) {
          setReport(result);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Failed to load report");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rangeKey, refreshToken]);

  const choosePreset = (key) => {
    setPreset(key);
    setRange(getPresetRange(key));
  };

  const move = (direction) => {
    setPreset("custom");
    setRange((current) => shiftRange(current, direction));
  };

  const categories = report?.categories || [];
  const totals = report?.totals;
  const previous = report?.previous?.totals;
  const catMeta = (key) =>
    categories.find((category) => category.key === key) ||
    categoryMeta(key);

  const donutData = categories
    .map((category) => ({
      key: category.key,
      name: category.label,
      value: totals?.byCategory?.[category.key] || 0,
      color: category.color,
    }))
    .filter((item) => item.value > 0);

  const dayData =
    report?.days.map((day) => ({
      label: formatDay(day.date),
      date: day.date,
      ...day.byCategory,
    })) || [];

  const hourlyData =
    report?.hourly.map((seconds, hour) => ({
      hour: `${String(hour).padStart(2, "0")}:00`,
      seconds,
    })) || [];

  const isEmpty =
    !loading &&
    report &&
    (totals?.tracked || 0) === 0 &&
    (totals?.events || 0) === 0;

  return (
    <>
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-700">
                Usage report
              </h2>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {formatRangeLabel(range.from, range.to)} · {TZ}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => move(-1)}
                className="p-2 rounded-xl border border-slate-200 hover:border-indigo-300 hover:text-indigo-600 transition"
                title="Previous period"
              >
                <ChevronLeft size={16} />
              </button>

              <button
                onClick={() => move(1)}
                className="p-2 rounded-xl border border-slate-200 hover:border-indigo-300 hover:text-indigo-600 transition"
                title="Next period"
              >
                <ChevronRight size={16} />
              </button>

              <button
                onClick={() => setSettingsOpen(true)}
                className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:border-indigo-300 hover:text-indigo-600 transition"
              >
                <Settings size={14} />
                Categories
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-4">
            {PRESETS.map((item) => (
              <button
                key={item.key}
                onClick={() => choosePreset(item.key)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition ${
                  preset === item.key
                    ? "bg-indigo-600 text-white shadow-sm shadow-indigo-200"
                    : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-3">
            <label className="text-[11px] font-medium text-slate-400">
              From
            </label>
            <input
              type="date"
              value={toInputDate(range.from)}
              max={toInputDate(range.to)}
              onChange={(event) => {
                if (!event.target.value) return;

                const from = inputDateToStart(event.target.value);

                setPreset("custom");
                setRange((current) => ({
                  from,
                  to:
                    current.to > from
                      ? current.to
                      : inputDateToEnd(event.target.value),
                }));
              }}
              className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 outline-none focus:border-indigo-400"
            />

            <label className="text-[11px] font-medium text-slate-400">
              To
            </label>
            <input
              type="date"
              value={toInputDate(range.to)}
              min={toInputDate(range.from)}
              onChange={(event) => {
                if (!event.target.value) return;

                const to = inputDateToEnd(event.target.value);

                setPreset("custom");
                setRange((current) => ({
                  from: current.from < to
                    ? current.from
                    : inputDateToStart(event.target.value),
                  to,
                }));
              }}
              className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 outline-none focus:border-indigo-400"
            />
          </div>
        </div>

        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading && !report && (
          <div className="py-24 flex items-center justify-center text-slate-400 gap-2">
            <Loader2 size={18} className="animate-spin" />
            <span className="text-sm">Building report...</span>
          </div>
        )}

        {report && (
          <>
            <div
              className={`grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 transition-opacity ${
                loading ? "opacity-60" : "opacity-100"
              }`}
            >
              <StatCard
                label="Tracked"
                value={formatDuration(totals.tracked)}
                sub={`${totals.events} events`}
                icon={Clock3}
                tone="indigo"
                delta={
                  <Delta
                    value={percentChange(
                      totals.tracked,
                      previous?.tracked
                    )}
                  />
                }
              />

              <StatCard
                label="Productivity"
                value={`${totals.score}%`}
                sub="of focused time"
                icon={Target}
                tone="emerald"
                delta={
                  previous ? (
                    <Delta
                      value={totals.score - previous.score}
                      suffix=" pts"
                    />
                  ) : null
                }
              />

              <StatCard
                label="Productive"
                value={formatDuration(
                  totals.byCategory.productive || 0
                )}
                sub={formatDuration(totals.tracked)}
                icon={Zap}
                tone="indigo"
              />

              <StatCard
                label="Distracting"
                value={formatDuration(
                  totals.byCategory.distracting || 0
                )}
                sub="time to reclaim"
                icon={AlertTriangle}
                tone="red"
                delta={
                  <Delta
                    value={percentChange(
                      totals.byCategory.distracting || 0,
                      previous?.byCategory?.distracting
                    )}
                  />
                }
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {["communication", "neutral", "private"].map((key) => {
                const meta = catMeta(key);

                return (
                  <span
                    key={key}
                    className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-slate-500"
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ background: meta.color }}
                    />
                    {meta.label}
                    <span className="font-bold text-slate-700">
                      {formatDuration(totals.byCategory[key] || 0)}
                    </span>
                  </span>
                );
              })}

              <span className="inline-flex items-center gap-2 rounded-full bg-white border border-slate-200 px-3 py-1.5 text-[11px] font-medium text-slate-500">
                <span className="w-2 h-2 rounded-full bg-slate-300" />
                Away / idle
                <span className="font-bold text-slate-700">
                  {formatDuration(totals.away)}
                </span>
              </span>
            </div>

            {isEmpty ? (
              <div className="py-20 flex flex-col items-center justify-center bg-white rounded-3xl border-2 border-dashed border-slate-200">
                <Clock3 className="text-slate-300" size={28} />
                <p className="text-slate-400 text-sm font-medium mt-3">
                  No tracked activity in this period
                </p>
                <p className="text-slate-300 text-xs mt-1">
                  Try another range or wait for the monitor to log events.
                </p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                  <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                      Time split
                    </h3>

                    <div className="relative h-[220px] mt-2">
                      {donutData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={donutData}
                              dataKey="value"
                              nameKey="name"
                              innerRadius="62%"
                              outerRadius="90%"
                              paddingAngle={2}
                              stroke="none"
                            >
                              {donutData.map((item) => (
                                <Cell
                                  key={item.key}
                                  fill={item.color}
                                />
                              ))}
                            </Pie>
                            <Tooltip
                              content={<ChartTooltip />}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="h-full flex items-center justify-center text-xs text-slate-300">
                          No data
                        </div>
                      )}

                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <p className="text-lg font-bold text-slate-800">
                          {formatDuration(totals.tracked)}
                        </p>
                        <p className="text-[10px] uppercase tracking-wider text-slate-400">
                          tracked
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2 mt-2">
                      {donutData.map((item) => (
                        <div
                          key={item.key}
                          className="flex items-center justify-between text-[11px]"
                        >
                          <span className="flex items-center gap-2 text-slate-500">
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ background: item.color }}
                            />
                            {item.name}
                          </span>

                          <span className="font-semibold text-slate-700">
                            {formatDuration(item.value)}
                            <span className="text-slate-400 font-normal">
                              {" "}
                              ·{" "}
                              {totals.tracked > 0
                                ? Math.round(
                                    (item.value / totals.tracked) * 100
                                  )
                                : 0}
                              %
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                        Top apps & sites
                      </h3>
                      <span className="text-[10px] text-slate-400">
                        {report.topApps.length} shown
                      </span>
                    </div>

                    <div className="mt-4 space-y-3">
                      {report.topApps.length === 0 && (
                        <p className="text-xs text-slate-300">
                          Nothing recorded yet.
                        </p>
                      )}

                      {report.topApps.map((item) => {
                        const meta = catMeta(item.category);

                        return (
                          <div key={item.app}>
                            <div className="flex items-center justify-between gap-3 text-[11px]">
                              <span className="flex items-center gap-2 min-w-0 text-slate-600 font-medium">
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{ background: meta.color }}
                                />
                                <span className="truncate">{item.app}</span>
                              </span>

                              <span className="shrink-0 font-semibold text-slate-700">
                                {formatDuration(item.seconds)}
                                <span className="text-slate-400 font-normal">
                                  {" "}
                                  · {item.share}%
                                </span>
                              </span>
                            </div>

                            <div className="mt-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-full"
                                style={{
                                  width: `${Math.max(item.share, 1)}%`,
                                  background: meta.color,
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                    Daily activity
                  </h3>

                  <div className="h-[280px] mt-4">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={dayData}
                        margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#e2e8f0"
                        />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 10, fill: "#94a3b8" }}
                          axisLine={false}
                          tickLine={false}
                          interval="preserveStartEnd"
                        />
                        <YAxis
                          tick={{ fontSize: 10, fill: "#94a3b8" }}
                          axisLine={false}
                          tickLine={false}
                          width={52}
                          tickFormatter={(value) => formatDuration(value)}
                        />
                        <Tooltip content={<ChartTooltip />} />

                        {categories.map((category) => (
                          <Bar
                            key={category.key}
                            dataKey={category.key}
                            name={category.label}
                            stackId="day"
                            fill={category.color}
                          />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 mt-2">
                    {categories.map((category) => (
                      <span
                        key={category.key}
                        className="inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-500"
                      >
                        <span
                          className="w-2 h-2 rounded-sm"
                          style={{ background: category.color }}
                        />
                        {category.label}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-baseline justify-between">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                      When you are active
                    </h3>
                    <span className="text-[10px] text-slate-400">
                      total time per hour of day
                    </span>
                  </div>

                  <div className="h-[200px] mt-3">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={hourlyData}
                        margin={{ top: 4, right: 4, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          vertical={false}
                          stroke="#e2e8f0"
                        />
                        <XAxis
                          dataKey="hour"
                          tick={{ fontSize: 9, fill: "#94a3b8" }}
                          axisLine={false}
                          tickLine={false}
                          interval={2}
                        />
                        <YAxis
                          tick={{ fontSize: 10, fill: "#94a3b8" }}
                          axisLine={false}
                          tickLine={false}
                          width={52}
                          tickFormatter={(value) => formatDuration(value)}
                        />
                        <Tooltip content={<ChartTooltip />} />
                        <Bar
                          dataKey="seconds"
                          name="Active"
                          fill="#6366f1"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>

      <CategorySettings
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={() => setRefreshToken((value) => value + 1)}
      />
    </>
  );
}
