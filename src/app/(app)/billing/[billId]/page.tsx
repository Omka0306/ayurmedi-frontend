"use client";

import { use, useState } from "react";
import { useRouter } from "next/navigation";
import { useSearchParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Loader2,
  AlertTriangle,
  CreditCard,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, getApiError } from "@/lib/utils";

// ── Types ─────────────────────────────────────────────────────────────────────

type BillStatus = "PENDING" | "PARTIAL" | "PAID" | "CANCELLED";
type PaymentMode = "CASH" | "UPI" | "CARD" | "BANK_TRANSFER" | "INSURANCE";

interface LineItem {
  type: string;
  description: string;
  quantity: number;
  unitPrice: number;
}

interface Payment {
  amount: number;
  mode: string;
  reference?: string;
  paidAt: string;
}

interface BillDetail {
  billId: string;
  lineItems: LineItem[];
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  payments: Payment[];
  status: BillStatus;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatINR(n: number | null | undefined): string {
  return "₹" + (n ?? 0).toLocaleString("en-IN");
}

function safeFormat(dateStr: string | undefined, fmt: string): string {
  if (!dateStr) return "—";
  try {
    return format(new Date(dateStr), fmt);
  } catch {
    return "—";
  }
}

function StatusBadge({ status }: { status: BillStatus }) {
  switch (status) {
    case "PAID":
      return (
        <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">
          Paid
        </span>
      );
    case "PARTIAL":
      return (
        <span className="inline-flex items-center rounded-full bg-yellow-100 px-2.5 py-0.5 text-xs font-semibold text-yellow-700">
          Partial
        </span>
      );
    case "PENDING":
      return (
        <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
          Pending
        </span>
      );
    case "CANCELLED":
      return (
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-500">
          Cancelled
        </span>
      );
  }
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function BillDetailPage({
  params,
}: {
  params: Promise<{ billId: string }>;
}) {
  const { billId } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const patientId = searchParams.get("patientId") ?? "";
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);

  // ── Payment form state ────────────────────────────────────────────────────

  const [amount, setAmount] = useState("");
  const [mode, setMode] = useState<PaymentMode>("CASH");
  const [reference, setReference] = useState("");

  const showReference = mode === "UPI" || mode === "CARD" || mode === "BANK_TRANSFER";

  // ── Fetch bill ────────────────────────────────────────────────────────────

  const { data: bill, isLoading, isError } = useQuery({
    queryKey: ["bill-detail", patientId, billId],
    queryFn: () =>
      apiCall<{ data: BillDetail }>(
        "billing",
        "GET",
        `/patients/${patientId}/bills/${billId}`
      ).then((r) => r.data),
    enabled: !!patientId && !!billId,
    staleTime: 30_000,
  });

  // ── Record payment ────────────────────────────────────────────────────────

  const paymentMutation = useMutation({
    mutationFn: (payload: {
      amount: number;
      mode: PaymentMode;
      reference?: string;
      paidAt: string;
    }) =>
      apiCall(
        "billing",
        "POST",
        `/patients/${patientId}/bills/${billId}/payments`,
        payload
      ),
    onSuccess: () => {
      toast.success("Payment recorded successfully");
      setAmount("");
      setMode("CASH");
      setReference("");
      queryClient.invalidateQueries({ queryKey: ["bill-detail", patientId, billId] });
      queryClient.invalidateQueries({ queryKey: ["patient-bills", patientId] });
    },
    onError: (err: unknown) => {
      toast.error(getApiError(err, "Failed to record payment"));
    },
  });

  // ── Cancel bill ───────────────────────────────────────────────────────────

  const cancelMutation = useMutation({
    mutationFn: () =>
      apiCall(
        "billing",
        "PUT",
        `/patients/${patientId}/bills/${billId}`,
        { status: "CANCELLED" }
      ),
    onSuccess: () => {
      toast.success("Bill cancelled");
      queryClient.invalidateQueries({ queryKey: ["bill-detail", patientId, billId] });
      queryClient.invalidateQueries({ queryKey: ["patient-bills", patientId] });
    },
    onError: (err: unknown) => {
      toast.error(getApiError(err, "Failed to cancel bill"));
    },
  });

  function handlePaymentSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseFloat(amount);
    if (!parsed || parsed <= 0) {
      toast.error("Enter a valid payment amount");
      return;
    }
    paymentMutation.mutate({
      amount: parsed,
      mode,
      ...(showReference && reference.trim() ? { reference: reference.trim() } : {}),
      paidAt: new Date().toISOString(),
    });
  }

  if (!user) return null;

