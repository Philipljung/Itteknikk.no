import { createClient } from "@/lib/supabase/server";
import Navbar from "@/components/Navbar";
import KundeKort from "@/components/KundeKort";
import Link from "next/link";
import { UserPlus } from "lucide-react";
import type { KundeMedObjekter, Objekt } from "@/types";
import { beregnLeie } from "@/lib/utils";

export default async function KunderPage() {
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

  return (
    <>
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Alle kunder</h1>
          <Link
            href="/kunder/ny"
            className="flex items-center gap-2 bg-brand-700 hover:bg-brand-900 text-white font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <UserPlus className="w-4 h-4" />
            Ny kunde
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {kundeMedObjekter.map((k) => (
            <KundeKort key={k.id} kunde={k} />
          ))}
        </div>
      </main>
    </>
  );
}
