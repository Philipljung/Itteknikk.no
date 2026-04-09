"use client";

import { FileText, Download } from "lucide-react";
import type { KundeMedObjekter } from "@/types";
import { genererProduktarkPDF } from "@/lib/pdf";
import { eksporterExcelKunde } from "@/lib/excel";

interface Props {
  kunde: KundeMedObjekter;
}

export default function ProduktarkHandlinger({ kunde }: Props) {
  return (
    <div className="flex gap-2">
      <button
        onClick={() => eksporterExcelKunde(kunde)}
        disabled={kunde.objekter.length === 0}
        className="flex items-center gap-1.5 border border-gray-300 hover:border-brand-500 hover:bg-brand-50 text-gray-700 font-medium px-3 py-2 rounded-lg transition-colors text-sm disabled:opacity-40"
      >
        <Download className="w-4 h-4" />
        Excel
      </button>
      <button
        onClick={() => genererProduktarkPDF(kunde)}
        disabled={kunde.objekter.length === 0}
        className="flex items-center gap-1.5 bg-green-600 hover:bg-green-700 text-white font-medium px-3 py-2 rounded-lg transition-colors text-sm disabled:opacity-40"
      >
        <FileText className="w-4 h-4" />
        Last ned PDF
      </button>
    </div>
  );
}
