"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Search, UserPlus, ExternalLink,
  ChevronRight, Tv2, RefreshCw, AlertTriangle,
  CheckCircle2, SkipForward, PhoneCall,
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { useDebounce } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ── Types ─────────────────────────────────────────────────────────────────────
type TokenStatus = "WAITING" | "IN_CONSULTATION" | "COMPLETED" | "SKIPPED";
type Priority = "NORMAL" | "HIGH" | "EMERGENCY";

interface QueueToken {
  tokenId: string;
  displayNumber: string;
  patientName: string;
  doctorName: string;
  status: TokenStatus;
  priority?: Priority;
  estimatedWaitMinutes?: number;
}

interface Doctor {
  doctorId: string;
  name: string;
  specialization?: string;
}

interface PatientResult {
  patientId: string;
  uhid: string;
  patientName: string;
  mobileNumber: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function extractList<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[];
  const obj = raw as Record<string, unknown> | undefined;
  if (Array.isArray(obj?.items)) return obj!.items as T[];
  if (Array.isArray(obj?.data)) return obj!.data as T[];
  return [];
}

const PRIORITY_CONFIG: Record<Priority, { label: string; badge: string; btn: string }> = {
  NORMAL: {
    label: "Normal",
    badge: "bg-gray-100 text-gray-600",
    btn: "border-gray-300 text-gray-600 hover:bg-gray-50",
  },
  HIGH: {
    label: "High",
    badge: "bg-yellow-100 text-yellow-700",
    btn: "border-yellow-400 text-yellow-700 hover:bg-yellow-50",
  },
  EMERGENCY: {
    label: "Emergency",
    badge: "bg-red-100 text-red-700",
    btn: "border-red-400 text-red-700 hover:bg-red-50",
  },
};

function prioritySort(a: QueueToken, b: QueueToken) {
  const order: Record<Priority, number> = { EMERGENCY: 0, HIGH: 1, NORMAL: 2 };
  return order[a.priority ?? "NORMAL"] - order[b.priority ?? "NORMAL"];
}

// ── Token Row ─────────────────────────────────────────────────────────────────
function TokenRow({ token }: { token: QueueToken }) {
  const priority = token.priority ?? "NORMAL";
  const { badge } = PRIORITY_CONFIG[priority];
  return (
    <div className="flex items-center gap-3 py-2.5 px-3 rounded-lg hover:bg-gray-50 transition-colors">
      <span className="flex h-8 w-10 shrink-0 items-center justify-center rounded-md bg-[#E8F5E9] text-[#2E7D32] text-xs font-bold tabular-nums">
        {token.displayNumber}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-gray-800 truncate">{token.patientName}</p>
        <p className="text-xs text-gray-400 truncate">{token.doctorName}</p>
      </div>
      {token.priority && token.priority !== "NORMAL" && (
        <span className={cn("text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0", badge)}>
          {PRIORITY_CONFIG[priority].label}
        </span>
      )}
    </div>
  );
}

