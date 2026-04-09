import { createClient } from "@/lib/supabase/server";
import Navbar from "@/components/Navbar";
import KundeKort from "@/components/KundeKort";
import Link from "next/link";
import { UserPlus, Users, TrendingUp, DollarSign } from "lucide-react";
import type { KundeMedObjekter, Objekt } from "@/types";
import { beregnLeie } from "@/lib/utils";
import DashboardExportKnapp from "@/components/DashboardExportKnapp";
import { formatKr } from "@/lib/utils";

export default async function DashboardPage() {
  const supabase = await createClient();

  const { data: kunder } = await supabase
    .from("kunder")
    .select("*, objekter(*)")
    .order("firmanavn");

  const kundeMedObjekter: KundeMedObjekter[] = (kunder ?? []).map((k) => {
    const objekter: Objekt[] = (k.objekter ?? []).filter((o: Objekt) => !o.deleted_at);
    const sumVerdi = objekter.reduce((s: number, o: Objekt) => s + o.verdi, 0);
    const sumLeie = objekter.reduce(
      (s: number, o: Objekt) => s + beregnLeie(o.verdi, k.leiesats),
      0
    );
    return { ...k, objekter, sum_verdi: sumVerdi, sum_leie: sumLeie };
  });

  const totalLeie = kundeMedObjekter.reduce((s, k) => s + k.sum_leie, 0);
  const totalVerdi = kundeMedObjekter.reduce((s, k) => s + k.sum_verdi, 0);
  const antallObjekter = kundeMedObjekter.reduce(
    (s, k) => s + k.objekter.length,
    0
  );

  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Topplinje */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <div className="flex gap-3">
            <DashboardExportKnapp kunder={kundeMedObjekter} />
            <Link
              href="/kunder/ny"
              className="flex items-center gap-2 bg-brand-700 hover:bg-brand-900 text-white font-medium px-4 py-2 rounded-lg transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              Ny kunde
            </Link>
          </div>
        </div>

        {/* Statistikk-kort */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
            <div className="bg-brand-50 text-brand-700 rounded-full p-3">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="text-gray-500 text-sm">Antall kunder</div>
              <div className="text-2xl font-bold text-gray-900">
                {kundeMedObjekter.length}
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
            <div className="bg-green-50 text-green-700 rounded-full p-3">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <div className="text-gray-500 text-sm">Totalt antall objekter</div>
              <div className="text-2xl font-bold text-gray-900">
                {antallObjekter}
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex items-center gap-4">
            <div className="bg-purple-50 text-purple-700 rounded-full p-3">
              <DollarSign className="w-6 h-6" />
            </div>
            <div>
              <div className="text-gray-500 text-sm">Total leie pr. mnd</div>
              <div className="text-2xl font-bold text-brand-700">
                {formatKr(totalLeie)}
              </div>
              <div className="text-xs text-gray-400">
                av {formatKr(totalVerdi)} totalverdi
              </div>
            </div>
          </div>
        </div>

        {/* Kundeliste */}
        {kundeMedObjekter.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p className="text-lg font-medium">Ingen kunder registrert</p>
            <Link
              href="/kunder/ny"
              className="mt-4 inline-block text-brand-700 hover:underline"
            >
              Legg til første kunde
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {kundeMedObjekter.map((k) => (
              <KundeKort key={k.id} kunde={k} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
