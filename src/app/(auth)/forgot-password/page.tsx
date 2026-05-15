"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, ArrowLeft, MailCheck, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { AuthCard } from "@/components/auth/AuthCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiCall } from "@/lib/api";
import { getApiError } from "@/lib/utils";

// ── Schemas ───────────────────────────────────────────────────────────────────
const emailSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

const resetSchema = z
  .object({
    confirmationCode: z
      .string()
      .min(4, "Enter the code sent to your email")
      .max(10),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Must contain an uppercase letter")
      .regex(/[0-9]/, "Must contain a number"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type EmailForm = z.infer<typeof emailSchema>;
type ResetForm = z.infer<typeof resetSchema>;

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "reset">("email");
  const [sentEmail, setSentEmail] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const emailForm = useForm<EmailForm>({ resolver: zodResolver(emailSchema) });
  const resetForm = useForm<ResetForm>({ resolver: zodResolver(resetSchema) });

  async function onSendCode(data: EmailForm) {
    try {
      await apiCall("auth", "POST", "/auth/forgot-password", { email: data.email });
      setSentEmail(data.email);
      setStep("reset");
      toast.success("Reset code sent! Check your inbox.");
    } catch {
      toast.error("Could not send reset code. Please check the email address.");
    }
  }

  async function onReset(data: ResetForm) {
    try {
      await apiCall("auth", "POST", "/auth/reset-password", {
        email: sentEmail,
        confirmationCode: data.confirmationCode,
        newPassword: data.newPassword,
      });
      toast.success("Password reset successfully! Please sign in.");
      router.push("/login");
    } catch (err: unknown) {
      toast.error(getApiError(err, "Invalid or expired code."));
    }
  }

  return (
    <AuthCard>
      {/* ── Step 1: Send code ── */}
      {step === "email" && (
        <>
          <h2 className="text-xl font-semibold text-gray-800 mb-1">
            Forgot password?
          </h2>
          <p className="text-sm text-gray-500 mb-6">
            Enter your admin email and we'll send a reset code.
          </p>

          <form
            onSubmit={emailForm.handleSubmit(onSendCode)}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="fp-email">Email address</Label>
              <Input
                id="fp-email"
                type="email"
                placeholder="admin@hospital.com"
                autoComplete="email"
                {...emailForm.register("email")}
                className={
                  emailForm.formState.errors.email ? "border-red-400" : ""
                }
              />
              {emailForm.formState.errors.email && (
                <p className="text-xs text-red-500">
                  {emailForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={emailForm.formState.isSubmitting}
              className="w-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-medium h-10"
            >
              {emailForm.formState.isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Send reset code
            </Button>
          </form>
        </>
      )}

      {/* ── Step 2: Enter code + new password ── */}
      {step === "reset" && (
        <>
          <div className="flex items-center gap-3 mb-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
              <MailCheck className="h-5 w-5 text-[#2E7D32]" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-800 leading-tight">
                Check your email
              </h2>
              <p className="text-xs text-gray-500">
                Code sent to{" "}
                <span className="font-medium text-gray-700">{sentEmail}</span>
              </p>
            </div>
          </div>

          <form
            onSubmit={resetForm.handleSubmit(onReset)}
            className="space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="code">Verification code</Label>
              <Input
                id="code"
                placeholder="Enter the code from your email"
                autoComplete="one-time-code"
                {...resetForm.register("confirmationCode")}
                className={
                  resetForm.formState.errors.confirmationCode
                    ? "border-red-400"
                    : ""
                }
              />
              {resetForm.formState.errors.confirmationCode && (
                <p className="text-xs text-red-500">
                  {resetForm.formState.errors.confirmationCode.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-password">New password</Label>
              <div className="relative">
                <Input
                  id="new-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Min 8 chars, 1 uppercase, 1 number"
                  autoComplete="new-password"
                  {...resetForm.register("newPassword")}
                  className={
                    resetForm.formState.errors.newPassword
                      ? "border-red-400 pr-10"
                      : "pr-10"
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
              {resetForm.formState.errors.newPassword && (
                <p className="text-xs text-red-500">
                  {resetForm.formState.errors.newPassword.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirm-password">Confirm new password</Label>
              <div className="relative">
                <Input
                  id="confirm-password"
                  type={showConfirm ? "text" : "password"}
                  placeholder="Repeat new password"
                  autoComplete="new-password"
                  {...resetForm.register("confirmPassword")}
                  className={
                    resetForm.formState.errors.confirmPassword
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
              {resetForm.formState.errors.confirmPassword && (
                <p className="text-xs text-red-500">
                  {resetForm.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              disabled={resetForm.formState.isSubmitting}
              className="w-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white font-medium h-10"
            >
              {resetForm.formState.isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              Reset password
            </Button>
          </form>

          <button
            type="button"
            onClick={() => setStep("email")}
            className="mt-3 flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 mx-auto"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Use a different email
          </button>
        </>
      )}

      <div className="mt-6 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-sm text-[#2E7D32] hover:underline font-medium"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to sign in
        </Link>
      </div>
    </AuthCard>
  );
}
