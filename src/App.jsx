import React, { useState } from "react";
import {
  Activity,
  BarChart3,
  Database,
  Shield,
} from "lucide-react";
import FeedView from "./components/feed/FeedView";
import ReportsView from "./components/reports/ReportsView";
import DataView from "./components/data/DataView";

const TABS = [
  { key: "reports", label: "Reports", icon: BarChart3 },
  { key: "feed", label: "Feed", icon: Activity },
  { key: "data", label: "Data", icon: Database },
];

export default function App() {
  const [tab, setTab] = useState("reports");

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans selection:bg-indigo-100">
      <nav className="sticky top-0 z-40 bg-white/70 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-lg shadow-indigo-200">
              <Shield className="text-white w-5 h-5" />
            </div>

            <span className="font-bold text-lg tracking-tight">
              GuardView
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            {TABS.map((item) => {
              const Icon = item.icon;
              const active = tab === item.key;

              return (
                <button
                  key={item.key}
                  onClick={() => setTab(item.key)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition ${
                    active
                      ? "bg-white text-indigo-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-700"
                  }`}
                >
                  <Icon size={15} />
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto p-4 sm:p-6">
        {tab === "reports" && <ReportsView />}
        {tab === "feed" && <FeedView />}
        {tab === "data" && <DataView />}
      </main>
    </div>
  );
}
