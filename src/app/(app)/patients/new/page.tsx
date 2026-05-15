"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { getApiError } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ── Types ─────────────────────────────────────────────────────────────────────

type FieldType = "TEXT" | "NUMBER" | "DATE" | "DATETIME" | "DROPDOWN" | "CHECKBOX" | "TEXTAREA" | "RADIO" | "MULTI_SELECT";
type FieldOption = string | { value: string; label?: string; labelMr?: string };
interface FormField { fieldId: string; label: string; type: FieldType; required?: boolean; options?: FieldOption[]; placeholder?: string }
interface FormSection { sectionId: string; title: string; fields: FormField[] }
interface HospitalForm { formId: string; name: string; status: string; version?: number | string; sections: FormSection[] }

function optVal(o: FieldOption): string { return typeof o === "string" ? o : o.value; }
function optLabel(o: FieldOption): string { return typeof o === "string" ? o : (o.label ?? o.value); }
interface Doctor { doctorId: string; name: string; branchIds?: string[] }
interface Branch { branchId: string; name: string }
interface RegisterResponse { data: { patientId: string; uhid: string; patientName: string; mobileNumber: string; tokenId?: string } }

// ── Zod Schema ────────────────────────────────────────────────────────────────

const step1Schema = z.object({
  patientName: z.string().min(2, "Name must be at least 2 characters"),
  mobileNumber: z.string().regex(/^[6-9]\d{9}$/, "Valid 10-digit Indian mobile number required"),
  dateOfBirth: z.string().optional(),
  gender: z.enum(["MALE", "FEMALE", "OTHER"] as const, { error: "Select a gender" }).optional(),
  bloodGroup: z.enum(["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"] as const, { error: "Select a blood group" }).optional(),
  addressLine1: z.string().optional(),
  addressCity: z.string().optional(),
  addressState: z.string().optional(),
  addressZip: z.string().optional(),
  assignedDoctorId: z.string().optional(),
});

type Step1Data = z.infer<typeof step1Schema>;

// ── Shared input class ────────────────────────────────────────────────────────
const inputCls = "w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#2E7D32]/40 focus:border-[#2E7D32] transition-colors";

// ── StepBar ───────────────────────────────────────────────────────────────────

function StepBar({ current }: { current: 1 | 2 | 3 }) {
  const steps = ["Basic Info", "Intake Form", "Review"];
  return (
    <div className="flex items-center gap-0 mb-8">
      {steps.map((label, i) => {
        const step = (i + 1) as 1 | 2 | 3;
        const done = current > step;
        const active = current === step;
        return (
          <div key={label} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <div className={["h-8 w-8 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-colors",
                done ? "bg-[#2E7D32] border-[#2E7D32] text-white" : active ? "border-[#2E7D32] text-[#2E7D32] bg-white" : "border-gray-200 text-gray-400 bg-white"].join(" ")}>
                {done ? <CheckCircle2 className="h-4 w-4" /> : step}
              </div>
              <span className={["text-xs font-medium", active ? "text-[#2E7D32]" : done ? "text-gray-600" : "text-gray-400"].join(" ")}>{label}</span>
            </div>
            {i < steps.length - 1 && (
              <div className={["flex-1 h-0.5 mx-2 mb-5 transition-colors", current > step ? "bg-[#2E7D32]" : "bg-gray-200"].join(" ")} />
            )}
          </div>
        );
      })}
    </div>
  );
}


// ── ReviewRow ─────────────────────────────────────────────────────────────────

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-gray-500 shrink-0">{label}</dt>
      <dd className="font-medium text-gray-800 text-right">{value}</dd>
    </div>
  );
}
// ── DynamicField ──────────────────────────────────────────────────────────────

