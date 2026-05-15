"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  GitBranch,
  Stethoscope,
  Users,
  Loader2,
  Plus,
  Pencil,
  Trash2,
} from "lucide-react";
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
import { useRoleGuard } from "@/hooks/useRoleGuard";
import { KeyRound, UserCircle } from "lucide-react";

// ── Types ─────────────────────────────────────────────────────────────────────

interface HospitalProfile {
  hospitalId: string;
  name?: string;
  hospitalName?: string;
  adminEmail?: string;
  phone?: string;
  contactPhone?: string;
  contactEmail?: string;
  hospitalType?: string;
  gstin?: string;
  consultationFee?: number;
  address?: {
    line1?: string;
    line2?: string;
    city?: string;
    state?: string;
    zip?: string;
  };
  settings?: {
    workingDays?: string[];
    workingHours?: { start?: string; end?: string };
    tokenPrefix?: string;
  };
}

interface Branch {
  branchId: string;
  name: string;
  phone?: string;
  status?: string;
  address?: { line1?: string; city?: string; state?: string; zip?: string };
}

interface Doctor {
  doctorId: string;
  name: string;
  specialization?: string;
  registrationNumber?: string;
  availabilityStatus?: string;
  status?: string;
  branchIds?: string[];
}

interface UserRow {
  userId: string;
  email: string;
  firstName?: string;
  lastName?: string;
  role?: string;
  status?: string;
  branchId?: string;
  phone?: string;
}

type UserRole = "HOSPITAL_ADMIN" | "DOCTOR" | "ASSISTANT_DOCTOR" | "RECEPTIONIST";

const ROLES: UserRole[] = ["HOSPITAL_ADMIN", "DOCTOR", "ASSISTANT_DOCTOR", "RECEPTIONIST"];

function roleLabel(r: string): string {
  const m: Record<string, string> = {
    HOSPITAL_ADMIN: "Hospital Admin",
    DOCTOR: "Doctor",
    ASSISTANT_DOCTOR: "Asst. Doctor",
    RECEPTIONIST: "Receptionist",
    SUPER_ADMIN: "Super Admin",
  };
  return m[r] ?? r;
}

// ── Hospital Profile Tab ──────────────────────────────────────────────────────

