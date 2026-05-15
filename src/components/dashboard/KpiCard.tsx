import { TrendingDown, TrendingUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

type Color = "blue" | "green" | "yellow" | "gray" | "red" | "orange" | "teal";

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ComponentType<{ className?: string }>;
  color: Color;
  trend?: number; // positive = up, negative = down
  loading?: boolean;
}

const colorMap: Record<
  Color,
  { border: string; iconBg: string; iconText: string }
> = {
  blue: {
    border: "border-l-blue-500",
    iconBg: "bg-blue-50",
    iconText: "text-blue-600",
  },
  green: {
    border: "border-l-green-500",
    iconBg: "bg-green-50",
    iconText: "text-green-600",
  },
  yellow: {
    border: "border-l-yellow-500",
    iconBg: "bg-yellow-50",
    iconText: "text-yellow-600",
  },
  gray: {
    border: "border-l-gray-400",
    iconBg: "bg-gray-100",
    iconText: "text-gray-600",
  },
  red: {
    border: "border-l-red-500",
    iconBg: "bg-red-50",
    iconText: "text-red-600",
  },
  orange: {
    border: "border-l-orange-500",
    iconBg: "bg-orange-50",
    iconText: "text-orange-600",
  },
  teal: {
    border: "border-l-teal-500",
    iconBg: "bg-teal-50",
    iconText: "text-teal-600",
  },
};

export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  color,
  trend,
  loading,
}: KpiCardProps) {
  const { border, iconBg, iconText } = colorMap[color];

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-l-4 border-l-gray-200 p-5 shadow-sm">
        <div className="flex items-start justify-between">
          <div className="space-y-2 flex-1">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-7 w-20" />
            <Skeleton className="h-3 w-32" />
          </div>
          <Skeleton className="h-10 w-10 rounded-lg shrink-0" />
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "bg-white rounded-xl border border-l-4 p-5 shadow-sm hover:shadow-md transition-shadow",
        border
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider truncate">
            {title}
          </p>
          <p className="mt-1.5 text-2xl font-bold text-gray-900 leading-none">
            {value}
          </p>
          {(subtitle || trend !== undefined) && (
            <div className="mt-2 flex items-center gap-2">
              {trend !== undefined && (
                <span
                  className={cn(
                    "inline-flex items-center gap-0.5 text-xs font-semibold",
                    trend >= 0 ? "text-green-600" : "text-red-500"
                  )}
                >
                  {trend >= 0 ? (
                    <TrendingUp className="h-3 w-3" />
                  ) : (
                    <TrendingDown className="h-3 w-3" />
                  )}
                  {Math.abs(trend)}%
                </span>
              )}
              {subtitle && (
                <p className="text-xs text-gray-400 truncate">{subtitle}</p>
              )}
            </div>
          )}
        </div>

        <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-lg", iconBg)}>
          <Icon className={cn("h-5 w-5", iconText)} />
        </div>
      </div>
    </div>
  );
}
