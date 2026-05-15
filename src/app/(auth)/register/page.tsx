"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { AuthCard } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { getApiError } from "@/lib/utils";

// ── Schemas ──────────────────────────────────────────────────────────────────
const step1Schema = z.object({
  hospitalName: z.string().min(2, "Hospital name must be at least 2 characters"),
  hospitalType: z.enum(["AYURVEDIC", "MULTI_SPECIALTY", "WELLNESS_CENTER"] as const, {
    error: "Select a hospital type",
  }),
  phone: z
    .string()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
});

const step2Schema = z
  .object({
    adminEmail: z.string().email("Enter a valid email address"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Must contain an uppercase letter")
      .regex(/[0-9]/, "Must contain a number"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type Step1Data = z.infer<typeof step1Schema>;
type Step2Data = z.infer<typeof step2Schema>;

interface RegisterResponse {
  data: { hospitalId: string; userId: string };
}

interface LoginResponse {
  data: {
    accessToken: string;
    refreshToken: string;
    idToken: string;
    userId: string;
    hospitalId: string;
    role: string;
    name?: string;
  };
}

// ── Step Progress Bar ─────────────────────────────────────────────────────────
function StepBar({ current }: { current: 1 | 2 | 3 }) {
  const steps = ["Hospital", "Account", "Review"];
  return (
    <div className="flex items-center gap-0 mb-8">
      {steps.map((label, i) => {
        const step = (i + 1) as 1 | 2 | 3;
        const done = current > step;
        const active = current === step;
        return (
          <div key={label} className="flex items-center flex-1 last:flex-none">
            <div className="flex flex-col items-center gap-1">
              <div
                className={[
                  "h-8 w-8 rounded-full flex items-center justify-center text-sm font-semibold border-2 transition-colors",
                  done
                    ? "bg-[#2E7D32] border-[#2E7D32] text-white"
                    : active
                    ? "border-[#2E7D32] text-[#2E7D32] bg-white"
                    : "border-gray-200 text-gray-400 bg-white",
                ].join(" ")}
              >
                {done ? <CheckCircle2 className="h-4 w-4" /> : step}
              </div>
              <span
                className={[
                  "text-xs font-medium",
                  active ? "text-[#2E7D32]" : done ? "text-gray-600" : "text-gray-400",
                ].join(" ")}
              >
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={[
                  "flex-1 h-0.5 mx-2 mb-5 transition-colors",
                  current > step ? "bg-[#2E7D32]" : "bg-gray-200",
                ].join(" ")}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function RegisterPage() {
  const router = useRouter();
  const loginStore = useAuthStore((s) => s.login);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [step1Data, setStep1Data] = useState<Step1Data | null>(null);
  const [step2Data, setStep2Data] = useState<Step2Data | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const form1 = useForm<Step1Data>({ resolver: zodResolver(step1Schema) });
  const form2 = useForm<Step2Data>({ resolver: zodResolver(step2Schema) });

  function handleStep1(data: Step1Data) {
    setStep1Data(data);
    setStep(2);
  }

  function handleStep2(data: Step2Data) {
    setStep2Data(data);
    setStep(3);
  }

  async function handleSubmit() {
    if (!step1Data || !step2Data) return;
    setSubmitting(true);
    try {
      await apiCall<RegisterResponse>("auth", "POST", "/auth/register-hospital", {
        hospitalName: step1Data.hospitalName,
        hospitalType: step1Data.hospitalType,
        phone: step1Data.phone,
        adminEmail: step2Data.adminEmail,
        password: step2Data.password,
      });

      // Auto-login after registration
      const loginRes = await apiCall<LoginResponse>("auth", "POST", "/auth/login", {
        email: step2Data.adminEmail,
        password: step2Data.password,
      });

      loginStore({
        idToken: loginRes.data.idToken,
        accessToken: loginRes.data.accessToken,
        refreshToken: loginRes.data.refreshToken,
        user: {
          userId: loginRes.data.userId,
          hospitalId: loginRes.data.hospitalId,
          role: loginRes.data.role as never,
          email: step2Data.adminEmail,
          name: loginRes.data.name ?? step2Data.adminEmail.split("@")[0],
        },
      });

      toast.success("Hospital registered successfully! Welcome to AyurMedi.");
      router.replace("/dashboard");
    } catch (err: unknown) {
      toast.error(getApiError(err, "Registration failed. Please try again."));
    } finally {
      setSubmitting(false);
    }
  }

  const HOSPITAL_TYPES = [
    { value: "AYURVEDIC", label: "Ayurvedic Hospital" },
    { value: "MULTI_SPECIALTY", label: "Multi-Specialty" },
    { value: "WELLNESS_CENTER", label: "Wellness Center" },
  ];

  return (
    <AuthCard>
      <h2 className="text-xl font-semibold text-gray-800 mb-1">Register Hospital</h2>
      <p className="text-sm text-gray-500 mb-6">Create your AyurMedi account</p>

      <StepBar current={step} />

      {/* ── Step 1: Hospital Details ── */}
      {step === 1 && (
        <form onSubmit={form1.handleSubmit(handleStep1)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="hospitalName">Hospital Name</Label>
            <Input
              id="hospitalName"
              placeholder="Shree Ayurveda Hospital"
              {...form1.register("hospitalName")}
              className={form1.formState.errors.hospitalName ? "border-red-400" : ""}
            />
            {form1.formState.errors.hospitalName && (
              <p className="text-xs text-red-500">
                {form1.formState.errors.hospitalName.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="hospitalType">Hospital Type</Label>
            <select
              id="hospitalType"
              {...form1.register("hospitalType")}
              className={[
                "w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-[#2E7D32] focus:border-[#2E7D32] bg-white transition-colors",
                form1.formState.errors.hospitalType
                  ? "border-red-400"
                  : "border-input",
              ].join(" ")}
            >
              <option value="">Select type…</option>
              {HOSPITAL_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
            {form1.formState.errors.hospitalType && (
              <p className="text-xs text-red-500">
                {form1.formState.errors.hospitalType.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone">Contact Phone</Label>
            <Input
              id="phone"
              type="tel"
              placeholder="9876543210"
              maxLength={10}
              {...form1.register("phone")}
              className={form1.formState.errors.phone ? "border-red-400" : ""}
            />
            {form1.formState.errors.phone && (
              <p className="text-xs text-red-500">
                {form1.formState.errors.phone.message}
              </p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-medium h-10"
          >
            Continue
          </Button>
        </form>
      )}

      {/* ── Step 2: Admin Account ── */}
      {step === 2 && (
        <form onSubmit={form2.handleSubmit(handleStep2)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="adminEmail">Admin Email</Label>
            <Input
              id="adminEmail"
              type="email"
              placeholder="admin@hospital.com"
              autoComplete="email"
              {...form2.register("adminEmail")}
              className={form2.formState.errors.adminEmail ? "border-red-400" : ""}
            />
            {form2.formState.errors.adminEmail && (
              <p className="text-xs text-red-500">
                {form2.formState.errors.adminEmail.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-password">Password</Label>
            <div className="relative">
              <Input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                placeholder="Min 8 chars, 1 uppercase, 1 number"
                autoComplete="new-password"
                {...form2.register("password")}
                className={
                  form2.formState.errors.password ? "border-red-400 pr-10" : "pr-10"
                }
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {form2.formState.errors.password && (
              <p className="text-xs text-red-500">
                {form2.formState.errors.password.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirm ? "text" : "password"}
                placeholder="Repeat your password"
                autoComplete="new-password"
                {...form2.register("confirmPassword")}
                className={
                  form2.formState.errors.confirmPassword
                    ? "border-red-400 pr-10"
                    : "pr-10"
                }
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                tabIndex={-1}
              >
                {showConfirm ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {form2.formState.errors.confirmPassword && (
              <p className="text-xs text-red-500">
                {form2.formState.errors.confirmPassword.message}
              </p>
            )}
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setStep(1)}
            >
              Back
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-medium"
            >
              Continue
            </Button>
          </div>
        </form>
      )}

      {/* ── Step 3: Review & Submit ── */}
      {step === 3 && step1Data && step2Data && (
        <div className="space-y-5">
          <div className="rounded-xl border border-green-100 bg-green-50 divide-y divide-green-100 text-sm">
            <div className="px-4 py-3">
              <p className="text-xs font-semibold text-[#2E7D32] uppercase tracking-wider mb-2">
                Hospital Details
              </p>
              <dl className="space-y-1">
                <ReviewRow label="Name" value={step1Data.hospitalName} />
                <ReviewRow
                  label="Type"
                  value={
                    HOSPITAL_TYPES.find((t) => t.value === step1Data.hospitalType)
                      ?.label ?? step1Data.hospitalType
                  }
                />
                <ReviewRow label="Phone" value={step1Data.phone} />
              </dl>
            </div>
            <div className="px-4 py-3">
              <p className="text-xs font-semibold text-[#2E7D32] uppercase tracking-wider mb-2">
                Admin Account
              </p>
              <dl className="space-y-1">
                <ReviewRow label="Email" value={step2Data.adminEmail} />
                <ReviewRow label="Password" value="••••••••" />
              </dl>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setStep(2)}
              disabled={submitting}
            >
              Back
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="flex-1 bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-medium"
            >
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Register & Sign in
            </Button>
          </div>
        </div>
      )}

      <p className="mt-6 text-center text-sm text-gray-500">
        Already have an account?{" "}
        <Link href="/login" className="text-[#2E7D32] hover:underline font-medium">
          Sign in
        </Link>
      </p>
    </AuthCard>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-gray-500">{label}</dt>
      <dd className="font-medium text-gray-800 text-right">{value}</dd>
    </div>
  );
}