function HospitalTab({ hospitalId, isAdmin }: { hospitalId: string; isAdmin: boolean }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Partial<HospitalProfile>>({});

  const { data, isLoading } = useQuery({
    queryKey: ["hospital-profile", hospitalId],
    queryFn: () =>
      apiCall<{ data: HospitalProfile }>("core", "GET", `/hospitals/${hospitalId}`)
        .then((r) => r.data),
    staleTime: 5 * 60_000,
    enabled: isAdmin,
  });

  function startEdit() {
    if (!data) return;
    setForm({
      name: data.name ?? data.hospitalName ?? "",
      contactPhone: data.contactPhone ?? data.phone ?? "",
      contactEmail: data.contactEmail ?? data.adminEmail ?? "",
      gstin: data.gstin ?? "",
      consultationFee: data.consultationFee,
      address: { ...data.address },
      settings: {
        tokenPrefix: data.settings?.tokenPrefix ?? "",
        workingHours: { ...data.settings?.workingHours },
      },
    });
    setEditing(true);
  }

  const mutation = useMutation({
    mutationFn: () => apiCall("core", "PUT", `/hospitals/${hospitalId}`, form),
    onSuccess: () => {
      toast.success("Hospital profile updated");
      queryClient.invalidateQueries({ queryKey: ["hospital-profile", hospitalId] });
      setEditing(false);
    },
    onError: (err) => toast.error(getApiError(err, "Failed to update")),
  });

  if (isLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
      </div>
    );
  }

  const display: HospitalProfile = data ?? { hospitalId: "" };
  const displayName = display.name ?? display.hospitalName ?? "—";

  return (
    <div className="space-y-5">
      {!editing ? (
        <>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-700">Hospital Information</h3>
            <Button size="sm" variant="outline" onClick={startEdit} className="gap-1.5">
              <Pencil className="h-3.5 w-3.5" /> Edit
            </Button>
          </div>

          <div className="bg-white rounded-xl border shadow-sm p-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InfoRow label="Hospital Name" value={displayName} />
              <InfoRow label="Type" value={display.hospitalType} />
              <InfoRow label="Phone" value={display.contactPhone ?? display.phone} />
              <InfoRow label="Email" value={display.contactEmail ?? display.adminEmail} />
              <InfoRow label="GSTIN" value={display.gstin} />
              <InfoRow label="Consultation Fee" value={display.consultationFee != null ? `₹${display.consultationFee}` : undefined} />
            </div>

            {display.address && (
              <>
                <Separator className="my-4" />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InfoRow label="Address" value={[display.address.line1, display.address.line2].filter(Boolean).join(", ")} />
                  <InfoRow label="City / State" value={[display.address.city, display.address.state].filter(Boolean).join(", ")} />
                  <InfoRow label="PIN" value={display.address.zip} />
                </div>
              </>
            )}

            {display.settings && (
              <>
                <Separator className="my-4" />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <InfoRow label="Token Prefix" value={display.settings.tokenPrefix} />
                  <InfoRow label="Working Hours Start" value={display.settings.workingHours?.start} />
                  <InfoRow label="Working Hours End" value={display.settings.workingHours?.end} />
                </div>
              </>
            )}
          </div>
        </>
      ) : (
        <div className="space-y-4">
          <h3 className="text-sm font-semibold text-gray-700">Edit Hospital Profile</h3>

          <div className="bg-white rounded-xl border shadow-sm p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Hospital Name">
                <Input value={form.name ?? ""} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </FormField>
              <FormField label="Phone">
                <Input value={form.contactPhone ?? ""} onChange={(e) => setForm((f) => ({ ...f, contactPhone: e.target.value }))} />
              </FormField>
              <FormField label="Contact Email">
                <Input type="email" value={form.contactEmail ?? ""} onChange={(e) => setForm((f) => ({ ...f, contactEmail: e.target.value }))} />
              </FormField>
              <FormField label="GSTIN">
                <Input value={form.gstin ?? ""} onChange={(e) => setForm((f) => ({ ...f, gstin: e.target.value }))} />
              </FormField>
              <FormField label="Consultation Fee (₹)">
                <Input type="number" value={form.consultationFee ?? ""} onChange={(e) => setForm((f) => ({ ...f, consultationFee: Number(e.target.value) }))} />
              </FormField>
              <FormField label="Token Prefix">
                <Input maxLength={3} value={form.settings?.tokenPrefix ?? ""} onChange={(e) => setForm((f) => ({ ...f, settings: { ...f.settings, tokenPrefix: e.target.value } }))} />
              </FormField>
            </div>

            <Separator />

            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Address</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField label="Address Line 1">
                <Input value={form.address?.line1 ?? ""} onChange={(e) => setForm((f) => ({ ...f, address: { ...f.address, line1: e.target.value } }))} />
              </FormField>
              <FormField label="Address Line 2">
                <Input value={form.address?.line2 ?? ""} onChange={(e) => setForm((f) => ({ ...f, address: { ...f.address, line2: e.target.value } }))} />
              </FormField>
              <FormField label="City">
                <Input value={form.address?.city ?? ""} onChange={(e) => setForm((f) => ({ ...f, address: { ...f.address, city: e.target.value } }))} />
              </FormField>
              <FormField label="State">
                <Input value={form.address?.state ?? ""} onChange={(e) => setForm((f) => ({ ...f, address: { ...f.address, state: e.target.value } }))} />
              </FormField>
              <FormField label="PIN Code">
                <Input value={form.address?.zip ?? ""} onChange={(e) => setForm((f) => ({ ...f, address: { ...f.address, zip: e.target.value } }))} />
              </FormField>
            </div>

            <Separator />

            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Working Hours</p>
            <div className="grid grid-cols-2 gap-4 max-w-xs">
              <FormField label="Start">
                <Input type="time" value={form.settings?.workingHours?.start ?? ""} onChange={(e) => setForm((f) => ({ ...f, settings: { ...f.settings, workingHours: { ...f.settings?.workingHours, start: e.target.value } } }))} />
              </FormField>
              <FormField label="End">
                <Input type="time" value={form.settings?.workingHours?.end ?? ""} onChange={(e) => setForm((f) => ({ ...f, settings: { ...f.settings, workingHours: { ...f.settings?.workingHours, end: e.target.value } } }))} />
              </FormField>
            </div>

            <div className="flex gap-2 pt-1">
              <Button size="sm" className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white" onClick={() => mutation.mutate()} disabled={mutation.isPending}>
                {mutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />}
                Save Changes
              </Button>
              <Button size="sm" variant="outline" onClick={() => setEditing(false)} disabled={mutation.isPending}>
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Branches Tab ──────────────────────────────────────────────────────────────

function BranchesTab({ hospitalId, isAdmin }: { hospitalId: string; isAdmin: boolean }) {
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addForm, setAddForm] = useState({ name: "", phone: "", line1: "", city: "", state: "", zip: "" });
  const [editForm, setEditForm] = useState({ name: "", phone: "", status: "ACTIVE" });

  const { data, isLoading } = useQuery({
    queryKey: ["branches", hospitalId],
    queryFn: () =>
      apiCall<{ data: Branch[] }>("core", "GET", `/hospitals/${hospitalId}/branches`).then((r) => r.data),
    staleTime: 2 * 60_000,
    enabled: isAdmin,
  });

  const branches = data ?? [];

  const addMutation = useMutation({
    mutationFn: () =>
      apiCall("core", "POST", `/hospitals/${hospitalId}/branches`, {
        name: addForm.name,
        phone: addForm.phone || undefined,
        address: { line1: addForm.line1, city: addForm.city, state: addForm.state, zip: addForm.zip },
      }),
    onSuccess: () => {
      toast.success("Branch created");
      queryClient.invalidateQueries({ queryKey: ["branches", hospitalId] });
      setShowAdd(false);
      setAddForm({ name: "", phone: "", line1: "", city: "", state: "", zip: "" });
    },
    onError: (err) => toast.error(getApiError(err, "Failed to create branch")),
  });

  const editMutation = useMutation({
    mutationFn: (branchId: string) =>
      apiCall("core", "PUT", `/hospitals/${hospitalId}/branches/${branchId}`, {
        name: editForm.name,
        phone: editForm.phone || undefined,
        status: editForm.status,
      }),
    onSuccess: () => {
      toast.success("Branch updated");
      queryClient.invalidateQueries({ queryKey: ["branches", hospitalId] });
      setEditingId(null);
    },
    onError: (err) => toast.error(getApiError(err, "Failed to update branch")),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">Branches</h3>
        <Button size="sm" variant="outline" onClick={() => setShowAdd(!showAdd)} className="gap-1.5">
          <Plus className="h-3.5 w-3.5" /> Add Branch
        </Button>
      </div>

      {showAdd && (
        <div className="bg-white rounded-xl border p-4 space-y-3 shadow-sm">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">New Branch</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Branch Name *">
              <Input value={addForm.name} onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))} />
            </FormField>
            <FormField label="Phone">
              <Input value={addForm.phone} onChange={(e) => setAddForm((f) => ({ ...f, phone: e.target.value }))} />
            </FormField>
            <FormField label="Address">
              <Input placeholder="Street address" value={addForm.line1} onChange={(e) => setAddForm((f) => ({ ...f, line1: e.target.value }))} />
            </FormField>
            <FormField label="City">
              <Input value={addForm.city} onChange={(e) => setAddForm((f) => ({ ...f, city: e.target.value }))} />
            </FormField>
            <FormField label="State">
              <Input value={addForm.state} onChange={(e) => setAddForm((f) => ({ ...f, state: e.target.value }))} />
            </FormField>
            <FormField label="PIN">
              <Input value={addForm.zip} onChange={(e) => setAddForm((f) => ({ ...f, zip: e.target.value }))} />
            </FormField>
          </div>
          <div className="flex gap-2">
            <Button size="sm" className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white" onClick={() => addMutation.mutate()} disabled={!addForm.name || addMutation.isPending}>
              {addMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />}
              Create
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
      ) : branches.length === 0 ? (
        <div className="bg-white rounded-xl border shadow-sm px-5 py-10 text-center">
          <p className="text-sm text-gray-400">No branches found.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {branches.map((b) => (
            <div key={b.branchId} className="bg-white rounded-xl border shadow-sm px-4 py-3">
              {editingId === b.branchId ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <FormField label="Name">
                      <Input value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
                    </FormField>
                    <FormField label="Phone">
                      <Input value={editForm.phone} onChange={(e) => setEditForm((f) => ({ ...f, phone: e.target.value }))} />
                    </FormField>
                    <FormField label="Status">
                      <select className="w-full rounded-md border border-input bg-white px-3 py-2 text-sm shadow-sm" value={editForm.status} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}>
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                      </select>
                    </FormField>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white" onClick={() => editMutation.mutate(b.branchId)} disabled={editMutation.isPending}>
                      {editMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />}
                      Save
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-sm text-gray-800">{b.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {b.address?.city}{b.phone && ` · ${b.phone}`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
                      b.status === "ACTIVE" || !b.status ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500")}>
                      {b.status ?? "ACTIVE"}
                    </span>
                    <Button size="xs" variant="ghost" onClick={() => {
                      setEditForm({ name: b.name, phone: b.phone ?? "", status: b.status ?? "ACTIVE" });
                      setEditingId(b.branchId);
                    }}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Doctors Tab ───────────────────────────────────────────────────────────────

function DoctorsTab({ hospitalId, isAdmin }: { hospitalId: string; isAdmin: boolean }) {
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedBranchIds, setSelectedBranchIds] = useState<string[]>([]);
  const [addForm, setAddForm] = useState({ name: "", specialization: "", registrationNumber: "", userId: "", avgMinutes: "15" });
  const [editForm, setEditForm] = useState({ name: "", availabilityStatus: "AVAILABLE", status: "ACTIVE" });

  const { data: branchesData } = useQuery({
    queryKey: ["branches", hospitalId],
    queryFn: () =>
      apiCall<{ data: Branch[] }>("core", "GET", `/hospitals/${hospitalId}/branches`).then((r) => r.data),
    staleTime: 2 * 60_000,
    enabled: isAdmin,
  });

  const branches = branchesData ?? [];

  const { data, isLoading } = useQuery({
    queryKey: ["doctors", hospitalId],
    queryFn: () =>
      apiCall<{ data: Doctor[] }>("core", "GET", `/hospitals/${hospitalId}/doctors`).then((r) => r.data),
    staleTime: 60_000,
    enabled: isAdmin,
  });

  const doctors = data ?? [];

  function toggleBranch(branchId: string) {
    setSelectedBranchIds((prev) =>
      prev.includes(branchId) ? prev.filter((id) => id !== branchId) : [...prev, branchId]
    );
  }

  const addMutation = useMutation({
    mutationFn: () => {
      if (selectedBranchIds.length === 0) {
        return Promise.reject(new Error("Please select at least one branch"));
      }
      return apiCall("core", "POST", `/hospitals/${hospitalId}/doctors`, {
        name: addForm.name,
        specialization: addForm.specialization || undefined,
        registrationNumber: addForm.registrationNumber || undefined,
        branchIds: selectedBranchIds,
        averageConsultationMinutes: Number(addForm.avgMinutes) || 15,
        ...(addForm.userId.trim() ? { userId: addForm.userId.trim() } : {}),
      });
    },
    onSuccess: () => {
      toast.success("Doctor added");
      queryClient.invalidateQueries({ queryKey: ["doctors", hospitalId] });
      setShowAdd(false);
      setAddForm({ name: "", specialization: "", registrationNumber: "", userId: "", avgMinutes: "15" });
      setSelectedBranchIds([]);
    },
    onError: (err) => {
      if (err instanceof Error) { toast.error(err.message); return; }
      toast.error(getApiError(err, "Failed to add doctor"));
    },
  });

  const editMutation = useMutation({
    mutationFn: (doctorId: string) =>
      apiCall("core", "PUT", `/hospitals/${hospitalId}/doctors/${doctorId}`, editForm),
    onSuccess: () => {
      toast.success("Doctor updated");
      queryClient.invalidateQueries({ queryKey: ["doctors", hospitalId] });
      setEditingId(null);
    },
    onError: (err) => toast.error(getApiError(err, "Failed to update doctor")),
  });

  const deleteMutation = useMutation({
    mutationFn: (doctorId: string) =>
      apiCall("core", "DELETE", `/hospitals/${hospitalId}/doctors/${doctorId}`),
    onSuccess: () => {
      toast.success("Doctor removed");
      queryClient.invalidateQueries({ queryKey: ["doctors", hospitalId] });
    },
    onError: (err) => toast.error(getApiError(err, "Failed to remove doctor")),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">Doctors</h3>
        <Button size="sm" variant="outline" onClick={() => { setShowAdd(!showAdd); setSelectedBranchIds([]); }} className="gap-1.5">
          <Plus className="h-3.5 w-3.5" /> Add Doctor
        </Button>
      </div>

      {showAdd && (
        <div className="bg-white rounded-xl border p-4 space-y-4 shadow-sm">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">New Doctor</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Name *">
              <Input value={addForm.name} onChange={(e) => setAddForm((f) => ({ ...f, name: e.target.value }))} />
            </FormField>
            <FormField label="Specialization">
              <Input value={addForm.specialization} onChange={(e) => setAddForm((f) => ({ ...f, specialization: e.target.value }))} />
            </FormField>
            <FormField label="Registration No.">
              <Input value={addForm.registrationNumber} onChange={(e) => setAddForm((f) => ({ ...f, registrationNumber: e.target.value }))} />
            </FormField>
            <FormField label="Avg. Consultation (min)">
              <Input type="number" min="1" value={addForm.avgMinutes} onChange={(e) => setAddForm((f) => ({ ...f, avgMinutes: e.target.value }))} />
            </FormField>
            <FormField label="Linked User ID (optional)">
              <Input placeholder="Link to an existing user account" value={addForm.userId} onChange={(e) => setAddForm((f) => ({ ...f, userId: e.target.value }))} />
            </FormField>
          </div>

          {/* Branch selector — required */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-gray-600">
              Branches *
              {selectedBranchIds.length === 0 && (
                <span className="ml-2 text-red-500">Select at least one branch</span>
              )}
            </p>
            {branches.length === 0 ? (
              <p className="text-xs text-gray-400 italic">No branches available — add a branch first.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {branches.map((b) => {
                  const checked = selectedBranchIds.includes(b.branchId);
                  return (
                    <button
                      key={b.branchId}
                      type="button"
                      onClick={() => toggleBranch(b.branchId)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                        checked
                          ? "bg-[#2E7D32] border-[#2E7D32] text-white"
                          : "bg-white border-gray-200 text-gray-600 hover:border-[#2E7D32]/50"
                      )}
                    >
                      {checked && (
                        <svg className="h-3 w-3" viewBox="0 0 12 12" fill="currentColor">
                          <path d="M10 3L5 8.5 2 5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                        </svg>
                      )}
                      {b.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              size="sm"
              className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white"
              onClick={() => addMutation.mutate()}
              disabled={!addForm.name || selectedBranchIds.length === 0 || addMutation.isPending}
            >
              {addMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />}
              Add Doctor
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setShowAdd(false); setSelectedBranchIds([]); }}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
      ) : doctors.length === 0 ? (
        <div className="bg-white rounded-xl border shadow-sm px-5 py-10 text-center">
          <p className="text-sm text-gray-400">No doctors found.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {doctors.map((d) => (
            <div key={d.doctorId} className="bg-white rounded-xl border shadow-sm px-4 py-3">
              {editingId === d.doctorId ? (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <FormField label="Name">
                      <Input value={editForm.name} onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))} />
                    </FormField>
                    <FormField label="Availability">
                      <select className="w-full rounded-md border border-input bg-white px-3 py-2 text-sm shadow-sm" value={editForm.availabilityStatus} onChange={(e) => setEditForm((f) => ({ ...f, availabilityStatus: e.target.value }))}>
                        <option value="AVAILABLE">Available</option>
                        <option value="BUSY">Busy</option>
                        <option value="OFF">Off</option>
                      </select>
                    </FormField>
                    <FormField label="Status">
                      <select className="w-full rounded-md border border-input bg-white px-3 py-2 text-sm shadow-sm" value={editForm.status} onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}>
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                      </select>
                    </FormField>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white" onClick={() => editMutation.mutate(d.doctorId)} disabled={editMutation.isPending}>
                      {editMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />}
                      Save
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setEditingId(null)}>Cancel</Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-sm text-gray-800">{d.name}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {d.specialization}{d.registrationNumber && ` · ${d.registrationNumber}`}
                    </p>
                    {d.branchIds && d.branchIds.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {d.branchIds.map((bId) => {
                          const branch = branches.find((b) => b.branchId === bId);
                          return (
                            <span key={bId} className="inline-flex items-center rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] font-medium text-gray-500">
                              {branch?.name ?? bId}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
                      d.availabilityStatus === "AVAILABLE" ? "bg-green-100 text-green-700"
                      : d.availabilityStatus === "BUSY" ? "bg-yellow-100 text-yellow-700"
                      : "bg-gray-100 text-gray-500")}>
                      {d.availabilityStatus ?? "—"}
                    </span>
                    <Button size="xs" variant="ghost" onClick={() => {
                      setEditForm({ name: d.name, availabilityStatus: d.availabilityStatus ?? "AVAILABLE", status: d.status ?? "ACTIVE" });
                      setEditingId(d.doctorId);
                    }}>
                      <Pencil className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="xs" variant="ghost" className="text-red-500 hover:text-red-700 hover:bg-red-50"
                      onClick={() => { if (confirm(`Remove ${d.name}?`)) deleteMutation.mutate(d.doctorId); }}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Users Tab ─────────────────────────────────────────────────────────────────

function UsersTab({ hospitalId, isAdmin }: { hospitalId: string; isAdmin: boolean }) {
  const queryClient = useQueryClient();
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ email: "", password: "", firstName: "", lastName: "", phone: "", role: "RECEPTIONIST" as UserRole, branchId: "" });

  const { data: branchesData } = useQuery({
    queryKey: ["branches", hospitalId],
    queryFn: () =>
      apiCall<{ data: Branch[] }>("core", "GET", `/hospitals/${hospitalId}/branches`).then((r) => r.data),
    staleTime: 2 * 60_000,
    enabled: isAdmin,
  });

  const branches = branchesData ?? [];

  const { data: usersRaw, isLoading } = useQuery({
    queryKey: ["users-list", hospitalId],
    queryFn: () =>
      apiCall<{ data: unknown }>("auth", "GET", `/users`, { hospitalId })
        .then((r) => {
          const d = r.data as Record<string, unknown>;
          const raw: Record<string, unknown>[] = Array.isArray(d)
            ? (d as Record<string, unknown>[])
            : Array.isArray(d?.items) ? (d.items as Record<string, unknown>[])
            : Array.isArray(d?.users) ? (d.users as Record<string, unknown>[])
            : [];

          return raw.map((u): UserRow => ({
            userId: u.userId as string
              ?? (typeof u.PK === "string" ? u.PK.replace(/^USER#/, "") : ""),
            email: (u.email as string) ?? "",
            firstName: u.firstName as string | undefined,
            lastName: u.lastName as string | undefined,
            role: u.role as string | undefined,
            status: u.status as string | undefined,
            branchId: u.branchId as string | undefined,
            phone: u.phone as string | undefined,
          }));
        }),
    staleTime: 60_000,
    enabled: isAdmin,
  });

  const users: UserRow[] = usersRaw ?? [];

  const addMutation = useMutation({
    mutationFn: () =>
      apiCall("auth", "POST", `/users`, {
        email: addForm.email,
        password: addForm.password,
        firstName: addForm.firstName || undefined,
        lastName: addForm.lastName || undefined,
        phone: addForm.phone || undefined,
        role: addForm.role,
        ...(addForm.branchId ? { branchId: addForm.branchId } : {}),
      }),
    onSuccess: () => {
      toast.success("User created");
      queryClient.invalidateQueries({ queryKey: ["users-list"] });
      setShowAdd(false);
      setAddForm({ email: "", password: "", firstName: "", lastName: "", phone: "", role: "RECEPTIONIST", branchId: "" });
    },
    onError: (err) => toast.error(getApiError(err, "Failed to create user")),
  });

  const deleteMutation = useMutation({
    mutationFn: (userId: string) => apiCall("auth", "DELETE", `/users/${userId}`),
    onSuccess: () => {
      toast.success("User removed");
      queryClient.invalidateQueries({ queryKey: ["users-list"] });
    },
    onError: (err) => toast.error(getApiError(err, "Failed to remove user")),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700">Staff Users</h3>
        <Button size="sm" variant="outline" onClick={() => setShowAdd(!showAdd)} className="gap-1.5">
          <Plus className="h-3.5 w-3.5" /> Add User
        </Button>
      </div>

      {showAdd && (
        <div className="bg-white rounded-xl border p-4 space-y-3 shadow-sm">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">New User</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Email *">
              <Input type="email" value={addForm.email} onChange={(e) => setAddForm((f) => ({ ...f, email: e.target.value }))} />
            </FormField>
            <FormField label="Password *">
              <Input type="password" value={addForm.password} onChange={(e) => setAddForm((f) => ({ ...f, password: e.target.value }))} />
            </FormField>
            <FormField label="First Name">
              <Input value={addForm.firstName} onChange={(e) => setAddForm((f) => ({ ...f, firstName: e.target.value }))} />
            </FormField>
            <FormField label="Last Name">
              <Input value={addForm.lastName} onChange={(e) => setAddForm((f) => ({ ...f, lastName: e.target.value }))} />
            </FormField>
            <FormField label="Phone">
              <Input value={addForm.phone} onChange={(e) => setAddForm((f) => ({ ...f, phone: e.target.value }))} />
            </FormField>
            <FormField label="Role *">
              <select className="w-full rounded-md border border-input bg-white px-3 py-2 text-sm shadow-sm" value={addForm.role} onChange={(e) => setAddForm((f) => ({ ...f, role: e.target.value as UserRole }))}>
                {ROLES.map((r) => <option key={r} value={r}>{roleLabel(r)}</option>)}
              </select>
            </FormField>
            {branches.length > 0 && (
              <FormField label="Branch">
                <select className="w-full rounded-md border border-input bg-white px-3 py-2 text-sm shadow-sm" value={addForm.branchId} onChange={(e) => setAddForm((f) => ({ ...f, branchId: e.target.value }))}>
                  <option value="">— None —</option>
                  {branches.map((b) => <option key={b.branchId} value={b.branchId}>{b.name}</option>)}
                </select>
              </FormField>
            )}
          </div>
          <div className="flex gap-2">
            <Button size="sm" className="bg-[#2E7D32] hover:bg-[#1B5E20] text-white"
              onClick={() => addMutation.mutate()}
              disabled={!addForm.email || !addForm.password || addMutation.isPending}
            >
              {addMutation.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />}
              Create User
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}</div>
      ) : users.length === 0 ? (
        <div className="bg-white rounded-xl border shadow-sm px-5 py-10 text-center">
          <p className="text-sm text-gray-400">No users found.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  {["Name", "Email", "Role", "Status", ""].map((h) => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((u) => (
                  <tr key={u.userId} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {[u.firstName, u.lastName].filter(Boolean).join(" ") || "—"}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
                        {u.role ? roleLabel(u.role) : "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium",
                        u.status === "ACTIVE" || !u.status ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500")}>
                        {u.status ?? "ACTIVE"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Button size="xs" variant="ghost" className="text-red-500 hover:text-red-700 hover:bg-red-50"
                        onClick={() => { if (confirm(`Remove ${u.email}?`)) deleteMutation.mutate(u.userId); }}
                        disabled={deleteMutation.isPending}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Shared helpers ────────────────────────────────────────────────────────────

function InfoRow({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-400 uppercase tracking-wider">{label}</p>
      <p className="text-sm text-gray-800 mt-0.5">{value || "—"}</p>
    </div>
  );
}

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}

// ── My Account Tab ────────────────────────────────────────────────────────────

function MyAccountTab() {
  const user = useAuthStore((s) => s.user);
  const accessToken = useAuthStore((s) => s.accessToken);
  const [form, setForm] = useState({ oldPassword: "", newPassword: "", confirmPassword: "" });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (form.newPassword !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    if (form.newPassword.length < 8) {
      toast.error("New password must be at least 8 characters");
      return;
    }
    setSaving(true);
    try {
      await apiCall("auth", "POST", "/auth/change-password", {
        accessToken,
        oldPassword: form.oldPassword,
        newPassword: form.newPassword,
      });
      toast.success("Password changed successfully");
      setForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
    } catch (err) {
      toast.error(getApiError(err, "Failed to change password"));
    } finally {
      setSaving(false);
    }
  }

  if (!user) return null;

  return (
    <div className="space-y-6 max-w-md">
      {/* Profile info */}
      <div className="bg-white rounded-xl border shadow-sm px-5 py-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-[#2E7D32]/10 flex items-center justify-center shrink-0">
            <UserCircle className="h-5 w-5 text-[#2E7D32]" />
          </div>
          <div>
            <p className="font-semibold text-gray-800">{user.name || user.email}</p>
            <p className="text-xs text-gray-400">{user.email}</p>
          </div>
        </div>
        <div className="pt-1 border-t grid grid-cols-2 gap-3 text-sm">
          <div>
            <p className="text-xs text-gray-400">Role</p>
            <p className="font-medium text-gray-700 capitalize">{user.role.replace(/_/g, " ").toLowerCase()}</p>
          </div>
          {user.branchId && (
            <div>
              <p className="text-xs text-gray-400">Branch ID</p>
              <p className="font-medium text-gray-700 font-mono text-xs truncate">{user.branchId}</p>
            </div>
          )}
        </div>
      </div>

      {/* Change password */}
      <div className="bg-white rounded-xl border shadow-sm px-5 py-4 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-gray-500" />
          <h3 className="font-semibold text-gray-800 text-sm">Change Password</h3>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1">
            <Label className="text-xs">Current Password</Label>
            <Input
              type="password"
              value={form.oldPassword}
              onChange={(e) => setForm((f) => ({ ...f, oldPassword: e.target.value }))}
              required
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">New Password</Label>
            <Input
              type="password"
              value={form.newPassword}
              onChange={(e) => setForm((f) => ({ ...f, newPassword: e.target.value }))}
              required
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Confirm New Password</Label>
            <Input
              type="password"
              value={form.confirmPassword}
              onChange={(e) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))}
              required
            />
          </div>
          <Button
            type="submit"
            disabled={saving || !form.oldPassword || !form.newPassword || !form.confirmPassword}
            className="w-full bg-[#2E7D32] hover:bg-[#1B5E20] text-white"
          >
            {saving ? "Saving…" : "Update Password"}
          </Button>
        </form>
      </div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function SettingsPage() {
  const user = useAuthStore((s) => s.user);
  const { isAdmin } = useRoleGuard();

  if (!user) return null;

  const defaultTab = isAdmin ? "hospital" : "account";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {isAdmin ? "Manage hospital configuration, branches, doctors, and users" : "Manage your account"}
        </p>
      </div>

      <Tabs defaultValue={defaultTab}>
        <TabsList variant="line" className="border-b w-full justify-start rounded-none pb-0 h-auto overflow-x-auto">
          {isAdmin && (
            <>
              <TabsTrigger value="hospital">
                <Building2 className="h-3.5 w-3.5" />
                Hospital
              </TabsTrigger>
              <TabsTrigger value="branches">
                <GitBranch className="h-3.5 w-3.5" />
                Branches
              </TabsTrigger>
              <TabsTrigger value="doctors">
                <Stethoscope className="h-3.5 w-3.5" />
                Doctors
              </TabsTrigger>
              <TabsTrigger value="users">
                <Users className="h-3.5 w-3.5" />
                Users
              </TabsTrigger>
            </>
          )}
          <TabsTrigger value="account">
            <UserCircle className="h-3.5 w-3.5" />
            My Account
          </TabsTrigger>
        </TabsList>

        {isAdmin && (
          <>
            <TabsContent value="hospital" className="pt-5">
              <HospitalTab hospitalId={user.hospitalId} isAdmin={isAdmin} />
            </TabsContent>
            <TabsContent value="branches" className="pt-5">
              <BranchesTab hospitalId={user.hospitalId} isAdmin={isAdmin} />
            </TabsContent>
            <TabsContent value="doctors" className="pt-5">
              <DoctorsTab hospitalId={user.hospitalId} isAdmin={isAdmin} />
            </TabsContent>
            <TabsContent value="users" className="pt-5">
              <UsersTab hospitalId={user.hospitalId} isAdmin={isAdmin} />
            </TabsContent>
          </>
        )}

        <TabsContent value="account" className="pt-5">
          <MyAccountTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
