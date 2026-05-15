"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Phone,
  User,
  Stethoscope,
  FileText,
  Receipt,
  Leaf,
  Clock,
  Plus,
  X,
  Loader2,
  CalendarDays,
  Droplets,
  MapPin,
  UserCheck,
  ClipboardList,
} from "lucide-react";
import { format, differenceInYears, formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { getApiError } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";

// ── Types ─────────────────────────────────────────────────────────────────────

interface PatientDetail {
  patientId: string;
  uhid: string;
  patientName: string;
  mobileNumber: string;
  gender?: string;
  bloodGroup?: string;
  createdAt: string;
  formData?: {
    formTemplateId: string;
    formVersion: number;
    responses: Record<string, unknown>;
  };
}

interface ConsultationRow {
  consultId: string;
  date: string;
  doctorName: string;
  chiefComplaint: string;
  status: "IN_PROGRESS" | "COMPLETED";
}

interface PrescriptionRow {
  prescriptionId: string;
  date: string;
  medicinesCount: number;
  followUpDate?: string;
  doctorName?: string;
}

interface BillRow {
  billId: string;
  date: string;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  status: "PENDING" | "PARTIAL" | "PAID";
}

interface PanchakarmaRow {
  pkId: string;
  procedure: string;
  totalSessions: number;
  completedSessions?: number;
  status: "ACTIVE" | "COMPLETED" | "CANCELLED";
}

interface HistoryEntry {
  historyId: string;
  date: string;
  type: string;
  description: string;
  doctorName?: string;
}

interface LifestyleAssessment {
  dietType?: string;
  mealFrequency?: string;
  appetite?: string;
  waterIntake?: string;
  exerciseLevel?: string;
  exerciseType?: string;
  sleepHours?: string;
  sleepQuality?: string;
  smokingStatus?: string;
  alcoholStatus?: string;
  tobaccoStatus?: string;
  stressLevel?: string;
  occupation?: string;
  notes?: string;
}

interface ClinicalExamination {
  nadi?: string;         // pulse characteristics
  mala?: string;         // stool
  mutra?: string;        // urine
  jihva?: string;        // tongue
  shabda?: string;       // voice
  sparsha?: string;      // skin texture
  drik?: string;         // eyes
  aakruti?: string;      // build/appearance
  bpSystolic?: string;
  bpDiastolic?: string;
  pulseRate?: string;
  temperature?: string;
  weight?: string;
  height?: string;
  notes?: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatINR(amount: number): string {
  return "₹" + amount.toLocaleString("en-IN");
}

function safeFormat(dateStr: string | undefined, fmt: string): string {
  if (!dateStr) return "—";
  try {
    return format(new Date(dateStr), fmt);
  } catch {
    return "—";
  }
}

// ── Skeleton components ───────────────────────────────────────────────────────

function HeaderSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-4 w-24" />
      <div className="flex items-center gap-3">
        <Skeleton className="h-6 w-20 rounded-full" />
        <Skeleton className="h-8 w-48" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-5 w-14 rounded-full" />
        <Skeleton className="h-5 w-12 rounded-full" />
      </div>
      <Skeleton className="h-4 w-32" />
    </div>
  );
}

