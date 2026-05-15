"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { RefreshCw, TrendingUp, Users, DollarSign, Package } from "lucide-react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { motion } from "framer-motion";
import { useAuthStore } from "@/store/auth.store";
import { apiCall } from "@/lib/api";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

// ── Types ─────────────────────────────────────────────────────────────────────

interface OpdReport {
  date: string;
  totalPatients: number;
  byDoctor: { doctorId: string; doctorName: string; count: number }[];
}

interface RevenueReport {
  totalRevenue: number;
  paidAmount: number;
  pendingAmount: number;
  byDay: { date: string; revenue: number; paid: number; pending: number }[];
}

interface DoctorLoadReport {
  doctorId: string;
  doctorName: string;
  totalConsultations: number;
  avgPerDay: number;
}

interface LowStockItem {
  itemId: string;
  name: string;
  currentStock: number;
  reorderLevel: number;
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

function safeFormat(dateStr: string | undefined, fmt: string): string {
  if (!dateStr) return "—";
  try {
    return format(new Date(dateStr), fmt);
  } catch {
    return "—";
  }
}

function today(): string {
  return format(new Date(), "yyyy-MM-dd");
}

function firstOfMonth(): string {
  const d = new Date();
  return format(new Date(d.getFullYear(), d.getMonth(), 1), "yyyy-MM-dd");
}

// ── Shared sub-components ─────────────────────────────────────────────────────

function SectionSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-20 w-full rounded-xl" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}

function StatCard({
  label,
  value,
  sub,
  color,
}: {
  label: string;
  value: string;
  sub?: string;
  color?: string;
}) {
  return (
    <div className="bg-white rounded-xl border shadow-sm p-5">
      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${color ?? "text-gray-900"}`}>{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
  );
}

function TableWrapper({
  headers,
  children,
}: {
  headers: string[];
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {headers.map((h) => (
                <th
                  key={h}
                  className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">{children}</tbody>
        </table>
      </div>
    </div>
  );
}

function EmptyRow({ cols, message }: { cols: number; message: string }) {
  return (
    <tr>
      <td colSpan={cols} className="px-4 py-12 text-center text-sm text-gray-400">
        {message}
      </td>
    </tr>
  );
}

// ── Date inputs ───────────────────────────────────────────────────────────────

function DateRangePicker({
  from,
  to,
  onFromChange,
  onToChange,
}: {
  from: string;
  to: string;
  onFromChange: (v: string) => void;
  onToChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-3 flex-wrap">
      <div className="flex items-center gap-2">
        <label className="text-xs font-medium text-gray-500 whitespace-nowrap">From</label>
        <input
          type="date"
          value={from}
          max={to}
          onChange={(e) => onFromChange(e.target.value)}
          className="rounded-lg border border-input bg-white px-3 py-1.5 text-sm shadow-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors"
        />
      </div>
      <div className="flex items-center gap-2">
        <label className="text-xs font-medium text-gray-500 whitespace-nowrap">To</label>
        <input
          type="date"
          value={to}
          min={from}
          max={today()}
          onChange={(e) => onToChange(e.target.value)}
          className="rounded-lg border border-input bg-white px-3 py-1.5 text-sm shadow-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors"
        />
      </div>
    </div>
  );
}

// ── Overview Tab ──────────────────────────────────────────────────────────────

function OverviewTab({ hospitalId }: { hospitalId: string }) {
  const [date, setDate] = useState(today());

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["report-opd", hospitalId, date],
    queryFn: () =>
      apiCall<{ data: OpdReport }>(
        "reports",
        "GET",
        `/hospitals/${hospitalId}/reports/daily-opd`,
        { date }
      ).then((r) => r.data),
    staleTime: 60_000,
    enabled: !!date,
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-gray-500 whitespace-nowrap">Date</label>
          <input
            type="date"
            value={date}
            max={today()}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-input bg-white px-3 py-1.5 text-sm shadow-sm outline-none focus:ring-2 focus:ring-green-500/40 focus:border-green-600 transition-colors"
          />
        </div>
        {isFetching && <RefreshCw className="h-3.5 w-3.5 text-gray-400 animate-spin" />}
      </div>

      {isLoading ? (
        <SectionSkeleton />
      ) : data ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md">
            <StatCard
              label="Total Patients"
              value={String(data.totalPatients)}
              sub={safeFormat(data.date, "dd MMM yyyy")}
              color="text-green-700"
            />
          </div>

          {(data.byDoctor?.length ?? 0) > 0 && (
            <div className="space-y-4">
              {data.byDoctor!.length > 1 && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35 }}
                  className="bg-white rounded-xl border shadow-sm p-5"
                >
                  <h3 className="text-sm font-semibold text-gray-700 mb-3">Patients by Doctor</h3>
                  <ResponsiveContainer width="100%" height={Math.max(120, data.byDoctor!.length * 40)}>
                    <BarChart
                      layout="vertical"
                      data={data.byDoctor!.map((r) => ({ name: r.doctorName, count: r.count }))}
                      margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11, fill: "#9ca3af" }} tickLine={false} axisLine={false} allowDecimals={false} />
                      <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: "#374151" }} tickLine={false} axisLine={false} width={120} />
                      <Tooltip
                        contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb", fontSize: 12 }}
                        formatter={(val: unknown) => [String(val ?? ""), "Patients"]}
                      />
                      <Bar dataKey="count" fill="#2E7D32" radius={[0, 4, 4, 0]} maxBarSize={28} />
                    </BarChart>
                  </ResponsiveContainer>
                </motion.div>
              )}

              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-gray-700">By Doctor</h3>
                <TableWrapper headers={["Doctor", "Patients Seen"]}>
                  {data.byDoctor!.map((row) => (
                    <tr key={row.doctorId} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 text-gray-800 font-medium">{row.doctorName}</td>
                      <td className="px-4 py-3 tabular-nums text-gray-600">{row.count}</td>
                    </tr>
                  ))}
                </TableWrapper>
              </div>
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-gray-400">No data available for the selected date.</p>
      )}
    </div>
  );
}

// ── Revenue Tab ───────────────────────────────────────────────────────────────

function RevenueTab({ hospitalId }: { hospitalId: string }) {
  const [from, setFrom] = useState(firstOfMonth());
  const [to, setTo] = useState(today());

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["report-revenue", hospitalId, from, to],
    queryFn: () =>
      apiCall<{ data: RevenueReport }>(
        "reports",
        "GET",
        `/hospitals/${hospitalId}/reports/revenue`,
        { from, to }
      ).then((r) => r.data),
    staleTime: 60_000,
    enabled: !!from && !!to,
  });

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 flex-wrap">
        <DateRangePicker
          from={from}
          to={to}
          onFromChange={setFrom}
          onToChange={setTo}
        />
        {isFetching && <RefreshCw className="h-3.5 w-3.5 text-gray-400 animate-spin" />}
      </div>

      {isLoading ? (
        <SectionSkeleton />
      ) : data ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label="Total Revenue"
              value={formatINR(data.totalRevenue)}
              color="text-gray-900"
            />
            <StatCard
              label="Paid"
              value={formatINR(data.paidAmount)}
              color="text-green-700"
            />
            <StatCard
              label="Pending"
              value={formatINR(data.pendingAmount)}
              color="text-red-600"
            />
          </div>

          {data.byDay && data.byDay.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="space-y-2"
            >
              <h3 className="text-sm font-semibold text-gray-700">Revenue Trend</h3>
              <div className="bg-white rounded-xl border shadow-sm p-5">
                <ResponsiveContainer width="100%" height={200}>
                  <AreaChart
                    data={data.byDay.map((d) => ({
                      label: (() => { try { return format(new Date(d.date), "dd MMM"); } catch { return d.date; } })(),
                      revenue: d.revenue,
                      paid: d.paid,
                      pending: d.pending,
                    }))}
                    margin={{ top: 4, right: 8, left: 0, bottom: 0 }}
                  >
                    <defs>
                      <linearGradient id="rptRevGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2E7D32" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#2E7D32" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="rptPaidGrad" x1="0" y1="0" x2="0" y2="1">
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
                        name === "revenue" ? "Revenue" : name === "paid" ? "Paid" : "Pending",
                      ]}
                    />
                    <Area type="monotone" dataKey="revenue" stroke="#2E7D32" strokeWidth={2} fill="url(#rptRevGrad)" dot={false} />
                    <Area type="monotone" dataKey="paid" stroke="#1565C0" strokeWidth={1.5} fill="url(#rptPaidGrad)" dot={false} strokeDasharray="4 2" />
                  </AreaChart>
                </ResponsiveContainer>
                <div className="flex items-center gap-4 mt-1 justify-end">
                  <div className="flex items-center gap-1.5 text-xs text-gray-400">
                    <span className="inline-block h-0.5 w-4 rounded-full bg-[#2E7D32]" />Revenue
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-gray-400">
                    <span className="inline-block h-0.5 w-4 rounded-full bg-[#1565C0] opacity-70" />Paid
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {data.byDay && data.byDay.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-gray-700">Daily Breakdown</h3>
              <TableWrapper headers={["Date", "Revenue", "Paid", "Pending"]}>
                {data.byDay.map((row) => (
                  <tr key={row.date} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 tabular-nums text-gray-600 whitespace-nowrap">
                      {safeFormat(row.date, "dd MMM yyyy")}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-gray-800 font-medium">
                      {formatINR(row.revenue)}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-green-700 font-medium">
                      {formatINR(row.paid)}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-red-600 font-medium">
                      {formatINR(row.pending)}
                    </td>
                  </tr>
                ))}
              </TableWrapper>
            </div>
          )}
        </div>
      ) : (
        <p className="text-sm text-gray-400">No revenue data for the selected range.</p>
      )}
    </div>
  );
}

// ── Doctors Tab ───────────────────────────────────────────────────────────────

function DoctorsTab({ hospitalId }: { hospitalId: string }) {
  const [from, setFrom] = useState(firstOfMonth());
  const [to, setTo] = useState(today());

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["report-doctor-load", hospitalId, from, to],
    queryFn: () =>
      apiCall<{ data: DoctorLoadReport[] }>(
        "reports",
        "GET",
        `/hospitals/${hospitalId}/reports/doctor-load`,
        { from, to }
      ).then((r) => r.data),
    staleTime: 60_000,
    enabled: !!from && !!to,
  });

  const rows = data ?? [];

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 flex-wrap">
        <DateRangePicker
          from={from}
          to={to}
          onFromChange={setFrom}
          onToChange={setTo}
        />
        {isFetching && <RefreshCw className="h-3.5 w-3.5 text-gray-400 animate-spin" />}
      </div>

      {isLoading ? (
        <SectionSkeleton />
      ) : (
        <div className="space-y-5">
          {rows.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: "easeOut" }}
              className="bg-white rounded-xl border shadow-sm p-5"
            >
              <h3 className="text-sm font-semibold text-gray-700 mb-3">Consultations by Doctor</h3>
              <ResponsiveContainer width="100%" height={Math.max(160, rows.length * 42)}>
                <BarChart
                  layout="vertical"
                  data={rows.map((r) => ({ name: r.doctorName, count: r.totalConsultations }))}
                  margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#9ca3af" }} tickLine={false} axisLine={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: "#374151" }} tickLine={false} axisLine={false} width={120} />
                  <Tooltip
                    contentStyle={{ borderRadius: "8px", border: "1px solid #e5e7eb", fontSize: 12 }}
                    formatter={(val: unknown) => [String(val ?? ""), "Consultations"]}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={28}>
                    {rows.map((_, i) => (
                      <Cell key={i} fill={i % 2 === 0 ? "#2E7D32" : "#43A047"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </motion.div>
          )}

          <TableWrapper headers={["Doctor", "Total Consultations", "Avg Per Day"]}>
            {rows.length === 0 ? (
              <EmptyRow cols={3} message="No doctor activity for the selected range." />
            ) : (
              rows.map((row) => (
                <tr key={row.doctorId} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-gray-800 font-medium">{row.doctorName}</td>
                  <td className="px-4 py-3 tabular-nums text-gray-600">{row.totalConsultations}</td>
                  <td className="px-4 py-3 tabular-nums text-gray-600">
                    {typeof row.avgPerDay === "number" ? row.avgPerDay.toFixed(1) : "—"}
                  </td>
                </tr>
              ))
            )}
          </TableWrapper>
        </div>
      )}
    </div>
  );
}

// ── Inventory Tab ─────────────────────────────────────────────────────────────

function InventoryTab({ hospitalId }: { hospitalId: string }) {
  const { data: lowStockData, isLoading: lowStockLoading } = useQuery({
    queryKey: ["report-low-stock", hospitalId],
    queryFn: () =>
      apiCall<{ data: LowStockItem[] }>(
        "reports",
        "GET",
        `/hospitals/${hospitalId}/reports/low-stock`
      ).then((r) => r.data),
    staleTime: 5 * 60_000,
  });

  const { data: expiryData, isLoading: expiryLoading } = useQuery({
    queryKey: ["report-expiry", hospitalId],
    queryFn: () =>
      apiCall<{ data: ExpiryItem[] }>(
        "reports",
        "GET",
        `/hospitals/${hospitalId}/reports/expiry`,
        { days: 30 }
      ).then((r) => r.data),
    staleTime: 5 * 60_000,
  });

  const lowStock = lowStockData ?? [];
  const expiry = expiryData ?? [];

  return (
    <div className="space-y-8">
      {/* Low Stock */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-gray-700">Low Stock Items</h3>
          {!lowStockLoading && lowStock.length > 0 && (
            <span className="inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-xs font-medium text-red-700">
              {lowStock.length} items
            </span>
          )}
        </div>

        {lowStockLoading ? (
          <SectionSkeleton />
        ) : (
          <TableWrapper headers={["Item", "Current Stock", "Reorder Level"]}>
            {lowStock.length === 0 ? (
              <EmptyRow cols={3} message="All items are sufficiently stocked." />
            ) : (
              lowStock.map((item) => (
                <tr key={item.itemId} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-gray-800 font-medium">{item.name}</td>
                  <td className="px-4 py-3 tabular-nums">
                    <span className="text-red-600 font-semibold">{item.currentStock}</span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-gray-500">{item.reorderLevel}</td>
                </tr>
              ))
            )}
          </TableWrapper>
        )}
      </div>

      {/* Expiring Soon */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-semibold text-gray-700">Expiring Within 30 Days</h3>
          {!expiryLoading && expiry.length > 0 && (
            <span className="inline-flex items-center rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-700">
              {expiry.length} items
            </span>
          )}
        </div>

        {expiryLoading ? (
          <SectionSkeleton />
        ) : (
          <TableWrapper headers={["Item", "Expiry Date", "Current Stock"]}>
            {expiry.length === 0 ? (
              <EmptyRow cols={3} message="No items expiring within 30 days." />
            ) : (
              expiry.map((item) => (
                <tr key={item.itemId} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 text-gray-800 font-medium">{item.name}</td>
                  <td className="px-4 py-3 tabular-nums text-yellow-700 font-medium whitespace-nowrap">
                    {safeFormat(item.expiryDate, "dd MMM yyyy")}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-gray-600">{item.currentStock}</td>
                </tr>
              ))
            )}
          </TableWrapper>
        )}
      </div>
    </div>
  );
}

// ── Page Content ──────────────────────────────────────────────────────────────

function ReportsContent({ hospitalId }: { hospitalId: string }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
        <p className="text-sm text-gray-500 mt-0.5">Hospital performance and operational insights</p>
      </div>

      <Tabs defaultValue="overview">
        <TabsList variant="line" className="border-b w-full justify-start rounded-none pb-0 h-auto overflow-x-auto">
          <TabsTrigger value="overview">
            <Users className="h-3.5 w-3.5" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="revenue">
            <DollarSign className="h-3.5 w-3.5" />
            Revenue
          </TabsTrigger>
          <TabsTrigger value="doctors">
            <TrendingUp className="h-3.5 w-3.5" />
            Doctors
          </TabsTrigger>
          <TabsTrigger value="inventory">
            <Package className="h-3.5 w-3.5" />
            Inventory
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="pt-5">
          <OverviewTab hospitalId={hospitalId} />
        </TabsContent>

        <TabsContent value="revenue" className="pt-5">
          <RevenueTab hospitalId={hospitalId} />
        </TabsContent>

        <TabsContent value="doctors" className="pt-5">
          <DoctorsTab hospitalId={hospitalId} />
        </TabsContent>

        <TabsContent value="inventory" className="pt-5">
          <InventoryTab hospitalId={hospitalId} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function ReportsPage() {
  const user = useAuthStore((s) => s.user);
  if (!user) return null;
  return <ReportsContent hospitalId={user.hospitalId} />;
}
