"use client";

import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Users,
  IndianRupee,
  Clock,
  CheckCircle2,
  AlertTriangle,
  CalendarClock,
  Leaf,
  Stethoscope,
  ClipboardList,
  UserPlus,
  ListOrdered,
  BarChart3,
  RefreshCw,
} from "lucide-react";
import { format, subDays } from "date-fns";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { motion } from "framer-motion";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { useInterval } from "@/lib/hooks";
import { KpiCard } from "@/components/dashboard/KpiCard";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// ── API response types ────────────────────────────────────────────────────────
interface DoctorRow {
  doctorName: string;
  patientsToday: number;
}

interface AdminDashboard {
  todayPatients: number;
  revenueToday: number;
  waiting: number;
  inConsultation: number;
  completed: number;
  doctorDistribution: DoctorRow[];
  lowStockAlerts: number;
  expiringAlerts: number;
  activePanchakarmaPatients: number;
}

interface DoctorDashboard {
  patientsToday: number;
  pendingConsultations: number;
  completedToday: number;
  nextPatient?: { name: string; tokenNumber: number; waitTime: number };
  todayAppointments: Array<{
    patientName: string;
    time: string;
    type: string;
    status: string;
  }>;
}

interface ReceptionDashboard {
  todayRegistrations: number;
  waiting: number;
  inConsultation: number;
  completed: number;
  queueList: Array<{
    name: string;
    token: number;
    doctor: string;
    waitTime: number;
  }>;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function formatRupees(n: number | null | undefined): string {
  return "₹" + (n ?? 0).toLocaleString("en-IN");
}


// ── Section header ────────────────────────────────────────────────────────────
function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
      {children}
    </h2>
  );
}

