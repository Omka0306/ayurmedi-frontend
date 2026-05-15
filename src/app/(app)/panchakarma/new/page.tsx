"use client";

import { Suspense, useState, useRef, useEffect } from "react";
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
  Leaf,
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

type ProcedureType =
  | "VAMANA"
  | "VIRECHANA"
  | "BASTI"
  | "NASYA"
  | "RAKTAMOKSHANA"
  | "OTHER";

type BillingMode = "PER_SESSION" | "FULL_COURSE";

interface PatientResult {
  patientId: string;
  uhid: string;
  patientName: string;
  mobileNumber: string;
}

interface Doctor {
  doctorId: string;
  name: string;
}

interface Branch {
  branchId: string;
  name: string;
}

interface InventoryItem {
  itemId: string;
  name: string;
  unit: string;
  currentStock: number;
}

interface MaterialRow {
  id: string; // local key
  inventoryItemId?: string;
  itemName: string;
  quantity: number;
  unit: string;
}

interface PreProcedure {
  snehapanaOil: string;
  snehapanaQty: string;
  abhyangaDays: number | "";
  swedanaDays: number | "";
}

// ── Constants ─────────────────────────────────────────────────────────────────

const PROCEDURE_OPTIONS: { value: ProcedureType; label: string; description: string }[] = [
  { value: "VAMANA", label: "Vamana", description: "Therapeutic emesis for Kapha disorders" },
  { value: "VIRECHANA", label: "Virechana", description: "Therapeutic purgation for Pitta disorders" },
  { value: "BASTI", label: "Basti", description: "Medicated enema for Vata disorders" },
  { value: "NASYA", label: "Nasya", description: "Nasal administration of medicated oils" },
  { value: "RAKTAMOKSHANA", label: "Raktamokshana", description: "Blood purification / blood-letting therapy" },
  { value: "OTHER", label: "Other", description: "Other Panchakarma procedure" },
];

function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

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
    queryKey: ["pk-patient-search", hospitalId, debounced],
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

  useEffect(() => { setQuery(value); }, [value]);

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
        placeholder="Search inventory…"
        className="h-9 text-sm"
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
              <span className="text-xs text-gray-400 shrink-0">{item.unit}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Material Row ──────────────────────────────────────────────────────────────

