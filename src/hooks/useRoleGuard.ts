import { useAuthStore } from "@/store/auth.store";
import type { Role } from "@/store/auth.store";

export function useRoleGuard() {
  const user = useAuthStore((s) => s.user);
  const role = user?.role;

  return {
    role,
    isAdmin: ["SUPER_ADMIN", "HOSPITAL_ADMIN"].includes(role ?? ""),
    isSuperAdmin: role === "SUPER_ADMIN",
    isDoctor: ["SUPER_ADMIN", "HOSPITAL_ADMIN", "DOCTOR", "ASSISTANT_DOCTOR"].includes(role ?? ""),
    isReceptionist: role === "RECEPTIONIST",
    hasRole: (roles: Role[]) => roles.includes(role as Role),
  };
}
