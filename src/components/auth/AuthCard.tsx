import { Leaf } from "lucide-react";

export function AuthCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full max-w-md bg-white rounded-2xl shadow-xl shadow-green-100 border border-green-100 p-8">
      <div className="flex flex-col items-center gap-1 mb-8">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2E7D32]">
            <Leaf className="h-5 w-5 text-white" />
          </div>
          <span className="text-2xl font-bold tracking-tight text-gray-900">
            AyurMedi
          </span>
        </div>
        <p className="text-xs text-gray-400 tracking-wider uppercase font-medium">
          Powered by Mitram Ayurveda
        </p>
      </div>
      {children}
    </div>
  );
}
