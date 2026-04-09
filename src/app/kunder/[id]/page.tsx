import { createClient } from "@/lib/supabase/server";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import ObjektTabell from "@/components/ObjektTabell";
import Link from "next/link";
import { ArrowLeft, PlusCircle, Pencil, LayoutList } from "lucide-react";
import type { KundeMedObjekter, Objekt } from "@/types";
import { beregnLeie, formatKr } from "@/lib/utils";
import KundeHandlinger from "@/components/KundeHandlinger";

interface Props {
  params: Promise<{ id: string }>;
}

export default async function KundeDetaljPage({ params }: Props) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: kunde } = await supabase
    .from("kunder")
    .select("*, objekter(*)")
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
    (s, o) => s + beregnLeie(o.verdi, o.leiesats_override ?? kunde.leiesats),
    0
  );

  const kundeMedObjekter: KundeMedObjekter = {
    ...kunde,
    objekter,
    sum_verdi: sumVerdi,
    sum_leie: sumLeie,
  };

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Link
          href="/kunder"
          className="flex items-center gap-1 text-gray-500 hover:text-brand-700 mb-6 text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Tilbake til kunder
        </Link>

        {/* Kundeinfo header */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 mb-6">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {kunde.firmanavn}
              </h1>
              <p className="text-gray-500 mt-1">
                Kontaktperson:{" "}
                <span className="font-medium text-gray-700">
                  {kunde.brukernavn}
                </span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href={`/kunder/${id}/produktark`}
                className="flex items-center gap-1.5 bg-brand-50 border border-brand-200 hover:bg-brand-100 text-brand-700 font-medium px-3 py-2 rounded-lg transition-colors text-sm"
              >
                <LayoutList className="w-4 h-4" />
                Produktark
              </Link>
              <Link
                href={`/kunder/${id}/rediger`}
                className="flex items-center gap-1.5 border border-gray-300 hover:border-brand-500 hover:bg-brand-50 text-gray-700 font-medium px-3 py-2 rounded-lg transition-colors text-sm"
              >
                <Pencil className="w-4 h-4" />
                Rediger
              </Link>
              <KundeHandlinger kunde={kundeMedObjekter} />
            </div>
          </div>

          {/* Statistikk-rad */}
          <div className="grid grid-cols-3 gap-4 mt-6 pt-5 border-t border-gray-100">
            <div className="text-center">
              <div className="text-gray-400 text-xs mb-1">Leiesats</div>
              <div className="text-xl font-bold text-brand-700">
                {kunde.leiesats}%
              </div>
            </div>
            <div className="text-center">
              <div className="text-gray-400 text-xs mb-1">Sum verdi</div>
              <div className="text-xl font-bold text-gray-800">
                {formatKr(sumVerdi)}
              </div>
            </div>
            <div className="text-center">
              <div className="text-gray-400 text-xs mb-1">Leie pr. mnd</div>
              <div className="text-xl font-bold text-brand-700">
                {formatKr(sumLeie)}
              </div>
            </div>
          </div>
        </div>

        {/* Objekter */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-800">
              Objekter ({objekter.length})
            </h2>
            <Link
              href={`/kunder/${id}/objekt/ny`}
              className="flex items-center gap-1.5 bg-brand-700 hover:bg-brand-900 text-white font-medium px-3 py-2 rounded-lg transition-colors text-sm"
            >
              <PlusCircle className="w-4 h-4" />
              Legg til objekt
            </Link>
          </div>
          <ObjektTabell objekter={objekter} kunde={kundeMedObjekter} visHandlinger />
        </div>
      </main>
    </>
  );
}
