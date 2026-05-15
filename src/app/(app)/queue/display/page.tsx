"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";

// ── Types ─────────────────────────────────────────────────────────────────────
type TokenStatus = "WAITING" | "IN_CONSULTATION" | "COMPLETED" | "SKIPPED";
type Priority = "NORMAL" | "HIGH" | "EMERGENCY";

interface QueueToken {
  tokenId: string;
  displayNumber: string;
  patientName: string;
  doctorName: string;
  priority?: Priority;
  status: TokenStatus;
  createdAt?: string;
}

interface Hospital {
  hospitalId: string;
  name: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const PRIORITY_ORDER: Record<Priority, number> = { EMERGENCY: 0, HIGH: 1, NORMAL: 2 };

function prioritySort(a: QueueToken, b: QueueToken) {
  const diff = PRIORITY_ORDER[a.priority ?? "NORMAL"] - PRIORITY_ORDER[b.priority ?? "NORMAL"];
  if (diff !== 0) return diff;
  if (a.createdAt && b.createdAt) return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  return 0;
}

const PRIORITY_COLORS: Record<Priority, { bg: string; text: string; label: string }> = {
  EMERGENCY: { bg: "bg-red-500/20", text: "text-red-400", label: "EMERGENCY" },
  HIGH:      { bg: "bg-yellow-500/20", text: "text-yellow-400", label: "HIGH" },
  NORMAL:    { bg: "bg-slate-700/60", text: "text-slate-400", label: "NORMAL" },
};

// ── Waiting Token Card ────────────────────────────────────────────────────────
function WaitingCard({ token, position }: { token: QueueToken; position: number }) {
  const { bg, text, label } = PRIORITY_COLORS[token.priority ?? "NORMAL"];
  return (
    <div className={`flex-1 min-w-0 rounded-2xl border border-slate-700 ${bg} px-6 py-5 flex flex-col gap-2`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-slate-400 text-sm font-semibold uppercase tracking-widest">
          Next {position}
        </span>
        <span className={`text-xs font-bold uppercase tracking-wider ${text}`}>{label}</span>
      </div>
      <div className="text-4xl font-black text-white tabular-nums tracking-tight">
        {token.displayNumber}
      </div>
      <div className="text-slate-300 text-sm font-medium truncate">{token.patientName}</div>
      <div className="text-slate-500 text-xs truncate">{token.doctorName}</div>
    </div>
  );
}

// ── Display Content ───────────────────────────────────────────────────────────
function DisplayContent({
  hospitalId,
  branchId,
}: {
  hospitalId: string;
  branchId: string;
}) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const { data: hospitalData } = useQuery({
    queryKey: ["hospital", hospitalId],
    queryFn: () =>
      apiCall<{ data: Hospital }>("core", "GET", `/hospitals/${hospitalId}`).then(
        (r) => r.data
      ),
    staleTime: 10 * 60_000,
  });

  const { data: tokens = [], dataUpdatedAt } = useQuery({
    queryKey: ["tokens", "display", hospitalId, branchId],
    queryFn: () =>
      apiCall<{ data: QueueToken[] }>(
        "therapy",
        "GET",
        `/hospitals/${hospitalId}/branches/${branchId}/tokens/today`
      ).then((r) => r.data),
    refetchInterval: 10_000,
    staleTime: 8_000,
  });

  const currentToken = tokens.find((t) => t.status === "IN_CONSULTATION");
  const waitingTokens = tokens
    .filter((t) => t.status === "WAITING")
    .sort(prioritySort)
    .slice(0, 5);

  const hospitalName = hospitalData?.name ?? "AyurMedi";

  const timeStr = now
    ? now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })
    : "--:--:--";
  const dateStr = now
    ? now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    : "";

  const lastSync = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })
    : null;

  const hasEmergency = waitingTokens.some((t) => t.priority === "EMERGENCY");

  return (
    <div className="fixed inset-0 z-[9999] bg-slate-950 flex flex-col overflow-hidden select-none">
      {/* ── Top Bar ── */}
      <div className="flex items-center justify-between px-10 py-5 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-[#2E7D32] flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 text-white">
              <path d="M17 8C8 10 5.9 16.17 3.82 19.82a1 1 0 001.71 1.04C7 19 8.5 17.5 12 17c3.5 0 5.5 1 6.18 3.86a1 1 0 001.94-.48C21 18 19 14 17 8z" />
            </svg>
          </div>
          <div>
            <p className="text-white font-bold text-xl leading-tight">{hospitalName}</p>
            <p className="text-slate-400 text-xs">Token Queue Display</p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-white text-4xl font-mono font-bold tabular-nums tracking-wider">
            {timeStr}
          </p>
          <p className="text-slate-400 text-sm mt-0.5">{dateStr}</p>
        </div>
      </div>

      {/* ── Main: Now Serving ── */}
      <div className="flex-1 flex flex-col items-center justify-center gap-6 px-10 min-h-0">
        <p className="text-slate-400 text-lg font-semibold uppercase tracking-[0.3em]">
          Now Serving
        </p>

        {currentToken ? (
          <div className="flex flex-col items-center gap-4">
            <div
              className={[
                "flex items-center justify-center rounded-3xl border-4 px-16 py-8",
                hasEmergency
                  ? "bg-red-950/40 border-red-500"
                  : "bg-emerald-950/40 border-[#2E7D32]",
              ].join(" ")}
            >
              <span
                className={[
                  "font-black tabular-nums leading-none",
                  currentToken.displayNumber.length > 4 ? "text-[10rem]" : "text-[12rem]",
                  hasEmergency ? "text-red-400" : "text-[#4CAF50]",
                ].join(" ")}
              >
                {currentToken.displayNumber}
              </span>
            </div>
            <div className="text-center">
              <p className="text-white text-3xl font-bold">{currentToken.patientName}</p>
              <p className="text-slate-400 text-xl mt-1">{currentToken.doctorName}</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div className="flex items-center justify-center rounded-3xl border-4 border-dashed border-slate-700 px-16 py-8">
              <span className="text-[12rem] font-black text-slate-700 leading-none tabular-nums">
                —
              </span>
            </div>
            <p className="text-slate-500 text-2xl">No patient currently being served</p>
          </div>
        )}
      </div>

      {/* ── Bottom: Waiting Queue ── */}
      <div className="shrink-0 border-t border-slate-800 px-10 py-6">
        <div className="flex items-center justify-between mb-4">
          <p className="text-slate-400 text-sm font-semibold uppercase tracking-[0.25em]">
            Waiting · {tokens.filter((t) => t.status === "WAITING").length} patients
          </p>
          {lastSync && (
            <p className="text-slate-600 text-xs">Last updated {lastSync}</p>
          )}
        </div>

        {waitingTokens.length > 0 ? (
          <div className="flex gap-3">
            {waitingTokens.map((token, i) => (
              <WaitingCard key={token.tokenId} token={token} position={i + 1} />
            ))}
            {/* empty placeholder slots */}
            {Array.from({ length: Math.max(0, 5 - waitingTokens.length) }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className="flex-1 min-w-0 rounded-2xl border border-slate-800/50 border-dashed"
              />
            ))}
          </div>
        ) : (
          <div className="flex items-center justify-center py-4">
            <p className="text-slate-600 text-base">No patients waiting</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function QueueDisplayPage() {
  const user = useAuthStore((s) => s.user);
  if (!user) return null;

  if (!user.branchId) {
    return (
      <div className="fixed inset-0 z-[9999] bg-slate-950 flex items-center justify-center">
        <p className="text-slate-400 text-xl">No branch assigned. Cannot show queue.</p>
      </div>
    );
  }

  return <DisplayContent hospitalId={user.hospitalId} branchId={user.branchId} />;
}
