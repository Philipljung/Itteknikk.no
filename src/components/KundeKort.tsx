import Link from "next/link";
import { Building2, User, TrendingUp, Package } from "lucide-react";
import type { KundeMedObjekter } from "@/types";
import { formatKr } from "@/lib/utils";

interface Props {
  kunde: KundeMedObjekter;
}

export default function KundeKort({ kunde }: Props) {
  return (
    <Link
      href={`/kunder/${kunde.id}`}
      className="block bg-white rounded-xl shadow-sm border border-gray-100 hover:shadow-md hover:border-brand-500 transition-all p-5"
    >
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="flex items-center gap-2 text-brand-700 font-semibold text-lg">
            <Building2 className="w-5 h-5" />
            {kunde.firmanavn}
          </div>
          <div className="flex items-center gap-1 text-gray-500 text-sm mt-1">
            <User className="w-4 h-4" />
            {kunde.brukernavn}
          </div>
        </div>
        <span className="flex items-center gap-1 bg-brand-50 text-brand-700 text-sm font-medium px-2 py-1 rounded-full">
          <TrendingUp className="w-3 h-3" />
          {kunde.leiesats}%
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-gray-100">
        <div className="text-center">
          <div className="flex items-center justify-center gap-1 text-gray-400 text-xs mb-1">
            <Package className="w-3 h-3" />
            Objekter
          </div>
          <div className="font-semibold text-gray-800">
            {kunde.objekter.length}
          </div>
        </div>
        <div className="text-center">
          <div className="text-gray-400 text-xs mb-1">Sum verdi</div>
          <div className="font-semibold text-gray-800">
            {formatKr(kunde.sum_verdi)}
          </div>
        </div>
        <div className="text-center">
          <div className="text-gray-400 text-xs mb-1">Pr. mnd</div>
          <div className="font-semibold text-brand-700">
            {formatKr(kunde.sum_leie)}
          </div>
        </div>
      </div>
    </Link>
  );
}
