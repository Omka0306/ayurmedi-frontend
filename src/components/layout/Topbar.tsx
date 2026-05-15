"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { Bell, ChevronDown, User, KeyRound, LogOut } from "lucide-react";
import { useAuthStore, type Role } from "@/store/auth.store";
import { useHospitalStore } from "@/store/hospital.store";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

function roleLabel(role: Role): string {
  const map: Record<Role, string> = {
    SUPER_ADMIN: "Super Admin",
    HOSPITAL_ADMIN: "Admin",
    DOCTOR: "Doctor",
    ASSISTANT_DOCTOR: "Asst. Doctor",
    RECEPTIONIST: "Receptionist",
  };
  return map[role] ?? role;
}

function initials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

export function Topbar() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const hospital = useHospitalStore((s) => s.hospital);

  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  const displayName = user?.name || user?.email?.split("@")[0] || "";

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b bg-white px-4 md:px-6 gap-4">
      {/* Left — hospital name */}
      <div className="flex items-center gap-2 min-w-0">
        <h1 className="text-sm font-semibold text-gray-800 truncate hidden sm:block">
          {hospital?.name ?? "AyurMedi"}
        </h1>
        {hospital?.city && (
          <span className="text-xs text-gray-400 hidden md:block">
            · {hospital.city}
          </span>
        )}
      </div>

      {/* Right — clock + bell + user menu */}
      <div className="flex items-center gap-2 md:gap-4 shrink-0">
        {/* Live clock */}
        {now && (
          <div className="hidden md:flex flex-col items-end leading-tight">
            <span className="text-xs font-semibold text-gray-700">
              {format(now, "hh:mm a")}
            </span>
            <span className="text-[10px] text-gray-400">
              {format(now, "EEE, dd MMM yyyy")}
            </span>
          </div>
        )}

        {/* Notification bell */}
        <button
          className="relative flex h-8 w-8 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
          aria-label="Notifications"
        >
          <Bell className="h-4.5 w-4.5" />
        </button>

        {/* User dropdown — base-ui: no asChild, DropdownMenuTrigger renders as <button> */}
        <DropdownMenu>
          <DropdownMenuTrigger
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-gray-100 transition-colors outline-none cursor-pointer"
            aria-label="User menu"
          >
            <Avatar className="h-7 w-7">
              <AvatarFallback className="bg-[#2E7D32] text-white text-xs font-semibold">
                {initials(displayName)}
              </AvatarFallback>
            </Avatar>
            <div className="hidden md:flex flex-col items-start leading-tight">
              <span className="text-xs font-semibold text-gray-800 max-w-[120px] truncate">
                {displayName}
              </span>
              {user?.role && (
                <span className="text-[10px] text-gray-400">
                  {roleLabel(user.role)}
                </span>
              )}
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-gray-400 hidden md:block" />
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-0.5">
                <p className="text-sm font-semibold truncate">{displayName}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {user?.email}
                </p>
                {user?.role && (
                  <Badge
                    variant="outline"
                    className="w-fit mt-1 text-[10px] h-4 px-1.5 border-[#2E7D32] text-[#2E7D32]"
                  >
                    {roleLabel(user.role)}
                  </Badge>
                )}
              </div>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            {/* base-ui: no asChild on DropdownMenuItem — use onClick for navigation */}
            <DropdownMenuItem onClick={() => router.push("/settings")}>
              <User className="mr-2 h-4 w-4" />
              Profile
            </DropdownMenuItem>

            <DropdownMenuItem onClick={() => router.push("/forgot-password")}>
              <KeyRound className="mr-2 h-4 w-4" />
              Change Password
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              onClick={handleLogout}
              className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
