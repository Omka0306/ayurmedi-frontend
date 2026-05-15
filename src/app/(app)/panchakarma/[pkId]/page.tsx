"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Loader2,
  CheckCircle2,
  Plus,
  FileText,
  CalendarDays,
  Clock,
  Leaf,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn, getApiError } from "@/lib/utils";

// ── Types ─────────────────────────────────────────────────────────────────────

type PkStatus = "PLANNED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";
type SessionStatus = "SCHEDULED" | "COMPLETED" | "SKIPPED" | "IN_PROGRESS";

interface MaterialItem {
  inventoryItemId?: string;
  itemName: string;
  quantity: number;
  unit: string;
}

interface PreProcedure {
  snehapanaOil?: string;
  snehapanaQty?: string;
  abhyangaDays?: number;
  swedanaDays?: number;
}

interface Session {
  sessionId: string;
  sessionNumber: number;
  date: string;
  startTime?: string;
  endTime?: string;
  therapistId?: string;
  status: SessionStatus;
  observations?: string;
  doctorNotes?: string;
  vitalsBefore?: { bp?: string; pulse?: number | string };
  vitalsAfter?: { bp?: string; pulse?: number | string };
}

interface PKDetail {
  pkId: string;
  patientId: string;
  procedureType: string;
  totalSessions: number;
  completedSessions: number;
  status: PkStatus;
  startDate?: string;
  endDate?: string;
  preProcedure?: PreProcedure;
  materialsRequired?: MaterialItem[];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const STATUS_STYLE: Record<PkStatus, { label: string; className: string }> = {
  PLANNED:     { label: "Planned",     className: "bg-blue-100 text-blue-700" },
  IN_PROGRESS: { label: "In Progress", className: "bg-yellow-100 text-yellow-700" },
  COMPLETED:   { label: "Completed",   className: "bg-green-100 text-green-700" },
  CANCELLED:   { label: "Cancelled",   className: "bg-gray-100 text-gray-500" },
};

const SESSION_STATUS_STYLE: Record<SessionStatus, { label: string; className: string }> = {
  SCHEDULED:   { label: "Scheduled",   className: "bg-blue-100 text-blue-700" },
  IN_PROGRESS: { label: "In Progress", className: "bg-yellow-100 text-yellow-700" },
  COMPLETED:   { label: "Completed",   className: "bg-green-100 text-green-700" },
  SKIPPED:     { label: "Skipped",     className: "bg-gray-100 text-gray-500" },
};

function safeFormat(d: string | undefined, fmt: string): string {
  if (!d) return "—";
  try { return format(new Date(d), fmt); } catch { return "—"; }
}

function InfoItem({ label, value }: { label: string; value?: string | number }) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">{label}</p>
      <p className="text-sm text-gray-800 mt-0.5">{value ?? "—"}</p>
    </div>
  );
}

// ── Add Session Form ──────────────────────────────────────────────────────────

