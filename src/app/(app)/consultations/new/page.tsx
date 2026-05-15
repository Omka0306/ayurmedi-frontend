"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { ArrowLeft, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { getApiError } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

// ── Types ─────────────────────────────────────────────────────────────────────

interface CreateConsultResponse {
  data: {
    consultId: string;
    patientId: string;
    doctorId: string;
    status: string;
  };
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function NewConsultationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = useAuthStore((s) => s.user);

  const patientId = searchParams.get("patientId") ?? "";
  const tokenId = searchParams.get("tokenId") ?? "";

  const [complaint, setComplaint] = useState("");

  const createMutation = useMutation({
    mutationFn: () =>
      apiCall<CreateConsultResponse>(
        "clinical",
        "POST",
        `/patients/${patientId}/consultations`,
        {
          doctorId: user!.userId,
          hospitalId: user!.hospitalId,
          branchId: user!.branchId,
          ...(tokenId ? { tokenId } : {}),
          chiefComplaint: complaint.trim(),
        }
      ),
    onSuccess: (res) => {
      toast.success("Consultation created");
      router.replace(`/consultations/${res.data.consultId}?patientId=${patientId}`);
    },
    onError: (err: unknown) => {
      toast.error(getApiError(err, "Failed to create consultation"));
    },
  });

  if (!user) return null;

  if (!patientId) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
        <p className="text-gray-600 font-medium">No patient selected.</p>
        <p className="text-sm text-gray-400">
          Go to the Patients page, find the patient, then start a new consultation.
        </p>
        <Button variant="outline" onClick={() => router.push("/patients")} className="gap-1.5">
          <ArrowLeft className="h-4 w-4" />
          Go to Patients
        </Button>
      </div>
    );
  }

  const canSubmit = complaint.trim().length > 0 && !createMutation.isPending;

  return (
    <div className="max-w-xl space-y-6">
      {/* Back */}
      <button
        onClick={() => router.back()}
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back
      </button>

      <div>
        <h1 className="text-2xl font-bold text-gray-900">New Consultation</h1>
        <p className="text-sm text-gray-500 mt-0.5">Start a clinical consultation for this patient.</p>
      </div>

      <div className="bg-white rounded-xl border shadow-sm p-6 space-y-5">
        {/* Token ID (read-only, if present) */}
        {tokenId && (
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-gray-500">Token ID</Label>
            <p className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600 font-mono">
              {tokenId}
            </p>
          </div>
        )}

        {/* Chief Complaint */}
        <div className="space-y-1.5">
          <Label htmlFor="complaint" className="text-xs font-medium text-gray-700">
            Chief Complaint <span className="text-red-500">*</span>
          </Label>
          <textarea
            id="complaint"
            rows={5}
            value={complaint}
            onChange={(e) => setComplaint(e.target.value)}
            placeholder="Describe the patient's primary complaint…"
            className="w-full rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors resize-none"
          />
        </div>

        <div className="flex gap-3 pt-1">
          <Button
            onClick={() => createMutation.mutate()}
            disabled={!canSubmit}
            className="bg-green-600 hover:bg-green-700 text-white gap-1.5"
          >
            {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            Start Consultation
          </Button>
          <Button variant="outline" onClick={() => router.back()} disabled={createMutation.isPending}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
