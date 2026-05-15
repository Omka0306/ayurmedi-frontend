"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  CalendarX,
  RefreshCw,
  Package,
  ArrowLeft,
} from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { getApiError } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// ── Types ─────────────────────────────────────────────────────────────────────

interface LowStockItem {
  itemId: string;
  name: string;
  currentStock: number;
  reorderLevel: number;
  reorderQuantity?: number;
  supplierName?: string;
}

interface ExpiryItem {
  itemId: string;
  name: string;
  expiryDate: string;
  currentStock: number;
}

// ── Stock-In Modal ─────────────────────────────────────────────────────────────

function StockInModal({
  item,
  onClose,
  hospitalId,
}: {
  item: LowStockItem;
  onClose: () => void;
  hospitalId: string;
}) {
  const queryClient = useQueryClient();
  const [qty, setQty] = useState(String(item.reorderQuantity ?? ""));
  const [reason, setReason] = useState("Stock replenishment");

  const inputCls =
    "w-full rounded-lg border border-input bg-transparent px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-[#2E7D32]/40 focus:border-[#2E7D32] transition-colors";

  const mutation = useMutation({
    mutationFn: () =>
      apiCall("billing", "POST", `/hospitals/${hospitalId}/inventory/${item.itemId}/stock-in`, {
        quantity: Number(qty),
        reason: reason.trim() || "Stock replenishment",
      }),
    onSuccess: () => {
      toast.success(`Stock updated for ${item.name}`);
      queryClient.invalidateQueries({ queryKey: ["inventory-low-stock", hospitalId] });
      onClose();
    },
    onError: (err) => {
      toast.error(getApiError(err, "Failed to update stock"));
    },
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-sm p-6 space-y-4">
        <div>
          <h3 className="font-semibold text-gray-900">Stock In — {item.name}</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Current stock: {item.currentStock} · Reorder level: {item.reorderLevel}
          </p>
        </div>
        <div className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-600">Quantity</label>
            <input
              type="number"
              min={1}
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className={inputCls}
              placeholder="Enter quantity"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-gray-600">Reason</label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
        <div className="flex gap-2 pt-1">
          <Button variant="outline" className="flex-1" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button
            className="flex-1 bg-[#2E7D32] hover:bg-[#1B5E20] text-white"
            disabled={!qty || Number(qty) <= 0 || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? (
              <RefreshCw className="h-4 w-4 animate-spin mr-1.5" />
            ) : null}
            Update Stock
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Low Stock Tab ──────────────────────────────────────────────────────────────

function LowStockTab({ hospitalId }: { hospitalId: string }) {
  const [stockItem, setStockItem] = useState<LowStockItem | null>(null);

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["inventory-low-stock", hospitalId],
    queryFn: () =>
      apiCall<{ data: LowStockItem[] }>(
        "billing",
        "GET",
        `/hospitals/${hospitalId}/inventory/alerts/low-stock`
      ).then((r) => r.data),
    staleTime: 60_000,
  });

  const items = data ?? [];

  return (
    <>
      {stockItem && (
        <StockInModal
          item={stockItem}
          hospitalId={hospitalId}
          onClose={() => setStockItem(null)}
        />
      )}

      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-gray-500">
          {items.length === 0
            ? "All items are adequately stocked"
            : `${items.length} item${items.length !== 1 ? "s" : ""} below reorder level`}
        </p>
        <button
          onClick={() => refetch()}
          className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1"
        >
          <RefreshCw className={cn("h-3 w-3", isFetching && "animate-spin")} />
          Refresh
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-xl border shadow-sm px-6 py-12 text-center">
          <Package className="h-10 w-10 text-gray-200 mx-auto mb-3" />
          <p className="text-sm font-medium text-gray-500">No low-stock items</p>
          <p className="text-xs text-gray-400 mt-1">All inventory is above reorder levels.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <div
              key={item.itemId}
              className="bg-white rounded-xl border shadow-sm px-5 py-4 flex items-center justify-between gap-4"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-500 shrink-0" />
                  <p className="font-medium text-sm text-gray-800 truncate">{item.name}</p>
                </div>
                <div className="flex items-center gap-4 mt-1 text-xs text-gray-400">
                  <span>
                    Stock:{" "}
                    <span className="font-semibold text-red-600">{item.currentStock}</span>
                    {" "}/ Reorder: {item.reorderLevel}
                  </span>
                  {item.supplierName && <span>Supplier: {item.supplierName}</span>}
                  {item.reorderQuantity && (
                    <span>Suggested order: {item.reorderQuantity}</span>
                  )}
                </div>
              </div>
              <Button
                size="sm"
                className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white shrink-0"
                onClick={() => setStockItem(item)}
              >
                Order Stock
              </Button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}

// ── Expiry Tab ────────────────────────────────────────────────────────────────

function ExpiryTab({ hospitalId }: { hospitalId: string }) {
  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ["inventory-expiry", hospitalId],
    queryFn: () =>
      apiCall<{ data: ExpiryItem[] }>(
        "billing",
        "GET",
        `/hospitals/${hospitalId}/inventory/alerts/expiry`
      ).then((r) => r.data),
    staleTime: 60_000,
  });

  const items = (data ?? []).sort(
    (a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime()
  );

  function expiryBadge(expiryDate: string) {
    const days = differenceInDays(new Date(expiryDate), new Date());
    if (days < 0)
      return { label: "Expired", className: "bg-red-100 text-red-700", days };
    if (days <= 7)
      return { label: `${days}d left`, className: "bg-red-100 text-red-700", days };
    if (days <= 30)
      return { label: `${days}d left`, className: "bg-orange-100 text-orange-700", days };
    return { label: `${days}d left`, className: "bg-yellow-100 text-yellow-700", days };
  }

  function safeFormat(d: string) {
    try {
      return format(new Date(d), "dd MMM yyyy");
    } catch {
      return d;
    }
  }

  return (
    <>
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-gray-500">
          {items.length === 0
            ? "No items expiring soon"
            : `${items.length} item${items.length !== 1 ? "s" : ""} expiring or expired`}
        </p>
        <button
          onClick={() => refetch()}
          className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1"
        >
          <RefreshCw className={cn("h-3 w-3", isFetching && "animate-spin")} />
          Refresh
        </button>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="bg-white rounded-xl border shadow-sm px-6 py-12 text-center">
          <CalendarX className="h-10 w-10 text-gray-200 mx-auto mb-3" />
          <p className="text-sm font-medium text-gray-500">No expiry alerts</p>
          <p className="text-xs text-gray-400 mt-1">All items have acceptable expiry dates.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item) => {
            const badge = expiryBadge(item.expiryDate);
            return (
              <div
                key={item.itemId}
                className="bg-white rounded-xl border shadow-sm px-5 py-4 flex items-center justify-between gap-4"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <CalendarX className="h-4 w-4 text-orange-500 shrink-0" />
                    <p className="font-medium text-sm text-gray-800 truncate">{item.name}</p>
                  </div>
                  <div className="flex items-center gap-4 mt-1 text-xs text-gray-400">
                    <span>Expires: {safeFormat(item.expiryDate)}</span>
                    <span>Stock: {item.currentStock}</span>
                  </div>
                </div>
                <span
                  className={cn(
                    "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold shrink-0",
                    badge.className
                  )}
                >
                  {badge.label}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

type AlertTab = "low-stock" | "expiry";

export default function InventoryAlertsPage() {
  const user = useAuthStore((s) => s.user);
  const router = useRouter();
  const [tab, setTab] = useState<AlertTab>("low-stock");

  if (!user) return null;

  const hId = user.hospitalId;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push("/inventory")}
          className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
        >
          <ArrowLeft className="h-4 w-4 text-gray-500" />
        </button>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Inventory Alerts</h1>
          <p className="text-sm text-gray-500 mt-0.5">Low stock and expiry warnings</p>
        </div>
      </div>

      {/* Tab switcher */}
      <div className="inline-flex rounded-lg border bg-white p-1 gap-1 shadow-sm">
        {(
          [
            { id: "low-stock", label: "Low Stock", icon: AlertTriangle },
            { id: "expiry", label: "Expiring Items", icon: CalendarX },
          ] as { id: AlertTab; label: string; icon: React.ElementType }[]
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
              tab === id
                ? "bg-[#2E7D32] text-white"
                : "text-gray-500 hover:text-gray-700 hover:bg-gray-50"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div>
        {tab === "low-stock" ? (
          <LowStockTab hospitalId={hId} />
        ) : (
          <ExpiryTab hospitalId={hId} />
        )}
      </div>
    </div>
  );
}
