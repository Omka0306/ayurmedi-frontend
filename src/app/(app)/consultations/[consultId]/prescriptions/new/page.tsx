"use client";

import { use, useState, useRef, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Loader2,
  Plus,
  X,
  Search,
  ChevronDown,
} from "lucide-react";
import { toast } from "sonner";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { cn, getApiError } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

// ── Constants ──────────────────────────────────────────────────────────────────

const DOSAGE_FORMS = ["CHURNA", "TABLET", "KADHA", "OIL", "GHEE", "CAPSULE", "SYRUP"] as const;
type DosageForm = (typeof DOSAGE_FORMS)[number];

const FREQUENCIES = ["ONCE_DAILY", "TWICE_DAILY", "THRICE_DAILY", "AS_NEEDED"] as const;
type Frequency = (typeof FREQUENCIES)[number];

const TIMINGS = ["BEFORE_MEALS", "AFTER_MEALS", "WITH_MEALS", "BEDTIME", "EMPTY_STOMACH"] as const;
type Timing = (typeof TIMINGS)[number];

const TREATMENT_TYPES = [
  "ABHYANGA",
  "SWEDANA",
  "BASTI",
  "NASYA",
  "JALAUKAVACHARAN",
  "LEPA",
  "PARISHEK",
  "KATI_BASTI",
  "SHIRO_BASTI",
] as const;
type TreatmentType = (typeof TREATMENT_TYPES)[number];

const FREQ_LABELS: Record<Frequency, string> = {
  ONCE_DAILY: "Once Daily",
  TWICE_DAILY: "Twice Daily",
  THRICE_DAILY: "Thrice Daily",
  AS_NEEDED: "As Needed",
};

const TIMING_LABELS: Record<Timing, string> = {
  BEFORE_MEALS: "Before Meals",
  AFTER_MEALS: "After Meals",
  WITH_MEALS: "With Meals",
  BEDTIME: "Bedtime",
  EMPTY_STOMACH: "Empty Stomach",
};

const TREATMENT_LABELS: Record<TreatmentType, string> = {
  ABHYANGA: "Abhyanga",
  SWEDANA: "Swedana",
  BASTI: "Basti",
  NASYA: "Nasya",
  JALAUKAVACHARAN: "Jalaukavacharan",
  LEPA: "Lepa",
  PARISHEK: "Parishek",
  KATI_BASTI: "Kati Basti",
  SHIRO_BASTI: "Shiro Basti",
};

const DOSAGE_FORM_LABELS: Record<DosageForm, string> = {
  CHURNA: "Churna",
  TABLET: "Tablet",
  KADHA: "Kadha",
  OIL: "Oil",
  GHEE: "Ghee",
  CAPSULE: "Capsule",
  SYRUP: "Syrup",
};

const PATHYA_SUGGESTIONS = [
  "Warm water",
  "Ghee",
  "Green vegetables",
  "Light food",
  "Moong dal",
];

const APATHYA_SUGGESTIONS = [
  "Cold drinks",
  "Curd at night",
  "Spicy food",
  "Heavy meals",
];

// ── Helpers ────────────────────────────────────────────────────────────────────

function categoryToDosageForm(category: string): DosageForm {
  const c = category?.toUpperCase();
  if (c === "CHURNA") return "CHURNA";
  if (c === "TABLET") return "TABLET";
  if (c === "KADHA") return "KADHA";
  if (c === "OIL") return "OIL";
  if (c === "GHEE") return "GHEE";
  if (c === "CAPSULE") return "CAPSULE";
  if (c === "SYRUP") return "SYRUP";
  return "TABLET";
}

// ── Types ──────────────────────────────────────────────────────────────────────

interface InventoryItem {
  itemId: string;
  name: string;
  category: string;
  currentStock: number;
  sellingPrice: number;
  status: string;
}

