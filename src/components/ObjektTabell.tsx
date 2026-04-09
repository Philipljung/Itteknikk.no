"use client";

import Link from "next/link";
import { Pencil, Trash2, FileText } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Objekt, Kunde, Varelinje } from "@/types";
import { formatKr, formatDato, beregnLeie } from "@/lib/utils";
import { genererProduktarkObjekt } from "@/lib/pdf";

interface Props {
  objekter: Objekt[];
  kunde: Kunde;
  visHandlinger?: boolean;
}

function effektivSats(obj: Objekt, kundeLeiesats: number): number {
  return obj.leiesats_override ?? kundeLeiesats;
}

export default function ObjektTabell({ objekter, kunde, visHandlinger = false }: Props) {
  if (objekter.length === 0) {
    return (
      <p className="text-gray-500 text-sm italic py-4">
        Ingen objekter registrert ennå.
      </p>
    );
  }

  const sumVerdi = objekter.reduce((s, o) => s + o.verdi, 0);
  const sumLeie = objekter.reduce(
    (s, o) => s + beregnLeie(o.verdi, effektivSats(o, kunde.leiesats)),
    0
  );

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
            <th className="text-left px-4 py-3 rounded-tl-lg">Objektnr</th>
            <th className="text-left px-4 py-3">Produkt</th>
            <th className="text-left px-4 py-3">Bruker</th>
            <th className="text-left px-4 py-3">Type</th>
            <th className="text-left px-4 py-3">Utlevert</th>
            <th className="text-right px-4 py-3">Verdi</th>
            <th className="text-right px-4 py-3">Sats</th>
            <th className="text-right px-4 py-3">Leie/mnd</th>
            {visHandlinger && <th className="px-4 py-3 rounded-tr-lg"></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {objekter.map((obj) => {
            const sats = effektivSats(obj, kunde.leiesats);
            const erOverstyrt = obj.leiesats_override != null;
            return (
              <tr key={obj.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 font-mono text-gray-600">
                  {obj.objektnummer}
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-gray-800">{obj.produkt_type}</div>
                  <div className="text-xs text-gray-400">{obj.produktnavn}</div>
                </td>
                <td className="px-4 py-3 text-gray-600">
                  {obj.bruker ?? <span className="text-gray-300">–</span>}
                </td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    obj.type === "serviceavtale"
                      ? "bg-purple-50 text-purple-700"
                      : "bg-blue-50 text-blue-700"
                  }`}>
                    {obj.type === "serviceavtale" ? "Service" : "Leasing"}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-600">
                  {obj.utlevert_dato ? formatDato(obj.utlevert_dato) : <span className="text-gray-300">–</span>}
                </td>
                <td className="px-4 py-3 text-right text-gray-800">
                  {formatKr(obj.verdi)}
                </td>
                <td className="px-4 py-3 text-right">
                  <span className={erOverstyrt ? "text-amber-600 font-medium" : "text-gray-500"}>
                    {sats}%
                  </span>
                  {erOverstyrt && (
                    <span className="ml-1 text-xs text-amber-400" title="Overstyrt leiesats">★</span>
                  )}
                </td>
                <td className="px-4 py-3 text-right font-semibold text-brand-700">
                  {formatKr(beregnLeie(obj.verdi, sats))}
                </td>
                {visHandlinger && (
                  <td className="px-4 py-3">
                    <ObjektHandlinger
                      objekt={obj}
                      kundeId={kunde.id}
                      kundeLeiesats={kunde.leiesats}
                      kundeNavn={kunde.firmanavn}
                    />
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
        <tfoot>
          <tr className="bg-gray-50 font-bold text-gray-800 border-t-2 border-gray-200">
            <td colSpan={5} className="px-4 py-3 text-right text-gray-500">
              Sum
            </td>
            <td className="px-4 py-3 text-right">{formatKr(sumVerdi)}</td>
            <td className="px-4 py-3"></td>
            <td className="px-4 py-3 text-right text-brand-700">
              {formatKr(sumLeie)}
            </td>
            {visHandlinger && <td className="px-4 py-3"></td>}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function ObjektHandlinger({
  objekt,
  kundeId,
  kundeLeiesats,
  kundeNavn,
}: {
  objekt: Objekt;
  kundeId: string;
  kundeLeiesats: number;
  kundeNavn: string;
}) {
  const [bekreft, setBekreft] = useState(false);
  const [sletter, setSletter] = useState(false);
  const [generererPDF, setGenerererPDF] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  async function slettObjekt() {
    setSletter(true);
    await supabase
      .from("objekter")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", objekt.id);
    router.refresh();
  }

  async function lastNedProduktark() {
    setGenerererPDF(true);
    const { data } = await supabase
      .from("varelinjer")
      .select("*")
      .eq("objekt_id", objekt.id)
      .order("sort_order", { ascending: true });
    const varelinjer: Varelinje[] = data ?? [];
    genererProduktarkObjekt(objekt, kundeLeiesats, kundeNavn, varelinjer);
    setGenerererPDF(false);
  }

  return (
    <div className="flex items-center gap-1 justify-end">
      <button
        onClick={lastNedProduktark}
        disabled={generererPDF}
        className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded transition-colors disabled:opacity-50"
        title="Last ned produktark"
      >
        <FileText className="w-4 h-4" />
      </button>

      <Link
        href={`/kunder/${kundeId}/objekt/${objekt.id}/rediger`}
        className="p-1.5 text-gray-400 hover:text-brand-700 hover:bg-brand-50 rounded transition-colors"
        title="Rediger"
      >
        <Pencil className="w-4 h-4" />
      </Link>

      {!bekreft ? (
        <button
          onClick={() => setBekreft(true)}
          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
          title="Slett"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      ) : (
        <div className="flex items-center gap-1">
          <button
            onClick={slettObjekt}
            disabled={sletter}
            className="text-xs bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded transition-colors disabled:opacity-50"
          >
            {sletter ? "..." : "Ja, slett"}
          </button>
          <button
            onClick={() => setBekreft(false)}
            className="text-xs text-gray-500 hover:text-gray-700 px-2 py-1"
          >
            Avbryt
          </button>
        </div>
      )}
    </div>
  );
}