// ── Alert card ────────────────────────────────────────────────────────────────
function AlertCard({
  title,
  count,
  color,
  href,
  icon: Icon,
}: {
  title: string;
  count: number;
  color: "red" | "orange";
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  const router = useRouter();
  const ring = color === "red" ? "ring-red-100 hover:ring-red-200" : "ring-orange-100 hover:ring-orange-200";
  const iconBg = color === "red" ? "bg-red-50 text-red-500" : "bg-orange-50 text-orange-500";
  const badgeCls = color === "red" ? "bg-red-100 text-red-700" : "bg-orange-100 text-orange-700";

  return (
    <button
      onClick={() => router.push(href)}
      className={cn(
        "w-full text-left bg-white rounded-xl border p-4 shadow-sm ring-2 transition-all hover:shadow-md",
        ring
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={cn("flex h-9 w-9 items-center justify-center rounded-lg", iconBg)}>
            <Icon className="h-4.5 w-4.5" />
          </div>
          <span className="text-sm font-medium text-gray-700">{title}</span>
        </div>
        <span className={cn("text-xs font-bold px-2 py-0.5 rounded-full", badgeCls)}>
          {count}
        </span>
      </div>
    </button>
  );
}

// ── Quick action button ───────────────────────────────────────────────────────
function QuickAction({
  label,
  icon: Icon,
  href,
  primary,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  href: string;
  primary?: boolean;
}) {
  const router = useRouter();
  return (
    <button
      onClick={() => router.push(href)}
      className={cn(
        "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors",
        primary
          ? "bg-[#2E7D32] hover:bg-[#1B5E20] text-white shadow-sm"
          : "bg-white hover:bg-gray-50 text-gray-700 border shadow-sm"
      )}
    >
      <Icon className="h-4 w-4 shrink-0" />
      {label}
    </button>
  );
}

// ── Revenue trend chart ───────────────────────────────────────────────────────

interface DayRevenue { label: string; revenue: number; paid: number }

function TrendsSection({ hospitalId }: { hospitalId: string }) {
  const from = format(subDays(new Date(), 6), "yyyy-MM-dd");
  const to = format(new Date(), "yyyy-MM-dd");

  const { data, isLoading } = useQuery({
    queryKey: ["admin-revenue-trend", hospitalId, from, to],
    queryFn: () =>
      apiCall<{ data: { byDay?: { date: string; revenue: number; paid: number }[] } }>(
        "reports",
        "GET",
        `/hospitals/${hospitalId}/reports/revenue`,
        { from, to }
      ).then((r) => r.data),
    staleTime: 10 * 60_000,
    retry: 0,
  });

  const chartData: DayRevenue[] = (data?.byDay ?? []).map((d) => ({
    label: format(new Date(d.date), "dd MMM"),
    revenue: d.revenue,
    paid: d.paid,
  }));

  if (isLoading) {
    return (
      <div>
        <SectionTitle>Revenue Trend (Last 7 Days)</SectionTitle>
        <Skeleton className="h-52 w-full rounded-xl" />
      </div>
    );
  }

  if (!chartData.length) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      <SectionTitle>Revenue Trend (Last 7 Days)</SectionTitle>
      <div className="bg-white rounded-xl border shadow-sm p-5">
        <ResponsiveContainer width="100%" height={180}>
          <AreaChart data={chartData} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#2E7D32" stopOpacity={0.18} />
                <stop offset="95%" stopColor="#2E7D32" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="paidGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#1565C0" stopOpacity={0.12} />
                <stop offset="95%" stopColor="#1565C0" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#9ca3af" }} tickLine={false} axisLine={false} />
            <YAxis
              tick={{ fontSize: 11, fill: "#9ca3af" }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(v: number) => v >= 1000 ? `₹${(v / 1000).toFixed(0)}K` : `₹${v}`}
            />
            <Tooltip
              contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb", fontSize: 12 }}
              formatter={(val: unknown, name: unknown) => [
                `₹${Number(val ?? 0).toLocaleString("en-IN")}`,
                name === "revenue" ? "Revenue" : "Paid",
              ]}
            />
            <Area type="monotone" dataKey="revenue" stroke="#2E7D32" strokeWidth={2} fill="url(#revGrad)" dot={false} />
            <Area type="monotone" dataKey="paid" stroke="#1565C0" strokeWidth={1.5} fill="url(#paidGrad)" dot={false} strokeDasharray="4 2" />
          </AreaChart>
        </ResponsiveContainer>
        <div className="flex items-center gap-4 mt-2 justify-end">
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <span className="inline-block h-0.5 w-4 rounded-full bg-[#2E7D32]" />
            Revenue
          </div>
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <span className="inline-block h-0.5 w-4 rounded-full bg-[#1565C0] opacity-70" />
            Paid
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ── ADMIN DASHBOARD ───────────────────────────────────────────────────────────
function AdminDashboard({ hospitalId }: { hospitalId: string }) {
  const { data, isLoading, isError, refetch, dataUpdatedAt } = useQuery({
    queryKey: ["dashboard", "admin", hospitalId],
    queryFn: () =>
      apiCall<{ data: AdminDashboard }>(
        "reports",
        "GET",
        "/dashboard/admin",
        { hospitalId }
      ).then((r) => r.data),
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: 1,
  });

  // Sync manual refresh with the query
  useInterval(() => refetch(), 60_000);

  const lastUpdated = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : null;

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
        <AlertTriangle className="h-8 w-8 text-yellow-500" />
        <p className="text-sm text-gray-500">Could not load dashboard data.</p>
        <button
          onClick={() => refetch()}
          className="text-sm text-[#2E7D32] hover:underline font-medium"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Admin Dashboard</h1>
          {lastUpdated && (
            <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
              <RefreshCw className="h-3 w-3" />
              Last updated {lastUpdated} · auto-refreshes every 60 s
            </p>
          )}
        </div>
      </div>

      {/* Row 1 — KPI Cards */}
      <div>
        <SectionTitle>Today&apos;s Overview</SectionTitle>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            title="Today's Patients"
            value={data?.todayPatients ?? 0}
            subtitle="Registered today"
            icon={Users}
            color="blue"
            loading={isLoading}
          />
          <KpiCard
            title="Revenue Today"
            value={data ? formatRupees(data.revenueToday) : "₹0"}
            subtitle="Billed amount"
            icon={IndianRupee}
            color="green"
            loading={isLoading}
          />
          <KpiCard
            title="Waiting"
            value={data?.waiting ?? 0}
            subtitle="In queue now"
            icon={Clock}
            color="yellow"
            loading={isLoading}
          />
          <KpiCard
            title="Completed"
            value={data?.completed ?? 0}
            subtitle="Consultations done"
            icon={CheckCircle2}
            color="gray"
            loading={isLoading}
          />
        </div>
      </div>

      {/* Revenue Trend */}
      <TrendsSection hospitalId={hospitalId} />

      {/* Row 2 — Doctor table + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Doctor Distribution */}
        <div className="lg:col-span-3 bg-white rounded-xl border shadow-sm p-5">
          <SectionTitle>Doctor Distribution</SectionTitle>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-10 w-full rounded-lg" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Doctor
                    </th>
                    <th className="text-center py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Patients Today
                    </th>
                    <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {(data?.doctorDistribution ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-gray-400 text-xs">
                        No doctor data available
                      </td>
                    </tr>
                  ) : (
                    (data?.doctorDistribution ?? []).map((doc) => (
                      <tr key={doc.doctorName} className="hover:bg-gray-50 transition-colors">
                        <td className="py-3 font-medium text-gray-800">
                          {doc.doctorName}
                        </td>
                        <td className="py-3 text-center text-gray-600 font-semibold">
                          {doc.patientsToday}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Alert cards */}
        <div className="lg:col-span-2 space-y-3">
          <SectionTitle>Alerts</SectionTitle>
          {isLoading ? (
            <>
              <Skeleton className="h-16 w-full rounded-xl" />
              <Skeleton className="h-16 w-full rounded-xl" />
            </>
          ) : (
            <>
              <AlertCard
                title="Low Stock Alerts"
                count={data?.lowStockAlerts ?? 0}
                color="red"
                href="/inventory?lowStock=true"
                icon={AlertTriangle}
              />
              <AlertCard
                title="Expiring Medicines"
                count={data?.expiringAlerts ?? 0}
                color="orange"
                href="/inventory/expiry"
                icon={CalendarClock}
              />
            </>
          )}
        </div>
      </div>

      {/* Row 3 — Panchakarma + Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
        <KpiCard
          title="Active Panchakarma"
          value={data?.activePanchakarmaPatients ?? 0}
          subtitle="Patients under therapy"
          icon={Leaf}
          color="teal"
          loading={isLoading}
        />

        <div className="sm:col-span-1 lg:col-span-2 bg-white rounded-xl border shadow-sm p-5">
          <SectionTitle>Quick Actions</SectionTitle>
          <div className="flex flex-wrap gap-2">
            <QuickAction
              label="+ New Patient"
              icon={UserPlus}
              href="/patients?new=true"
              primary
            />
            <QuickAction
              label="+ New Token"
              icon={ListOrdered}
              href="/queue?new=true"
            />
            <QuickAction
              label="View Reports"
              icon={BarChart3}
              href="/reports"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ── DOCTOR DASHBOARD ──────────────────────────────────────────────────────────
function DoctorDashboard({
  hospitalId,
  userId,
}: {
  hospitalId: string;
  userId: string;
}) {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["dashboard", "doctor", hospitalId, userId],
    queryFn: () =>
      apiCall<{ data: DoctorDashboard }>(
        "reports",
        "GET",
        "/dashboard/doctor",
        { hospitalId, doctorId: userId }
      ).then((r) => r.data),
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: 1,
  });

  useInterval(() => refetch(), 60_000);

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
        <AlertTriangle className="h-8 w-8 text-yellow-500" />
        <p className="text-sm text-gray-500">Could not load dashboard data.</p>
        <button onClick={() => refetch()} className="text-sm text-[#2E7D32] hover:underline font-medium">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-gray-900">Doctor Dashboard</h1>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Patients Today"
          value={data?.patientsToday ?? 0}
          icon={Users}
          color="blue"
          loading={isLoading}
        />
        <KpiCard
          title="Pending"
          value={data?.pendingConsultations ?? 0}
          subtitle="Yet to consult"
          icon={Clock}
          color="yellow"
          loading={isLoading}
        />
        <KpiCard
          title="Completed"
          value={data?.completedToday ?? 0}
          subtitle="Today"
          icon={CheckCircle2}
          color="green"
          loading={isLoading}
        />
        <KpiCard
          title="Next Patient"
          value={
            data?.nextPatient
              ? `Token #${data.nextPatient.tokenNumber}`
              : "—"
          }
          subtitle={
            data?.nextPatient
              ? `${data.nextPatient.name} · ~${data.nextPatient.waitTime} min`
              : "No waiting"
          }
          icon={Stethoscope}
          color="teal"
          loading={isLoading}
        />
      </div>

      {/* Today's appointments */}
      <div className="bg-white rounded-xl border shadow-sm p-5">
        <SectionTitle>Today&apos;s Appointments</SectionTitle>
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Skeleton key={i} className="h-10 w-full rounded-lg" />
            ))}
          </div>
        ) : (data?.todayAppointments ?? []).length === 0 ? (
          <p className="text-sm text-gray-400 py-6 text-center">
            No appointments scheduled yet
          </p>
        ) : (
          <div className="divide-y">
            {(data?.todayAppointments ?? []).map((appt, i) => (
              <div key={i} className="flex items-center justify-between py-3 gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600 text-xs font-bold">
                    {i + 1}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">
                      {appt.patientName}
                    </p>
                    <p className="text-xs text-gray-400">{appt.type}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-gray-500">{appt.time}</span>
                  <Badge
                    variant="outline"
                    className={cn(
                      "text-[10px] h-5 px-1.5",
                      appt.status === "completed"
                        ? "border-green-300 text-green-700"
                        : appt.status === "in-progress"
                        ? "border-blue-300 text-blue-700"
                        : "border-gray-200 text-gray-500"
                    )}
                  >
                    {appt.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// ── RECEPTION DASHBOARD ───────────────────────────────────────────────────────
function ReceptionDashboard({
  hospitalId,
  branchId,
}: {
  hospitalId: string;
  branchId?: string;
}) {
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["dashboard", "reception", hospitalId, branchId],
    queryFn: () =>
      apiCall<{ data: ReceptionDashboard }>(
        "reports",
        "GET",
        "/dashboard/reception",
        { hospitalId, ...(branchId ? { branchId } : {}) }
      ).then((r) => r.data),
    staleTime: 30_000,
    refetchInterval: 60_000,
    retry: 1,
  });

  useInterval(() => refetch(), 60_000);

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center gap-3">
        <AlertTriangle className="h-8 w-8 text-yellow-500" />
        <p className="text-sm text-gray-500">Could not load dashboard data.</p>
        <button onClick={() => refetch()} className="text-sm text-[#2E7D32] hover:underline font-medium">
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">Reception Dashboard</h1>
        <div className="flex gap-2">
          <QuickAction label="+ New Patient" icon={UserPlus} href="/patients?new=true" primary />
          <QuickAction label="+ New Token" icon={ListOrdered} href="/queue?new=true" />
        </div>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Today's Registrations"
          value={data?.todayRegistrations ?? 0}
          icon={ClipboardList}
          color="blue"
          loading={isLoading}
        />
        <KpiCard
          title="Waiting"
          value={data?.waiting ?? 0}
          subtitle="In queue"
          icon={Clock}
          color="yellow"
          loading={isLoading}
        />
        <KpiCard
          title="In Consultation"
          value={data?.inConsultation ?? 0}
          icon={Stethoscope}
          color="teal"
          loading={isLoading}
        />
        <KpiCard
          title="Completed"
          value={data?.completed ?? 0}
          icon={CheckCircle2}
          color="green"
          loading={isLoading}
        />
      </div>

      {/* Queue list */}
      <div className="bg-white rounded-xl border shadow-sm p-5">
        <div className="flex items-center justify-between mb-3">
          <SectionTitle>Current Queue</SectionTitle>
        </div>
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full rounded-lg" />
            ))}
          </div>
        ) : (data?.queueList ?? []).length === 0 ? (
          <p className="text-sm text-gray-400 py-6 text-center">
            No patients in queue
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider w-12">
                    #
                  </th>
                  <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Patient
                  </th>
                  <th className="text-left py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider hidden sm:table-cell">
                    Doctor
                  </th>
                  <th className="text-right py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Wait
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(data?.queueList ?? []).map((entry) => (
                  <tr key={entry.token} className="hover:bg-gray-50 transition-colors">
                    <td className="py-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E8F5E9] text-[#2E7D32] text-xs font-bold">
                        {entry.token}
                      </span>
                    </td>
                    <td className="py-3 font-medium text-gray-800">
                      {entry.name}
                    </td>
                    <td className="py-3 text-gray-500 hidden sm:table-cell">
                      {entry.doctor}
                    </td>
                    <td className="py-3 text-right text-xs text-gray-400">
                      ~{entry.waitTime} min
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ── PAGE ──────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const user = useAuthStore((s) => s.user);

  if (!user) return null;

  const { role, hospitalId, userId, branchId } = user;

  if (role === "DOCTOR" || role === "ASSISTANT_DOCTOR") {
    return <DoctorDashboard hospitalId={hospitalId} userId={userId} />;
  }

  if (role === "RECEPTIONIST") {
    return <ReceptionDashboard hospitalId={hospitalId} branchId={branchId} />;
  }

  // SUPER_ADMIN + HOSPITAL_ADMIN
  return <AdminDashboard hospitalId={hospitalId} />;
}