function AddSessionForm({
  pkId,
  patientId,
  nextSessionNumber,
  onClose,
}: {
  pkId: string;
  patientId: string;
  nextSessionNumber: number;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const today = format(new Date(), "yyyy-MM-dd");

  const [date, setDate] = useState(today);
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [observations, setObservations] = useState("");
  const [doctorNotes, setDoctorNotes] = useState("");
  const [bpBefore, setBpBefore] = useState("");
  const [pulseBefore, setPulseBefore] = useState("");
  const [bpAfter, setBpAfter] = useState("");
  const [pulseAfter, setPulseAfter] = useState("");

  const mutation = useMutation({
    mutationFn: () => {
      const body: Record<string, unknown> = {
        patientId,
        sessionNumber: nextSessionNumber,
        date,
        status: "COMPLETED",
      };
      if (startTime) body.startTime = startTime;
      if (endTime) body.endTime = endTime;
      if (observations.trim()) body.observations = observations.trim();
      if (doctorNotes.trim()) body.doctorNotes = doctorNotes.trim();
      if (bpBefore || pulseBefore) {
        body.vitalsBefore = {
          ...(bpBefore ? { bp: bpBefore } : {}),
          ...(pulseBefore ? { pulse: Number(pulseBefore) } : {}),
        };
      }
      if (bpAfter || pulseAfter) {
        body.vitalsAfter = {
          ...(bpAfter ? { bp: bpAfter } : {}),
          ...(pulseAfter ? { pulse: Number(pulseAfter) } : {}),
        };
      }
      return apiCall("therapy", "POST", `/panchakarma/${pkId}/sessions`, body);
    },
    onSuccess: () => {
      toast.success("Session recorded");
      queryClient.invalidateQueries({ queryKey: ["pk-sessions", pkId] });
      queryClient.invalidateQueries({ queryKey: ["pk-detail", pkId] });
      onClose();
    },
    onError: (err: unknown) => {
      toast.error(getApiError(err, "Failed to add session"));
    },
  });

  return (
    <div className="rounded-xl border border-green-200 bg-green-50 p-4 space-y-4">
      <p className="text-xs font-semibold text-green-800 uppercase tracking-wide">
        Record Session #{nextSessionNumber}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <Label htmlFor="sess-date" className="text-xs">Date *</Label>
          <Input
            id="sess-date"
            type="date"
            value={date}
            max={today}
            onChange={(e) => setDate(e.target.value)}
            required
            className="h-8 text-sm"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="sess-start" className="text-xs">Start Time</Label>
          <Input
            id="sess-start"
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="h-8 text-sm"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="sess-end" className="text-xs">End Time</Label>
          <Input
            id="sess-end"
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className="h-8 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="space-y-1">
          <Label className="text-xs">BP Before</Label>
          <Input placeholder="120/80" value={bpBefore} onChange={(e) => setBpBefore(e.target.value)} className="h-8 text-sm" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Pulse Before</Label>
          <Input type="number" placeholder="72" value={pulseBefore} onChange={(e) => setPulseBefore(e.target.value)} className="h-8 text-sm" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">BP After</Label>
          <Input placeholder="118/76" value={bpAfter} onChange={(e) => setBpAfter(e.target.value)} className="h-8 text-sm" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Pulse After</Label>
          <Input type="number" placeholder="68" value={pulseAfter} onChange={(e) => setPulseAfter(e.target.value)} className="h-8 text-sm" />
        </div>
      </div>

      <div className="space-y-1">
        <Label htmlFor="sess-obs" className="text-xs">Observations</Label>
        <textarea
          id="sess-obs"
          rows={2}
          className="w-full rounded-md border border-input bg-white px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 focus:ring-[#2E7D32]/30 focus:border-[#2E7D32] resize-none"
          placeholder="Patient response, notes…"
          value={observations}
          onChange={(e) => setObservations(e.target.value)}
        />
      </div>

      <div className="space-y-1">
        <Label htmlFor="sess-dn" className="text-xs">Doctor Notes</Label>
        <textarea
          id="sess-dn"
          rows={2}
          className="w-full rounded-md border border-input bg-white px-3 py-2 text-sm shadow-sm outline-none focus:ring-2 focus:ring-[#2E7D32]/30 focus:border-[#2E7D32] resize-none"
          placeholder="Follow-up instructions…"
          value={doctorNotes}
          onChange={(e) => setDoctorNotes(e.target.value)}
        />
      </div>

      <div className="flex items-center gap-2">
        <Button
          size="sm"
          className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white"
          onClick={() => mutation.mutate()}
          disabled={!date || mutation.isPending}
        >
          {mutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />}
          Save Session
        </Button>
        <Button size="sm" variant="outline" onClick={onClose} disabled={mutation.isPending}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

// ── Sessions List ─────────────────────────────────────────────────────────────

function SessionsList({ pkId, canAddSession, patientId, totalSessions }: {
  pkId: string;
  canAddSession: boolean;
  patientId: string;
  totalSessions: number;
}) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["pk-sessions", pkId],
    queryFn: () =>
      apiCall<{ data: Session[] }>("therapy", "GET", `/panchakarma/${pkId}/sessions`)
        .then((r) => r.data),
    staleTime: 30_000,
  });

  const sessions = data ?? [];
  const nextSessionNumber = sessions.length + 1;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">
          Sessions
          <span className="ml-2 text-gray-400 font-normal">
            {sessions.length}/{totalSessions}
          </span>
        </h3>
        {canAddSession && !showAddForm && nextSessionNumber <= totalSessions && (
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 border-[#2E7D32] text-[#2E7D32] hover:bg-[#E8F5E9]"
            onClick={() => setShowAddForm(true)}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Session
          </Button>
        )}
      </div>

      {showAddForm && (
        <AddSessionForm
          pkId={pkId}
          patientId={patientId}
          nextSessionNumber={nextSessionNumber}
          onClose={() => setShowAddForm(false)}
        />
      )}

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-14 rounded-lg" />
          ))}
        </div>
      ) : sessions.length === 0 ? (
        <p className="text-sm text-gray-400 py-4 text-center">No sessions recorded yet.</p>
      ) : (
        <div className="space-y-2">
          {sessions.map((s) => {
            const style = SESSION_STATUS_STYLE[s.status] ?? SESSION_STATUS_STYLE.SCHEDULED;
            const isExpanded = expandedId === s.sessionId;
            const hasDetail = s.observations || s.doctorNotes || s.vitalsBefore || s.vitalsAfter;
            return (
              <div key={s.sessionId} className="bg-white rounded-lg border shadow-sm overflow-hidden">
                <div
                  className={cn(
                    "px-4 py-3 flex items-center justify-between gap-3",
                    hasDetail && "cursor-pointer hover:bg-gray-50 transition-colors"
                  )}
                  onClick={() => hasDetail && setExpandedId(isExpanded ? null : s.sessionId)}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono font-bold text-gray-400 w-6 shrink-0">
                      #{s.sessionNumber}
                    </span>
                    <div>
                      <p className="text-sm font-medium text-gray-800">
                        {safeFormat(s.date, "dd MMM yyyy")}
                        {s.startTime && (
                          <span className="text-gray-400 font-normal ml-2 text-xs">
                            {s.startTime}{s.endTime && ` – ${s.endTime}`}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", style.className)}>
                      {style.label}
                    </span>
                    {hasDetail && (
                      isExpanded
                        ? <ChevronUp className="h-3.5 w-3.5 text-gray-400" />
                        : <ChevronDown className="h-3.5 w-3.5 text-gray-400" />
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-4 pb-4 space-y-3 border-t pt-3">
                    {(s.vitalsBefore || s.vitalsAfter) && (
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        {s.vitalsBefore && (
                          <div>
                            <p className="font-medium text-gray-500 mb-1">Vitals Before</p>
                            {s.vitalsBefore.bp && <p>BP: {s.vitalsBefore.bp}</p>}
                            {s.vitalsBefore.pulse && <p>Pulse: {s.vitalsBefore.pulse}</p>}
                          </div>
                        )}
                        {s.vitalsAfter && (
                          <div>
                            <p className="font-medium text-gray-500 mb-1">Vitals After</p>
                            {s.vitalsAfter.bp && <p>BP: {s.vitalsAfter.bp}</p>}
                            {s.vitalsAfter.pulse && <p>Pulse: {s.vitalsAfter.pulse}</p>}
                          </div>
                        )}
                      </div>
                    )}
                    {s.observations && (
                      <div>
                        <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-1">Observations</p>
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{s.observations}</p>
                      </div>
                    )}
                    {s.doctorNotes && (
                      <div>
                        <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-1">Doctor Notes</p>
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{s.doctorNotes}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function PanchakarmaDetailPage({
  params,
}: {
  params: Promise<{ pkId: string }>;
}) {
  const { pkId } = use(params);
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);

  const { data, isLoading } = useQuery({
    queryKey: ["pk-detail", pkId],
    queryFn: () =>
      apiCall<{ data: PKDetail }>("therapy", "GET", `/panchakarma/${pkId}`)
        .then((r) => r.data),
    staleTime: 30_000,
    enabled: !!pkId,
  });

  const completeMutation = useMutation({
    mutationFn: () => apiCall("therapy", "POST", `/panchakarma/${pkId}/complete`, {}),
    onSuccess: () => {
      toast.success("Treatment marked as completed");
      queryClient.invalidateQueries({ queryKey: ["pk-detail", pkId] });
    },
    onError: (err: unknown) => {
      toast.error(getApiError(err, "Failed to complete treatment"));
    },
  });

  const pdfMutation = useMutation({
    mutationFn: () =>
      apiCall<{ data: { url: string } }>("therapy", "GET", `/panchakarma/${pkId}/report/pdf`)
        .then((r) => r.data),
    onSuccess: (d) => {
      if (d?.url) window.open(d.url, "_blank", "noopener,noreferrer");
      else toast.error("PDF URL not available");
    },
    onError: () => toast.error("Failed to generate PDF report"),
  });

  if (!user) return null;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <Button variant="ghost" size="sm" onClick={() => router.back()} className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <p className="text-sm text-gray-400">Treatment not found.</p>
      </div>
    );
  }

  const pkStyle = STATUS_STYLE[data.status] ?? STATUS_STYLE.PLANNED;
  const canAddSession = data.status === "IN_PROGRESS" || data.status === "PLANNED";
  const canComplete = data.status === "IN_PROGRESS" || data.status === "PLANNED";
  const progress = data.totalSessions > 0
    ? Math.round((data.completedSessions / data.totalSessions) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap">
        <Button variant="ghost" size="sm" onClick={() => router.back()} className="gap-2 -ml-2">
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <Separator orientation="vertical" className="h-5" />
        <div className="flex items-center gap-2">
          <Leaf className="h-5 w-5 text-[#2E7D32]" />
          <h1 className="text-xl font-bold text-gray-900">{data.procedureType}</h1>
          <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium", pkStyle.className)}>
            {pkStyle.label}
          </span>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => pdfMutation.mutate()}
            disabled={pdfMutation.isPending}
            className="gap-1.5"
          >
            {pdfMutation.isPending
              ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
              : <FileText className="h-3.5 w-3.5" />}
            PDF Report
          </Button>
          {canComplete && (
            <Button
              size="sm"
              className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white gap-1.5"
              onClick={() => completeMutation.mutate()}
              disabled={completeMutation.isPending}
            >
              {completeMutation.isPending
                ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                : <CheckCircle2 className="h-3.5 w-3.5" />}
              Mark Complete
            </Button>
          )}
        </div>
      </div>

      {/* Overview card */}
      <div className="bg-white rounded-xl border shadow-sm p-5 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <InfoItem label="Total Sessions" value={data.totalSessions} />
          <InfoItem label="Completed" value={data.completedSessions} />
          <InfoItem label="Start Date" value={safeFormat(data.startDate, "dd MMM yyyy")} />
          <InfoItem label="End Date" value={safeFormat(data.endDate, "dd MMM yyyy")} />
        </div>

        {/* progress */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-xs text-gray-400">Progress</p>
            <p className="text-xs font-semibold text-gray-600">{progress}%</p>
          </div>
          <div className="w-full bg-gray-100 rounded-full h-2">
            <div
              className="bg-[#4CAF50] h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Pre-procedure info */}
        {data.preProcedure && (
          <>
            <Separator />
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Pre-Procedure
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {data.preProcedure.snehapanaOil && (
                  <InfoItem label="Snehapana Oil" value={data.preProcedure.snehapanaOil} />
                )}
                {data.preProcedure.snehapanaQty && (
                  <InfoItem label="Snehapana Qty" value={data.preProcedure.snehapanaQty} />
                )}
                {data.preProcedure.abhyangaDays != null && (
                  <InfoItem label="Abhyanga Days" value={`${data.preProcedure.abhyangaDays} days`} />
                )}
                {data.preProcedure.swedanaDays != null && (
                  <InfoItem label="Swedana Days" value={`${data.preProcedure.swedanaDays} days`} />
                )}
              </div>
            </div>
          </>
        )}

        {/* Materials */}
        {data.materialsRequired && data.materialsRequired.length > 0 && (
          <>
            <Separator />
            <div>
              <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Materials Required
              </p>
              <div className="flex flex-wrap gap-2">
                {data.materialsRequired.map((m, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700"
                  >
                    {m.itemName} — {m.quantity} {m.unit}
                  </span>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Sessions */}
      <div className="bg-white rounded-xl border shadow-sm p-5">
        <SessionsList
          pkId={pkId}
          canAddSession={canAddSession}
          patientId={data.patientId}
          totalSessions={data.totalSessions}
        />
      </div>
    </div>
  );
}
