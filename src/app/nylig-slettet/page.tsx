"use client";

import { useState, useEffect, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { RotateCcw, Trash2, Clock } from "lucide-react";
import { formatDato } from "@/lib/utils";

const DAGER_BEHOLDT = 1000;

interface SlettetObjekt {
  id: string;
  objektnummer: string;
  produkt_type: string;
  produktnavn: string;
  bruker: string | null;
  deleted_at: string;
  kunde_id: string;
  kunde_firmanavn: string;
  dagerIgjen: number;
}

export default function NyligSlettetPage() {
  const [objekter, setObjekter] = useState<SlettetObjekt[]>([]);
  const [laster, setLaster] = useState(true);
  const supabase = createClient();

  const hentSlettet = useCallback(async () => {
    setLaster(true);
    const grense = new Date();
    grense.setDate(grense.getDate() - DAGER_BEHOLDT);

    const { data } = await supabase
      .from("objekter")
      .select("id, objektnummer, produkt_type, produktnavn, bruker, deleted_at, kunde_id, kunder(firmanavn)")
      .not("deleted_at", "is", null)
      .gte("deleted_at", grense.toISOString())
      .order("deleted_at", { ascending: false });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    setObjekter((data ?? []).map((r: any) => {
      const slettetDato = new Date(r.deleted_at);
      const utloper = new Date(slettetDato);
      utloper.setDate(utloper.getDate() + DAGER_BEHOLDT);
      const dagerIgjen = Math.ceil((utloper.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
      return {
        id: r.id,
        objektnummer: r.objektnummer,
        produkt_type: r.produkt_type,
        produktnavn: r.produktnavn ?? "",
        bruker: r.bruker,
        deleted_at: r.deleted_at,
        kunde_id: r.kunde_id,
        kunde_firmanavn: r.kunder?.firmanavn ?? "–",
        dagerIgjen,
      };
    }));
    setLaster(false);
  }, [supabase]);

  useEffect(() => { hentSlettet(); }, [hentSlettet]);

  async function gjenopprett(id: string) {
    await supabase
      .from("objekter")
      .update({ deleted_at: null })
      .eq("id", id);
    await hentSlettet();
  }

  async function slettPermanent(id: string) {
    await supabase.from("objekter").delete().eq("id", id);
    await hentSlettet();
  }

  return (
    <>
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Clock className="w-6 h-6 text-gray-400" />
          <h1 className="text-2xl font-bold text-gray-900">Nylig slettet</h1>
        </div>

        <p className="text-sm text-gray-500 mb-6">
          Slettede objekter beholdes i {DAGER_BEHOLDT} dager og slettes deretter automatisk.
          Du kan gjenopprette eller slette dem permanent her.
        </p>

        {laster && (
          <p className="text-gray-400 text-sm py-8 text-center">Laster...</p>
        )}

        {!laster && objekter.length === 0 && (
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-12 text-center text-gray-400">
            <Trash2 className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>Ingen slettede objekter de siste {DAGER_BEHOLDT} dagene.</p>
          </div>
        )}

        {objekter.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider">
                  <th className="text-left px-4 py-3">Objektnr</th>
                  <th className="text-left px-4 py-3">Produkt</th>
                  <th className="text-left px-4 py-3">Bruker</th>
                  <th className="text-left px-4 py-3">Kunde</th>
                  <th className="text-left px-4 py-3">Slettet</th>
                  <th className="text-left px-4 py-3">Slettes om</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {objekter.map((obj) => (
                  <tr key={obj.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-gray-600">{obj.objektnummer}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-700">{obj.produkt_type}</div>
                      <div className="text-xs text-gray-400">{obj.produktnavn}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {obj.bruker ?? <span className="text-gray-300">–</span>}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      <Link
                        href={`/kunder/${obj.kunde_id}`}
                        className="hover:text-brand-700 hover:underline"
                      >
                        {obj.kunde_firmanavn}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-500">
                      {formatDato(obj.deleted_at)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-medium ${
                        obj.dagerIgjen <= 30
                          ? "text-red-600"
                          : obj.dagerIgjen <= 100
                          ? "text-amber-600"
                          : "text-gray-500"
                      }`}>
                        {obj.dagerIgjen} dager
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <ObjektHandlinger
                        id={obj.id}
                        onGjenopprett={() => gjenopprett(obj.id)}
                        onSlettPermanent={() => slettPermanent(obj.id)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </>
  );
}

function ObjektHandlinger({
  id,
  onGjenopprett,
  onSlettPermanent,
}: {
  id: string;
  onGjenopprett: () => void;
  onSlettPermanent: () => void;
}) {
  const [bekreft, setBekreft] = useState(false);
  void id;

  return (
    <div className="flex items-center gap-1 justify-end">
      <button
        onClick={onGjenopprett}
        className="flex items-center gap-1 text-xs text-brand-700 hover:text-brand-900 font-medium px-2 py-1 hover:bg-brand-50 rounded transition-colors"
        title="Gjenopprett"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Gjenopprett
      </button>

      {!bekreft ? (
        <button
          onClick={() => setBekreft(true)}
          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
          title="Slett permanent"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      ) : (
        <div className="flex items-center gap-1">
          <button
            onClick={() => { setBekreft(false); onSlettPermanent(); }}
            className="text-xs bg-red-600 hover:bg-red-700 text-white px-2 py-1 rounded transition-colors"
          >
            Slett permanent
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
