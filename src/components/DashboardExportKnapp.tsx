"use client";

import { Download } from "lucide-react";
import type { KundeMedObjekter } from "@/types";
import { eksporterExcel } from "@/lib/excel";

interface Props {
  kunder: KundeMedObjekter[];
}

export default function DashboardExportKnapp({ kunder }: Props) {
  return (
    <button
      onClick={() => eksporterExcel(kunder)}
      disabled={kunder.length === 0}
      className="flex items-center gap-2 bg-white border border-gray-300 hover:border-brand-500 hover:bg-brand-50 text-gray-700 font-medium px-4 py-2 rounded-lg transition-colors disabled:opacity-40"
    >
      <Download className="w-4 h-4" />
      Eksporter Excel
    </button>
  );
}
