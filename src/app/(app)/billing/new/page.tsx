"use client";

import { Suspense, useState, useRef, useEffect, useId } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import {
  Plus,
  X,
  Loader2,
  Search,
  RefreshCw,
  ChevronRight,
  ArrowLeft,
  Receipt,
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { cn, getApiError } from "@/lib/utils";
import { useDebounce } from "@/lib/hooks";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ── Types ─────────────────────────────────────────────────────────────────────

type LineItemType = "CONSULTATION" | "MEDICINE" | "THERAPY" | "PANCHAKARMA";
type DiscountType = "PERCENTAGE" | "FIXED" | null;

interface InventoryItem {
  itemId: string;
  name: string;
  category: string;
  currentStock: number;
  sellingPrice: number;
}

interface PatientResult {
  patientId: string;
  uhid: string;
  patientName: string;
  mobileNumber: string;
}

interface LineItem {
  id: string; // local key only
  type: LineItemType;
  description: string;
  inventoryItemId?: string;
  quantity: number;
  unitPrice: number;
}

interface BillResponse {
  data: {
    billId: string;
    totalAmount: number;
    discountAmount: number;
    netAmount: number;
    paidAmount: number;
    balanceDue: number;
    status: string;
  };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatINR(n: number): string {
  return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

function calcSubtotal(items: LineItem[]): number {
  return items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
}

function calcDiscount(subtotal: number, type: DiscountType, value: number): number {
  if (!type || value <= 0) return 0;
  if (type === "PERCENTAGE") return Math.min((subtotal * value) / 100, subtotal);
  return Math.min(value, subtotal);
}

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

const TYPE_BADGE: Record<LineItemType, string> = {
  CONSULTATION: "bg-blue-100 text-blue-700",
  MEDICINE: "bg-green-100 text-green-700",
  THERAPY: "bg-purple-100 text-purple-700",
  PANCHAKARMA: "bg-orange-100 text-orange-700",
};

const TYPE_LABEL: Record<LineItemType, string> = {
  CONSULTATION: "Consultation",
  MEDICINE: "Medicine",
  THERAPY: "Therapy",
  PANCHAKARMA: "Panchakarma",
};

// ── Patient Search ────────────────────────────────────────────────────────────

function PatientSearchInput({
  hospitalId,
  onSelect,
}: {
  hospitalId: string;
  onSelect: (p: PatientResult) => void;
}) {
  const [search, setSearch] = useState("");
  const debounced = useDebounce(search, 350);
  const enabled = debounced.length >= 2;

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["billing-patient-search", hospitalId, debounced],
    queryFn: () =>
      apiCall<{ data: PatientResult[] }>(
        "clinical",
        "GET",
        `/hospitals/${hospitalId}/patients/search`,
        { name: debounced }
      ).then((r) => r.data),
    enabled,
    staleTime: 30_000,
    placeholderData: (prev) => prev,
  });

  const patients = data ?? [];

  return (
    <div className="space-y-2">
      <div className="relative max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
        <Input
          className="pl-9 pr-9"
          placeholder="Search patient by name or UHID…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {isFetching && (
          <RefreshCw className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 animate-spin" />
        )}
      </div>
      {enabled && (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden max-w-sm">
          {isLoading ? (
            <div className="px-4 py-3 text-sm text-gray-400 animate-pulse">Searching…</div>
          ) : patients.length === 0 ? (
            <div className="px-4 py-4 text-sm text-center text-gray-400">No patients found</div>
          ) : (
            <div className="divide-y">
              {patients.map((p) => (
                <button
                  key={p.patientId}
                  type="button"
                  onClick={() => { onSelect(p); setSearch(""); }}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="font-medium text-sm text-gray-800">{p.patientName}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{p.uhid} · {p.mobileNumber}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-gray-300 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Inventory Autocomplete ────────────────────────────────────────────────────

function InventoryAutocomplete({
  inventory,
  value,
  onSelect,
}: {
  inventory: InventoryItem[];
  value: string;
  onSelect: (item: InventoryItem) => void;
}) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const filtered = query.trim().length === 0
    ? inventory.slice(0, 8)
    : inventory.filter((i) =>
        i.name.toLowerCase().includes(query.toLowerCase())
      ).slice(0, 10);

  useEffect(() => {
    setQuery(value);
  }, [value]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <Input
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="Search medicine…"
        className="h-8 text-sm"
      />
      {open && filtered.length > 0 && (
        <div className="absolute z-20 top-full left-0 right-0 mt-1 bg-white rounded-lg border shadow-lg max-h-48 overflow-y-auto">
          {filtered.map((item) => (
            <button
              key={item.itemId}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { onSelect(item); setQuery(item.name); setOpen(false); }}
              className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 transition-colors flex items-center justify-between gap-2"
            >
              <span className="truncate text-gray-800">{item.name}</span>
              <span className="text-xs text-gray-400 shrink-0">₹{item.sellingPrice}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Line Item Row ─────────────────────────────────────────────────────────────

function LineItemRow({
  item,
  inventory,
  onChange,
  onRemove,
}: {
  item: LineItem;
  inventory: InventoryItem[];
  onChange: (updated: Partial<LineItem>) => void;
  onRemove: () => void;
}) {
  const rowTotal = item.quantity * item.unitPrice;

  return (
    <tr className="border-b last:border-0 align-top">
      {/* Type badge */}
      <td className="px-3 py-2.5 whitespace-nowrap w-28">
        <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold", TYPE_BADGE[item.type])}>
          {TYPE_LABEL[item.type]}
        </span>
      </td>

      {/* Description */}
      <td className="px-3 py-2 min-w-[160px]">
        {item.type === "MEDICINE" ? (
          <InventoryAutocomplete
            inventory={inventory}
            value={item.description}
            onSelect={(inv) => onChange({
              description: inv.name,
              inventoryItemId: inv.itemId,
              unitPrice: inv.sellingPrice,
            })}
          />
        ) : (
          <Input
            value={item.description}
            onChange={(e) => onChange({ description: e.target.value })}
            placeholder="Description"
            className="h-8 text-sm"
          />
        )}
      </td>

      {/* Qty */}
      <td className="px-3 py-2 w-20">
        <Input
          type="number"
          min="1"
          step="1"
          value={item.quantity}
          onChange={(e) => onChange({ quantity: Math.max(1, parseInt(e.target.value) || 1) })}
          className="h-8 text-sm tabular-nums"
        />
      </td>

      {/* Unit Price */}
      <td className="px-3 py-2 w-28">
        <div className="relative">
          <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 pointer-events-none">₹</span>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={item.unitPrice}
            onChange={(e) => onChange({ unitPrice: Math.max(0, parseFloat(e.target.value) || 0) })}
            className="h-8 text-sm tabular-nums pl-6"
          />
        </div>
      </td>

      {/* Row total */}
      <td className="px-3 py-2.5 w-24 text-right tabular-nums text-sm font-medium text-gray-800 whitespace-nowrap">
        {formatINR(rowTotal)}
      </td>

      {/* Remove */}
      <td className="px-2 py-2.5 w-8">
        <button
          type="button"
          onClick={onRemove}
          className="h-7 w-7 inline-flex items-center justify-center rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
          aria-label="Remove line item"
        >
          <X className="h-4 w-4" />
        </button>
      </td>
    </tr>
  );
}

// ── Inner form (uses useSearchParams) ─────────────────────────────────────────

function NewBillForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlPatientId = searchParams.get("patientId") ?? "";
  const urlPatientName = searchParams.get("patientName") ?? "";
  const urlConsultId = searchParams.get("consultId") ?? "";
  const user = useAuthStore((s) => s.user);

  // Patient state
  const [selectedPatient, setSelectedPatient] = useState<PatientResult | null>(
    urlPatientId
      ? { patientId: urlPatientId, uhid: "", patientName: urlPatientName || urlPatientId, mobileNumber: "" }
      : null
  );

  // Line items
  const [lineItems, setLineItems] = useState<LineItem[]>([]);

  // Discount
  const [discountType, setDiscountType] = useState<DiscountType>(null);
  const [discountValue, setDiscountValue] = useState<number>(0);

  const hospitalId = user?.hospitalId ?? "";
  const branchId = user?.branchId ?? "";

  // ── Fetch hospital consultation fee ──────────────────────────────────────

  const { data: hospitalData } = useQuery({
    queryKey: ["hospital-detail", hospitalId],
    queryFn: () =>
      apiCall<{ data: { consultationFee?: number } }>("core", "GET", `/hospitals/${hospitalId}`)
        .then((r) => r.data),
    staleTime: 300_000,
    enabled: !!hospitalId,
  });

  const consultationFee = hospitalData?.consultationFee ?? 500;

  // ── Fetch inventory ───────────────────────────────────────────────────────

  const { data: inventoryData } = useQuery({
    queryKey: ["billing-inventory", hospitalId],
    queryFn: () =>
      apiCall<{ data: InventoryItem[] }>("billing", "GET", `/hospitals/${hospitalId}/inventory`)
        .then((r) => r.data),
    staleTime: 120_000,
    enabled: !!hospitalId,
  });

  const inventory = inventoryData ?? [];

  // GST
  const [taxRate, setTaxRate] = useState<number>(0); // 0 | 5 | 12 | 18

  // ── Derived totals ────────────────────────────────────────────────────────

  const subtotal = calcSubtotal(lineItems);
  const discountAmt = calcDiscount(subtotal, discountType, discountValue);
  const taxableAmount = Math.max(0, subtotal - discountAmt);
  const taxAmt = Math.round(taxableAmount * taxRate) / 100;
  const cgst = taxAmt / 2;
  const sgst = taxAmt / 2;
  const netTotal = taxableAmount + taxAmt;

  // ── Mutation ──────────────────────────────────────────────────────────────

  const mutation = useMutation({
    mutationFn: () => {
      const patientId = selectedPatient!.patientId;
      const body: Record<string, unknown> = {
        patientId,
        hospitalId,
        branchId: branchId || undefined,
        lineItems: lineItems.map((li) => {
          const row: Record<string, unknown> = {
            type: li.type,
            description: li.description,
            quantity: li.quantity,
            unitPrice: li.unitPrice,
          };
          if (li.inventoryItemId) row.inventoryItemId = li.inventoryItemId;
          return row;
        }),
        taxRate,
        discountType: discountType ?? null,
        discountValue: discountType ? discountValue : 0,
      };
      if (urlConsultId) body.consultId = urlConsultId;
      return apiCall<BillResponse>("billing", "POST", `/patients/${patientId}/bills`, body);
    },
    onSuccess: (res) => {
      toast.success("Bill generated successfully");
      router.push(`/billing/${res.data.billId}?patientId=${selectedPatient!.patientId}`);
    },
    onError: (err: unknown) => {
      toast.error(getApiError(err, "Failed to generate bill"));
    },
  });

  // ── Line item helpers ─────────────────────────────────────────────────────

  function addConsultation() {
    setLineItems((prev) => [
      ...prev,
      {
        id: uid(),
        type: "CONSULTATION",
        description: "OPD Consultation",
        quantity: 1,
        unitPrice: consultationFee,
      },
    ]);
  }

  function addMedicine() {
    setLineItems((prev) => [
      ...prev,
      { id: uid(), type: "MEDICINE", description: "", quantity: 1, unitPrice: 0 },
    ]);
  }

  function addTherapy() {
    setLineItems((prev) => [
      ...prev,
      { id: uid(), type: "THERAPY", description: "", quantity: 1, unitPrice: 0 },
    ]);
  }

  function addPanchakarma() {
    setLineItems((prev) => [
      ...prev,
      { id: uid(), type: "PANCHAKARMA", description: "", quantity: 1, unitPrice: 0 },
    ]);
  }

  function updateItem(id: string, patch: Partial<LineItem>) {
    setLineItems((prev) => prev.map((li) => (li.id === id ? { ...li, ...patch } : li)));
  }

  function removeItem(id: string) {
    setLineItems((prev) => prev.filter((li) => li.id !== id));
  }

  // ── Validation & submit ───────────────────────────────────────────────────

  function handleSubmit() {
    if (!selectedPatient) {
      toast.error("Please select a patient");
      return;
    }
    if (lineItems.length === 0) {
      toast.error("Add at least one line item");
      return;
    }
    const invalid = lineItems.find(
      (li) => !li.description.trim() || li.quantity <= 0 || li.unitPrice < 0
    );
    if (invalid) {
      toast.error("All line items need a description, qty > 0, and unit price ≥ 0");
      return;
    }
    mutation.mutate();
  }

  if (!user) return null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <Separator orientation="vertical" className="h-5" />
        <div className="flex items-center gap-2">
          <Receipt className="h-5 w-5 text-[#2E7D32]" />
          <h1 className="text-xl font-bold text-gray-900">New Bill</h1>
        </div>
      </div>

      {/* Two-column layout */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* ── Left column ─────────────────────────────────────────────────── */}
        <div className="flex-1 min-w-0 space-y-5">

          {/* Patient */}
          <div className="bg-white rounded-xl border shadow-sm p-5 space-y-3">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Patient</h2>
            {selectedPatient ? (
              <div className="flex items-center justify-between rounded-lg bg-green-50 border border-green-200 px-4 py-3">
                <div>
                  <p className="font-semibold text-gray-800">{selectedPatient.patientName}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {selectedPatient.uhid
                      ? `${selectedPatient.uhid} · ${selectedPatient.mobileNumber}`
                      : `ID: ${selectedPatient.patientId}`}
                  </p>
                </div>
                {!urlPatientId && (
                  <button
                    type="button"
                    onClick={() => setSelectedPatient(null)}
                    className="text-xs text-gray-400 hover:text-gray-600 underline underline-offset-2 shrink-0 ml-4"
                  >
                    Change
                  </button>
                )}
              </div>
            ) : (
              <PatientSearchInput hospitalId={hospitalId} onSelect={setSelectedPatient} />
            )}
          </div>

          {/* Line Items */}
          <div className="bg-white rounded-xl border shadow-sm p-5 space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Line Items</h2>
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  onClick={addConsultation}
                  className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 text-blue-700 px-2.5 py-1 text-xs font-medium hover:bg-blue-100 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" /> Consultation
                </button>
                <button
                  type="button"
                  onClick={addMedicine}
                  className="inline-flex items-center gap-1 rounded-md border border-green-200 bg-green-50 text-green-700 px-2.5 py-1 text-xs font-medium hover:bg-green-100 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" /> Medicine
                </button>
                <button
                  type="button"
                  onClick={addTherapy}
                  className="inline-flex items-center gap-1 rounded-md border border-purple-200 bg-purple-50 text-purple-700 px-2.5 py-1 text-xs font-medium hover:bg-purple-100 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" /> Therapy
                </button>
                <button
                  type="button"
                  onClick={addPanchakarma}
                  className="inline-flex items-center gap-1 rounded-md border border-orange-200 bg-orange-50 text-orange-700 px-2.5 py-1 text-xs font-medium hover:bg-orange-100 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" /> Panchakarma
                </button>
              </div>
            </div>

            {lineItems.length === 0 ? (
              <div className="rounded-lg border-2 border-dashed border-gray-200 py-10 text-center">
                <p className="text-sm text-gray-400">No items added yet. Use the buttons above to add line items.</p>
              </div>
            ) : (
              <div className="overflow-x-auto -mx-1">
                <table className="w-full text-sm min-w-[550px]">
                  <thead>
                    <tr className="bg-gray-50 border-y">
                      {["Type", "Description", "Qty", "Unit Price", "Total", ""].map((h) => (
                        <th
                          key={h}
                          className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {lineItems.map((item) => (
                      <LineItemRow
                        key={item.id}
                        item={item}
                        inventory={inventory}
                        onChange={(patch) => updateItem(item.id, patch)}
                        onRemove={() => removeItem(item.id)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* GST */}
          <div className="bg-white rounded-xl border shadow-sm p-5 space-y-4">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">GST / Tax</h2>
            <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 gap-0.5">
              {([0, 5, 12, 18] as const).map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setTaxRate(rate)}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                    taxRate === rate
                      ? "bg-white text-gray-800 shadow-sm"
                      : "text-gray-500 hover:text-gray-700"
                  )}
                >
                  {rate === 0 ? "None" : `GST ${rate}%`}
                </button>
              ))}
            </div>
            {taxRate > 0 && (
              <p className="text-xs text-gray-400">
                CGST {taxRate / 2}% + SGST {taxRate / 2}% will be applied on the taxable amount.
              </p>
            )}
          </div>

          {/* Discount */}
          <div className="bg-white rounded-xl border shadow-sm p-5 space-y-4">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Discount</h2>
            <div className="flex items-center gap-3 flex-wrap">
              {/* Segmented control */}
              <div className="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-0.5 gap-0.5">
                {([null, "PERCENTAGE", "FIXED"] as const).map((opt) => (
                  <button
                    key={String(opt)}
                    type="button"
                    onClick={() => { setDiscountType(opt); if (!opt) setDiscountValue(0); }}
                    className={cn(
                      "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                      discountType === opt
                        ? "bg-white text-gray-800 shadow-sm"
                        : "text-gray-500 hover:text-gray-700"
                    )}
                  >
                    {opt === null ? "None" : opt === "PERCENTAGE" ? "Percentage" : "Fixed Amount"}
                  </button>
                ))}
              </div>

              {discountType && (
                <div className="flex items-center gap-2">
                  <div className="relative w-32">
                    {discountType === "PERCENTAGE" && (
                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 pointer-events-none">%</span>
                    )}
                    {discountType === "FIXED" && (
                      <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 pointer-events-none">₹</span>
                    )}
                    <Input
                      type="number"
                      min="0"
                      step={discountType === "PERCENTAGE" ? "0.1" : "1"}
                      max={discountType === "PERCENTAGE" ? "100" : undefined}
                      value={discountValue || ""}
                      onChange={(e) => setDiscountValue(Math.max(0, parseFloat(e.target.value) || 0))}
                      placeholder="0"
                      className={cn("h-9 text-sm tabular-nums", discountType === "FIXED" ? "pl-6" : "pr-6")}
                    />
                  </div>
                  {discountAmt > 0 && (
                    <span className="text-sm text-green-700 font-medium">
                      − {formatINR(discountAmt)}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Right column: Summary ────────────────────────────────────────── */}
        <div className="w-full lg:w-80 shrink-0 lg:sticky lg:top-6">
          <div className="bg-white rounded-xl border shadow-sm p-5 space-y-4">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Summary</h2>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-gray-600">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-gray-800">{formatINR(subtotal)}</span>
              </div>

              <div className="flex items-center justify-between text-gray-600">
                <span>Discount</span>
                <span className={cn("tabular-nums font-medium", discountAmt > 0 ? "text-green-700" : "text-gray-400")}>
                  {discountAmt > 0 ? `− ${formatINR(discountAmt)}` : "—"}
                </span>
              </div>

              {taxRate > 0 ? (
                <>
                  <div className="flex items-center justify-between text-gray-500 text-xs">
                    <span>Taxable Amount</span>
                    <span className="tabular-nums">{formatINR(taxableAmount)}</span>
                  </div>
                  <div className="flex items-center justify-between text-gray-600">
                    <span>CGST ({taxRate / 2}%)</span>
                    <span className="tabular-nums font-medium">+ {formatINR(cgst)}</span>
                  </div>
                  <div className="flex items-center justify-between text-gray-600">
                    <span>SGST ({taxRate / 2}%)</span>
                    <span className="tabular-nums font-medium">+ {formatINR(sgst)}</span>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-between text-gray-600">
                  <span>Tax</span>
                  <span className="tabular-nums text-gray-400">—</span>
                </div>
              )}

              <Separator />

              <div className="flex items-center justify-between">
                <span className="text-base font-bold text-gray-900">Net Total</span>
                <span className="text-xl font-bold text-[#2E7D32] tabular-nums">{formatINR(netTotal)}</span>
              </div>
            </div>

            <Button
              onClick={handleSubmit}
              disabled={mutation.isPending || lineItems.length === 0 || !selectedPatient}
              className="w-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white mt-2"
            >
              {mutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                  Generating…
                </>
              ) : (
                <>
                  <Receipt className="h-4 w-4 mr-1.5" />
                  Generate Bill
                </>
              )}
            </Button>

            {lineItems.length === 0 && (
              <p className="text-xs text-center text-gray-400">Add at least one item to generate a bill.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Page (wraps form in Suspense for useSearchParams) ─────────────────────────

export default function NewBillPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-[#2E7D32]" />
        </div>
      }
    >
      <NewBillForm />
    </Suspense>
  );
}
