"use client";

import { useEffect } from "react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { useUIStore } from "@/store/ui.store";
import { useAuthStore } from "@/store/auth.store";
import { useHospitalStore } from "@/store/hospital.store";
import { apiCall } from "@/lib/api";
import type { Hospital } from "@/lib/types";
import { cn } from "@/lib/utils";

function AppShell({ children }: { children: React.ReactNode }) {
  const user = useAuthStore((s) => s.user);
  const setHospital = useHospitalStore((s) => s.setHospital);
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);

  useEffect(() => {
    if (!user?.hospitalId) return;
    apiCall<{ data: Hospital }>("core", "GET", `/hospitals/${user.hospitalId}`)
      .then((res) => setHospital(res.data))
      .catch(() => {
        // Non-critical — topbar shows "AyurMedi" as fallback
      });
  }, [user?.hospitalId, setHospital]);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar />
      <div
        className={cn(
          "flex flex-1 flex-col overflow-hidden min-w-0",
          // On mobile add bottom padding so content isn't hidden under the bottom nav bar
          "pb-16 md:pb-0"
        )}
      >
        <Topbar />
        <main className="flex-1 overflow-y-auto p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <AppShell>{children}</AppShell>
    </ProtectedRoute>
  );
}
  