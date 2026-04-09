import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { KundeMedObjekter, Objekt } from "@/types";
import { beregnLeie, formatKr, formatDato } from "@/lib/utils";
import ProduktarkHandlinger from "@/components/ProduktarkHandlinger";

interface Props {
  params: Promise<{ id: string }>;
}

function effektivSats(obj: Objekt, kundeLeiesats: number): number {
  return obj.leiesats_override ?? kundeLeiesats;
}

export default async function ProduktarkPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  // Last inn objekter med produktlinjer (for merknader)
  const { data: kunde } = await supabase
    .from("kunder")
    .select("*, objekter(*, varelinjer(*))")
    .eq("id", id)
    .single();

  if (!kunde) notFound();

  const objekter: Objekt[] = (kunde.objekter ?? [])
    .filter((o: Objekt) => !o.deleted_at)
    .sort((a: Objekt, b: Objekt) =>
      a.objektnummer.localeCompare(b.objektnummer, "nb", { numeric: true })
    );

  const sumVerdi = objekter.reduce((s, o) => s + o.verdi, 0);
  const sumLeie = objekter.reduce(
    (s, o) => s + beregnLeie(o.verdi, effektivSats(o, kunde.leiesats)),
    0
  );

  const kundeMedObjekter: KundeMedObjekter = {
    ...kunde,
    objekter,
    sum_verdi: sumVerdi,
    sum_leie: sumLeie,
  };

  const datoer = objekter.map((o) => o.utlevert_dato).filter(Boolean).sort();
  const brukere = [
    ...new Set(objekter.map((o) => o.bruker).filter(Boolean)),
  ] as string[];

  // Samle merknader: alle produktlinjer med referanse
  type MerknadLinje = { objektnummer: string; referanse: string; belop: number };
  const merknader: MerknadLinje[] = [];
  for (const obj of objekter) {
    for (const vl of (obj.varelinjer ?? [])) {
      if (vl.referanse?.trim()) {
        merknader.push({
          objektnummer: obj.objektnummer,
          referanse: vl.referanse.trim(),
          belop: vl.pris * vl.antall,
        });
      }
    }
  }

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <Link
            href={`/kunder/${id}`}
            className="flex items-center gap-1 text-gray-500 hover:text-brand-700 text-sm"
          >
            <ArrowLeft className="w-4 h-4" />
            Tilbake til kunde
          </Link>
          <ProduktarkHandlinger kunde={kundeMedObjekter} />
        </div>

        <div id="produktark" className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          {/* Header */}
          <div className="bg-brand-900 text-white px-6 py-4">
            <div className="text-xs uppercase tracking-widest text-brand-100 mb-1">
              IT Teknikk AS – Produktark
            </div>
            <div className="text-xl font-bold">{kunde.firmanavn}</div>
          </div>

          {/* Info-grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-0 border-b border-gray-100">
            <InfoFelt label="Firma" verdi={kunde.firmanavn} />
            <InfoFelt
              label="Utlevert første gang"
              verdi={datoer[0] ? formatDato(datoer[0]) : "–"}
            />
            <InfoFelt label="Antall objekter" verdi={String(objekter.length)} />
            <InfoFelt label="Leiebeløp/mnd" verdi={formatKr(sumLeie)} fremhev />
            <InfoFelt
              label="Bruker(e)"
              verdi={brukere.length > 0 ? brukere.join(", ") : "–"}
            />
          </div>

          {/* Hoved­tabell */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider border-b border-gray-200">
                  <th className="text-left px-5 py-3">Objektnr</th>
                  <th className="text-left px-5 py-3">Produkt</th>
                  <th className="text-left px-5 py-3">Bruker</th>
                  <th className="text-left px-5 py-3">Verdi</th>
                  <th className="text-left px-5 py-3">Månedsleie</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {objekter.map((obj) => (
                  <tr key={obj.id} className="hover:bg-gray-50">
                    <td className="px-5 py-3 font-mono text-gray-600 text-xs">
                      {obj.objektnummer}
                    </td>
                    <td className="px-5 py-3">
                      <div className="font-medium text-gray-800">{obj.produkt_type}</div>
                      <div className="text-xs text-gray-400">{obj.produktnavn}</div>
                    </td>
                    <td className="px-5 py-3 text-gray-600">
                      {obj.bruker ?? <span className="text-gray-300">–</span>}
                    </td>
                    <td className="px-5 py-3 text-gray-800">{formatKr(obj.verdi)}</td>
                    <td className="px-5 py-3 font-semibold text-brand-700">
                      {formatKr(beregnLeie(obj.verdi, effektivSats(obj, kunde.leiesats)))}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-gray-50 font-bold border-t-2 border-gray-200">
                  <td colSpan={3} className="px-5 py-3 text-right text-gray-500 text-sm">
                    Sum
                  </td>
                  <td className="px-5 py-3 text-gray-800">{formatKr(sumVerdi)}</td>
                  <td className="px-5 py-3 text-brand-700">{formatKr(sumLeie)}</td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Merknader */}
          {merknader.length > 0 && (
            <div className="border-t border-gray-200 p-6">
              <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
                Merknader
              </h3>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-xs text-gray-400 uppercase tracking-wider">
                    <th className="text-left pb-2">Objektnr</th>
                    <th className="text-left pb-2">Referanse</th>
                    <th className="text-left pb-2">Beløp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {merknader.map((m, i) => (
                    <tr key={i}>
                      <td className="py-2 font-mono text-gray-600 text-xs">{m.objektnummer}</td>
                      <td className="py-2 text-gray-700">{m.referanse}</td>
                      <td className="py-2 text-gray-700">{formatKr(m.belop)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </>
  );
}

function InfoFelt({
  label,
  verdi,
  fremhev,
}: {
  label: string;
  verdi: string;
  fremhev?: boolean;
}) {
  return (
    <div className="px-5 py-4 border-b border-r border-gray-100 last:border-r-0">
      <div className="text-xs text-gray-400 uppercase tracking-wide mb-1">{label}</div>
      <div className={`font-semibold ${fremhev ? "text-brand-700 text-lg" : "text-gray-800"}`}>
        {verdi}
      </div>
    </div>
  );
}