interface MedicineRow {
  id: string;
  inventoryItemId: string;
  medicineName: string;
  dosageForm: DosageForm;
  dosageQty: string;
  frequency: Frequency;
  timing: Timing;
  durationDays: string;
  specialInstructions: string;
}

interface TreatmentRow {
  id: string;
  treatmentType: TreatmentType;
  notes: string;
}

interface LifestyleState {
  exercise: string;
  yoga: string;
  rest: string;
  prohibitedActivities: string;
}

// ── Medicine row autocomplete ─────────────────────────────────────────────────

function MedicineRowInput({
  row,
  inventory,
  onChange,
  onRemove,
  showRemove,
}: {
  row: MedicineRow;
  inventory: InventoryItem[];
  onChange: (updated: MedicineRow) => void;
  onRemove: () => void;
  showRemove: boolean;
}) {
  const [query, setQuery] = useState(row.medicineName);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const suggestions =
    query.trim().length >= 1
      ? inventory
          .filter((i) => i.name.toLowerCase().includes(query.toLowerCase()))
          .slice(0, 10)
      : [];

  // Close dropdown on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function selectInventoryItem(item: InventoryItem) {
    const dosageForm = categoryToDosageForm(item.category);
    onChange({
      ...row,
      inventoryItemId: item.itemId,
      medicineName: item.name,
      dosageForm,
    });
    setQuery(item.name);
    setOpen(false);
  }

  function handleNameChange(val: string) {
    setQuery(val);
    onChange({ ...row, medicineName: val, inventoryItemId: "" });
    setOpen(true);
  }

  return (
    <div className="grid grid-cols-[1fr_auto_60px_auto_auto_60px_1fr_auto] gap-2 items-start py-2 px-3 bg-white rounded-lg border border-gray-100 hover:border-gray-200 transition-colors">
      {/* Medicine Name + Autocomplete */}
      <div className="relative" ref={containerRef}>
        <div className="relative">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => handleNameChange(e.target.value)}
            onFocus={() => query.trim().length >= 1 && setOpen(true)}
            placeholder="Medicine name…"
            className="pl-8 h-8 text-sm"
          />
        </div>
        {open && suggestions.length > 0 && (
          <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white rounded-lg border shadow-lg max-h-48 overflow-y-auto">
            {suggestions.map((item) => (
              <button
                key={item.itemId}
                type="button"
                onMouseDown={() => selectInventoryItem(item)}
                className="w-full text-left px-3 py-2 text-sm hover:bg-green-50 flex items-center justify-between gap-2 transition-colors"
              >
                <span className="font-medium text-gray-800 truncate">{item.name}</span>
                <span className="text-xs text-gray-400 shrink-0">{item.category}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Dosage Form */}
      <div>
        <NativeSelect
          value={row.dosageForm}
          onChange={(v) => onChange({ ...row, dosageForm: v as DosageForm })}
          options={DOSAGE_FORMS.map((f) => ({ value: f, label: DOSAGE_FORM_LABELS[f] }))}
          className="h-8 text-sm min-w-[90px]"
        />
      </div>

      {/* Qty */}
      <Input
        type="number"
        min="0.1"
        step="0.1"
        value={row.dosageQty}
        onChange={(e) => onChange({ ...row, dosageQty: e.target.value })}
        placeholder="Qty"
        className="h-8 text-sm text-center"
      />

      {/* Frequency */}
      <div>
        <NativeSelect
          value={row.frequency}
          onChange={(v) => onChange({ ...row, frequency: v as Frequency })}
          options={FREQUENCIES.map((f) => ({ value: f, label: FREQ_LABELS[f] }))}
          className="h-8 text-sm min-w-[100px]"
        />
      </div>

      {/* Timing */}
      <div>
        <NativeSelect
          value={row.timing}
          onChange={(v) => onChange({ ...row, timing: v as Timing })}
          options={TIMINGS.map((t) => ({ value: t, label: TIMING_LABELS[t] }))}
          className="h-8 text-sm min-w-[110px]"
        />
      </div>

      {/* Duration */}
      <Input
        type="number"
        min="1"
        value={row.durationDays}
        onChange={(e) => onChange({ ...row, durationDays: e.target.value })}
        placeholder="Days"
        className="h-8 text-sm text-center"
      />

      {/* Special Instructions */}
      <Input
        value={row.specialInstructions}
        onChange={(e) => onChange({ ...row, specialInstructions: e.target.value })}
        placeholder="Special instructions (optional)"
        className="h-8 text-sm"
      />

      {/* Remove */}
      <button
        type="button"
        onClick={onRemove}
        disabled={!showRemove}
        className="self-center p-1 rounded-md text-gray-300 hover:text-red-500 hover:bg-red-50 disabled:opacity-0 disabled:pointer-events-none transition-colors"
        aria-label="Remove medicine"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

// ── Native Select wrapper ─────────────────────────────────────────────────────

function NativeSelect({
  value,
  onChange,
  options,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  className?: string;
}) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          "appearance-none w-full rounded-lg border border-input bg-white px-2.5 pr-7 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors cursor-pointer",
          className
        )}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
    </div>
  );
}

