"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search, RefreshCw, ChevronRight, Info, ClipboardList } from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { useDebounce } from "@/lib/hooks";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

// ── Types ─────────────────────────────────────────────────────────────────────

interface PatientResult {
  patientId: string;
  uhid: string;
  patientName: string;
  mobileNumber: string;
}

interface TokenRow {
  tokenId: string;
  displayNumber: string;
  patientName: string;
  doctorName: string;
  status: string;
}

// ── Patient Search ────────────────────────────────────────────────────────────

function PatientSearch({ hospitalId }: { hospitalId: string }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 350);
  const enabled = debounced.length >= 2;

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["patients-search-rx", hospitalId, debounced],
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
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="px-4 py-3 flex items-center gap-3">
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                </div>
              ))}
            </div>
          ) : patients.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-gray-400">
              No patients found for &ldquo;{debounced}&rdquo;
            </div>
          ) : (
            <div className="divide-y max-h-72 overflow-y-auto">
              {patients.map((p) => (
                <button
                  key={p.patientId}
                  onClick={() => router.push(`/patients/${p.patientId}`)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-left transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{p.patientName}</p>
                    <p className="text-xs text-gray-400 tabular-nums">
                      UHID: {p.uhid} · {p.mobileNumber}
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-300 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Today's Tokens (Doctor role) ──────────────────────────────────────────────

function TodaysTokens({
  hospitalId,
  branchId,
  doctorName,
}: {
  hospitalId: string;
  branchId: string;
  doctorName: string;
}) {
  const { data, isLoading } = useQuery({
    queryKey: ["tokens-today-rx", hospitalId, branchId],
    queryFn: () =>
      apiCall<{ data: TokenRow[] }>(
        "therapy",
        "GET",
        `/hospitals/${hospitalId}/branches/${branchId}/tokens/today`
      ).then((r) => r.data),
    staleTime: 30_000,
  });

  const tokens = (data ?? []).filter(
    (t) => t.doctorName?.toLowerCase() === doctorName.toLowerCase()
  );

  return (
    <div className="space-y-3">
      <h2 className="text-base font-semibold text-gray-800">Today&apos;s Patients</h2>
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Token
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Patient
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-10" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-36" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-20" /></td>
                    <td className="px-4 py-3"><Skeleton className="h-4 w-24" /></td>
                  </tr>
                ))
              ) : tokens.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-sm text-gray-400">
                    No patients in queue for you today.
                  </td>
                </tr>
              ) : (
                tokens.map((t) => (
                  <tr key={t.tokenId} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center justify-center h-7 w-10 rounded-md bg-green-50 text-green-800 text-xs font-bold tabular-nums">
                        {t.displayNumber}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">{t.patientName}</td>
                    <td className="px-4 py-3">
                      <TokenStatusBadge status={t.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400 italic">
                      Search above to view prescriptions
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function TokenStatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    WAITING: "bg-yellow-100 text-yellow-700",
    IN_CONSULTATION: "bg-blue-100 text-blue-700",
    COMPLETED: "bg-green-100 text-green-700",
    SKIPPED: "bg-gray-100 text-gray-600",
  };
  const label: Record<string, string> = {
    WAITING: "Waiting",
    IN_CONSULTATION: "In Consultation",
    COMPLETED: "Completed",
    SKIPPED: "Skipped",
  };
  const cls = map[status] ?? "bg-gray-100 text-gray-600";
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>
      {label[status] ?? status}
    </span>
  );
}

// ── Page Content ──────────────────────────────────────────────────────────────

function PrescriptionsContent({
  hospitalId,
  branchId,
  role,
  doctorName,
}: {
  hospitalId: string;
  branchId?: string;
  role: string;
  doctorName: string;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Prescriptions</h1>
        <p className="text-sm text-gray-500 mt-0.5">Find a patient to view their prescriptions</p>
      </div>

      <PatientSearch hospitalId={hospitalId} />

      {/* Info box */}
      <div className="flex gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-4 max-w-xl">
        <Info className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
        <p className="text-sm text-blue-700 leading-relaxed">
          Prescriptions are linked to patient profiles. Search for a patient above or navigate to{" "}
          <span className="font-semibold">Patients</span> &rarr; select a patient &rarr;{" "}
          <span className="font-semibold">Prescriptions</span> tab.
        </p>
      </div>

      {/* Doctor: today's token list */}
      {(role === "DOCTOR" || role === "ASSISTANT_DOCTOR") && branchId && (
        <TodaysTokens
          hospitalId={hospitalId}
          branchId={branchId}
          doctorName={doctorName}
        />
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function PrescriptionsPage() {
  const user = useAuthStore((s) => s.user);
  if (!user) return null;
  return (
    <PrescriptionsContent
      hospitalId={user.hospitalId}
      branchId={user.branchId}
      role={user.role}
      doctorName={user.name}
    />
  );
}
