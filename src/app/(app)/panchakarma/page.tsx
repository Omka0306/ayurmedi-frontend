"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  RefreshCw,
  ChevronRight,
  Leaf,
  Plus,
  CalendarDays,
  ListChecks,
} from "lucide-react";
import { format } from "date-fns";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { useDebounce } from "@/lib/hooks";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// ── Types ─────────────────────────────────────────────────────────────────────

interface PatientResult {
  patientId: string;
  uhid: string;
  patientName: string;
  mobileNumber: string;
}

type PkStatus = "PLANNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

interface PanchakarmaItem {
  pkId: string;
  procedureType: string;
  totalSessions: number;
  completedSessions: number;
  status: PkStatus;
  startDate?: string;
  endDate?: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const STATUS_STYLE: Record<PkStatus, { label: string; className: string }> = {
  PLANNED:     { label: "Planned",     className: "bg-blue-100 text-blue-700" },
  IN_PROGRESS: { label: "In Progress", className: "bg-yellow-100 text-yellow-700" },
  COMPLETED:   { label: "Completed",   className: "bg-green-100 text-green-700" },
  CANCELLED:   { label: "Cancelled",   className: "bg-gray-100 text-gray-500" },
};

function safeFormat(d: string | undefined, fmt: string): string {
  if (!d) return "—";
  try { return format(new Date(d), fmt); } catch { return "—"; }
}

// ── Patient search ────────────────────────────────────────────────────────────

function PatientSearch({
  hospitalId,
  onSelect,
}: {
  hospitalId: string;
  onSelect: (p: PatientResult) => void;
}) {
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 350);
  const enabled = debounced.length >= 2;

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["patients-search-pk", hospitalId, debounced],
    queryFn: () =>
      apiCall<{ data: PatientResult[] }>(
        "clinical",
        "GET",
        `/hospitals/${hospitalId}/patients/search`,
        { name: debounced }
      ).then((r) => r.data),
    enabled,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });

  const patients = data ?? [];

  return (
    <div className="space-y-3">
      <div className="relative max-w-md">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
        <Input
          className="pl-9 pr-9"
          placeholder="Search by patient name or UHID…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {isFetching && (
          <RefreshCw className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 animate-spin" />
        )}
      </div>

      {enabled && (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden max-w-md">
          {isLoading ? (
            <div className="divide-y">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="px-4 py-3 flex items-center gap-3">
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              ))}
            </div>
          ) : patients.length === 0 ? (
            <div className="px-4 py-5 text-center text-sm text-gray-400">
              No patients found
            </div>
          ) : (
            <div className="divide-y">
              {patients.map((p) => (
                <button
                  key={p.patientId}
                  onClick={() => { onSelect(p); setSearch(""); }}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-medium text-sm text-gray-800">{p.patientName}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{p.uhid} · {p.mobileNumber}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-400 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Patient panchakarma list ───────────────────────────────────────────────────

function PatientPKList({
  patient,
  onClear,
}: {
  patient: PatientResult;
  onClear: () => void;
}) {
  const router = useRouter();

  const { data, isLoading } = useQuery({
    queryKey: ["panchakarma-list", patient.patientId],
    queryFn: () =>
      apiCall<{ data: PanchakarmaItem[] }>(
        "therapy",
        "GET",
        `/patients/${patient.patientId}/panchakarma`
      ).then((r) => r.data),
    staleTime: 30_000,
  });

  const items = data ?? [];

  return (
    <div className="space-y-4">
      {/* Patient header */}
      <div className="flex items-center justify-between bg-white rounded-xl border px-4 py-3 shadow-sm">
        <div>
          <p className="font-semibold text-gray-800">{patient.patientName}</p>
          <p className="text-xs text-gray-400 mt-0.5">{patient.uhid} · {patient.mobileNumber}</p>
        </div>
        <button
          onClick={onClear}
          className="text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2"
        >
          Change patient
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-xl border shadow-sm px-6 py-12 text-center">
          <Leaf className="h-10 w-10 text-gray-200 mx-auto mb-3" />
          <p className="text-sm font-medium text-gray-500">No panchakarma treatments found</p>
          <p className="text-xs text-gray-400 mt-1">This patient has no panchakarma records.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => {
            const style = STATUS_STYLE[item.status] ?? STATUS_STYLE.PLANNED;
            const progress = item.totalSessions > 0
              ? Math.round((item.completedSessions / item.totalSessions) * 100)
              : 0;
            return (
              <button
                key={item.pkId}
                onClick={() => router.push(`/panchakarma/${item.pkId}`)}
                className="w-full text-left bg-white rounded-xl border shadow-sm px-5 py-4 hover:border-[#2E7D32]/40 hover:shadow-md transition-all group"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Leaf className="h-4 w-4 text-[#2E7D32] shrink-0" />
                      <span className="font-semibold text-gray-800 text-sm">
                        {item.procedureType}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <ListChecks className="h-3 w-3" />
                        {item.completedSessions}/{item.totalSessions} sessions
                      </span>
                      {item.startDate && (
                        <span className="flex items-center gap-1">
                          <CalendarDays className="h-3 w-3" />
                          {safeFormat(item.startDate, "dd MMM yyyy")}
                        </span>
                      )}
                    </div>
                    {/* progress bar */}
                    <div className="mt-2.5 w-full bg-gray-100 rounded-full h-1.5 max-w-xs">
                      <div
                        className="bg-[#4CAF50] h-1.5 rounded-full transition-all"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", style.className)}>
                      {style.label}
                    </span>
                    <ChevronRight className="h-4 w-4 text-gray-300 group-hover:text-gray-500 transition-colors" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function PanchakarmaPage() {
  const user = useAuthStore((s) => s.user);
  const [selected, setSelected] = useState<PatientResult | null>(null);

  if (!user) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Panchakarma</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Manage Ayurvedic therapy programs by patient
          </p>
        </div>
      </div>

      {selected ? (
        <PatientPKList patient={selected} onClear={() => setSelected(null)} />
      ) : (
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-600">Search for a patient</p>
          <PatientSearch hospitalId={user.hospitalId} onSelect={setSelected} />
        </div>
      )}
    </div>
  );
}
