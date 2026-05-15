"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Search, RefreshCw, ChevronRight, UserPlus } from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { useDebounce } from "@/lib/hooks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

// ── Types ─────────────────────────────────────────────────────────────────────

interface PatientRow {
  patientId: string;
  uhid: string;
  patientName: string;
  mobileNumber: string;
  assignedDoctorId?: string;
  createdAt?: string;
}

interface Branch { branchId: string; name: string }

// ── Helpers ───────────────────────────────────────────────────────────────────

function extractList<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  const obj = raw as Record<string, unknown> | undefined;
  if (Array.isArray(obj?.items)) return obj!.items as T[];
  if (Array.isArray(obj?.data)) return obj!.data as T[];
  return [];
}

// ── Skeleton rows ─────────────────────────────────────────────────────────────

function TableSkeletonRows() {
  return (
    <>
      {Array.from({ length: 8 }).map((_, i) => (
        <tr key={i}>
          <td className="px-4 py-3"><Skeleton className="h-4 w-20" /></td>
          <td className="px-4 py-3"><Skeleton className="h-4 w-36" /></td>
          <td className="px-4 py-3"><Skeleton className="h-4 w-24" /></td>
          <td className="px-4 py-3"><Skeleton className="h-4 w-4 ml-auto" /></td>
        </tr>
      ))}
    </>
  );
}

// ── Main page content ─────────────────────────────────────────────────────────

function PatientsContent({ hospitalId, userBranchId }: { hospitalId: string; userBranchId: string }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selectedBranchId, setSelectedBranchId] = useState("");

  const debouncedSearch = useDebounce(search, 300);
  const isSearching = debouncedSearch.length > 0;

  // For admins without a fixed branch, fetch branch list for the selector
  const needsBranchSelector = !userBranchId;
  const { data: branchesRaw } = useQuery({
    queryKey: ["branches", hospitalId],
    queryFn: () => apiCall("core", "GET", `/hospitals/${hospitalId}/branches`),
    staleTime: 10 * 60_000,
    enabled: needsBranchSelector,
  });
  const branches = extractList<Branch>((branchesRaw as { data?: unknown })?.data);

  const activeBranchId = userBranchId || selectedBranchId;

  // Paginated branch list (no search)
  const { data: listRaw, isLoading: listLoading, isFetching: listFetching } = useQuery({
    queryKey: ["patients-list", hospitalId, activeBranchId, page],
    queryFn: () =>
      apiCall("clinical", "GET", `/hospitals/${hospitalId}/branches/${activeBranchId}/patients`),
    staleTime: 0,
    refetchOnMount: true,
    enabled: !!activeBranchId && !isSearching,
  });

  // Hospital-wide search
  const { data: searchRaw, isLoading: searchLoading, isFetching: searchFetching } = useQuery({
    queryKey: ["patients-search", hospitalId, debouncedSearch],
    queryFn: () =>
      apiCall("clinical", "GET", `/hospitals/${hospitalId}/patients/search`, { name: debouncedSearch }),
    staleTime: 30_000,
    enabled: isSearching,
    placeholderData: (prev) => prev,
  });

  // Normalise both response shapes: array, { data: [] }, or { data: { items: [] } }
  const listPayload = (listRaw as { data?: unknown })?.data ?? listRaw;
  const searchPayload = (searchRaw as { data?: unknown })?.data ?? searchRaw;

  const isLoading = isSearching ? searchLoading : listLoading;
  const isFetching = isSearching ? searchFetching : listFetching;
  const patients: PatientRow[] = isSearching
    ? extractList<PatientRow>(searchPayload)
    : extractList<PatientRow>(listPayload);
  const total = patients.length;

  function handleSearchChange(e: React.ChangeEvent<HTMLInputElement>) {
    setSearch(e.target.value);
    setPage(1);
  }

  return (
    <div className="space-y-5">
      {/* Header row */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Patients</h1>
          {!isLoading && activeBranchId && (
            <p className="text-sm text-gray-500 mt-0.5">
              {total} {total === 1 ? "patient" : "patients"} registered
            </p>
          )}
        </div>
        <Button
          onClick={() => router.push("/patients/new")}
          className="bg-green-600 hover:bg-green-700 text-white gap-1.5 shrink-0"
        >
          <UserPlus className="h-4 w-4" />
          New Patient
        </Button>
      </div>

      {/* Branch selector — shown only for admins without a fixed branch */}
      {needsBranchSelector && (
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-gray-700 shrink-0">Branch</label>
          <select
            value={selectedBranchId}
            onChange={(e) => { setSelectedBranchId(e.target.value); setPage(1); }}
            className="rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-green-600/40 focus:border-green-600 transition-colors min-w-[200px]"
          >
            <option value="">Select branch…</option>
            {branches.map((b) => (
              <option key={b.branchId} value={b.branchId}>{b.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Search bar */}
      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
        <Input
          className="pl-9 pr-9"
          placeholder="Search by name…"
          value={search}
          onChange={handleSearchChange}
        />
        {isFetching && (
          <RefreshCw className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 animate-spin" />
        )}
      </div>

      {/* Branch not selected prompt */}
      {needsBranchSelector && !activeBranchId && !isSearching && (
        <div className="bg-white rounded-xl border shadow-sm px-6 py-16 text-center text-sm text-gray-400">
          Select a branch above to view its patients.
        </div>
      )}

      {/* Table card */}
      {(activeBranchId || isSearching) && (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">UHID</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Name</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Mobile</th>
                  <th className="px-4 py-3 w-8" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {isLoading ? (
                  <TableSkeletonRows />
                ) : patients.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-16 text-center text-sm text-gray-400">
                      {debouncedSearch
                        ? `No patients found for "${debouncedSearch}"`
                        : "No patients registered yet. Add your first patient to get started."}
                    </td>
                  </tr>
                ) : (
                  patients.map((p) => (
                    <tr
                      key={p.patientId}
                      onClick={() => router.push(`/patients/${p.patientId}`)}
                      className="hover:bg-gray-50 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 font-mono text-xs text-gray-500 whitespace-nowrap">{p.uhid}</td>
                      <td className="px-4 py-3 font-medium text-gray-900">{p.patientName}</td>
                      <td className="px-4 py-3 tabular-nums text-gray-600 whitespace-nowrap">{p.mobileNumber}</td>
                      <td className="px-4 py-3 text-right">
                        <ChevronRight className="h-4 w-4 text-gray-300 ml-auto" />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function PatientsPage() {
  const user = useAuthStore((s) => s.user);
  if (!user) return null;
  return <PatientsContent hospitalId={user.hospitalId} userBranchId={user.branchId ?? ""} />;
}