// ── Tag Input ─────────────────────────────────────────────────────────────────

function TagInput({
  tags,
  onChange,
  placeholder,
  suggestions,
}: {
  tags: string[];
  onChange: (tags: string[]) => void;
  placeholder: string;
  suggestions: string[];
}) {
  const [input, setInput] = useState("");

  function addTag(value: string) {
    const trimmed = value.trim();
    if (trimmed && !tags.includes(trimmed)) {
      onChange([...tags, trimmed]);
    }
    setInput("");
  }

  function removeTag(index: number) {
    onChange(tags.filter((_, i) => i !== index));
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      addTag(input);
    } else if (e.key === "Backspace" && input === "" && tags.length > 0) {
      removeTag(tags.length - 1);
    }
  }

  const remainingSuggestions = suggestions.filter((s) => !tags.includes(s));

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5 min-h-[2.25rem] rounded-lg border border-input bg-white px-2.5 py-1.5 focus-within:ring-2 focus-within:ring-green-500/40 focus-within:border-green-600 transition-colors">
        {tags.map((tag, i) => (
          <span
            key={i}
            className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800"
          >
            {tag}
            <button
              type="button"
              onClick={() => removeTag(i)}
              className="text-green-600 hover:text-green-900 transition-colors"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={tags.length === 0 ? placeholder : ""}
          className="flex-1 min-w-[120px] bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
      {remainingSuggestions.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {remainingSuggestions.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => addTag(s)}
              className="inline-flex items-center rounded-full border border-dashed border-gray-300 px-2.5 py-0.5 text-xs text-gray-500 hover:border-green-400 hover:text-green-700 hover:bg-green-50 transition-colors"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Section Card ──────────────────────────────────────────────────────────────

function SectionCard({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3.5 border-b bg-gray-50">
        <h2 className="text-sm font-semibold text-gray-800">{title}</h2>
        {action}
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

// ── Row factories ─────────────────────────────────────────────────────────────

function newMedicineRow(): MedicineRow {
  return {
    id: crypto.randomUUID(),
    inventoryItemId: "",
    medicineName: "",
    dosageForm: "TABLET",
    dosageQty: "",
    frequency: "TWICE_DAILY",
    timing: "AFTER_MEALS",
    durationDays: "",
    specialInstructions: "",
  };
}

function newTreatmentRow(): TreatmentRow {
  return {
    id: crypto.randomUUID(),
    treatmentType: "ABHYANGA",
    notes: "",
  };
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function NewPrescriptionPage({
  params,
}: {
  params: Promise<{ consultId: string }>;
}) {
  const { consultId } = use(params);
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = useAuthStore((s) => s.user);

  const patientId = searchParams.get("patientId") ?? "";

  // ── Section 1: Medicines ──────────────────────────────────────────────────
  const [medicines, setMedicines] = useState<MedicineRow[]>([newMedicineRow()]);

  // ── Section 2: Treatments ─────────────────────────────────────────────────
  const [treatments, setTreatments] = useState<TreatmentRow[]>([]);

  // ── Section 3: Diet ───────────────────────────────────────────────────────
  const [pathya, setPathya] = useState<string[]>([]);
  const [apathya, setApathya] = useState<string[]>([]);

  // ── Section 4: Lifestyle ──────────────────────────────────────────────────
  const [lifestyle, setLifestyle] = useState<LifestyleState>({
    exercise: "",
    yoga: "",
    rest: "",
    prohibitedActivities: "",
  });

  // ── Section 5: Follow-up ─────────────────────────────────────────────────
  const [precautions, setPrecautions] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [treatmentDurationDays, setTreatmentDurationDays] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  // ── Inventory query ───────────────────────────────────────────────────────
  const { data: inventoryData } = useQuery({
    queryKey: ["inventory", user?.hospitalId],
    queryFn: () =>
      apiCall<{ data: InventoryItem[] }>(
        "billing",
        "GET",
        `/hospitals/${user!.hospitalId}/inventory`
      ).then((r) => r.data),
    enabled: !!user?.hospitalId,
    staleTime: 5 * 60_000,
  });

  const inventory = inventoryData ?? [];

  if (!user) return null;

  // ── Medicine helpers ──────────────────────────────────────────────────────

  function updateMedicine(id: string, updated: MedicineRow) {
    setMedicines((prev) => prev.map((m) => (m.id === id ? updated : m)));
  }

  function removeMedicine(id: string) {
    setMedicines((prev) => prev.filter((m) => m.id !== id));
  }

  function addMedicine() {
    setMedicines((prev) => [...prev, newMedicineRow()]);
  }

  // ── Treatment helpers ─────────────────────────────────────────────────────

  function updateTreatment(id: string, patch: Partial<TreatmentRow>) {
    setTreatments((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
  }

  function removeTreatment(id: string) {
    setTreatments((prev) => prev.filter((t) => t.id !== id));
  }

  function addTreatment() {
    setTreatments((prev) => [...prev, newTreatmentRow()]);
  }

  // ── Submit ────────────────────────────────────────────────────────────────

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Validate medicines
    const validMedicines = medicines.filter((m) => m.medicineName.trim().length > 0);
    if (validMedicines.length === 0) {
      toast.error("Add at least one medicine");
      return;
    }

    for (const m of validMedicines) {
      if (!m.dosageQty || Number(m.dosageQty) <= 0) {
        toast.error(`Enter dosage quantity for "${m.medicineName}"`);
        return;
      }
      if (!m.durationDays || Number(m.durationDays) <= 0) {
        toast.error(`Enter duration for "${m.medicineName}"`);
        return;
      }
    }

    if (!user) return;
    setIsSubmitting(true);

    try {
      const body: Record<string, unknown> = {
        patientId,
        doctorId: user.userId,
        hospitalId: user.hospitalId,
        medicines: validMedicines.map((m) => ({
          ...(m.inventoryItemId ? { inventoryItemId: m.inventoryItemId } : {}),
          medicineName: m.medicineName.trim(),
          dosageForm: m.dosageForm,
          dosageQty: Number(m.dosageQty),
          frequency: m.frequency,
          timing: m.timing,
          durationDays: Number(m.durationDays),
          ...(m.specialInstructions.trim()
            ? { specialInstructions: m.specialInstructions.trim() }
            : {}),
        })),
      };

      if (treatments.length > 0) {
        body.treatments = treatments.map((t) => ({
          treatmentType: t.treatmentType,
          ...(t.notes.trim() ? { notes: t.notes.trim() } : {}),
        }));
      }

      if (pathya.length > 0 || apathya.length > 0) {
        body.dietInstructions = { pathya, apathya };
      }

      const hasLifestyle =
        lifestyle.exercise.trim() ||
        lifestyle.yoga.trim() ||
        lifestyle.rest.trim() ||
        lifestyle.prohibitedActivities.trim();
      if (hasLifestyle) {
        body.lifestyleInstructions = {
          ...(lifestyle.exercise.trim() ? { exercise: lifestyle.exercise.trim() } : {}),
          ...(lifestyle.yoga.trim() ? { yoga: lifestyle.yoga.trim() } : {}),
          ...(lifestyle.rest.trim() ? { rest: lifestyle.rest.trim() } : {}),
          ...(lifestyle.prohibitedActivities.trim()
            ? { prohibitedActivities: lifestyle.prohibitedActivities.trim() }
            : {}),
        };
      }

      if (precautions.trim()) body.precautions = precautions.trim();
      if (followUpDate) body.followUpDate = followUpDate;
      if (treatmentDurationDays && Number(treatmentDurationDays) > 0) {
        body.treatmentDurationDays = Number(treatmentDurationDays);
      }

      const result = await apiCall<{
        data: { rxId: string; consultId: string };
      }>("clinical", "POST", `/patients/${patientId}/consultations/${consultId}/prescriptions`, body);

      const rxId = result.data.rxId;
      toast.success("Prescription saved");

      // Fetch PDF URL and open in new tab
      try {
        const pdfResult = await apiCall<{ data: { url: string } }>(
          "clinical",
          "GET",
          `/prescriptions/${rxId}/pdf`
        );
        if (pdfResult.data?.url) {
          window.open(pdfResult.data.url, "_blank", "noopener,noreferrer");
        }
      } catch {
        // PDF fetch failure is non-fatal
      }

      setTimeout(() => {
        router.push(`/patients/${patientId}`);
      }, 1500);
    } catch (err: unknown) {
      toast.error(getApiError(err, "Failed to save prescription"));
      setIsSubmitting(false);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl pb-10">
      {/* Back + Title */}
      <div className="space-y-1">
        <button
          type="button"
          onClick={() => router.back()}
          className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-800 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>
        <h1 className="text-2xl font-bold text-gray-900">New Prescription</h1>
        <p className="text-sm text-gray-500">
          Consultation{" "}
          <span className="font-mono text-xs text-gray-400">{consultId}</span>
        </p>
      </div>

      {/* ── Section 1: Medicines ── */}
      <SectionCard
        title="Medicines"
        action={
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={addMedicine}
            className="gap-1 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Medicine
          </Button>
        }
      >
        <div className="space-y-1.5">
          {/* Column headers */}
          <div className="grid grid-cols-[1fr_auto_60px_auto_auto_60px_1fr_auto] gap-2 px-3 pb-1">
            {[
              "Medicine Name",
              "Form",
              "Qty",
              "Frequency",
              "Timing",
              "Days",
              "Instructions",
              "",
            ].map((h, i) => (
              <span key={i} className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                {h}
              </span>
            ))}
          </div>

          {/* Rows */}
          {medicines.map((row) => (
            <MedicineRowInput
              key={row.id}
              row={row}
              inventory={inventory}
              onChange={(updated) => updateMedicine(row.id, updated)}
              onRemove={() => removeMedicine(row.id)}
              showRemove={medicines.length > 1}
            />
          ))}

          {medicines.length === 0 && (
            <p className="text-sm text-gray-400 text-center py-4">
              No medicines added. Click &ldquo;Add Medicine&rdquo; to begin.
            </p>
          )}
        </div>
      </SectionCard>

      {/* ── Section 2: Treatments ── */}
      <SectionCard
        title="Treatments"
        action={
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={addTreatment}
            className="gap-1 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Treatment
          </Button>
        }
      >
        {treatments.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">
            No treatments added. Click &ldquo;Add Treatment&rdquo; to include Panchakarma or other therapies.
          </p>
        ) : (
          <div className="space-y-2">
            <div className="grid grid-cols-[180px_1fr_auto] gap-2 px-3 pb-1">
              {["Treatment Type", "Notes", ""].map((h, i) => (
                <span key={i} className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                  {h}
                </span>
              ))}
            </div>
            {treatments.map((t) => (
              <div
                key={t.id}
                className="grid grid-cols-[180px_1fr_auto] gap-2 items-start px-3 py-2 bg-white rounded-lg border border-gray-100 hover:border-gray-200 transition-colors"
              >
                <NativeSelect
                  value={t.treatmentType}
                  onChange={(v) =>
                    updateTreatment(t.id, { treatmentType: v as TreatmentType })
                  }
                  options={TREATMENT_TYPES.map((tt) => ({
                    value: tt,
                    label: TREATMENT_LABELS[tt],
                  }))}
                  className="h-8 text-sm"
                />
                <Input
                  value={t.notes}
                  onChange={(e) => updateTreatment(t.id, { notes: e.target.value })}
                  placeholder="Notes (optional)"
                  className="h-8 text-sm"
                />
                <button
                  type="button"
                  onClick={() => removeTreatment(t.id)}
                  className="self-center p-1 rounded-md text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                  aria-label="Remove treatment"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {/* ── Section 3: Diet ── */}
      <SectionCard title="Diet Instructions">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-green-700 uppercase tracking-wide">
              Pathya (Recommended)
            </Label>
            <TagInput
              tags={pathya}
              onChange={setPathya}
              placeholder="Type and press Enter to add…"
              suggestions={PATHYA_SUGGESTIONS}
            />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-red-600 uppercase tracking-wide">
              Apathya (Avoid)
            </Label>
            <TagInput
              tags={apathya}
              onChange={setApathya}
              placeholder="Type and press Enter to add…"
              suggestions={APATHYA_SUGGESTIONS}
            />
          </div>
        </div>
      </SectionCard>

      {/* ── Section 4: Lifestyle ── */}
      <SectionCard title="Lifestyle Instructions">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {(
            [
              { key: "exercise", label: "Exercise" },
              { key: "yoga", label: "Yoga" },
              { key: "rest", label: "Rest" },
              { key: "prohibitedActivities", label: "Prohibited Activities" },
            ] as const
          ).map(({ key, label }) => (
            <div key={key} className="space-y-1.5">
              <Label className="text-xs font-medium text-gray-500">{label}</Label>
              <textarea
                rows={3}
                value={lifestyle[key]}
                onChange={(e) => setLifestyle((prev) => ({ ...prev, [key]: e.target.value }))}
                placeholder={`${label} instructions…`}
                className="w-full rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors resize-none"
              />
            </div>
          ))}
        </div>
      </SectionCard>

      {/* ── Section 5: Follow-up ── */}
      <SectionCard title="Follow-up & Precautions">
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-gray-500">Precautions</Label>
            <textarea
              rows={3}
              value={precautions}
              onChange={(e) => setPrecautions(e.target.value)}
              placeholder="List any special precautions for this prescription…"
              className="w-full rounded-lg border border-input bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors resize-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="followUpDate" className="text-xs font-medium text-gray-500">
                Follow-up Date
              </Label>
              <Input
                id="followUpDate"
                type="date"
                value={followUpDate}
                onChange={(e) => setFollowUpDate(e.target.value)}
                className="h-9"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="treatmentDuration" className="text-xs font-medium text-gray-500">
                Treatment Duration (days)
              </Label>
              <Input
                id="treatmentDuration"
                type="number"
                min="1"
                value={treatmentDurationDays}
                onChange={(e) => setTreatmentDurationDays(e.target.value)}
                placeholder="e.g. 30"
                className="h-9"
              />
            </div>
          </div>
        </div>
      </SectionCard>

      {/* ── Bottom Actions ── */}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.back()}
          disabled={isSubmitting}
          className="gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="gap-1.5 text-white"
          style={{ backgroundColor: "#2E7D32" }}
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving…
            </>
          ) : (
            "Save Prescription"
          )}
        </Button>
      </div>
    </form>
  );
}