// ── Main Content ──────────────────────────────────────────────────────────────
function QueueContent({
  hospitalId,
  branchId,
}: {
  hospitalId: string;
  branchId: string;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();

  // Left panel state
  const [issueDoctorId, setIssueDoctorId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPatient, setSelectedPatient] = useState<PatientResult | null>(null);
  const [priority, setPriority] = useState<Priority>("NORMAL");
  const debouncedSearch = useDebounce(searchQuery, 350);

  // Right panel state
  const [activeTab, setActiveTab] = useState("all");

  // ── Queries ──────────────────────────────────────────────────────────────
  const tokensKey = ["tokens", "today", hospitalId, branchId];

  const { data: doctors = [], isLoading: doctorsLoading } = useQuery({
    queryKey: ["doctors", hospitalId],
    queryFn: () =>
      apiCall("core", "GET", `/hospitals/${hospitalId}/doctors`)
        .then((r) => extractList<Doctor>((r as { data?: unknown }).data)),
    staleTime: 5 * 60_000,
  });

  const {
    data: tokens = [],
    isLoading: tokensLoading,
    dataUpdatedAt,
    refetch: refetchTokens,
  } = useQuery({
    queryKey: tokensKey,
    queryFn: () =>
      apiCall(
        "therapy",
        "GET",
        `/hospitals/${hospitalId}/branches/${branchId}/tokens/today`
      ).then((r) => extractList<QueueToken>((r as { data?: unknown }).data)),
    refetchInterval: 15_000,
    staleTime: 10_000,
  });

  const { data: searchResults = [], isFetching: searching } = useQuery({
    queryKey: ["patients", "search", hospitalId, debouncedSearch],
    queryFn: () =>
      apiCall(
        "clinical",
        "GET",
        `/hospitals/${hospitalId}/patients/search`,
        { q: debouncedSearch }
      ).then((r) => extractList<PatientResult>((r as { data?: unknown }).data)),
    enabled: debouncedSearch.length >= 2 && !selectedPatient,
    staleTime: 30_000,
  });

  // ── Token filtering ──────────────────────────────────────────────────────
  const selectedDoctorName = doctors.find((d) => d.doctorId === activeTab)?.name;
  const filtered = activeTab === "all" ? tokens : tokens.filter((t) => t.doctorName === selectedDoctorName);
  const currentToken = filtered.find((t) => t.status === "IN_CONSULTATION");
  const waitingTokens = filtered.filter((t) => t.status === "WAITING").sort(prioritySort);
  const completedCount = filtered.filter((t) => t.status === "COMPLETED").length;
  const nextToken = waitingTokens[0];

  // ── Optimistic helper ────────────────────────────────────────────────────
  function optimisticUpdate(tokenId: string, update: Partial<QueueToken>) {
    queryClient.setQueryData<{ data: QueueToken[] }>(tokensKey, (old) => {
      if (!old) return old;
      return { ...old, data: old.data.map((t) => (t.tokenId === tokenId ? { ...t, ...update } : t)) };
    });
  }

  // ── Mutations ────────────────────────────────────────────────────────────
  const createToken = useMutation({
    mutationFn: (body: {
      patientId: string;
      doctorId: string;
      patientName: string;
      doctorName: string;
      priority: Priority;
    }) =>
      apiCall<{ data: { tokenId: string; displayNumber: string; status: string; estimatedWaitMinutes?: number } }>(
        "therapy",
        "POST",
        `/hospitals/${hospitalId}/branches/${branchId}/tokens`,
        body
      ),
    onSuccess: (res) => {
      toast.success(`Token #${res.data.displayNumber} issued!`);
      setSelectedPatient(null);
      setSearchQuery("");
      setPriority("NORMAL");
      setIssueDoctorId(null);
      queryClient.invalidateQueries({ queryKey: tokensKey });
    },
    onError: () => toast.error("Failed to issue token. Please try again."),
  });

  const callNext = useMutation({
    mutationFn: (tokenId: string) =>
      apiCall("therapy", "PUT", `/tokens/${tokenId}/call`, {}),
    onMutate: (tokenId) =>
      optimisticUpdate(tokenId, { status: "IN_CONSULTATION" }),
    onError: () => {
      toast.error("Failed to call patient.");
      queryClient.invalidateQueries({ queryKey: tokensKey });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: tokensKey }),
  });

  const skipToken = useMutation({
    mutationFn: (tokenId: string) =>
      apiCall("therapy", "PUT", `/tokens/${tokenId}/skip`, {}),
    onMutate: (tokenId) => optimisticUpdate(tokenId, { status: "SKIPPED" }),
    onError: () => {
      toast.error("Failed to skip.");
      queryClient.invalidateQueries({ queryKey: tokensKey });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: tokensKey }),
  });

  const completeToken = useMutation({
    mutationFn: (tokenId: string) =>
      apiCall("therapy", "PUT", `/tokens/${tokenId}/complete`, {}),
    onMutate: (tokenId) =>
      optimisticUpdate(tokenId, { status: "COMPLETED" }),
    onError: () => {
      toast.error("Failed to mark complete.");
      queryClient.invalidateQueries({ queryKey: tokensKey });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: tokensKey }),
  });

  const isActionBusy =
    callNext.isPending || skipToken.isPending || completeToken.isPending;

  const lastUpdated = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
    : null;

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="flex h-full gap-4 min-h-0">
      {/* ── LEFT: Token Creation ── */}
      <div className="w-[38%] shrink-0 flex flex-col gap-4 overflow-y-auto">
        <div className="bg-white rounded-xl border shadow-sm p-5 space-y-4">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">
            Issue Token
          </h2>

          {/* Doctor selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-500">Doctor</label>
            {doctorsLoading ? (
              <Skeleton className="h-8 w-full rounded-lg" />
            ) : (
              <Select
                value={issueDoctorId ?? ""}
                onValueChange={(v) => setIssueDoctorId(v || null)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select doctor…" />
                </SelectTrigger>
                <SelectContent>
                  {doctors.map((d) => (
                    <SelectItem key={d.doctorId} value={d.doctorId}>
                      {d.name}
                      {d.specialization && (
                        <span className="text-gray-400 ml-1 text-xs">· {d.specialization}</span>
                      )}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {/* Patient search */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-500">Patient</label>

            {selectedPatient ? (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2">
                <div>
                  <p className="text-sm font-semibold text-gray-800">{selectedPatient.patientName}</p>
                  <p className="text-xs text-gray-500">UHID: {selectedPatient.uhid} · {selectedPatient.mobileNumber}</p>
                </div>
                <button
                  onClick={() => setSelectedPatient(null)}
                  className="text-xs text-gray-400 hover:text-gray-600 underline shrink-0"
                >
                  Change
                </button>
              </div>
            ) : (
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 pointer-events-none" />
                <Input
                  className="pl-8 text-sm"
                  placeholder="Search by name or mobile…"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searching && (
                  <RefreshCw className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-400 animate-spin" />
                )}
              </div>
            )}

            {/* Search results */}
            {!selectedPatient && debouncedSearch.length >= 2 && (
              <div className="rounded-lg border bg-white shadow-sm overflow-hidden">
                {searchResults.length === 0 && !searching ? (
                  <div className="px-4 py-3 space-y-2">
                    <p className="text-xs text-gray-400">No patient found for &ldquo;{debouncedSearch}&rdquo;</p>
                    <button
                      onClick={() => router.push("/patients?new=true")}
                      className="flex items-center gap-1.5 text-xs font-medium text-[#2E7D32] hover:underline"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      Register New Patient
                    </button>
                  </div>
                ) : (
                  <div className="divide-y max-h-44 overflow-y-auto">
                    {searchResults.map((p) => (
                      <button
                        key={p.patientId}
                        onClick={() => { setSelectedPatient(p); setSearchQuery(""); }}
                        className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 text-left transition-colors"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-800 truncate">{p.patientName}</p>
                          <p className="text-xs text-gray-400">UHID: {p.uhid} · {p.mobileNumber}</p>
                        </div>
                        <ChevronRight className="h-3.5 w-3.5 text-gray-300 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Priority selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-500">Priority</label>
            <div className="flex gap-2">
              {(["NORMAL", "HIGH", "EMERGENCY"] as Priority[]).map((p) => (
                <button
                  key={p}
                  onClick={() => setPriority(p)}
                  className={cn(
                    "flex-1 py-1.5 rounded-lg border text-xs font-semibold transition-colors",
                    priority === p
                      ? p === "EMERGENCY"
                        ? "bg-red-500 border-red-500 text-white"
                        : p === "HIGH"
                        ? "bg-yellow-400 border-yellow-400 text-white"
                        : "bg-gray-700 border-gray-700 text-white"
                      : PRIORITY_CONFIG[p].btn
                  )}
                >
                  {PRIORITY_CONFIG[p].label}
                </button>
              ))}
            </div>
          </div>

          {/* Issue button */}
          <Button
            onClick={() => {
              if (!issueDoctorId) { toast.error("Please select a doctor."); return; }
              if (!selectedPatient) { toast.error("Please select a patient."); return; }
              const doctor = doctors.find((d) => d.doctorId === issueDoctorId);
              createToken.mutate({
                patientId: selectedPatient.patientId,
                doctorId: issueDoctorId,
                patientName: selectedPatient.patientName,
                doctorName: doctor?.name ?? "",
                priority,
              });
            }}
            disabled={createToken.isPending || !issueDoctorId || !selectedPatient}
            className="w-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-semibold h-10"
          >
            {createToken.isPending ? (
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Issue Token
          </Button>
        </div>
      </div>

      {/* ── RIGHT: Live Queue Board ── */}
      <div className="flex-1 flex flex-col gap-4 min-w-0 overflow-y-auto">
        {/* Header row */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-gray-900">Live Queue</h2>
            {lastUpdated && (
              <span className="text-xs text-gray-400 flex items-center gap-1">
                <RefreshCw className="h-3 w-3" />
                {lastUpdated}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetchTokens()}
              className="h-8 gap-1.5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => window.open("/queue/display", "_blank")}
              className="h-8 gap-1.5 text-[#2E7D32] border-[#2E7D32] hover:bg-green-50"
            >
              <Tv2 className="h-3.5 w-3.5" />
              Display Screen
            </Button>
          </div>
        </div>

        {/* Doctor filter tabs */}
        {doctors.length > 0 && (
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v ?? "all")}>
            <TabsList variant="line" className="h-auto flex-wrap gap-1">
              <TabsTrigger value="all">All Doctors</TabsTrigger>
              {doctors.map((d) => (
                <TabsTrigger key={d.doctorId} value={d.doctorId}>
                  {d.name}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        )}

        {tokensLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-48 w-full rounded-xl" />
          </div>
        ) : (
          <>
            {/* Current token + action buttons */}
            <div className="bg-white rounded-xl border shadow-sm p-5">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                {/* Current token display */}
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                    Now Serving
                  </p>
                  {currentToken ? (
                    <div className="flex items-center gap-4">
                      <div className="flex items-center justify-center h-20 w-28 rounded-xl bg-[#E8F5E9] border-2 border-[#2E7D32]">
                        <span className="text-3xl font-black text-[#2E7D32] tabular-nums tracking-tight">
                          {currentToken.displayNumber}
                        </span>
                      </div>
                      <div>
                        <p className="text-base font-bold text-gray-900">{currentToken.patientName}</p>
                        <p className="text-sm text-gray-500">{currentToken.doctorName}</p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center h-20 w-28 rounded-xl bg-gray-50 border-2 border-dashed border-gray-200">
                      <span className="text-2xl font-black text-gray-300">—</span>
                    </div>
                  )}
                </div>

                {/* Action buttons */}
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Button
                    onClick={() => nextToken && callNext.mutate(nextToken.tokenId)}
                    disabled={!nextToken || isActionBusy}
                    className="gap-2 bg-[#2E7D32] hover:bg-[#1B5E20] text-white"
                  >
                    <PhoneCall className="h-4 w-4" />
                    Call Next
                    {nextToken && (
                      <span className="ml-1 font-mono text-xs opacity-75">
                        #{nextToken.displayNumber}
                      </span>
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => currentToken && skipToken.mutate(currentToken.tokenId)}
                    disabled={!currentToken || isActionBusy}
                    className="gap-2 border-yellow-400 text-yellow-700 hover:bg-yellow-50"
                  >
                    <SkipForward className="h-4 w-4" />
                    Skip
                  </Button>
                  <Button
                    variant="outline"
                    onClick={() => currentToken && completeToken.mutate(currentToken.tokenId)}
                    disabled={!currentToken || isActionBusy}
                    className="gap-2 border-green-400 text-green-700 hover:bg-green-50"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Complete
                  </Button>
                </div>
              </div>

              {/* Stats row */}
              <div className="mt-4 flex gap-4 pt-4 border-t text-sm">
                <span className="text-gray-500">
                  <span className="font-bold text-yellow-600">{waitingTokens.length}</span> waiting
                </span>
                <span className="text-gray-500">
                  <span className="font-bold text-green-600">{completedCount}</span> completed today
                </span>
                {tokens.filter((t) => t.status === "SKIPPED").length > 0 && (
                  <span className="text-gray-500">
                    <span className="font-bold text-gray-500">
                      {tokens.filter((t) => t.status === "SKIPPED").length}
                    </span> skipped
                  </span>
                )}
              </div>
            </div>

            {/* Waiting queue list */}
            <div className="bg-white rounded-xl border shadow-sm">
              <div className="px-5 py-3 border-b flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-700">
                  Waiting Queue
                </h3>
                {waitingTokens.some((t) => t.priority === "EMERGENCY") && (
                  <span className="flex items-center gap-1 text-xs font-semibold text-red-600">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Emergency patient waiting
                  </span>
                )}
              </div>

              {waitingTokens.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center gap-2">
                  <CheckCircle2 className="h-8 w-8 text-gray-200" />
                  <p className="text-sm text-gray-400">No patients waiting</p>
                </div>
              ) : (
                <div className="divide-y px-2 py-1 max-h-80 overflow-y-auto">
                  {waitingTokens.map((token) => (
                    <TokenRow key={token.tokenId} token={token} />
                  ))}
                </div>
              )}
            </div>
          </>
        )}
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

function QueueWrapper({ hospitalId, userBranchId }: { hospitalId: string; userBranchId: string }) {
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
          Select a branch above to view the queue.
        </div>
      ) : (
        <QueueContent hospitalId={hospitalId} branchId={activeBranchId} />
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function QueuePage() {
  const user = useAuthStore((s) => s.user);
  if (!user) return null;

  return (
    <QueueWrapper hospitalId={user.hospitalId} userBranchId={user.branchId ?? ""} />
  );
}