function MaterialRowItem({
  row,
  inventory,
  onChange,
  onRemove,
}: {
  row: MaterialRow;
  inventory: InventoryItem[];
  onChange: (patch: Partial<MaterialRow>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
      {/* Name autocomplete */}
      <div className="flex-1 min-w-[160px]">
        <InventoryAutocomplete
          inventory={inventory}
          value={row.itemName}
          onSelect={(inv) =>
            onChange({
              inventoryItemId: inv.itemId,
              itemName: inv.name,
              unit: inv.unit,
            })
          }
        />
      </div>

      {/* Quantity */}
      <div className="w-24">
        <Input
          type="number"
          min="0"
          step="1"
          placeholder="Qty"
          value={row.quantity || ""}
          onChange={(e) => onChange({ quantity: Math.max(0, parseFloat(e.target.value) || 0) })}
          className="h-9 text-sm tabular-nums"
        />
      </div>

      {/* Unit */}
      <div className="w-24">
        <Input
          placeholder="Unit"
          value={row.unit}
          onChange={(e) => onChange({ unit: e.target.value })}
          className="h-9 text-sm"
        />
      </div>

      {/* Remove */}
      <button
        type="button"
        onClick={onRemove}
        className="h-9 w-9 shrink-0 inline-flex items-center justify-center rounded-md text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
        aria-label="Remove material"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

// ── Inner form (uses useSearchParams) ─────────────────────────────────────────

function NewPanchakarmaForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlPatientId = searchParams.get("patientId") ?? "";
  const user = useAuthStore((s) => s.user);

  const hospitalId = user?.hospitalId ?? "";
  const userBranchId = user?.branchId ?? "";

  // ── Patient ───────────────────────────────────────────────────────────────
  const [selectedPatient, setSelectedPatient] = useState<PatientResult | null>(
    urlPatientId
      ? { patientId: urlPatientId, uhid: "", patientName: urlPatientId, mobileNumber: "" }
      : null
  );

  // ── Section 1: Doctor / Branch ────────────────────────────────────────────
  const [doctorId, setDoctorId] = useState("");
  const [branchId, setBranchId] = useState(userBranchId);

  // ── Section 2: Treatment Details ─────────────────────────────────────────
  const [procedureType, setProcedureType] = useState<ProcedureType | "">("");
  const [totalSessions, setTotalSessions] = useState<number | "">(8);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [billingMode, setBillingMode] = useState<BillingMode | "">("");

  // ── Section 3: Pre-Procedure ──────────────────────────────────────────────
  const [preProcedure, setPreProcedure] = useState<PreProcedure>({
    snehapanaOil: "",
    snehapanaQty: "",
    abhyangaDays: "",
    swedanaDays: "",
  });

  // ── Section 4: Materials ──────────────────────────────────────────────────
  const [materials, setMaterials] = useState<MaterialRow[]>([]);

  // ── Data fetches ──────────────────────────────────────────────────────────

  const { data: doctorsData } = useQuery({
    queryKey: ["hospital-doctors", hospitalId],
    queryFn: () =>
      apiCall<{ data: Doctor[] }>("core", "GET", `/hospitals/${hospitalId}/doctors`)
        .then((r) => r.data),
    staleTime: 300_000,
    enabled: !!hospitalId,
  });
  const doctors = doctorsData ?? [];

  const { data: branchesData } = useQuery({
    queryKey: ["hospital-branches", hospitalId],
    queryFn: () =>
      apiCall<{ data: Branch[] }>("core", "GET", `/hospitals/${hospitalId}/branches`)
        .then((r) => r.data),
    staleTime: 300_000,
    enabled: !!hospitalId && !userBranchId,
  });
  const branches = branchesData ?? [];

  const { data: inventoryData } = useQuery({
    queryKey: ["pk-inventory", hospitalId],
    queryFn: () =>
      apiCall<{ data: InventoryItem[] }>("billing", "GET", `/hospitals/${hospitalId}/inventory`)
        .then((r) => r.data),
    staleTime: 120_000,
    enabled: !!hospitalId,
  });
  const inventory = inventoryData ?? [];

  // ── Mutation ──────────────────────────────────────────────────────────────

  const mutation = useMutation({
    mutationFn: () => {
      const patientId = selectedPatient!.patientId;
      const body: Record<string, unknown> = {
        patientId,
        doctorId,
        hospitalId,
        branchId: branchId || undefined,
        procedureType,
        totalSessions: Number(totalSessions),
        startDate,
        billingMode,
      };
      if (endDate) body.endDate = endDate;

      // Pre-procedure — only include if any field is filled
      const pp: Record<string, unknown> = {};
      if (preProcedure.snehapanaOil.trim()) pp.snehapanaOil = preProcedure.snehapanaOil.trim();
      if (preProcedure.snehapanaQty.trim()) pp.snehapanaQty = preProcedure.snehapanaQty.trim();
      if (preProcedure.abhyangaDays !== "") pp.abhyangaDays = Number(preProcedure.abhyangaDays);
      if (preProcedure.swedanaDays !== "") pp.swedanaDays = Number(preProcedure.swedanaDays);
      if (Object.keys(pp).length > 0) body.preProcedure = pp;

      // Materials
      const validMaterials = materials.filter((m) => m.itemName.trim() && m.quantity > 0);
      if (validMaterials.length > 0) {
        body.materialsRequired = validMaterials.map((m) => ({
          ...(m.inventoryItemId ? { inventoryItemId: m.inventoryItemId } : {}),
          itemName: m.itemName,
          quantity: m.quantity,
          unit: m.unit || "UNIT",
        }));
      }

      return apiCall<{ data: { pkId: string; procedureType: string; totalSessions: number; status: string } }>(
        "therapy",
        "POST",
        `/patients/${patientId}/panchakarma`,
        body
      );
    },
    onSuccess: (res) => {
      toast.success("Panchakarma treatment planned successfully");
      router.push(`/panchakarma/${res.data.pkId}`);
    },
    onError: (err: unknown) => {
      toast.error(getApiError(err, "Failed to plan treatment"));
    },
  });

  // ── Material helpers ──────────────────────────────────────────────────────

  function addMaterial() {
    setMaterials((prev) => [
      ...prev,
      { id: uid(), inventoryItemId: undefined, itemName: "", quantity: 0, unit: "" },
    ]);
  }

  function updateMaterial(id: string, patch: Partial<MaterialRow>) {
    setMaterials((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }

  function removeMaterial(id: string) {
    setMaterials((prev) => prev.filter((m) => m.id !== id));
  }

  // ── Validation & submit ───────────────────────────────────────────────────

  function handleSubmit() {
    if (!selectedPatient) {
      toast.error("Please select a patient");
      return;
    }
    if (!doctorId) {
      toast.error("Please select a doctor");
      return;
    }
    if (!procedureType) {
      toast.error("Please select a procedure type");
      return;
    }
    if (!totalSessions || Number(totalSessions) < 1) {
      toast.error("Total sessions must be at least 1");
      return;
    }
    if (!startDate) {
      toast.error("Start date is required");
      return;
    }
    if (!billingMode) {
      toast.error("Please select a billing mode");
      return;
    }
    mutation.mutate();
  }

  if (!user) return null;

  // ── Pre-procedure helper ──────────────────────────────────────────────────

  function updatePP(patch: Partial<PreProcedure>) {
    setPreProcedure((prev) => ({ ...prev, ...patch }));
  }

  return (
    <div className="max-w-3xl space-y-6">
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
          <Leaf className="h-5 w-5 text-[#2E7D32]" />
          <h1 className="text-xl font-bold text-gray-900">Plan Panchakarma Treatment</h1>
        </div>
      </div>

      {/* ── Section 1: Patient & Doctor ──────────────────────────────────── */}
      <div className="bg-white rounded-xl border shadow-sm p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
          Patient &amp; Doctor
        </h2>

        {/* Patient */}
        <div className="space-y-1.5">
          <Label className="text-xs text-gray-600">Patient *</Label>
          {selectedPatient ? (
            <div className="flex items-center justify-between rounded-lg bg-green-50 border border-green-200 px-4 py-3">
              <div>
                <p className="font-semibold text-gray-800 text-sm">{selectedPatient.patientName}</p>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Doctor */}
          <div className="space-y-1.5">
            <Label htmlFor="pk-doctor" className="text-xs text-gray-600">Doctor *</Label>
            <Select value={doctorId} onValueChange={(v) => { if (v !== null) setDoctorId(v); }}>
              <SelectTrigger id="pk-doctor" className="w-full">
                <SelectValue placeholder="Select doctor" />
              </SelectTrigger>
              <SelectContent>
                {doctors.length === 0 ? (
                  <div className="px-3 py-2 text-sm text-gray-400">No doctors found</div>
                ) : (
                  doctors.map((d) => (
                    <SelectItem key={d.doctorId} value={d.doctorId}>
                      {d.name}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Branch (only if user has no branchId) */}
          {!userBranchId && (
            <div className="space-y-1.5">
              <Label htmlFor="pk-branch" className="text-xs text-gray-600">Branch</Label>
              <Select value={branchId} onValueChange={(v) => { if (v !== null) setBranchId(v); }}>
                <SelectTrigger id="pk-branch" className="w-full">
                  <SelectValue placeholder="Select branch" />
                </SelectTrigger>
                <SelectContent>
                  {branches.length === 0 ? (
                    <div className="px-3 py-2 text-sm text-gray-400">No branches found</div>
                  ) : (
                    branches.map((b) => (
                      <SelectItem key={b.branchId} value={b.branchId}>
                        {b.name}
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
            </div>
          )}
        </div>
      </div>

      {/* ── Section 2: Treatment Details ─────────────────────────────────── */}
      <div className="bg-white rounded-xl border shadow-sm p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
          Treatment Details
        </h2>

        {/* Procedure Type */}
        <div className="space-y-1.5">
          <Label htmlFor="pk-proc" className="text-xs text-gray-600">Procedure Type *</Label>
          <Select
            value={procedureType}
            onValueChange={(v) => setProcedureType(v as ProcedureType)}
          >
            <SelectTrigger id="pk-proc" className="w-full sm:max-w-xs">
              <SelectValue placeholder="Select procedure" />
            </SelectTrigger>
            <SelectContent>
              {PROCEDURE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  <div>
                    <p className="font-medium">{opt.label}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{opt.description}</p>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Total Sessions */}
          <div className="space-y-1.5">
            <Label htmlFor="pk-sessions" className="text-xs text-gray-600">Total Sessions *</Label>
            <Input
              id="pk-sessions"
              type="number"
              min="1"
              step="1"
              value={totalSessions}
              onChange={(e) => setTotalSessions(e.target.value === "" ? "" : Math.max(1, parseInt(e.target.value) || 1))}
              className="tabular-nums"
            />
          </div>

          {/* Start Date */}
          <div className="space-y-1.5">
            <Label htmlFor="pk-start" className="text-xs text-gray-600">Start Date *</Label>
            <Input
              id="pk-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          {/* End Date */}
          <div className="space-y-1.5">
            <Label htmlFor="pk-end" className="text-xs text-gray-600">End Date (optional)</Label>
            <Input
              id="pk-end"
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>

        {/* Billing Mode */}
        <div className="space-y-1.5">
          <Label className="text-xs text-gray-600">Billing Mode *</Label>
          <div className="flex items-center gap-2">
            {(["PER_SESSION", "FULL_COURSE"] as BillingMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setBillingMode(mode)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm font-medium border transition-colors",
                  billingMode === mode
                    ? "bg-[#2E7D32] border-[#2E7D32] text-white shadow-sm"
                    : "bg-white border-gray-200 text-gray-600 hover:border-[#2E7D32] hover:text-[#2E7D32]"
                )}
              >
                {mode === "PER_SESSION" ? "Per Session" : "Full Course"}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Section 3: Pre-Procedure ──────────────────────────────────────── */}
      <div className="bg-white rounded-xl border shadow-sm p-5 space-y-4">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
          Pre-Procedure
        </h2>
        <p className="text-xs text-gray-400 -mt-2">
          Optional. Fill in Snehapana and pre-treatment details.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="pp-oil" className="text-xs text-gray-600">Snehapana Oil</Label>
            <Input
              id="pp-oil"
              placeholder="e.g. Mahanarayan Taila"
              value={preProcedure.snehapanaOil}
              onChange={(e) => updatePP({ snehapanaOil: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pp-qty" className="text-xs text-gray-600">Snehapana Quantity</Label>
            <Input
              id="pp-qty"
              placeholder="e.g. 60ml increasing"
              value={preProcedure.snehapanaQty}
              onChange={(e) => updatePP({ snehapanaQty: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pp-abhyanga" className="text-xs text-gray-600">Abhyanga Days</Label>
            <Input
              id="pp-abhyanga"
              type="number"
              min="0"
              placeholder="e.g. 3"
              value={preProcedure.abhyangaDays}
              onChange={(e) =>
                updatePP({
                  abhyangaDays: e.target.value === "" ? "" : Math.max(0, parseInt(e.target.value) || 0),
                })
              }
              className="tabular-nums"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pp-swedana" className="text-xs text-gray-600">Swedana Days</Label>
            <Input
              id="pp-swedana"
              type="number"
              min="0"
              placeholder="e.g. 3"
              value={preProcedure.swedanaDays}
              onChange={(e) =>
                updatePP({
                  swedanaDays: e.target.value === "" ? "" : Math.max(0, parseInt(e.target.value) || 0),
                })
              }
              className="tabular-nums"
            />
          </div>
        </div>
      </div>

      {/* ── Section 4: Materials Required ────────────────────────────────── */}
      <div className="bg-white rounded-xl border shadow-sm p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
              Materials Required
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">Optional. Add herbs, oils, or supplies needed.</p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addMaterial}
            className="gap-1.5 border-[#2E7D32] text-[#2E7D32] hover:bg-[#E8F5E9] shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Material
          </Button>
        </div>

        {materials.length === 0 ? (
          <div className="rounded-lg border-2 border-dashed border-gray-200 py-8 text-center">
            <p className="text-sm text-gray-400">No materials added yet.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {/* Column headers */}
            <div className="hidden sm:flex items-center gap-2 px-0.5">
              <span className="flex-1 text-xs font-medium text-gray-400 uppercase tracking-wider min-w-[160px]">Item</span>
              <span className="w-24 text-xs font-medium text-gray-400 uppercase tracking-wider">Quantity</span>
              <span className="w-24 text-xs font-medium text-gray-400 uppercase tracking-wider">Unit</span>
              <span className="w-9" />
            </div>
            {materials.map((m) => (
              <MaterialRowItem
                key={m.id}
                row={m}
                inventory={inventory}
                onChange={(patch) => updateMaterial(m.id, patch)}
                onRemove={() => removeMaterial(m.id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── Action Buttons ────────────────────────────────────────────────── */}
      <div className="flex items-center justify-end gap-3 pb-8">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={mutation.isPending}
        >
          Cancel
        </Button>
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={mutation.isPending}
          className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white min-w-[140px]"
        >
          {mutation.isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
              Planning…
            </>
          ) : (
            <>
              <Leaf className="h-4 w-4 mr-1.5" />
              Plan Treatment
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

// ── Page (wraps form in Suspense for useSearchParams) ─────────────────────────

export default function NewPanchakarmaPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-6 w-6 animate-spin text-[#2E7D32]" />
        </div>
      }
    >
      <NewPanchakarmaForm />
    </Suspense>
  );
}
