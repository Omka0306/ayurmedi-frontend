"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  UserRound,
  Stethoscope,
  FileText,
  Leaf,
  Receipt,
  Package,
  BarChart3,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore, type Role } from "@/store/auth.store";
import { useUIStore } from "@/store/ui.store";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

// ── Role helpers ──────────────────────────────────────────────────────────────
const DOCTOR_ROLES: Role[] = [
  "SUPER_ADMIN",
  "HOSPITAL_ADMIN",
  "DOCTOR",
  "ASSISTANT_DOCTOR",
];
const ADMIN_ROLES: Role[] = ["SUPER_ADMIN", "HOSPITAL_ADMIN"];

// ── Nav config ────────────────────────────────────────────────────────────────
type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: Role[];
};

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/queue", label: "Queue", icon: Users },
  { href: "/patients", label: "Patients", icon: UserRound },
  {
    href: "/consultations",
    label: "Consultations",
    icon: Stethoscope,
    roles: DOCTOR_ROLES,
  },
  {
    href: "/prescriptions",
    label: "Prescriptions",
    icon: FileText,
    roles: DOCTOR_ROLES,
  },
  {
    href: "/panchakarma",
    label: "Panchakarma",
    icon: Leaf,
    roles: DOCTOR_ROLES,
  },
  { href: "/billing", label: "Billing", icon: Receipt, roles: ADMIN_ROLES },
  { href: "/inventory", label: "Inventory", icon: Package, roles: ADMIN_ROLES },
  { href: "/reports", label: "Reports", icon: BarChart3, roles: ADMIN_ROLES },
  { href: "/settings", label: "Settings", icon: Settings, roles: ADMIN_ROLES },
];

// Bottom-nav items shown on mobile (icon-only)
const MOBILE_NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/queue", label: "Queue", icon: Users },
  { href: "/patients", label: "Patients", icon: UserRound },
  {
    href: "/consultations",
    label: "Consult",
    icon: Stethoscope,
    roles: DOCTOR_ROLES,
  },
  { href: "/billing", label: "Billing", icon: Receipt, roles: ADMIN_ROLES },
  { href: "/settings", label: "Settings", icon: Settings, roles: ADMIN_ROLES },
];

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

// ── NavLink ───────────────────────────────────────────────────────────────────
function NavLink({
  item,
  collapsed,
}: {
  item: NavItem;
  collapsed: boolean;
}) {
  const pathname = usePathname();
  const isActive =
    pathname === item.href || pathname.startsWith(item.href + "/");

  const linkEl = (
    <Link
      href={item.href}
      className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150",
        "hover:bg-[#E8F5E9] hover:text-[#2E7D32]",
        isActive
          ? "bg-[#E8F5E9] text-[#2E7D32] font-semibold"
          : "text-gray-600",
        collapsed && "justify-center px-0"
      )}
    >
      <item.icon
        className={cn(
          "h-5 w-5 shrink-0",
          isActive ? "text-[#2E7D32]" : "text-gray-500"
        )}
      />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );

  if (collapsed) {
    return (
      <Tooltip>
        {/* base-ui: render as span with display:contents to avoid wrapping a <button> around a <Link> */}
        <TooltipTrigger render={<span className="contents" />}>
          {linkEl}
        </TooltipTrigger>
        <TooltipContent side="right" className="font-medium">
          {item.label}
        </TooltipContent>
      </Tooltip>
    );
  }

  return linkEl;
}

// ── Mobile nav ───────────────────────────────────────────────────────────────
function MobileNavItem({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const isActive =
    pathname === item.href || pathname.startsWith(item.href + "/");
  return (
    <Link
      href={item.href}
      className={cn(
        "flex flex-col items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium transition-colors",
        isActive ? "text-[#2E7D32]" : "text-gray-500"
      )}
    >
      <item.icon
        className={cn("h-5 w-5", isActive ? "text-[#2E7D32]" : "text-gray-400")}
      />
      <span>{item.label}</span>
    </Link>
  );
}

function MobileNav({ items }: { items: NavItem[] }) {
  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 flex h-16 items-center justify-around border-t bg-white px-1 shadow-[0_-1px_3px_rgba(0,0,0,0.08)]">
      {items.map((item) => (
        <MobileNavItem key={item.href} item={item} />
      ))}
    </nav>
  );
}

// ── Sidebar ───────────────────────────────────────────────────────────────────
export function Sidebar() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const { sidebarCollapsed, toggleSidebar } = useUIStore();

  const role = user?.role;

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || (role && item.roles.includes(role))
  );

  const visibleMobileItems = MOBILE_NAV_ITEMS.filter(
    (item) => !item.roles || (role && item.roles.includes(role))
  ).slice(0, 5);

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <>
      {/* ── Desktop sidebar ── */}
      <aside
        className={cn(
          "hidden md:flex flex-col h-screen border-r bg-white relative transition-all duration-300 ease-in-out shrink-0",
          sidebarCollapsed ? "w-16" : "w-60"
        )}
      >
        {/* Logo */}
        <div
          className={cn(
            "flex h-14 items-center border-b px-4 gap-2 overflow-hidden",
            sidebarCollapsed && "justify-center px-0"
          )}
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2E7D32]">
            <Leaf className="h-4 w-4 text-white" />
          </div>
          {!sidebarCollapsed && (
            <span className="font-bold text-gray-900 text-base tracking-tight">
              AyurMedi
            </span>
          )}
        </div>

        {/* Toggle button — floating on sidebar edge */}
        <button
          onClick={toggleSidebar}
          className={cn(
            "absolute -right-3 top-[3.25rem] z-10 flex h-6 w-6 items-center justify-center rounded-full border bg-white shadow-sm text-gray-500 hover:text-[#2E7D32] hover:border-[#2E7D32] transition-colors"
          )}
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>

        {/* Navigation */}
        <nav
          className={cn(
            "flex-1 overflow-y-auto py-4 space-y-0.5",
            sidebarCollapsed ? "px-2" : "px-3"
          )}
        >
          {visibleItems.map((item) => (
            <NavLink key={item.href} item={item} collapsed={sidebarCollapsed} />
          ))}
        </nav>

        <Separator />

        {/* User section */}
        <div
          className={cn(
            "p-3 space-y-1",
            sidebarCollapsed && "flex flex-col items-center"
          )}
        >
          {user && !sidebarCollapsed && (
            <div className="flex items-center gap-3 px-2 py-2 rounded-lg bg-gray-50 mb-2">
              <Avatar className="h-8 w-8 shrink-0">
                <AvatarFallback className="bg-[#2E7D32] text-white text-xs font-semibold">
                  {initials(user.name || user.email)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-800 truncate">
                  {user.name || user.email.split("@")[0]}
                </p>
                <Badge
                  variant="outline"
                  className="text-[10px] h-4 px-1.5 mt-0.5 border-[#2E7D32] text-[#2E7D32] font-medium"
                >
                  {roleLabel(user.role)}
                </Badge>
              </div>
            </div>
          )}

          {sidebarCollapsed ? (
            <Tooltip>
              <TooltipTrigger
                onClick={handleLogout}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </TooltipTrigger>
              <TooltipContent side="right">Sign Out</TooltipContent>
            </Tooltip>
          ) : (
            <button
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-gray-500 hover:bg-red-50 hover:text-red-600 transition-colors"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              Sign Out
            </button>
          )}
        </div>
      </aside>

      {/* ── Mobile bottom navigation ── */}
      <MobileNav items={visibleMobileItems} />
    </>
  );
}