function DynamicField({ field, value, onChange }: {
  field: FormField;
  value: string | string[] | undefined;
  onChange: (fId: string, val: string | string[]) => void;
}) {
  const strVal = typeof value === "string" ? value : "";
  const arrVal = Array.isArray(value) ? value : [];

  switch (field.type) {
    case "TEXT":
      return <Input placeholder={field.placeholder} value={strVal} onChange={(e) => onChange(field.fieldId, e.target.value)} />;
    case "NUMBER":
      return <Input type="number" placeholder={field.placeholder} value={strVal} onChange={(e) => onChange(field.fieldId, e.target.value)} />;
    case "DATE":
      return <input type="date" value={strVal} onChange={(e) => onChange(field.fieldId, e.target.value)} className={inputCls} />;
    case "DROPDOWN":
      return (
        <Select value={strVal} onValueChange={(v) => onChange(field.fieldId, v ?? "")}>
          <SelectTrigger className="w-full h-9"><SelectValue placeholder="Select…" /></SelectTrigger>
          <SelectContent>{field.options?.map((o) => <SelectItem key={optVal(o)} value={optVal(o)}>{optLabel(o)}</SelectItem>)}</SelectContent>
        </Select>
      );
    case "TEXTAREA":
      return <textarea rows={3} placeholder={field.placeholder} value={strVal} onChange={(e) => onChange(field.fieldId, e.target.value)} className={inputCls + " resize-none"} />;
    case "RADIO":
      return (
        <div className="flex flex-wrap gap-4 pt-1">
          {field.options?.map((o) => (
            <label key={optVal(o)} className="flex items-center gap-1.5 text-sm cursor-pointer">
              <input type="radio" name={field.fieldId} value={optVal(o)} checked={strVal === optVal(o)} onChange={() => onChange(field.fieldId, optVal(o))} className="accent-[#2E7D32]" />
              {optLabel(o)}
            </label>
          ))}
        </div>
      );
    case "CHECKBOX":
    case "MULTI_SELECT":
      return (
        <div className="flex flex-wrap gap-4 pt-1">
          {field.options?.map((o) => (
            <label key={optVal(o)} className="flex items-center gap-1.5 text-sm cursor-pointer">
              <input type="checkbox" value={optVal(o)} checked={arrVal.includes(optVal(o))}
                onChange={(e) => onChange(field.fieldId, e.target.checked ? [...arrVal, optVal(o)] : arrVal.filter((v) => v !== optVal(o)))}
                className="accent-[#2E7D32]" />
              {optLabel(o)}
            </label>
          ))}
        </div>
      );
    default:
      return <Input placeholder={field.placeholder} value={strVal} onChange={(e) => onChange(field.fieldId, e.target.value)} />;
  }
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function NewPatientPage() {
  const user = useAuthStore((s) => s.user);
  const router = useRouter();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [step1Data, setStep1Data] = useState<Step1Data | null>(null);
  const [intakeResponses, setIntakeResponses] = useState<Record<string, string | string[]>>({});
  const [submitting, setSubmitting] = useState(false);
  const [selectedBranchId, setSelectedBranchId] = useState("");
  const queryClient = useQueryClient();

  const hId = user?.hospitalId ?? "";
  const bId = user?.branchId || selectedBranchId;

  const { data: branchesData, isLoading: branchesLoading } = useQuery({
    queryKey: ["branches", hId],
    queryFn: () => apiCall("core", "GET", `/hospitals/${hId}/branches`),
    staleTime: 10 * 60_000,
    enabled: !!hId && !user?.branchId,
  });
  const branches: Branch[] = (() => {
    const d = (branchesData as { data?: unknown })?.data;
    if (Array.isArray(d)) return d as Branch[];
    const obj = d as Record<string, unknown> | undefined;
    if (Array.isArray(obj?.items)) return obj!.items as Branch[];
    return [];
  })();

  const form = useForm<Step1Data>({ resolver: zodResolver(step1Schema) });

  // Doctors query
  const { data: doctorsData, isLoading: doctorsLoading } = useQuery({
    queryKey: ["doctors", hId],
    queryFn: () => apiCall("core", "GET", `/hospitals/${hId}/doctors`),
    staleTime: 5 * 60_000,
    enabled: !!hId,
  });
  const allDoctors: Doctor[] = (() => {
    const d = (doctorsData as { data?: unknown })?.data;
    if (Array.isArray(d)) return d as Doctor[];
    const obj = d as Record<string, unknown> | undefined;
    if (Array.isArray(obj?.items)) return obj!.items as Doctor[];
    return [];
  })();
  const activeBranch = user?.branchId || selectedBranchId;
  const doctors = activeBranch
    ? allDoctors.filter((d) => !d.branchIds?.length || d.branchIds.includes(activeBranch))
    : allDoctors;

  // Intake forms query
  const { data: formsData, isLoading: formsLoading } = useQuery({
    queryKey: ["hospital-forms", hId],
    queryFn: () => apiCall("core", "GET", `/hospitals/${hId}/forms`),
    staleTime: 5 * 60_000,
    enabled: !!hId && step >= 2,
  });

  const intakeForm: HospitalForm | undefined = (() => {
    const raw = (formsData as { data?: unknown })?.data;
    const allForms: HospitalForm[] = Array.isArray(raw)
      ? (raw as HospitalForm[])
      : Array.isArray((raw as Record<string, unknown> | undefined)?.items)
        ? ((raw as Record<string, unknown>).items as HospitalForm[])
        : [];
    const published = allForms.filter((f) => f.status === "PUBLISHED");
    return (
      published.find((f) => /intake|rognpatrak/i.test(f.name)) ?? published[0]
    );
  })();

  function handleIntakeChange(fId: string, val: string | string[]) {
    setIntakeResponses((prev) => ({ ...prev, [fId]: val }));
  }

  function handleStep1Submit(data: Step1Data) {
    setStep1Data(data);
    setStep(2);
  }

  async function handleRegister() {
    if (!step1Data) return;
    setSubmitting(true);
    try {
      const res = await apiCall<RegisterResponse>(
        "clinical", "POST",
        `/hospitals/${hId}/branches/${bId}/patients`,
        {
          patientName: step1Data.patientName,
          mobileNumber: step1Data.mobileNumber,
          dateOfBirth: step1Data.dateOfBirth || undefined,
          gender: step1Data.gender || undefined,
          bloodGroup: step1Data.bloodGroup || undefined,
          ...(step1Data.addressLine1 || step1Data.addressCity ? {
            address: {
              line1: step1Data.addressLine1 || undefined,
              city: step1Data.addressCity || undefined,
              state: step1Data.addressState || undefined,
              zip: step1Data.addressZip || undefined,
            },
          } : {}),
          assignedDoctorId: step1Data.assignedDoctorId || undefined,
        }
      );
      await queryClient.invalidateQueries({ queryKey: ["patients-list"] });
      toast.success(`Patient registered! UHID: ${res.data.uhid}`);
      router.replace(`/patients/${res.data.patientId}`);
    } catch (err: unknown) {
      toast.error(getApiError(err, "Registration failed"));
    } finally {
      setSubmitting(false);
    }
  }

  if (!user) return null;

  const errors = form.formState.errors;

  return (
    <div className="max-w-2xl mx-auto py-8 px-4">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">New Patient Registration</h1>
      <p className="text-sm text-gray-500 mb-6">Register a new patient in AyurMedi</p>

      <StepBar current={step} />

      {/* ── Step 1: Basic Information ── */}
      {step === 1 && (
        <form onSubmit={form.handleSubmit(handleStep1Submit)} className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Patient Name */}
            <div className="space-y-1.5">
              <Label htmlFor="patientName">Patient Name <span className="text-red-500">*</span></Label>
              <Input id="patientName" placeholder="Full name" {...form.register("patientName")} className={errors.patientName ? "border-red-400" : ""} />
              {errors.patientName && <p className="text-xs text-red-500">{errors.patientName.message}</p>}
            </div>

            {/* Mobile */}
            <div className="space-y-1.5">
              <Label htmlFor="mobileNumber">Mobile Number <span className="text-red-500">*</span></Label>
              <Input id="mobileNumber" type="tel" maxLength={10} placeholder="9876543210" {...form.register("mobileNumber")} className={errors.mobileNumber ? "border-red-400" : ""} />
              {errors.mobileNumber && <p className="text-xs text-red-500">{errors.mobileNumber.message}</p>}
            </div>

            {/* Date of Birth */}
            <div className="space-y-1.5">
              <Label htmlFor="dateOfBirth">Date of Birth</Label>
              <input id="dateOfBirth" type="date" {...form.register("dateOfBirth")} className={inputCls} />
            </div>

            {/* Gender */}
            <div className="space-y-1.5">
              <Label htmlFor="gender">Gender</Label>
              <select id="gender" {...form.register("gender")} className={inputCls}>
                <option value="">Select…</option>
                <option value="MALE">Male</option>
                <option value="FEMALE">Female</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            {/* Blood Group */}
            <div className="space-y-1.5">
              <Label htmlFor="bloodGroup">Blood Group</Label>
              <select id="bloodGroup" {...form.register("bloodGroup")} className={inputCls}>
                <option value="">Select…</option>
                {["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"].map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            {/* Branch — only shown when not pre-assigned */}
            {!user.branchId && (
              <div className="space-y-1.5">
                <Label htmlFor="branchId">Branch <span className="text-red-500">*</span></Label>
                {branchesLoading ? (
                  <Skeleton className="h-8 w-full rounded-lg" />
                ) : (
                  <select
                    id="branchId"
                    value={selectedBranchId}
                    onChange={(e) => setSelectedBranchId(e.target.value)}
                    className={inputCls + (!selectedBranchId ? " border-amber-400" : "")}
                  >
                    <option value="">Select branch…</option>
                    {branches.map((b) => (
                      <option key={b.branchId} value={b.branchId}>{b.name}</option>
                    ))}
                  </select>
                )}
              </div>
            )}

            {/* Assigned Doctor */}
            <div className="space-y-1.5">
              <Label htmlFor="assignedDoctorId">Assigned Doctor</Label>
              {doctorsLoading ? (
                <Skeleton className="h-8 w-full rounded-lg" />
              ) : (
                <select id="assignedDoctorId" {...form.register("assignedDoctorId")} className={inputCls}>
                  <option value="">Select…</option>
                  {doctors.map((d) => (
                    <option key={d.doctorId} value={d.doctorId}>{d.name}</option>
                  ))}
                </select>
              )}
            </div>

            {/* Address fields */}
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="addressLine1">Street Address</Label>
              <Input id="addressLine1" placeholder="Flat / House No., Street" {...form.register("addressLine1")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="addressCity">City</Label>
              <Input id="addressCity" placeholder="Pune" {...form.register("addressCity")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="addressState">State</Label>
              <Input id="addressState" placeholder="Maharashtra" {...form.register("addressState")} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="addressZip">PIN Code</Label>
              <Input id="addressZip" placeholder="411001" maxLength={6} {...form.register("addressZip")} />
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
            <Button type="submit" disabled={!user.branchId && !selectedBranchId} className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white">Continue →</Button>
          </div>
        </form>
      )}

      {/* ── Step 2: Intake Form ── */}
      {step === 2 && (
        <div className="space-y-6">
          {formsLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="space-y-1.5">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-8 w-full rounded-lg" />
                </div>
              ))}
            </div>
          ) : !intakeForm ? (
            <div className="rounded-lg border border-gray-200 bg-gray-50 px-5 py-8 text-center text-sm text-gray-500">
              No intake form configured for this hospital.
            </div>
          ) : (
            intakeForm.sections.map((section) => (
              <div key={section.sectionId} className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-700 border-b pb-1">{section.title}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {section.fields.map((field) => (
                    <div key={field.fieldId} className={["space-y-1.5", field.type === "TEXTAREA" || field.type === "CHECKBOX" || field.type === "MULTI_SELECT" || field.type === "RADIO" ? "md:col-span-2" : ""].join(" ")}>
                      <Label>
                        {field.label}
                        {field.required && <span className="text-red-500 ml-0.5">*</span>}
                      </Label>
                      <DynamicField field={field} value={intakeResponses[field.fieldId]} onChange={handleIntakeChange} />
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setStep(1)}>← Back</Button>
            <Button
              type="button"
              variant="outline"
              className="ml-auto text-gray-500"
              onClick={() => { setIntakeResponses({}); setStep(3); }}
            >
              Skip
            </Button>
            <Button
              type="button"
              className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white"
              onClick={() => setStep(3)}
            >
              Continue →
            </Button>
          </div>
        </div>
      )}

      {/* ── Step 3: Review & Submit ── */}
      {step === 3 && step1Data && (
        <div className="space-y-5">
          <div className="rounded-xl border border-green-100 bg-green-50 divide-y divide-green-100 text-sm">
            {/* Patient Information */}
            <div className="px-4 py-4">
              <p className="text-xs font-semibold text-[#2E7D32] uppercase tracking-wider mb-3">Patient Information</p>
              <dl className="space-y-1.5">
                <ReviewRow label="Name" value={step1Data.patientName} />
                <ReviewRow label="Mobile" value={step1Data.mobileNumber} />
                {step1Data.dateOfBirth && <ReviewRow label="Date of Birth" value={step1Data.dateOfBirth} />}
                {step1Data.gender && <ReviewRow label="Gender" value={step1Data.gender} />}
                {step1Data.bloodGroup && <ReviewRow label="Blood Group" value={step1Data.bloodGroup} />}
                {step1Data.addressLine1 && <ReviewRow label="Street" value={step1Data.addressLine1} />}
                {(step1Data.addressCity || step1Data.addressState) && (
                  <ReviewRow label="City / State" value={[step1Data.addressCity, step1Data.addressState].filter(Boolean).join(", ")} />
                )}
                {step1Data.addressZip && <ReviewRow label="PIN" value={step1Data.addressZip} />}
                {step1Data.assignedDoctorId && (
                  <ReviewRow label="Doctor" value={allDoctors.find((d) => d.doctorId === step1Data.assignedDoctorId)?.name ?? step1Data.assignedDoctorId} />
                )}
              </dl>
            </div>

            {/* Intake Responses */}
            {intakeForm && Object.keys(intakeResponses).length > 0 && (
              <div className="px-4 py-4">
                <p className="text-xs font-semibold text-[#2E7D32] uppercase tracking-wider mb-3">Intake Responses</p>
                <dl className="space-y-1.5">
                  {intakeForm.sections.flatMap((s) => s.fields).filter((f) => intakeResponses[f.fieldId] !== undefined && intakeResponses[f.fieldId] !== "").map((f) => (
                    <ReviewRow key={f.fieldId} label={f.label}
                      value={Array.isArray(intakeResponses[f.fieldId]) ? (intakeResponses[f.fieldId] as string[]).join(", ") : String(intakeResponses[f.fieldId])} />
                  ))}
                </dl>
              </div>
            )}
          </div>

          <div className="flex gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => setStep(2)} disabled={submitting}>← Back</Button>
            <Button type="button" onClick={handleRegister} disabled={submitting} className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-medium">
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Register Patient
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