function TableSkeletonRows({ cols, rows = 5 }: { cols: number; rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i}>
          {Array.from({ length: cols }).map((__, j) => (
            <td key={j} className="px-4 py-3">
              <Skeleton className="h-4 w-full max-w-[120px]" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

// ── EmptyState ────────────────────────────────────────────────────────────────

function EmptyState({ message }: { message: string }) {
  return (
    <tr>
      <td colSpan={99} className="px-4 py-16 text-center text-sm text-gray-400">
        <ClipboardList className="h-8 w-8 mx-auto mb-2 text-gray-200" />
        {message}
      </td>
    </tr>
  );
}

// ── TableWrapper ──────────────────────────────────────────────────────────────

function TableWrapper({
  headers,
  children,
}: {
  headers: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {headers.map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">{children}</tbody>
        </table>
      </div>
    </div>
  );
}

// ── Overview Tab ──────────────────────────────────────────────────────────────

function OverviewTab({ patient }: { patient: PatientDetail }) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Patient Details card */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-gray-700">
              <User className="h-4 w-4 text-green-600" />
              Patient Details
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="space-y-3 text-sm">
              {patient.gender && (
                <div className="flex items-start gap-2">
                  <User className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
                  <div>
                    <dt className="text-xs text-gray-400 uppercase tracking-wide">Gender</dt>
                    <dd className="text-gray-700 font-medium capitalize">{patient.gender.toLowerCase()}</dd>
                  </div>
                </div>
              )}
              {patient.bloodGroup && (
                <div className="flex items-start gap-2">
                  <Droplets className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
                  <div>
                    <dt className="text-xs text-gray-400 uppercase tracking-wide">Blood Group</dt>
                    <dd className="text-gray-700 font-medium">{patient.bloodGroup}</dd>
                  </div>
                </div>
              )}
              <Separator />
              <div className="flex items-start gap-2">
                <CalendarDays className="h-4 w-4 text-gray-400 mt-0.5 shrink-0" />
                <div>
                  <dt className="text-xs text-gray-400 uppercase tracking-wide">Registered</dt>
                  <dd className="text-gray-700 font-medium">{safeFormat(patient.createdAt, "dd MMM yyyy")}</dd>
                </div>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* Intake form responses card */}
        {patient.formData && Object.keys(patient.formData.responses).length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-gray-700">
                <ClipboardList className="h-4 w-4 text-green-600" />
                Intake Responses
              </CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-2 text-sm">
                {Object.entries(patient.formData.responses).map(([key, val]) => (
                  <div key={key} className="flex justify-between gap-4">
                    <dt className="text-gray-500 capitalize">{key.replace(/_/g, " ")}</dt>
                    <dd className="font-medium text-gray-800 text-right">{String(val)}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        )}
      </div>

      <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50 px-5 py-5 text-center text-sm text-gray-400">
        Use the tabs above to view consultations, prescriptions, billing, panchakarma treatments, and history.
      </div>
    </div>
  );
}

// ── Consultations Tab ─────────────────────────────────────────────────────────

function ConsultationsTab({
  patientId,
  consultations,
  isLoading,
}: {
  patientId: string;
  consultations: ConsultationRow[];
  isLoading: boolean;
}) {
  const router = useRouter();

  return (
    <TableWrapper headers={["Date", "Doctor", "Chief Complaint", "Status", "Action"]}>
      {isLoading ? (
        <TableSkeletonRows cols={5} />
      ) : consultations.length === 0 ? (
        <EmptyState message="No consultations recorded yet." />
      ) : (
        consultations.map((row) => (
          <tr key={row.consultId} className="hover:bg-gray-50 transition-colors">
            <td className="px-4 py-3 whitespace-nowrap text-gray-600 tabular-nums">
              {safeFormat(row.date, "dd MMM yyyy")}
            </td>
            <td className="px-4 py-3 text-gray-700">{row.doctorName}</td>
            <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{row.chiefComplaint}</td>
            <td className="px-4 py-3">
              {row.status === "IN_PROGRESS" ? (
                <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                  In Progress
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                  Completed
                </span>
              )}
            </td>
            <td className="px-4 py-3">
              <Button
                variant="outline"
                size="xs"
                onClick={() => router.push(`/consultations/${row.consultId}`)}
              >
                View
              </Button>
            </td>
          </tr>
        ))
      )}
    </TableWrapper>
  );
}

// ── Prescriptions Tab ─────────────────────────────────────────────────────────

function PrescriptionsTab({
  prescriptions,
  isLoading,
}: {
  prescriptions: PrescriptionRow[];
  isLoading: boolean;
}) {
  const router = useRouter();

  return (
    <TableWrapper headers={["Date", "Doctor", "Medicines", "Follow-up", "Actions"]}>
      {isLoading ? (
        <TableSkeletonRows cols={5} />
      ) : prescriptions.length === 0 ? (
        <EmptyState message="No prescriptions issued yet." />
      ) : (
        prescriptions.map((row) => (
          <tr key={row.prescriptionId} className="hover:bg-gray-50 transition-colors">
            <td className="px-4 py-3 whitespace-nowrap text-gray-600 tabular-nums">
              {safeFormat(row.date, "dd MMM yyyy")}
            </td>
            <td className="px-4 py-3 text-gray-700">{row.doctorName ?? "—"}</td>
            <td className="px-4 py-3 text-gray-600">{row.medicinesCount} medicine{row.medicinesCount !== 1 ? "s" : ""}</td>
            <td className="px-4 py-3 text-gray-600 tabular-nums whitespace-nowrap">
              {row.followUpDate ? safeFormat(row.followUpDate, "dd MMM yyyy") : "—"}
            </td>
            <td className="px-4 py-3">
              <Button
                variant="outline"
                size="xs"
                onClick={() => router.push(`/prescriptions/${row.prescriptionId}`)}
              >
                View Details
              </Button>
            </td>
          </tr>
        ))
      )}
    </TableWrapper>
  );
}

// ── Billing Tab ───────────────────────────────────────────────────────────────

function BillingTab({
  bills,
  isLoading,
}: {
  bills: BillRow[];
  isLoading: boolean;
}) {
  const router = useRouter();

  function billStatusBadge(status: BillRow["status"]) {
    switch (status) {
      case "PAID":
        return (
          <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
            Paid
          </span>
        );
      case "PARTIAL":
        return (
          <span className="inline-flex items-center rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-700">
            Partial
          </span>
        );
      case "PENDING":
        return (
          <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
            Pending
          </span>
        );
    }
  }

  return (
    <TableWrapper headers={["Date", "Total", "Paid", "Balance", "Status", "Actions"]}>
      {isLoading ? (
        <TableSkeletonRows cols={6} />
      ) : bills.length === 0 ? (
        <EmptyState message="No bills generated yet." />
      ) : (
        bills.map((row) => (
          <tr key={row.billId} className="hover:bg-gray-50 transition-colors">
            <td className="px-4 py-3 whitespace-nowrap text-gray-600 tabular-nums">
              {safeFormat(row.date, "dd MMM yyyy")}
            </td>
            <td className="px-4 py-3 text-gray-700 tabular-nums font-medium">
              {formatINR(row.totalAmount)}
            </td>
            <td className="px-4 py-3 text-green-700 tabular-nums font-medium">
              {formatINR(row.paidAmount)}
            </td>
            <td className="px-4 py-3 tabular-nums font-medium"
              style={{ color: row.balanceAmount > 0 ? "#b91c1c" : "#15803d" }}>
              {formatINR(row.balanceAmount)}
            </td>
            <td className="px-4 py-3">{billStatusBadge(row.status)}</td>
            <td className="px-4 py-3">
              <Button
                variant="outline"
                size="xs"
                onClick={() => router.push(`/billing/${row.billId}`)}
              >
                View
              </Button>
            </td>
          </tr>
        ))
      )}
    </TableWrapper>
  );
}

// ── Panchakarma Tab ───────────────────────────────────────────────────────────

function PanchakarmaTab({
  panchakarma,
  isLoading,
}: {
  panchakarma: PanchakarmaRow[];
  isLoading: boolean;
}) {
  const router = useRouter();

  function pkStatusBadge(status: PanchakarmaRow["status"]) {
    switch (status) {
      case "ACTIVE":
        return (
          <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
            Active
          </span>
        );
      case "COMPLETED":
        return (
          <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
            Completed
          </span>
        );
      case "CANCELLED":
        return (
          <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
            Cancelled
          </span>
        );
    }
  }

  return (
    <TableWrapper headers={["Procedure", "Sessions", "Completed", "Status", "Actions"]}>
      {isLoading ? (
        <TableSkeletonRows cols={5} />
      ) : panchakarma.length === 0 ? (
        <EmptyState message="No panchakarma treatments recorded." />
      ) : (
        panchakarma.map((row) => (
          <tr key={row.pkId} className="hover:bg-gray-50 transition-colors">
            <td className="px-4 py-3 text-gray-700 font-medium">{row.procedure}</td>
            <td className="px-4 py-3 text-gray-600 tabular-nums">{row.totalSessions}</td>
            <td className="px-4 py-3 text-gray-600 tabular-nums">
              {row.completedSessions ?? 0} / {row.totalSessions}
            </td>
            <td className="px-4 py-3">{pkStatusBadge(row.status)}</td>
            <td className="px-4 py-3">
              <Button
                variant="outline"
                size="xs"
                onClick={() => router.push(`/panchakarma/${row.pkId}`)}
              >
                View
              </Button>
            </td>
          </tr>
        ))
      )}
    </TableWrapper>
  );
}

// ── History Tab ───────────────────────────────────────────────────────────────

const historyTypeConfig: Record<string, { color: string; label: string }> = {
  CONSULTATION: { color: "border-blue-400 bg-blue-50", label: "Consultation" },
  NOTE: { color: "border-gray-300 bg-gray-50", label: "Note" },
  PRESCRIPTION: { color: "border-green-400 bg-green-50", label: "Prescription" },
  BILLING: { color: "border-yellow-400 bg-yellow-50", label: "Billing" },
  PANCHAKARMA: { color: "border-purple-400 bg-purple-50", label: "Panchakarma" },
};

function getHistoryStyle(type: string) {
  return historyTypeConfig[type] ?? { color: "border-gray-300 bg-gray-50", label: type };
}

function HistoryTab({
  patientId,
  history,
  isLoading,
  onNoteAdded,
}: {
  patientId: string;
  history: HistoryEntry[];
  isLoading: boolean;
  onNoteAdded: () => void;
}) {
  const user = useAuthStore((s) => s.user);
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteText, setNoteText] = useState("");

  const addNoteMutation = useMutation({
    mutationFn: () =>
      apiCall(
        "clinical",
        "POST",
        `/patients/${patientId}/history`,
        { historyType: "VISIT_NOTE", note: noteText, attachments: [] }
      ),
    onSuccess: () => {
      toast.success("Note added successfully");
      setNoteText("");
      setShowNoteForm(false);
      onNoteAdded();
    },
    onError: (err: unknown) => {
      toast.error(getApiError(err, "Failed to add note"));
    },
  });

  return (
    <div className="space-y-4">
      {/* Top action row */}
      <div className="flex items-center justify-end">
        {!showNoteForm ? (
          <Button
            size="sm"
            className="bg-green-600 hover:bg-green-700 text-white gap-1.5"
            onClick={() => setShowNoteForm(true)}
          >
            <Plus className="h-4 w-4" />
            Add Note
          </Button>
        ) : null}
      </div>

      {/* Inline note form */}
      {showNoteForm && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 space-y-3">
          <p className="text-sm font-semibold text-green-800">New Clinical Note</p>
          <textarea
            rows={4}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Type your note here…"
            className="w-full rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors resize-none"
          />
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              className="bg-green-600 hover:bg-green-700 text-white"
              onClick={() => addNoteMutation.mutate()}
              disabled={!noteText.trim() || addNoteMutation.isPending}
            >
              {addNoteMutation.isPending && (
                <Loader2 className="h-3.5 w-3.5 mr-1 animate-spin" />
              )}
              Save Note
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setShowNoteForm(false);
                setNoteText("");
              }}
              disabled={addNoteMutation.isPending}
            >
              <X className="h-3.5 w-3.5 mr-1" />
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Timeline */}
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex gap-3 p-4 rounded-xl border">
              <Skeleton className="h-4 w-1 rounded-full" />
              <div className="space-y-2 flex-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-full" />
              </div>
            </div>
          ))}
        </div>
      ) : history.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center text-sm text-gray-400 gap-2">
          <Clock className="h-8 w-8 text-gray-200" />
          No history recorded yet.
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((entry) => {
            const style = getHistoryStyle(entry.type);
            return (
              <div
                key={entry.historyId}
                className={`rounded-xl border-l-4 border border-gray-100 p-4 ${style.color}`}
              >
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      {style.label}
                    </span>
                    {entry.doctorName && (
                      <>
                        <span className="text-gray-300">·</span>
                        <span className="text-xs text-gray-500">{entry.doctorName}</span>
                      </>
                    )}
                  </div>
                  <span className="text-xs text-gray-400 tabular-nums whitespace-nowrap">
                    {safeFormat(entry.date, "dd MMM yyyy, hh:mm a")}
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-gray-700 leading-relaxed">{entry.description}</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Lifestyle Assessment Tab ──────────────────────────────────────────────────

const DIET_OPTIONS = ["Vegetarian", "Non-Vegetarian", "Vegan", "Eggetarian"];
const EXERCISE_OPTIONS = ["Sedentary", "Light", "Moderate", "Heavy"];
const SLEEP_QUALITY_OPTIONS = ["Poor", "Average", "Good", "Excellent"];
const MEAL_FREQ_OPTIONS = ["1–2 times", "3 times", "4+ times", "Irregular"];
const WATER_OPTIONS = ["< 1L", "1–2L", "2–3L", "> 3L"];
const STRESS_OPTIONS = ["Low", "Moderate", "High", "Very High"];

function LifestyleFieldRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex items-start justify-between gap-4 py-2 border-b border-gray-50 last:border-0">
      <dt className="text-xs text-gray-500 font-medium min-w-[140px]">{label}</dt>
      <dd className="text-sm text-gray-800 text-right">{value}</dd>
    </div>
  );
}

function LifestyleTab({
  patientId,
  data,
  isLoading,
  onSaved,
}: {
  patientId: string;
  data: LifestyleAssessment | null | undefined;
  isLoading: boolean;
  onSaved: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<LifestyleAssessment>({});

  function startEdit() {
    setForm(data ?? {});
    setEditing(true);
  }

  const mutation = useMutation({
    mutationFn: () =>
      apiCall("clinical", "PUT", `/patients/${patientId}/lifestyle-assessment`, form),
    onSuccess: () => {
      toast.success("Lifestyle assessment saved");
      setEditing(false);
      onSaved();
    },
    onError: (err: unknown) => {
      toast.error(getApiError(err, "Failed to save"));
    },
  });

  function field(key: keyof LifestyleAssessment, label: string, options?: string[]) {
    return (
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-gray-600">{label}</label>
        {options ? (
          <select
            value={form[key] ?? ""}
            onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
            className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors"
          >
            <option value="">Select…</option>
            {options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        ) : (
          <input
            value={form[key] ?? ""}
            onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
            placeholder={`Enter ${label.toLowerCase()}`}
            className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors"
          />
        )}
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full rounded-lg" />)}
      </div>
    );
  }

  if (editing) {
    return (
      <div className="space-y-5">
        <div className="bg-white rounded-xl border shadow-sm p-5 space-y-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Ahara (Diet)</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field("dietType", "Diet Type", DIET_OPTIONS)}
            {field("mealFrequency", "Meal Frequency", MEAL_FREQ_OPTIONS)}
            {field("appetite", "Appetite", ["Good", "Moderate", "Low", "Excessive"])}
            {field("waterIntake", "Water Intake", WATER_OPTIONS)}
          </div>

          <Separator />
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Vihara (Lifestyle)</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field("exerciseLevel", "Exercise Level", EXERCISE_OPTIONS)}
            {field("exerciseType", "Exercise Type")}
            {field("occupation", "Occupation")}
          </div>

          <Separator />
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Nidra (Sleep)</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field("sleepHours", "Sleep Hours", ["< 5 hrs", "5–6 hrs", "6–7 hrs", "7–8 hrs", "> 8 hrs"])}
            {field("sleepQuality", "Sleep Quality", SLEEP_QUALITY_OPTIONS)}
          </div>

          <Separator />
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Vyasana / Stress</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {field("smokingStatus", "Smoking", ["None", "Occasional", "Regular"])}
            {field("alcoholStatus", "Alcohol", ["None", "Occasional", "Regular"])}
            {field("tobaccoStatus", "Tobacco", ["None", "Occasional", "Regular"])}
            {field("stressLevel", "Stress Level", STRESS_OPTIONS)}
          </div>

          <Separator />
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-600">Additional Notes</label>
            <textarea
              rows={3}
              value={form.notes ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Any relevant lifestyle notes…"
              className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors resize-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            className="bg-green-600 hover:bg-green-700 text-white"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
          >
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
            Save Assessment
          </Button>
          <Button variant="outline" onClick={() => setEditing(false)} disabled={mutation.isPending}>
            <X className="h-4 w-4 mr-1" /> Cancel
          </Button>
        </div>
      </div>
    );
  }

  const hasData = data && Object.values(data).some(Boolean);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <Button size="sm" variant="outline" className="gap-1.5" onClick={startEdit}>
          {hasData ? <><Plus className="h-3.5 w-3.5" />Edit</> : <><Plus className="h-3.5 w-3.5" />Add Assessment</>}
        </Button>
      </div>

      {!hasData ? (
        <div className="rounded-xl border-2 border-dashed border-gray-200 p-12 text-center">
          <ClipboardList className="h-8 w-8 mx-auto text-gray-200 mb-2" />
          <p className="text-sm text-gray-400">No lifestyle assessment recorded yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border shadow-sm p-5 space-y-4">
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Ahara (Diet)</p>
            <dl>
              <LifestyleFieldRow label="Diet Type" value={data.dietType} />
              <LifestyleFieldRow label="Meal Frequency" value={data.mealFrequency} />
              <LifestyleFieldRow label="Appetite" value={data.appetite} />
              <LifestyleFieldRow label="Water Intake" value={data.waterIntake} />
            </dl>
          </div>
          <Separator />
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Vihara (Lifestyle)</p>
            <dl>
              <LifestyleFieldRow label="Exercise Level" value={data.exerciseLevel} />
              <LifestyleFieldRow label="Exercise Type" value={data.exerciseType} />
              <LifestyleFieldRow label="Occupation" value={data.occupation} />
            </dl>
          </div>
          <Separator />
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Nidra (Sleep)</p>
            <dl>
              <LifestyleFieldRow label="Sleep Hours" value={data.sleepHours} />
              <LifestyleFieldRow label="Sleep Quality" value={data.sleepQuality} />
            </dl>
          </div>
          <Separator />
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Vyasana / Stress</p>
            <dl>
              <LifestyleFieldRow label="Smoking" value={data.smokingStatus} />
              <LifestyleFieldRow label="Alcohol" value={data.alcoholStatus} />
              <LifestyleFieldRow label="Tobacco" value={data.tobaccoStatus} />
              <LifestyleFieldRow label="Stress Level" value={data.stressLevel} />
            </dl>
          </div>
          {data.notes && (
            <>
              <Separator />
              <div>
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Notes</p>
                <p className="text-sm text-gray-700">{data.notes}</p>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ── Clinical Examination Tab ──────────────────────────────────────────────────

const NADI_OPTIONS = ["Vata (80–100 bpm, irregular)", "Pitta (70–80 bpm, regular)", "Kapha (60–70 bpm, slow)"];
const MALA_OPTIONS = ["Regular (1×/day)", "Constipated", "Loose", "Irregular"];
const MUTRA_OPTIONS = ["Normal", "Frequent", "Reduced", "Dark colored"];
const JIHVA_OPTIONS = ["Clean", "White coating", "Yellow coating", "Dry", "Cracked"];
const SPARSHA_OPTIONS = ["Normal", "Dry", "Oily", "Rough", "Smooth"];
const DRIK_OPTIONS = ["Normal", "Pale conjunctiva", "Icteric", "Redness"];
const AAKRUTI_OPTIONS = ["Lean (Vata)", "Medium (Pitta)", "Heavy (Kapha)"];

function ClinicalFieldRow({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex items-start justify-between gap-4 py-2 border-b border-gray-50 last:border-0">
      <dt className="text-xs text-gray-500 font-medium min-w-[160px]">{label}</dt>
      <dd className="text-sm text-gray-800 text-right">{value}</dd>
    </div>
  );
}

function ClinicalExamTab({
  patientId,
  data,
  isLoading,
  onSaved,
}: {
  patientId: string;
  data: ClinicalExamination | null | undefined;
  isLoading: boolean;
  onSaved: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ClinicalExamination>({});

  function startEdit() {
    setForm(data ?? {});
    setEditing(true);
  }

  const mutation = useMutation({
    mutationFn: () =>
      apiCall("clinical", "PUT", `/patients/${patientId}/clinical-examination`, form),
    onSuccess: () => {
      toast.success("Clinical examination saved");
      setEditing(false);
      onSaved();
    },
    onError: (err: unknown) => {
      toast.error(getApiError(err, "Failed to save"));
    },
  });

  function bmi(): string {
    const w = parseFloat(form.weight ?? "");
    const h = parseFloat(form.height ?? "") / 100;
    if (!w || !h) return "—";
    return (w / (h * h)).toFixed(1);
  }

  function cfield(key: keyof ClinicalExamination, label: string, options?: string[], type = "text") {
    return (
      <div className="space-y-1.5">
        <label className="text-xs font-medium text-gray-600">{label}</label>
        {options ? (
          <select
            value={form[key] ?? ""}
            onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
            className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors"
          >
            <option value="">Select…</option>
            {options.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        ) : (
          <input
            type={type}
            value={form[key] ?? ""}
            onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
            placeholder={`Enter ${label.toLowerCase()}`}
            className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors"
          />
        )}
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full rounded-lg" />)}
      </div>
    );
  }

  if (editing) {
    return (
      <div className="space-y-5">
        <div className="bg-white rounded-xl border shadow-sm p-5 space-y-4">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Ashtasthana Pariksha</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {cfield("nadi", "Nadi (Pulse)", NADI_OPTIONS)}
            {cfield("mala", "Mala (Stool)", MALA_OPTIONS)}
            {cfield("mutra", "Mutra (Urine)", MUTRA_OPTIONS)}
            {cfield("jihva", "Jihva (Tongue)", JIHVA_OPTIONS)}
            {cfield("shabda", "Shabda (Voice)", ["Normal", "Hoarse", "Low", "Altered"])}
            {cfield("sparsha", "Sparsha (Skin)", SPARSHA_OPTIONS)}
            {cfield("drik", "Drik (Eyes)", DRIK_OPTIONS)}
            {cfield("aakruti", "Aakruti (Build)", AAKRUTI_OPTIONS)}
          </div>

          <Separator />
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Vital Signs</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {cfield("bpSystolic", "BP Systolic (mmHg)", undefined, "number")}
            {cfield("bpDiastolic", "BP Diastolic (mmHg)", undefined, "number")}
            {cfield("pulseRate", "Pulse Rate (bpm)", undefined, "number")}
            {cfield("temperature", "Temp (°F)", undefined, "number")}
          </div>

          <Separator />
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Anthropometry</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {cfield("weight", "Weight (kg)", undefined, "number")}
            {cfield("height", "Height (cm)", undefined, "number")}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-gray-600">BMI (auto)</label>
              <div className="rounded-lg border border-input bg-gray-50 px-3 py-2 text-sm tabular-nums text-gray-500">
                {bmi()}
              </div>
            </div>
          </div>

          <Separator />
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-gray-600">Clinical Notes</label>
            <textarea
              rows={3}
              value={form.notes ?? ""}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Examination findings, observations…"
              className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors resize-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            className="bg-green-600 hover:bg-green-700 text-white"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
          >
            {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
            Save Examination
          </Button>
          <Button variant="outline" onClick={() => setEditing(false)} disabled={mutation.isPending}>
            <X className="h-4 w-4 mr-1" /> Cancel
          </Button>
        </div>
      </div>
    );
  }

  const hasData = data && Object.values(data).some(Boolean);
  const calcBmi = () => {
    const w = parseFloat(data?.weight ?? "");
    const h = parseFloat(data?.height ?? "") / 100;
    if (!w || !h) return "—";
    return (w / (h * h)).toFixed(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end">
        <Button size="sm" variant="outline" className="gap-1.5" onClick={startEdit}>
          <Plus className="h-3.5 w-3.5" />
          {hasData ? "Edit" : "Add Examination"}
        </Button>
      </div>

      {!hasData ? (
        <div className="rounded-xl border-2 border-dashed border-gray-200 p-12 text-center">
          <ClipboardList className="h-8 w-8 mx-auto text-gray-200 mb-2" />
          <p className="text-sm text-gray-400">No clinical examination recorded yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm text-gray-700">Ashtasthana Pariksha</CardTitle>
            </CardHeader>
            <CardContent>
              <dl>
                <ClinicalFieldRow label="Nadi (Pulse)" value={data.nadi} />
                <ClinicalFieldRow label="Mala (Stool)" value={data.mala} />
                <ClinicalFieldRow label="Mutra (Urine)" value={data.mutra} />
                <ClinicalFieldRow label="Jihva (Tongue)" value={data.jihva} />
                <ClinicalFieldRow label="Shabda (Voice)" value={data.shabda} />
                <ClinicalFieldRow label="Sparsha (Skin)" value={data.sparsha} />
                <ClinicalFieldRow label="Drik (Eyes)" value={data.drik} />
                <ClinicalFieldRow label="Aakruti (Build)" value={data.aakruti} />
              </dl>
            </CardContent>
          </Card>

          <div className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-gray-700">Vital Signs</CardTitle>
              </CardHeader>
              <CardContent>
                <dl>
                  {data.bpSystolic && data.bpDiastolic && (
                    <ClinicalFieldRow label="Blood Pressure" value={`${data.bpSystolic}/${data.bpDiastolic} mmHg`} />
                  )}
                  <ClinicalFieldRow label="Pulse Rate" value={data.pulseRate ? `${data.pulseRate} bpm` : undefined} />
                  <ClinicalFieldRow label="Temperature" value={data.temperature ? `${data.temperature} °F` : undefined} />
                </dl>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm text-gray-700">Anthropometry</CardTitle>
              </CardHeader>
              <CardContent>
                <dl>
                  <ClinicalFieldRow label="Weight" value={data.weight ? `${data.weight} kg` : undefined} />
                  <ClinicalFieldRow label="Height" value={data.height ? `${data.height} cm` : undefined} />
                  {(data.weight || data.height) && <ClinicalFieldRow label="BMI" value={calcBmi()} />}
                </dl>
              </CardContent>
            </Card>
          </div>

          {data.notes && (
            <div className="lg:col-span-2">
              <Card>
                <CardHeader><CardTitle className="text-sm text-gray-700">Clinical Notes</CardTitle></CardHeader>
                <CardContent><p className="text-sm text-gray-700">{data.notes}</p></CardContent>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function PatientDetailPage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  const { patientId } = use(params);
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const [activeTab, setActiveTab] = useState("overview");
  const queryClient = useQueryClient();

  const enabled = !!user?.hospitalId && !!patientId;

  // Patient detail
  const { data: patient, isLoading: patientLoading } = useQuery({
    queryKey: ["patient", patientId],
    queryFn: () =>
      apiCall<{ data: PatientDetail }>(
        "clinical",
        "GET",
        `/hospitals/${user!.hospitalId}/branches/${user!.branchId}/patients/${patientId}`
      ).then((r) => r.data),
    staleTime: 60_000,
    enabled: enabled && !!user?.branchId,
  });

  // Consultations (lazy)
  const { data: consultationsData, isLoading: consultationsLoading } = useQuery({
    queryKey: ["patient-consultations", patientId],
    queryFn: () =>
      apiCall<{ data: ConsultationRow[] }>(
        "clinical",
        "GET",
        `/patients/${patientId}/consultations`
      ).then((r) => r.data),
    staleTime: 60_000,
    enabled: enabled && activeTab === "consultations",
  });

  // Prescriptions (lazy)
  const { data: prescriptionsData, isLoading: prescriptionsLoading } = useQuery({
    queryKey: ["patient-prescriptions", patientId],
    queryFn: () =>
      apiCall<{ data: PrescriptionRow[] }>(
        "clinical",
        "GET",
        `/patients/${patientId}/prescriptions`
      ).then((r) => r.data),
    staleTime: 60_000,
    enabled: enabled && activeTab === "prescriptions",
  });

  // Bills (lazy)
  const { data: billsData, isLoading: billsLoading } = useQuery({
    queryKey: ["patient-bills", patientId],
    queryFn: () =>
      apiCall<{ data: BillRow[] }>(
        "billing",
        "GET",
        `/patients/${patientId}/bills`
      ).then((r) => r.data),
    staleTime: 60_000,
    enabled: enabled && activeTab === "billing",
  });

  // Panchakarma (lazy)
  const { data: panchakarmaData, isLoading: panchakarmaLoading } = useQuery({
    queryKey: ["patient-panchakarma", patientId],
    queryFn: () =>
      apiCall<{ data: PanchakarmaRow[] }>(
        "therapy",
        "GET",
        `/patients/${patientId}/panchakarma`
      ).then((r) => r.data),
    staleTime: 60_000,
    enabled: enabled && activeTab === "panchakarma",
  });

  // History (lazy)
  const { data: historyData, isLoading: historyLoading } = useQuery({
    queryKey: ["patient-history", patientId],
    queryFn: () =>
      apiCall<{ data: HistoryEntry[] }>(
        "clinical",
        "GET",
        `/patients/${patientId}/history`
      ).then((r) => r.data),
    staleTime: 60_000,
    enabled: enabled && activeTab === "history",
  });

  // Lifestyle Assessment (lazy)
  const { data: lifestyleData, isLoading: lifestyleLoading, refetch: refetchLifestyle } = useQuery({
    queryKey: ["patient-lifestyle", patientId],
    queryFn: () =>
      apiCall<{ data: LifestyleAssessment }>(
        "clinical",
        "GET",
        `/patients/${patientId}/lifestyle-assessment`
      ).then((r) => r.data).catch(() => null),
    staleTime: 60_000,
    enabled: enabled && activeTab === "lifestyle",
    retry: 0,
  });

  // Clinical Examination (lazy)
  const { data: clinicalData, isLoading: clinicalLoading, refetch: refetchClinical } = useQuery({
    queryKey: ["patient-clinical", patientId],
    queryFn: () =>
      apiCall<{ data: ClinicalExamination }>(
        "clinical",
        "GET",
        `/patients/${patientId}/clinical-examination`
      ).then((r) => r.data).catch(() => null),
    staleTime: 60_000,
    enabled: enabled && activeTab === "clinical",
    retry: 0,
  });

  if (!user) return null;

  // ── Age / chip helpers ──────────────────────────────────────────────────────

  function ageChip(dob: string | undefined) {
    if (!dob) return null;
    try {
      const age = differenceInYears(new Date(), new Date(dob));
      return (
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700">
          {age} yrs
        </span>
      );
    } catch {
      return null;
    }
  }

  return (
    <div className="space-y-6">
      {/* ── Back + Header ── */}
      <div>
        <button
          onClick={() => router.push("/patients")}
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors mb-4"
        >
          <ArrowLeft className="h-4 w-4" />
          Patients
        </button>

        {patientLoading ? (
          <HeaderSkeleton />
        ) : patient ? (
          <div className="space-y-2">
            {/* UHID + Name row */}
            <div className="flex items-center flex-wrap gap-2">
              <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-green-800 tracking-wider">
                {patient.uhid}
              </span>
              <h1 className="text-2xl font-bold text-gray-900">{patient.patientName}</h1>
            </div>

            {/* Chip row: gender, blood group */}
            <div className="flex items-center flex-wrap gap-1.5">
              {patient.gender && (
                <span className="inline-flex items-center rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 capitalize">
                  {patient.gender.toLowerCase()}
                </span>
              )}
              {patient.bloodGroup && (
                <span className="inline-flex items-center rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">
                  <Droplets className="h-3 w-3 mr-1" />
                  {patient.bloodGroup}
                </span>
              )}
            </div>

            {/* Phone */}
            <div className="flex items-center gap-1.5 text-sm text-gray-500">
              <Phone className="h-4 w-4 text-gray-400" />
              <span className="tabular-nums">{patient.mobileNumber}</span>
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-400">Patient not found.</p>
        )}
      </div>

      {/* ── Action buttons ── */}
      <div className="flex flex-wrap gap-2">
        <Button
          className="bg-green-600 hover:bg-green-700 text-white gap-1.5"
          onClick={() => router.push(`/consultations/new?patientId=${patientId}`)}
        >
          <Plus className="h-4 w-4" />
          New Consultation
        </Button>
        <Button
          variant="outline"
          className="gap-1.5"
          onClick={() => router.push(`/queue?patientId=${patientId}`)}
        >
          <Plus className="h-4 w-4" />
          New Token
        </Button>
      </div>

      <Separator />

      {/* ── Tabs ── */}
      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v ?? "overview")}
      >
        <TabsList variant="line" className="border-b w-full justify-start rounded-none pb-0 h-auto overflow-x-auto">
          <TabsTrigger value="overview">
            <User className="h-3.5 w-3.5" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="consultations">
            <Stethoscope className="h-3.5 w-3.5" />
            Consultations
          </TabsTrigger>
          <TabsTrigger value="prescriptions">
            <FileText className="h-3.5 w-3.5" />
            Prescriptions
          </TabsTrigger>
          <TabsTrigger value="billing">
            <Receipt className="h-3.5 w-3.5" />
            Billing
          </TabsTrigger>
          <TabsTrigger value="panchakarma">
            <Leaf className="h-3.5 w-3.5" />
            Panchakarma
          </TabsTrigger>
          <TabsTrigger value="lifestyle">
            <Leaf className="h-3.5 w-3.5" />
            Lifestyle
          </TabsTrigger>
          <TabsTrigger value="clinical">
            <Stethoscope className="h-3.5 w-3.5" />
            Clinical Exam
          </TabsTrigger>
          <TabsTrigger value="history">
            <Clock className="h-3.5 w-3.5" />
            History
          </TabsTrigger>
        </TabsList>

        {/* Overview */}
        <TabsContent value="overview" className="pt-5">
          {patient ? (
            <OverviewTab patient={patient} />
          ) : !patientLoading ? (
            <p className="text-sm text-gray-400">No data available.</p>
          ) : null}
        </TabsContent>

        {/* Consultations */}
        <TabsContent value="consultations" className="pt-5">
          <ConsultationsTab
            patientId={patientId}
            consultations={consultationsData ?? []}
            isLoading={consultationsLoading}
          />
        </TabsContent>

        {/* Prescriptions */}
        <TabsContent value="prescriptions" className="pt-5">
          <PrescriptionsTab
            prescriptions={prescriptionsData ?? []}
            isLoading={prescriptionsLoading}
          />
        </TabsContent>

        {/* Billing */}
        <TabsContent value="billing" className="pt-5">
          <BillingTab
            bills={billsData ?? []}
            isLoading={billsLoading}
          />
        </TabsContent>

        {/* Panchakarma */}
        <TabsContent value="panchakarma" className="pt-5">
          <PanchakarmaTab
            panchakarma={panchakarmaData ?? []}
            isLoading={panchakarmaLoading}
          />
        </TabsContent>

        {/* Lifestyle Assessment */}
        <TabsContent value="lifestyle" className="pt-5">
          <LifestyleTab
            patientId={patientId}
            data={lifestyleData}
            isLoading={lifestyleLoading}
            onSaved={() => refetchLifestyle()}
          />
        </TabsContent>

        {/* Clinical Examination */}
        <TabsContent value="clinical" className="pt-5">
          <ClinicalExamTab
            patientId={patientId}
            data={clinicalData}
            isLoading={clinicalLoading}
            onSaved={() => refetchClinical()}
          />
        </TabsContent>

        {/* History */}
        <TabsContent value="history" className="pt-5">
          <HistoryTab
            patientId={patientId}
            history={historyData ?? []}
            isLoading={historyLoading}
            onNoteAdded={() =>
              queryClient.invalidateQueries({ queryKey: ["patient-history", patientId] })
            }
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
