"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  IndianRupee,
  Receipt,
  AlertTriangle,
  CalendarClock,
  Info,
  Package,
} from "lucide-react";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

// ── Types ─────────────────────────────────────────────────────────────────────

interface BillingSummary {
  totalRevenue: number;
  totalBills: number;
  paidBills: number;
  pendingBills: number;
  periodFrom: string;
  periodTo: string;
}

interface LowStockItem {
  itemId: string;
  name: string;
  currentStock: number;
  reorderLevel: number;
  reorderQuantity: number;
  supplierName: string;
}

interface ExpiryItem {
  itemId: string;
  name: string;
  expiryDate: string;
  currentStock: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatINR(n: number | null | undefined): string {
  return "₹" + (n ?? 0).toLocaleString("en-IN");
}

function getDateRange(): { from: string; to: string } {
  const today = new Date();
  const from = new Date(today);
  from.setDate(today.getDate() - 30);
  return {
    from: from.toISOString().split("T")[0],
    to: today.toISOString().split("T")[0],
  };
}

// ── Summary stat card ─────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
  color,
  loading,
}: {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ComponentType<{ className?: string }>;
  color: "green" | "blue" | "yellow" | "gray";
  loading: boolean;
}) {
  const colorMap = {
    green: { bg: "bg-green-50", text: "text-green-600" },
    blue: { bg: "bg-blue-50", text: "text-blue-600" },
    yellow: { bg: "bg-yellow-50", text: "text-yellow-600" },
    gray: { bg: "bg-gray-100", text: "text-gray-600" },
  };
  const { bg, text } = colorMap[color];

  return (
    <Card>
      <CardContent className="pt-5">
        <div className="flex items-center gap-3">
          <div className={cn("flex h-10 w-10 items-center justify-center rounded-lg shrink-0", bg)}>
            <Icon className={cn("h-5 w-5", text)} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">{label}</p>
            {loading ? (
              <Skeleton className="h-6 w-24 mt-1" />
            ) : (
              <p className="text-xl font-bold text-gray-900 tabular-nums">{value}</p>
            )}
            {sub && !loading && (
              <p className="text-xs text-gray-400 mt-0.5">{sub}</p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ── Alert count card ──────────────────────────────────────────────────────────

function AlertCountCard({
  title,
  count,
  color,
  href,
  icon: Icon,
  loading,
}: {
  title: string;
  count: number;
  color: "red" | "orange";
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  loading: boolean;
}) {
  const router = useRouter();
  const ringCls = color === "red" ? "ring-red-100 hover:ring-red-200" : "ring-orange-100 hover:ring-orange-200";
  const iconBg = color === "red" ? "bg-red-50 text-red-500" : "bg-orange-50 text-orange-500";
  const badgeCls = color === "red" ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-700";

  return (
    <button
      onClick={() => router.push(href)}
      className={cn(
        "w-full text-left bg-white rounded-xl border p-4 shadow-sm ring-2 transition-all hover:shadow-md",
        ringCls
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg", iconBg)}>
            <Icon className="h-4 w-4" />
          </div>
          <span className="text-sm font-medium text-gray-700">{title}</span>
        </div>
        {loading ? (
          <Skeleton className="h-5 w-8 rounded-full" />
        ) : (
          <span className={cn("text-xs font-bold px-2 py-0.5 rounded-full", badgeCls)}>
            {count}
          </span>
        )}
      </div>
    </button>
  );
}

// ── Low Stock Table ───────────────────────────────────────────────────────────

function LowStockTable({
  items,
  isLoading,
}: {
  items: LowStockItem[];
  isLoading: boolean;
}) {
  return (
    <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
      <div className="px-5 py-4 border-b flex items-center gap-2">
        <Package className="h-4 w-4 text-red-500" />
        <h2 className="text-sm font-semibold text-gray-800">Low Stock Items</h2>
        {!isLoading && (
          <span className="ml-auto text-xs text-gray-400">{items.length} item{items.length !== 1 ? "s" : ""}</span>
        )}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {["Item ID", "Name", "Current Stock", "Reorder Level", "Reorder Qty", "Supplier"].map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <tr key={i}>
                  {Array.from({ length: 6 }).map((__, j) => (
                    <td key={j} className="px-4 py-3">
                      <Skeleton className="h-4 w-full max-w-[100px]" />
                    </td>
                  ))}
                </tr>
              ))
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-12 text-center text-sm text-gray-400">
                  No low-stock items.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={item.itemId} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{item.itemId}</td>
                  <td className="px-4 py-3 font-medium text-gray-800">{item.name}</td>
                  <td className="px-4 py-3 tabular-nums text-red-600 font-semibold">{item.currentStock}</td>
                  <td className="px-4 py-3 tabular-nums text-gray-600">{item.reorderLevel}</td>
                  <td className="px-4 py-3 tabular-nums text-gray-600">{item.reorderQuantity}</td>
                  <td className="px-4 py-3 text-gray-600">{item.supplierName || "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function BillingPage() {
  const user = useAuthStore((s) => s.user);
  const router = useRouter();

  if (!user) return null;

  const { hospitalId } = user;
  const { from, to } = getDateRange();

  const { data: summary, isLoading: summaryLoading } = useQuery({
    queryKey: ["billing-summary", hospitalId, from, to],
    queryFn: () =>
      apiCall<{ data: BillingSummary }>(
        "billing",
        "GET",
        `/hospitals/${hospitalId}/bills/summary`,
        { from, to }
      ).then((r) => r.data),
    staleTime: 60_000,
    enabled: !!hospitalId,
  });

  const { data: lowStock, isLoading: lowStockLoading } = useQuery({
    queryKey: ["inventory-low-stock-alerts", hospitalId],
    queryFn: () =>
      apiCall<{ data: LowStockItem[] }>(
        "billing",
        "GET",
        `/hospitals/${hospitalId}/inventory/alerts/low-stock`
      ).then((r) => r.data),
    staleTime: 120_000,
    enabled: !!hospitalId,
  });

  const { data: expiry, isLoading: expiryLoading } = useQuery({
    queryKey: ["inventory-expiry-alerts", hospitalId],
    queryFn: () =>
      apiCall<{ data: ExpiryItem[] }>(
        "billing",
        "GET",
        `/hospitals/${hospitalId}/inventory/alerts/expiry`
      ).then((r) => r.data),
    staleTime: 120_000,
    enabled: !!hospitalId,
  });

  const lowStockItems = lowStock ?? [];
  const expiryItems = expiry ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Billing</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Revenue summary for the last 30 days ({from} — {to})
        </p>
      </div>

      {/* Revenue KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Revenue"
          value={formatINR(summary?.totalRevenue)}
          icon={IndianRupee}
          color="green"
          loading={summaryLoading}
        />
        <StatCard
          label="Total Bills"
          value={summary?.totalBills ?? 0}
          icon={Receipt}
          color="blue"
          loading={summaryLoading}
        />
        <StatCard
          label="Paid Bills"
          value={summary?.paidBills ?? 0}
          icon={Receipt}
          color="green"
          loading={summaryLoading}
        />
        <StatCard
          label="Pending Bills"
          value={summary?.pendingBills ?? 0}
          icon={Receipt}
          color="yellow"
          loading={summaryLoading}
        />
      </div>

      {/* Alert cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <AlertCountCard
          title="Low Stock Alerts"
          count={lowStockItems.length}
          color="red"
          href="/inventory?tab=alerts"
          icon={AlertTriangle}
          loading={lowStockLoading}
        />
        <AlertCountCard
          title="Expiry Alerts"
          count={expiryItems.length}
          color="orange"
          href="/inventory?tab=alerts"
          icon={CalendarClock}
          loading={expiryLoading}
        />
      </div>

      {/* Info card */}
      <div className="flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50 p-4">
        <Info className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
        <p className="text-sm text-blue-700">
          To view or create bills, open a patient&apos;s profile and use the <strong>Billing</strong> tab.
        </p>
      </div>

      {/* Low stock table */}
      <LowStockTable items={lowStockItems} isLoading={lowStockLoading} />
    </div>
  );
}
