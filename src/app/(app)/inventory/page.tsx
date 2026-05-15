"use client";

import { useState, Fragment } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  RefreshCw,
  AlertTriangle,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  X,
} from "lucide-react";
import { format, differenceInDays } from "date-fns";
import { toast } from "sonner";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn, getApiError } from "@/lib/utils";

// ── Types ─────────────────────────────────────────────────────────────────────

interface InventoryItem {
  itemId: string;
  name: string;
  category: string;
  currentStock: number;
  reorderLevel: number;
  status: "ACTIVE" | "LOW" | "ARCHIVED";
}

interface LowStockAlert {
  itemId: string;
  name: string;
  currentStock: number;
  reorderLevel: number;
  reorderQuantity: number;
  supplierName: string;
}

interface ExpiryAlert {
  itemId: string;
  name: string;
  expiryDate: string;
  currentStock: number;
}

// ── Add Product Modal ─────────────────────────────────────────────────────────

const ITEM_CATEGORIES = [
  "CLASSICAL_AYURVEDIC",
  "PROPRIETARY",
  "PANCHAKARMA_OIL",
  "HERB",
  "CONSUMABLE",
  "CHURNA",
  "KADHA",
  "TABLET",
  "OIL",
  "GHEE",
] as const;
type ItemCategory = (typeof ITEM_CATEGORIES)[number];

const ITEM_UNITS = ["TABLET", "GRAM", "ML", "BOTTLE", "PACKET", "PIECE"] as const;
type ItemUnit = (typeof ITEM_UNITS)[number];

const CATEGORY_LABELS: Record<ItemCategory, string> = {
  CLASSICAL_AYURVEDIC: "Classical Ayurvedic",
  PROPRIETARY: "Proprietary",
  PANCHAKARMA_OIL: "Panchakarma Oil",
  HERB: "Herb",
  CONSUMABLE: "Consumable",
  CHURNA: "Churna",
  KADHA: "Kadha",
  TABLET: "Tablet",
  OIL: "Oil",
  GHEE: "Ghee",
};

