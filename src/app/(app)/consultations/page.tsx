"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  RefreshCw,
  AlertTriangle,
  Stethoscope,
  Clock,
  CheckCircle2,
  UserRound,
  Plus,
} from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

// ── Types ─────────────────────────────────────────────────────────────────────

type TokenStatus = "WAITING" | "IN_CONSULTATION" | "COMPLETED" | "SKIPPED";

interface QueueToken {
  tokenId: string;
  displayNumber: string;
  patientName: string;
  doctorName: string;
  status: TokenStatus;
}

interface TokensResponse {
  data: QueueToken[];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: TokenStatus }) {
  switch (status) {
    case "WAITING":
      return (
        <span className="inline-flex items-center rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-700">
          Waiting
        </span>
      );
    case "IN_CONSULTATION":
      return (
        <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
          In Consultation
        </span>
      );
    case "COMPLETED":
      return (
        <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
          Completed
        </span>
      );
    case "SKIPPED":
      return (
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">
          Skipped
        </span>
      );
  }
}

function TableSkeletonRows() {
  return (
    <>
      {Array.from({ length: 6 }).map((_, i) => (
        <tr key={i}>
          <td className="px-4 py-3"><Skeleton className="h-4 w-12" /></td>
          <td className="px-4 py-3"><Skeleton className="h-4 w-36" /></td>
          <td className="px-4 py-3"><Skeleton className="h-5 w-24 rounded-full" /></td>
          <td className="px-4 py-3"><Skeleton className="h-8 w-24 rounded-lg" /></td>
        </tr>
      ))}
    </>
  );
}

// ── Main content ──────────────────────────────────────────────────────────────

function ConsultationsContent({
  hospitalId,
  branchId,
  doctorName,
}: {
  hospitalId: string;
  branchId: string;
  doctorName: string;
}) {
  const router = useRouter();

  const { data: tokens = [], isLoading, isFetching, dataUpdatedAt } = useQuery<QueueToken[]>({
    queryKey: ["tokens", "today", hospitalId, branchId],
    queryFn: () =>
      apiCall<TokensResponse>(
        "therapy",
        "GET",
        `/hospitals/${hospitalId}/branches/${branchId}/tokens/today`
      ).then((r) => r.data),
    refetchInterval: 30_000,
    staleTime: 20_000,
  });

  const myTokens = tokens.filter((t) =>
    t.doctorName.toLowerCase().includes(doctorName.toLowerCase())
  );

  const waitingCount = myTokens.filter((t) => t.status === "WAITING").length;
  const inConsultCount = myTokens.filter((t) => t.status === "IN_CONSULTATION").length;
  const completedCount = myTokens.filter((t) => t.status === "COMPLETED").length;

  const lastUpdated = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">My Consultations</h1>
          {lastUpdated && (
            <p className="text-sm text-gray-400 mt-0.5 flex items-center gap-1">
              <RefreshCw className={`h-3 w-3 ${isFetching ? "animate-spin" : ""}`} />
              Updated at {lastUpdated}
            </p>
          )}
        </div>
        <Button
          className="bg-green-600 hover:bg-green-700 text-white gap-1.5 shrink-0"
          onClick={() => router.push("/patients")}
        >
          <Plus className="h-4 w-4" />
          New Consultation
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border shadow-sm p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-yellow-50">
            <Clock className="h-5 w-5 text-yellow-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 tabular-nums">{waitingCount}</p>
            <p className="text-xs text-gray-500">Waiting</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border shadow-sm p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50">
            <Stethoscope className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 tabular-nums">{inConsultCount}</p>
            <p className="text-xs text-gray-500">In Consultation</p>
          </div>
        </div>
        <div className="bg-white rounded-xl border shadow-sm p-4 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-50">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
          </div>
          <div>
            <p className="text-2xl font-bold text-gray-900 tabular-nums">{completedCount}</p>
            <p className="text-xs text-gray-500">Completed</p>
          </div>
        </div>
      </div>

      {/* Queue table */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Token
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Patient Name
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
                <TableSkeletonRows />
              ) : myTokens.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-16 text-center text-sm text-gray-400">
                    <UserRound className="h-8 w-8 mx-auto mb-2 text-gray-200" />
                    No patients in your queue today.
                  </td>
                </tr>
              ) : (
                myTokens.map((token) => (
                  <tr key={token.tokenId} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-gray-700">
                      #{token.displayNumber}
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900">
                      {token.patientName}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={token.status} />
                    </td>
                    <td className="px-4 py-3">
                      {(token.status === "WAITING" || token.status === "IN_CONSULTATION") && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push("/patients")}
                        >
                          View Patient
                        </Button>
                      )}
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

// ── Branch selector wrapper ───────────────────────────────────────────────────

interface Branch { branchId: string; name: string }

function extractBranches(raw: unknown): Branch[] {
  if (Array.isArray(raw)) return raw as Branch[];
  const obj = (raw as { data?: unknown } | undefined)?.data;
  if (Array.isArray(obj)) return obj as Branch[];
  const nested = obj as Record<string, unknown> | undefined;
  if (Array.isArray(nested?.items)) return nested!.items as Branch[];
  return [];
}

function ConsultationsWrapper({
  hospitalId,
  userBranchId,
  doctorName,
}: {
  hospitalId: string;
  userBranchId: string;
  doctorName: string;
}) {
  const [selectedBranchId, setSelectedBranchId] = useState("");
  const needsSelector = !userBranchId;

  const { data: branchesRaw } = useQuery({
    queryKey: ["branches", hospitalId],
    queryFn: () => apiCall("core", "GET", `/hospitals/${hospitalId}/branches`),
    staleTime: 10 * 60_000,
    enabled: needsSelector,
  });

  const branches = extractBranches(branchesRaw);
  const activeBranchId = userBranchId || selectedBranchId;

  return (
    <div className="space-y-4">
      {needsSelector && (
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-gray-700 shrink-0">Branch</label>
          <select
            value={selectedBranchId}
            onChange={(e) => setSelectedBranchId(e.target.value)}
            className="rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-green-600/40 focus:border-green-600 transition-colors min-w-[200px]"
          >
            <option value="">Select branch…</option>
            {branches.map((b) => (
              <option key={b.branchId} value={b.branchId}>{b.name}</option>
            ))}
          </select>
        </div>
      )}

      {!activeBranchId ? (
        <div className="rounded-xl border-2 border-dashed border-gray-200 py-20 text-center text-sm text-gray-400">
          Select a branch above to view consultations.
        </div>
      ) : (
        <ConsultationsContent
          hospitalId={hospitalId}
          branchId={activeBranchId}
          doctorName={doctorName}
        />
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ConsultationsPage() {
  const user = useAuthStore((s) => s.user);
  if (!user) return null;

  return (
    <ConsultationsWrapper
      hospitalId={user.hospitalId}
      userBranchId={user.branchId ?? ""}
      doctorName={user.name}
    />
  );
}
