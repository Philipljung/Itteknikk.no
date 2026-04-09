"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { ArrowLeft, Trash2 } from "lucide-react";

export default function RedigerKundePage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const supabase = createClient();

  const [laster, setLaster] = useState(false);
  const [henter, setHenter] = useState(true);
  const [feil, setFeil] = useState("");
  const [bekreftSlett, setBekreftSlett] = useState(false);
  const [sletter, setSletter] = useState(false);
  const [form, setForm] = useState({
    firmanavn: "",
    brukernavn: "",
    leiesats: "8",
  });
  const [gammelLeiesats, setGammelLeiesats] = useState<number>(8);

  useEffect(() => {
    async function hentKunde() {
      const { data } = await supabase
        .from("kunder")
        .select("*")
        .eq("id", id)
        .single();
      if (data) {
        setForm({
          firmanavn: data.firmanavn,
          brukernavn: data.brukernavn,
          leiesats: String(data.leiesats),
        });
        setGammelLeiesats(data.leiesats);
      }
      setHenter(false);
    }
    hentKunde();
  }, [id]);

  function oppdater(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeil("");
    setLaster(true);

    const nyLeiesats = parseFloat(form.leiesats);
    const leiesatsendrdt = nyLeiesats !== gammelLeiesats;

    const { error } = await supabase
      .from("kunder")
      .update({
        firmanavn: form.firmanavn.trim(),
        brukernavn: form.brukernavn.trim(),
        leiesats: nyLeiesats,
        ...(leiesatsendrdt && {
          sist_justert: new Date().toISOString().split("T")[0],
        }),
      })
      .eq("id", id);

    if (error) {
      setFeil("Kunne ikke oppdatere: " + error.message);
      setLaster(false);
      return;
    }

    router.push(`/kunder/${id}`);
    router.refresh();
  }

  async function slettKunde() {
    setSletter(true);
    await supabase.from("kunder").delete().eq("id", id);
    router.push("/kunder");
    router.refresh();
  }

  if (henter) {
    return (
      <>
        <Navbar />
        <main className="max-w-2xl mx-auto px-4 py-8">
          <p className="text-gray-500">Laster...</p>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
        <Link
          href={`/kunder/${id}`}
          className="flex items-center gap-1 text-gray-500 hover:text-brand-700 mb-6 text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Tilbake
        </Link>

        <h1 className="text-2xl font-bold text-gray-900 mb-6">
          Rediger kunde
        </h1>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-5"
        >
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Firmanavn
            </label>
            <input
              name="firmanavn"
              value={form.firmanavn}
              onChange={oppdater}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Brukernavn (kontaktperson)
            </label>
            <input
              name="brukernavn"
              value={form.brukernavn}
              onChange={oppdater}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Leiesats (%)
            </label>
            <p className="text-xs text-gray-400 mb-2">
              Nåværende: {gammelLeiesats}% – ved endring oppdateres «Sist
              justert» automatisk
            </p>
            <div className="relative">
              <input
                name="leiesats"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={form.leiesats}
                onChange={oppdater}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 pr-8"
              />
              <span className="absolute right-3 top-2.5 text-gray-400">%</span>
            </div>
          </div>

          {feil && (
            <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">
              {feil}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={laster}
              className="flex-1 bg-brand-700 hover:bg-brand-900 text-white font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-50"
            >
              {laster ? "Lagrer..." : "Lagre endringer"}
            </button>
            <Link
              href={`/kunder/${id}`}
              className="px-4 py-2.5 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors text-center"
            >
              Avbryt
            </Link>
          </div>
        </form>

        {/* Slett kunde */}
        <div className="mt-8 pt-6 border-t border-gray-200">
          <h3 className="text-sm font-semibold text-red-600 mb-2">Faresone</h3>
          <p className="text-sm text-gray-500 mb-3">
            Sletting av kunden fjerner også alle objekter tilknyttet kunden. Dette kan ikke angres.
          </p>
          {!bekreftSlett ? (
            <button
              onClick={() => setBekreftSlett(true)}
              className="flex items-center gap-2 border border-red-300 text-red-600 hover:bg-red-50 font-medium px-4 py-2 rounded-lg transition-colors text-sm"
            >
              <Trash2 className="w-4 h-4" />
              Slett kunde
            </button>
          ) : (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm font-medium text-red-700 mb-3">
                Er du sikker? Alle objekter slettes permanent.
              </p>
              <div className="flex gap-2">
                <button
                  onClick={slettKunde}
                  disabled={sletter}
                  className="bg-red-600 hover:bg-red-700 text-white font-semibold px-4 py-2 rounded-lg transition-colors text-sm disabled:opacity-50"
                >
                  {sletter ? "Sletter..." : "Ja, slett alt"}
                </button>
                <button
                  onClick={() => setBekreftSlett(false)}
                  className="border border-gray-300 text-gray-600 hover:bg-gray-50 px-4 py-2 rounded-lg transition-colors text-sm"
                >
                  Avbryt
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
