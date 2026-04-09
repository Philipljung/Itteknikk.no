"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { Search, ExternalLink } from "lucide-react";

interface SokResultat {
  id: string;
  objektnummer: string;
  produkt_type: string;
  modell: string;
  bruker: string | null;
  kunde_id: string;
  kunde_firmanavn: string;
}

export default function SokPage() {
  const [query, setQuery] = useState("");
  const [resultater, setResultater] = useState<SokResultat[]>([]);
  const [laster, setLaster] = useState(false);
  const supabase = createClient();

  const sok = useCallback(
    async (q: string) => {
      if (!q.trim()) {
        setResultater([]);
        return;
      }
      setLaster(true);

      const { data } = await supabase
        .from("objekter")
        .select("id, objektnummer, produkt_type, modell, bruker, kunde_id, kunder(firmanavn)")
        .or(
          `objektnummer.ilike.%${q}%,produktnavn.ilike.%${q}%,produkt_type.ilike.%${q}%`
        )
        .is("deleted_at", null)
        .order("objektnummer", { ascending: true })
        .limit(50);

      setResultater(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (data ?? []).map((r: any) => ({
          id: r.id,
          objektnummer: r.objektnummer,
          produkt_type: r.produkt_type,
          modell: r.modell,
          bruker: r.bruker,
          kunde_id: r.kunde_id,
          kunde_firmanavn: r.kunder?.firmanavn ?? "–",
        }))
      );
      setLaster(false);
    },
    [supabase]
  );

  useEffect(() => {
    const timer = setTimeout(() => sok(query), 250);
    return () => clearTimeout(timer);
  }, [query, sok]);

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Søk i objekter</h1>

        <div className="relative mb-6">
          <Search className="absolute left-3 top-3 w-5 h-5 text-gray-400" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Søk på objektnummer, modell eller produkttype..."
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 text-base"
          />
          {laster && (
            <span className="absolute right-3 top-3 text-gray-400 text-sm">Søker...</span>
          )}
        </div>

        {query.trim() && !laster && resultater.length === 0 && (
          <p className="text-gray-500 text-sm py-4">
            Ingen treff på «{query}».
          </p>
        )}

        {resultater.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                  <th className="text-left px-4 py-3">Objektnr</th>
                  <th className="text-left px-4 py-3">Produkt</th>
                  <th className="text-left px-4 py-3">Bruker</th>
                  <th className="text-left px-4 py-3">Kunde</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {resultater.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-gray-600">{r.objektnummer}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-800">{r.produkt_type}</div>
                      <div className="text-xs text-gray-400">{r.modell}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{r.bruker ?? <span className="text-gray-300">–</span>}</td>
                    <td className="px-4 py-3 text-gray-700">{r.kunde_firmanavn}</td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/kunder/${r.kunde_id}/objekt/${r.id}/rediger`}
                        className="inline-flex items-center gap-1 text-brand-700 hover:text-brand-900 text-xs font-medium"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Åpne
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-4 py-2 text-xs text-gray-400 border-t border-gray-100">
              {resultater.length} treff
            </div>
          </div>
        )}

        {!query.trim() && (
          <p className="text-gray-400 text-sm text-center py-12">
            Skriv inn søkeord for å finne objekter på tvers av alle kunder.
          </p>
        )}
      </main>
    </>
  );
}