function AddProductModal({
  hospitalId,
  open,
  onClose,
}: {
  hospitalId: string;
  open: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ItemCategory>("HERB");
  const [unit, setUnit] = useState<ItemUnit>("GRAM");
  const [reorderLevel, setReorderLevel] = useState("10");
  const [currentStock, setCurrentStock] = useState("0");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");

  function resetForm() {
    setName("");
    setCategory("HERB");
    setUnit("GRAM");
    setReorderLevel("10");
    setCurrentStock("0");
    setPurchasePrice("");
    setSellingPrice("");
  }

  const mutation = useMutation({
    mutationFn: () =>
      apiCall("billing", "POST", `/hospitals/${hospitalId}/inventory`, {
        name: name.trim(),
        category,
        unit,
        reorderLevel: Number(reorderLevel) || 0,
        currentStock: Number(currentStock) || 0,
        purchasePrice: Number(purchasePrice) || 0,
        sellingPrice: sellingPrice ? Number(sellingPrice) : undefined,
      }),
    onSuccess: () => {
      toast.success(`"${name}" added to inventory`);
      queryClient.invalidateQueries({ queryKey: ["inventory", hospitalId] });
      resetForm();
      onClose();
    },
    onError: (err: unknown) => {
      toast.error(getApiError(err, "Failed to add product"));
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) { toast.error("Name is required"); return; }
    if (!purchasePrice || Number(purchasePrice) < 0) { toast.error("Purchase price is required"); return; }
    mutation.mutate();
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl shadow-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Add New Product</h2>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 flex items-center justify-center rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="prd-name" className="text-xs font-medium">
              Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="prd-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Ashwagandha Churna"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="prd-cat" className="text-xs font-medium">
                Category <span className="text-red-500">*</span>
              </Label>
              <select
                id="prd-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ItemCategory)}
                className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors"
              >
                {ITEM_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{CATEGORY_LABELS[c]}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prd-unit" className="text-xs font-medium">
                Unit <span className="text-red-500">*</span>
              </Label>
              <select
                id="prd-unit"
                value={unit}
                onChange={(e) => setUnit(e.target.value as ItemUnit)}
                className="w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors"
              >
                {ITEM_UNITS.map((u) => (
                  <option key={u} value={u}>{u.charAt(0) + u.slice(1).toLowerCase()}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="prd-purchase" className="text-xs font-medium">
                Purchase Price (₹) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="prd-purchase"
                type="number"
                min="0"
                step="0.01"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                placeholder="0.00"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prd-sell" className="text-xs font-medium">Selling Price (₹)</Label>
              <Input
                id="prd-sell"
                type="number"
                min="0"
                step="0.01"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="prd-stock" className="text-xs font-medium">
                Current Stock <span className="text-red-500">*</span>
              </Label>
              <Input
                id="prd-stock"
                type="number"
                min="0"
                value={currentStock}
                onChange={(e) => setCurrentStock(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prd-reorder" className="text-xs font-medium">Reorder Level</Label>
              <Input
                id="prd-reorder"
                type="number"
                min="0"
                value={reorderLevel}
                onChange={(e) => setReorderLevel(e.target.value)}
              />
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <Button
              type="submit"
              className="flex-1 bg-green-600 hover:bg-green-700 text-white"
              disabled={mutation.isPending}
            >
              {mutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-1.5" />}
              Add Product
            </Button>
            <Button type="button" variant="outline" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function safeFormat(dateStr: string | undefined, fmt: string): string {
  if (!dateStr) return "—";
  try {
    return format(new Date(dateStr), fmt);
  } catch {
    return "—";
  }
}

function stockStatus(item: InventoryItem): "LOW" | "OK" {
  return item.currentStock <= item.reorderLevel ? "LOW" : "OK";
}

// ── Stock In Form ─────────────────────────────────────────────────────────────

function StockInForm({
  itemId,
  hospitalId,
  onClose,
}: {
  itemId: string;
  hospitalId: string;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [qty, setQty] = useState("");
  const [reason, setReason] = useState("");
  const [batch, setBatch] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      apiCall(
        "billing",
        "POST",
        `/hospitals/${hospitalId}/inventory/${itemId}/stock-in`,
        {
          quantity: Number(qty),
          reason,
          ...(batch.trim() ? { batchNumber: batch.trim() } : {}),
        }
      ),
    onSuccess: () => {
      toast.success("Stock updated successfully");
      queryClient.invalidateQueries({ queryKey: ["inventory", hospitalId] });
      queryClient.invalidateQueries({ queryKey: ["inventory-low-stock-alerts", hospitalId] });
      onClose();
    },
    onError: (err: unknown) => {
      toast.error(getApiError(err, "Failed to update stock"));
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseInt(qty, 10);
    if (!parsed || parsed <= 0) {
      toast.error("Enter a valid quantity");
      return;
    }
    if (!reason.trim()) {
      toast.error("Reason is required");
      return;
    }
    mutation.mutate();
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-2 mb-1 rounded-lg border border-green-200 bg-green-50 p-3 space-y-3"
    >
      <p className="text-xs font-semibold text-green-800 uppercase tracking-wide">
        Stock In
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="space-y-1">
          <Label htmlFor={`qty-${itemId}`} className="text-xs">
            Quantity
          </Label>
          <Input
            id={`qty-${itemId}`}
            type="number"
            min="1"
            placeholder="0"
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            required
            className="h-7 text-sm"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`reason-${itemId}`} className="text-xs">
            Reason
          </Label>
          <Input
            id={`reason-${itemId}`}
            type="text"
            placeholder="Purchase, return, etc."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            required
            className="h-7 text-sm"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`batch-${itemId}`} className="text-xs">
            Batch No. (optional)
          </Label>
          <Input
            id={`batch-${itemId}`}
            type="text"
            placeholder="Batch #"
            value={batch}
            onChange={(e) => setBatch(e.target.value)}
            className="h-7 text-sm"
          />
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button
          type="submit"
          size="sm"
          className="bg-green-600 hover:bg-green-700 text-white"
          disabled={mutation.isPending}
        >
          {mutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />}
          Confirm Stock In
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onClose}
          disabled={mutation.isPending}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}

// ── All Items Tab ─────────────────────────────────────────────────────────────

function AllItemsTab({ hospitalId }: { hospitalId: string }) {
  const [search, setSearch] = useState("");
  const [expandedItem, setExpandedItem] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["inventory", hospitalId],
    queryFn: () =>
      apiCall<{ data: InventoryItem[] }>(
        "billing",
        "GET",
        `/hospitals/${hospitalId}/inventory`
      ).then((r) => r.data),
    staleTime: 60_000,
    enabled: !!hospitalId,
  });

  const items = data ?? [];
  const filtered = search.trim()
    ? items.filter((i) => i.name.toLowerCase().includes(search.toLowerCase()))
    : items;

  function toggleExpand(itemId: string) {
    setExpandedItem((prev) => (prev === itemId ? null : itemId));
  }

  return (
    <div className="space-y-4">
      <AddProductModal
        hospitalId={hospitalId}
        open={showAddModal}
        onClose={() => setShowAddModal(false)}
      />

      {/* Controls */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
          <Input
            className="pl-9"
            placeholder="Search by name…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
          className="gap-1.5"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
          Refresh
        </Button>
        <Button
          size="sm"
          className="bg-green-600 hover:bg-green-700 text-white gap-1.5 ml-auto"
          onClick={() => setShowAddModal(true)}
        >
          <Plus className="h-3.5 w-3.5" />
          Add Product
        </Button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                {["Name", "Category", "Stock", "Reorder Level", "Status", "Action"].map((h) => (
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
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((__, j) => (
                      <td key={j} className="px-4 py-3">
                        <Skeleton className="h-4 w-full max-w-[100px]" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-gray-400">
                    {search ? `No items found for "${search}"` : "No inventory items found."}
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const derived = stockStatus(item);
                  const isExpanded = expandedItem === item.itemId;
                  return (
                    <Fragment key={item.itemId}>
                      <tr
                        className={cn(
                          "hover:bg-gray-50 transition-colors",
                          isExpanded && "bg-gray-50"
                        )}
                      >
                        <td className="px-4 py-3 font-medium text-gray-800">{item.name}</td>
                        <td className="px-4 py-3 text-gray-500">{item.category || "—"}</td>
                        <td
                          className={cn(
                            "px-4 py-3 tabular-nums font-semibold",
                            derived === "LOW" ? "text-red-600" : "text-gray-800"
                          )}
                        >
                          {item.currentStock}
                        </td>
                        <td className="px-4 py-3 tabular-nums text-gray-600">
                          {item.reorderLevel}
                        </td>
                        <td className="px-4 py-3">
                          {derived === "LOW" ? (
                            <span className="inline-flex items-center rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-700">
                              Low
                            </span>
                          ) : item.status === "ARCHIVED" ? (
                            <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-500">
                              Archived
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
                              OK
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            size="xs"
                            variant="outline"
                            className="gap-1"
                            onClick={() => toggleExpand(item.itemId)}
                          >
                            Stock In
                            {isExpanded ? (
                              <ChevronUp className="h-3 w-3" />
                            ) : (
                              <ChevronDown className="h-3 w-3" />
                            )}
                          </Button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="bg-green-50/50">
                          <td colSpan={6} className="px-4 pb-3">
                            <StockInForm
                              itemId={item.itemId}
                              hospitalId={hospitalId}
                              onClose={() => setExpandedItem(null)}
                            />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Alerts Tab ────────────────────────────────────────────────────────────────

function AlertsTab({ hospitalId }: { hospitalId: string }) {
  const { data: lowStockData, isLoading: lowLoading } = useQuery({
    queryKey: ["inventory-low-stock-alerts", hospitalId],
    queryFn: () =>
      apiCall<{ data: LowStockAlert[] }>(
        "billing",
        "GET",
        `/hospitals/${hospitalId}/inventory/alerts/low-stock`
      ).then((r) => r.data),
    staleTime: 120_000,
    enabled: !!hospitalId,
  });

  const { data: expiryData, isLoading: expiryLoading } = useQuery({
    queryKey: ["inventory-expiry-alerts", hospitalId],
    queryFn: () =>
      apiCall<{ data: ExpiryAlert[] }>(
        "billing",
        "GET",
        `/hospitals/${hospitalId}/inventory/alerts/expiry`
      ).then((r) => r.data),
    staleTime: 120_000,
    enabled: !!hospitalId,
  });

  const lowItems = lowStockData ?? [];
  const expiryItems = expiryData ?? [];
  const today = new Date();

  function expiryRowCls(dateStr: string): string {
    try {
      const daysLeft = differenceInDays(new Date(dateStr), today);
      if (daysLeft <= 7) return "bg-red-50";
      if (daysLeft <= 30) return "bg-yellow-50";
    } catch {
      // ignore
    }
    return "";
  }

  function expiryBadge(dateStr: string) {
    try {
      const daysLeft = differenceInDays(new Date(dateStr), today);
      if (daysLeft <= 0) {
        return (
          <span className="ml-2 inline-flex items-center rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
            Expired
          </span>
        );
      }
      if (daysLeft <= 7) {
        return (
          <span className="ml-2 inline-flex items-center rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
            {daysLeft}d left
          </span>
        );
      }
      if (daysLeft <= 30) {
        return (
          <span className="ml-2 inline-flex items-center rounded-full bg-yellow-100 px-1.5 py-0.5 text-[10px] font-semibold text-yellow-700">
            {daysLeft}d left
          </span>
        );
      }
    } catch {
      // ignore
    }
    return null;
  }

  return (
    <div className="space-y-8">
      {/* Low Stock section */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle className="h-4 w-4 text-red-500" />
          <h2 className="text-sm font-semibold text-gray-800">Low Stock</h2>
          {!lowLoading && (
            <span className="ml-auto text-xs text-gray-400">
              {lowItems.length} item{lowItems.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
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
                {lowLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 6 }).map((__, j) => (
                        <td key={j} className="px-4 py-3">
                          <Skeleton className="h-4 w-full max-w-[90px]" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : lowItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm text-gray-400">
                      No low-stock alerts.
                    </td>
                  </tr>
                ) : (
                  lowItems.map((item) => (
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
      </div>

      <Separator />

      {/* Expiry section */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <CalendarClock className="h-4 w-4 text-orange-500" />
          <h2 className="text-sm font-semibold text-gray-800">Expiry Alerts</h2>
          {!expiryLoading && (
            <span className="ml-auto text-xs text-gray-400">
              {expiryItems.length} item{expiryItems.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  {["Name", "Expiry Date", "Current Stock"].map((h) => (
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
                {expiryLoading ? (
                  Array.from({ length: 4 }).map((_, i) => (
                    <tr key={i}>
                      {Array.from({ length: 3 }).map((__, j) => (
                        <td key={j} className="px-4 py-3">
                          <Skeleton className="h-4 w-full max-w-[120px]" />
                        </td>
                      ))}
                    </tr>
                  ))
                ) : expiryItems.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-10 text-center text-sm text-gray-400">
                      No expiry alerts.
                    </td>
                  </tr>
                ) : (
                  expiryItems.map((item) => (
                    <tr
                      key={item.itemId}
                      className={cn(
                        "hover:bg-opacity-80 transition-colors",
                        expiryRowCls(item.expiryDate)
                      )}
                    >
                      <td className="px-4 py-3 font-medium text-gray-800">{item.name}</td>
                      <td className="px-4 py-3 tabular-nums whitespace-nowrap">
                        <span className="text-gray-700">
                          {safeFormat(item.expiryDate, "dd MMM yyyy")}
                        </span>
                        {expiryBadge(item.expiryDate)}
                      </td>
                      <td className="px-4 py-3 tabular-nums text-gray-600">{item.currentStock}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function InventoryPage() {
  const user = useAuthStore((s) => s.user);

  if (!user) return null;

  const { hospitalId } = user;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Inventory</h1>
        <p className="text-sm text-gray-500 mt-0.5">Manage stock levels and view alerts</p>
      </div>

      <Tabs defaultValue="all">
        <TabsList variant="line" className="border-b w-full justify-start rounded-none pb-0 h-auto">
          <TabsTrigger value="all">All Items</TabsTrigger>
          <TabsTrigger value="alerts">
            <AlertTriangle className="h-3.5 w-3.5" />
            Alerts
          </TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="pt-5">
          <AllItemsTab hospitalId={hospitalId} />
        </TabsContent>

        <TabsContent value="alerts" className="pt-5">
          <AlertsTab hospitalId={hospitalId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