  // ── Loading ───────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-5 w-24" />
        <div className="space-y-3">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="h-48 w-full rounded-xl" />
        <Skeleton className="h-48 w-full rounded-xl" />
      </div>
    );
  }

  // ── Error ─────────────────────────────────────────────────────────────────

  if (isError || !bill) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
        <AlertTriangle className="h-8 w-8 text-yellow-500" />
        <p className="text-sm text-gray-500">Could not load bill details.</p>
        {patientId && (
          <button
            onClick={() => router.push(`/patients/${patientId}`)}
            className="text-sm text-green-700 hover:underline font-medium"
          >
            Back to Patient
          </button>
        )}
      </div>
    );
  }

  const canPay = bill.status !== "PAID" && bill.status !== "CANCELLED";
  const canCancel = bill.status === "PENDING";

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Back button */}
      {patientId && (
        <button
          onClick={() => router.push(`/patients/${patientId}`)}
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Patient
        </button>
      )}

      {/* Header */}
      <div className="flex items-center flex-wrap gap-3">
        <h1 className="text-2xl font-bold text-gray-900">Bill</h1>
        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 font-mono text-xs font-semibold text-gray-600">
          {bill.billId}
        </span>
        <StatusBadge status={bill.status} />
      </div>

      <Separator />

      {/* Line items */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
            Line Items
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-t">
                <tr>
                  {["Type", "Description", "Qty", "Unit Price", "Amount"].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {bill.lineItems.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-gray-400">
                      No line items.
                    </td>
                  </tr>
                ) : (
                  bill.lineItems.map((item, i) => (
                    <tr key={i} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{item.type}</td>
                      <td className="px-4 py-3 text-gray-800">{item.description}</td>
                      <td className="px-4 py-3 tabular-nums text-gray-600">{item.quantity}</td>
                      <td className="px-4 py-3 tabular-nums text-gray-600">{formatINR(item.unitPrice)}</td>
                      <td className="px-4 py-3 tabular-nums font-medium text-gray-800">
                        {formatINR(item.quantity * item.unitPrice)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Totals */}
          <div className="border-t px-4 py-4 space-y-1.5 text-sm">
            <div className="flex justify-between text-gray-600">
              <span>Total Amount</span>
              <span className="tabular-nums font-semibold text-gray-800">
                {formatINR(bill.totalAmount)}
              </span>
            </div>
            <div className="flex justify-between text-green-700">
              <span>Paid Amount</span>
              <span className="tabular-nums font-semibold">{formatINR(bill.paidAmount)}</span>
            </div>
            <Separator />
            <div className="flex justify-between font-semibold">
              <span className={bill.balanceDue > 0 ? "text-red-600" : "text-green-700"}>
                Balance Due
              </span>
              <span
                className={cn(
                  "tabular-nums",
                  bill.balanceDue > 0 ? "text-red-600" : "text-green-700"
                )}
              >
                {formatINR(bill.balanceDue)}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment history */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
            Payment History
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-t">
                <tr>
                  {["Date", "Mode", "Amount", "Reference"].map((h) => (
                    <th
                      key={h}
                      className="px-4 py-2.5 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {bill.payments.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-sm text-gray-400">
                      No payments recorded yet.
                    </td>
                  </tr>
                ) : (
                  bill.payments.map((pmt, i) => (
                    <tr key={i} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-gray-600 tabular-nums whitespace-nowrap">
                        {safeFormat(pmt.paidAt, "dd MMM yyyy, hh:mm a")}
                      </td>
                      <td className="px-4 py-3 text-gray-700 font-medium">{pmt.mode}</td>
                      <td className="px-4 py-3 tabular-nums font-semibold text-green-700">
                        {formatINR(pmt.amount)}
                      </td>
                      <td className="px-4 py-3 text-gray-400 font-mono text-xs">
                        {pmt.reference || "—"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Record payment */}
      {canPay && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm font-semibold text-gray-700 uppercase tracking-wide">
              <CreditCard className="h-4 w-4 text-green-600" />
              Record Payment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePaymentSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="pay-amount">Amount (₹)</Label>
                  <Input
                    id="pay-amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pay-mode">Payment Mode</Label>
                  <Select
                    value={mode}
                    onValueChange={(v) => {
                      setMode(v as PaymentMode);
                      setReference("");
                    }}
                  >
                    <SelectTrigger id="pay-mode" className="w-full">
                      <SelectValue placeholder="Select mode" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CASH">Cash</SelectItem>
                      <SelectItem value="UPI">UPI</SelectItem>
                      <SelectItem value="CARD">Card</SelectItem>
                      <SelectItem value="BANK_TRANSFER">Bank Transfer</SelectItem>
                      <SelectItem value="INSURANCE">Insurance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {showReference && (
                <div className="space-y-1.5">
                  <Label htmlFor="pay-ref">Reference (optional)</Label>
                  <Input
                    id="pay-ref"
                    type="text"
                    placeholder="Transaction ID / reference number"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                  />
                </div>
              )}

              <Button
                type="submit"
                className="bg-green-600 hover:bg-green-700 text-white"
                disabled={paymentMutation.isPending}
              >
                {paymentMutation.isPending && (
                  <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                )}
                Record Payment
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Cancel bill */}
      {canCancel && (
        <div className="flex justify-end">
          <Button
            variant="destructive"
            onClick={() => {
              if (confirm("Cancel this bill? This action cannot be undone.")) {
                cancelMutation.mutate();
              }
            }}
            disabled={cancelMutation.isPending}
          >
            {cancelMutation.isPending && (
              <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
            )}
            Cancel Bill
          </Button>
        </div>
      )}
    </div>
  );
}

