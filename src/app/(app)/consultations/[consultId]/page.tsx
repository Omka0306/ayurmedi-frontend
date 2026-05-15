"use client";

import { use, useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Loader2,
  CheckCircle2,
  FileText,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { getApiError } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

// ── Types ─────────────────────────────────────────────────────────────────────

interface VitalSigns {
  bp: string;
  pulse: number | string;
  temperature: number | string;
  weight: number | string;
}

interface AshtavidhaPariksha {
  nadi: string;
  jihwa: string;
  sparsha: string;
}

interface AbdomenExamination {
  liver: string;
  spleen: string;
  navel: string;
}

interface DoshaSelection {
  vata: boolean;
  pitta: boolean;
  kapha: boolean;
}

interface AyurvedicDiagnosis {
  dosha: DoshaSelection;
  avastha: string;
  treatmentPrinciple: string;
}

interface ClinicalExamination {
  vitalSigns: VitalSigns;
  ashtavidhaPariksha: AshtavidhaPariksha;
  abdomenExamination: AbdomenExamination;
  ayurvedicDiagnosis: AyurvedicDiagnosis;
}

interface Consultation {
  consultId: string;
  chiefComplaint: string;
  clinicalExamination?: Partial<ClinicalExamination>;
  status: "IN_PROGRESS" | "COMPLETED";
}

interface ConsultResponse {
  data: Consultation;
}

// ── Default state helpers ─────────────────────────────────────────────────────

const defaultVitals = (): VitalSigns => ({
  bp: "",
  pulse: "",
  temperature: "",
  weight: "",
});

const defaultAshtavidha = (): AshtavidhaPariksha => ({
  nadi: "",
  jihwa: "",
  sparsha: "",
});

const defaultAbdomen = (): AbdomenExamination => ({
  liver: "",
  spleen: "",
  navel: "",
});

const defaultDiagnosis = (): AyurvedicDiagnosis => ({
  dosha: { vata: false, pitta: false, kapha: false },
  avastha: "",
  treatmentPrinciple: "",
});

// ── Field row ─────────────────────────────────────────────────────────────────

function FieldRow({
  label,
  value,
  onChange,
  placeholder,
  readOnly,
}: {
  label: string;
  value: string;
  onChange?: (v: string) => void;
  placeholder?: string;
  readOnly?: boolean;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs font-medium text-gray-500">{label}</Label>
      {readOnly ? (
        <p className="text-sm text-gray-800">{value || "—"}</p>
      ) : (
        <Input
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          placeholder={placeholder}
          className="h-9"
        />
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ConsultationDetailPage({
  params,
}: {
  params: Promise<{ consultId: string }>;
}) {
  const { consultId } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const patientId = searchParams.get("patientId") ?? "";

  // ── Form state ──────────────────────────────────────────────────────────────
  const [chiefComplaint, setChiefComplaint] = useState("");
  const [vitals, setVitals] = useState<VitalSigns>(defaultVitals());
  const [ashtavidha, setAshtavidha] = useState<AshtavidhaPariksha>(defaultAshtavidha());
  const [abdomen, setAbdomen] = useState<AbdomenExamination>(defaultAbdomen());
  const [diagnosis, setDiagnosis] = useState<AyurvedicDiagnosis>(defaultDiagnosis());
  const [isSaving, setIsSaving] = useState(false);
  const [consultStatus, setConsultStatus] = useState<"IN_PROGRESS" | "COMPLETED">("IN_PROGRESS");

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initializedRef = useRef(false);

  // ── Fetch consultation ───────────────────────────────────────────────────────
  const { data: consult, isLoading } = useQuery<Consultation>({
    queryKey: ["consultation", patientId, consultId],
    queryFn: () =>
      apiCall<ConsultResponse>(
        "clinical",
        "GET",
        `/patients/${patientId}/consultations/${consultId}`
      ).then((r) => r.data),
    enabled: !!patientId && !!consultId,
    staleTime: 60_000,
  });

  // ── Initialize form from fetched data ───────────────────────────────────────
  useEffect(() => {
    if (!consult || initializedRef.current) return;
    initializedRef.current = true;

    setChiefComplaint(consult.chiefComplaint ?? "");
    setConsultStatus(consult.status ?? "IN_PROGRESS");

    const ce = consult.clinicalExamination;
    if (ce?.vitalSigns) setVitals({ ...defaultVitals(), ...ce.vitalSigns });
    if (ce?.ashtavidhaPariksha) setAshtavidha({ ...defaultAshtavidha(), ...ce.ashtavidhaPariksha });
    if (ce?.abdomenExamination) setAbdomen({ ...defaultAbdomen(), ...ce.abdomenExamination });
    if (ce?.ayurvedicDiagnosis) {
      setDiagnosis({
        dosha: { ...defaultDiagnosis().dosha, ...(ce.ayurvedicDiagnosis.dosha ?? {}) },
        avastha: ce.ayurvedicDiagnosis.avastha ?? "",
        treatmentPrinciple: ce.ayurvedicDiagnosis.treatmentPrinciple ?? "",
      });
    }
  }, [consult]);

  // ── Auto-save mutation ───────────────────────────────────────────────────────
  const saveMutation = useMutation({
    mutationFn: () =>
      apiCall<ConsultResponse>(
        "clinical",
        "PUT",
        `/patients/${patientId}/consultations/${consultId}`,
        {
          chiefComplaint,
          clinicalExamination: {
            vitalSigns: vitals,
            ashtavidhaPariksha: ashtavidha,
            abdomenExamination: abdomen,
            ayurvedicDiagnosis: diagnosis,
          },
        }
      ),
    onSettled: () => setIsSaving(false),
    onError: () => toast.error("Failed to save consultation"),
  });

  // ── Debounced auto-save trigger ──────────────────────────────────────────────
  function triggerSave() {
    if (consultStatus === "COMPLETED") return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setIsSaving(true);
    debounceRef.current = setTimeout(() => {
      saveMutation.mutate();
    }, 1500);
  }

  // ── Setters that trigger auto-save ───────────────────────────────────────────
  function updateVitals(patch: Partial<VitalSigns>) {
    setVitals((v) => ({ ...v, ...patch }));
    triggerSave();
  }

  function updateAshtavidha(patch: Partial<AshtavidhaPariksha>) {
    setAshtavidha((v) => ({ ...v, ...patch }));
    triggerSave();
  }

  function updateAbdomen(patch: Partial<AbdomenExamination>) {
    setAbdomen((v) => ({ ...v, ...patch }));
    triggerSave();
  }

  function updateDiagnosis(patch: Partial<AyurvedicDiagnosis>) {
    setDiagnosis((v) => ({ ...v, ...patch }));
    triggerSave();
  }

  function updateChiefComplaint(val: string) {
    setChiefComplaint(val);
    triggerSave();
  }

  // ── Complete mutation ────────────────────────────────────────────────────────
  const completeMutation = useMutation({
    mutationFn: () =>
      apiCall<{ data: { consultId: string; status: string } }>(
        "clinical",
        "POST",
        `/patients/${patientId}/consultations/${consultId}/complete`,
        {}
      ),
    onSuccess: () => {
      toast.success("Consultation marked as completed");
      setConsultStatus("COMPLETED");
      queryClient.invalidateQueries({ queryKey: ["consultation", patientId, consultId] });
      queryClient.invalidateQueries({ queryKey: ["patient-consultations", patientId] });
    },
    onError: (err: unknown) => {
      toast.error(getApiError(err, "Failed to complete consultation"));
    },
  });

  if (!user) return null;

  const isCompleted = consultStatus === "COMPLETED";

  // ── Loading state ─────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="space-y-5 max-w-3xl">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-8 w-64" />
        <div className="space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-36 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      {/* Back + saving indicator */}
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => router.push(`/patients/${patientId}`)}
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Patient Profile
        </button>

        {!isCompleted && isSaving && (
          <span className="flex items-center gap-1.5 text-xs text-gray-400">
            <RefreshCw className="h-3.5 w-3.5 animate-spin" />
            Saving…
          </span>
        )}
      </div>

      {/* Page title */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Consultation</h1>
        <p className="text-xs text-gray-400 font-mono mt-0.5">{consultId}</p>
      </div>

      {/* Completed banner */}
      {isCompleted && (
        <div className="flex items-center gap-2 rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm font-medium text-green-800">
          <CheckCircle2 className="h-4 w-4 text-green-600 shrink-0" />
          Consultation completed
        </div>
      )}

      {/* Chief Complaint */}
      <Card>
        <CardHeader>
          <CardTitle className="text-gray-700 text-sm">Chief Complaint</CardTitle>
        </CardHeader>
        <CardContent>
          {isCompleted ? (
            <p className="text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
              {chiefComplaint || "—"}
            </p>
          ) : (
            <textarea
              rows={3}
              value={chiefComplaint}
              onChange={(e) => updateChiefComplaint(e.target.value)}
              placeholder="Patient's primary complaint…"
              className="w-full rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors resize-none"
            />
          )}
        </CardContent>
      </Card>

      {/* Vital Signs */}
      <Card>
        <CardHeader>
          <CardTitle className="text-gray-700 text-sm">Vital Signs</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <FieldRow
              label="BP (mmHg)"
              value={String(vitals.bp)}
              onChange={(v) => updateVitals({ bp: v })}
              placeholder="120/80"
              readOnly={isCompleted}
            />
            <FieldRow
              label="Pulse (bpm)"
              value={String(vitals.pulse)}
              onChange={(v) => updateVitals({ pulse: v })}
              placeholder="72"
              readOnly={isCompleted}
            />
            <FieldRow
              label="Temperature (°F)"
              value={String(vitals.temperature)}
              onChange={(v) => updateVitals({ temperature: v })}
              placeholder="98.4"
              readOnly={isCompleted}
            />
            <FieldRow
              label="Weight (kg)"
              value={String(vitals.weight)}
              onChange={(v) => updateVitals({ weight: v })}
              placeholder="72"
              readOnly={isCompleted}
            />
          </div>
        </CardContent>
      </Card>

      {/* Ashtavidha Pariksha */}
      <Card>
        <CardHeader>
          <CardTitle className="text-gray-700 text-sm">Ashtavidha Pariksha</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FieldRow
              label="Nadi (Pulse)"
              value={ashtavidha.nadi}
              onChange={(v) => updateAshtavidha({ nadi: v })}
              placeholder="Vata-Pitta"
              readOnly={isCompleted}
            />
            <FieldRow
              label="Jihwa (Tongue)"
              value={ashtavidha.jihwa}
              onChange={(v) => updateAshtavidha({ jihwa: v })}
              placeholder="Slightly coated"
              readOnly={isCompleted}
            />
            <FieldRow
              label="Sparsha (Touch)"
              value={ashtavidha.sparsha}
              onChange={(v) => updateAshtavidha({ sparsha: v })}
              placeholder="Warm"
              readOnly={isCompleted}
            />
          </div>
        </CardContent>
      </Card>

      {/* Abdomen Examination */}
      <Card>
        <CardHeader>
          <CardTitle className="text-gray-700 text-sm">Abdomen Examination</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <FieldRow
              label="Liver"
              value={abdomen.liver}
              onChange={(v) => updateAbdomen({ liver: v })}
              placeholder="Normal"
              readOnly={isCompleted}
            />
            <FieldRow
              label="Spleen"
              value={abdomen.spleen}
              onChange={(v) => updateAbdomen({ spleen: v })}
              placeholder="Not palpable"
              readOnly={isCompleted}
            />
            <FieldRow
              label="Navel"
              value={abdomen.navel}
              onChange={(v) => updateAbdomen({ navel: v })}
              placeholder="Central"
              readOnly={isCompleted}
            />
          </div>
        </CardContent>
      </Card>

      {/* Ayurvedic Diagnosis */}
      <Card>
        <CardHeader>
          <CardTitle className="text-gray-700 text-sm">Ayurvedic Diagnosis</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Dosha */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-gray-500">Dosha</Label>
            <div className="flex flex-wrap gap-4">
              {(["vata", "pitta", "kapha"] as const).map((d) => (
                <label
                  key={d}
                  className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={diagnosis.dosha[d]}
                    onChange={(e) =>
                      updateDiagnosis({
                        dosha: { ...diagnosis.dosha, [d]: e.target.checked },
                      })
                    }
                    disabled={isCompleted}
                    className="h-4 w-4 rounded border-gray-300 text-green-600 accent-green-600"
                  />
                  <span className="capitalize font-medium">{d}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Avastha */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-gray-500">Avastha (Disease Stage)</Label>
            {isCompleted ? (
              <p className="text-sm text-gray-800 whitespace-pre-wrap">{diagnosis.avastha || "—"}</p>
            ) : (
              <textarea
                rows={2}
                value={diagnosis.avastha}
                onChange={(e) => updateDiagnosis({ avastha: e.target.value })}
                placeholder="Describe the disease stage…"
                className="w-full rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors resize-none"
              />
            )}
          </div>

          {/* Treatment Principle */}
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-gray-500">Treatment Principle</Label>
            {isCompleted ? (
              <p className="text-sm text-gray-800 whitespace-pre-wrap">
                {diagnosis.treatmentPrinciple || "—"}
              </p>
            ) : (
              <textarea
                rows={2}
                value={diagnosis.treatmentPrinciple}
                onChange={(e) => updateDiagnosis({ treatmentPrinciple: e.target.value })}
                placeholder="Describe the treatment approach…"
                className="w-full rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors resize-none"
              />
            )}
          </div>
        </CardContent>
      </Card>

      {/* Action buttons */}
      <div className="flex flex-wrap gap-3 pb-8">
        <Button
          variant="outline"
          className="gap-1.5"
          onClick={() =>
            router.push(`/consultations/${consultId}/prescriptions/new?patientId=${patientId}`)
          }
        >
          <FileText className="h-4 w-4" />
          New Prescription
        </Button>

        {!isCompleted && (
          <Button
            className="bg-green-600 hover:bg-green-700 text-white gap-1.5"
            onClick={() => completeMutation.mutate()}
            disabled={completeMutation.isPending}
          >
            {completeMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Complete Consultation
          </Button>
        )}
      </div>
    </div>
  );
}
