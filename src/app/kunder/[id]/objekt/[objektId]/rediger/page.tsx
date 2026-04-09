"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import ProduktlinjeEditor, { type ProduktlinjeFelt } from "@/components/ProduktlinjeEditor";

const PRODUKT_TYPER = [
  "PC",
  "Bærbar PC",
  "Skjerm",
  "Tastatur",
  "Mus",
  "Printer",
  "Server",
  "Nettbrett",
  "Telefon",
  "Annet",
];

function parseNum(s: string): number {
  const n = parseFloat(s.replace(",", "."));
  return isNaN(n) ? 0 : n;
}

export default function RedigerObjektPage() {
  const router = useRouter();
  const params = useParams();
  const kundeId = params.id as string;
  const objektId = params.objektId as string;
  const supabase = createClient();

  const [laster, setLaster] = useState(false);
  const [henter, setHenter] = useState(true);
  const [feil, setFeil] = useState("");

  const [kundeLeiesats, setKundeLeiesats] = useState<number>(8);
  const [kundeNavn, setKundeNavn] = useState("");
  const [origLeiesatsOverride, setOrigLeiesatsOverride] = useState<string>("");

  const [form, setForm] = useState({
    objektnummer: "",
    produkt_type: "PC",
    produkt_type_annet: "",
    produktnavn: "",
    type: "leasing" as "leasing" | "serviceavtale",
    bruker: "",
    utlevert_dato: "",
    sist_justert: "",
    leiesats_override: "",
  });

  const [linjer, setLinjer] = useState<ProduktlinjeFelt[]>([]);
  const [visLeiesatsPrompt, setVisLeiesatsPrompt] = useState(false);
  const [lagrerAlle, setLagrerAlle] = useState(false);

  useEffect(() => {
    async function hentData() {
      const [{ data: objData }, { data: vData }] = await Promise.all([
        supabase
          .from("objekter")
          .select("*, kunder(leiesats, firmanavn)")
          .eq("id", objektId)
          .single(),
        supabase
          .from("varelinjer")
          .select("*")
          .eq("objekt_id", objektId)
          .order("sort_order", { ascending: true }),
      ]);

      if (objData) {
        const kunde = objData.kunder as { leiesats: number; firmanavn: string } | null;
        setKundeLeiesats(kunde?.leiesats ?? 8);
        setKundeNavn(kunde?.firmanavn ?? "");

        const erKjentType = PRODUKT_TYPER.includes(objData.produkt_type);
        const overrideStr =
          objData.leiesats_override != null ? String(objData.leiesats_override) : "";
        setOrigLeiesatsOverride(overrideStr);

        setForm({
          objektnummer: objData.objektnummer,
          produkt_type: erKjentType ? objData.produkt_type : "Annet",
          produkt_type_annet: erKjentType ? "" : objData.produkt_type,
          produktnavn: objData.produktnavn ?? "",
          type: objData.type ?? "leasing",
          bruker: objData.bruker ?? "",
          utlevert_dato: objData.utlevert_dato ?? "",
          sist_justert: objData.sist_justert ?? "",
          leiesats_override: overrideStr,
        });
      }

      if (vData) {
        setLinjer(
          vData.map((v: {
            id: string;
            beskrivelse: string;
            pris: number;
            antall: number;
            dato: string | null;
            referanse: string | null;
          }) => ({
            id: v.id,
            beskrivelse: v.beskrivelse,
            pris: String(v.pris),
            antall: String(v.antall),
            dato: v.dato ?? "",
            referanse: v.referanse ?? "",
          }))
        );
      }

      setHenter(false);
    }
    hentData();
  }, [objektId]);

  function oppdater(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  const erAnnet = form.produkt_type === "Annet";
  const faktiskProduktType = erAnnet
    ? form.produkt_type_annet.trim() || "Annet"
    : form.produkt_type;

  const leiesatsEndret = form.leiesats_override !== origLeiesatsOverride;

  const sumBelop = linjer.reduce(
    (s, v) => s + parseNum(v.pris) * parseNum(v.antall || "1"),
    0
  );

  async function lagreAlt(endreAlle: boolean) {
    const nyOverride =
      form.leiesats_override.trim() !== ""
        ? parseFloat(form.leiesats_override)
        : null;

    // Auto-sett sist_justert hvis leiesats endret
    const nySistJustert =
      leiesatsEndret
        ? new Date().toISOString().split("T")[0]
        : form.sist_justert || null;

    const { error } = await supabase
      .from("objekter")
      .update({
        objektnummer: form.objektnummer.trim(),
        produkt_type: faktiskProduktType,
        produktnavn: form.produktnavn.trim(),
        type: form.type,
        bruker: form.bruker.trim() || null,
        utlevert_dato: form.utlevert_dato || null,
        sist_justert: nySistJustert,
        verdi: sumBelop,
        leiesats_override: endreAlle ? null : nyOverride,
      })
      .eq("id", objektId);

    if (error) {
      setFeil("Kunne ikke lagre: " + error.message);
      setLaster(false);
      setLagrerAlle(false);
      return;
    }

    if (endreAlle && nyOverride != null) {
      await Promise.all([
        supabase
          .from("kunder")
          .update({
            leiesats: nyOverride,
            sist_justert: new Date().toISOString().split("T")[0],
          })
          .eq("id", kundeId),
        supabase
          .from("objekter")
          .update({
            leiesats_override: null,
            sist_justert: new Date().toISOString().split("T")[0],
          })
          .eq("kunde_id", kundeId),
      ]);
    }

    // Lagre produktlinjer
    await supabase.from("varelinjer").delete().eq("objekt_id", objektId);

    const gyldigeLinjer = linjer.filter((v) => v.beskrivelse.trim());
    if (gyldigeLinjer.length > 0) {
      await supabase.from("varelinjer").insert(
        gyldigeLinjer.map((v, i) => ({
          objekt_id: objektId,
          beskrivelse: v.beskrivelse.trim(),
          pris: parseNum(v.pris),
          antall: parseNum(v.antall || "1"),
          dato: v.dato || null,
          referanse: v.referanse.trim() || null,
          sort_order: i,
        }))
      );
    }

    router.push(`/kunder/${kundeId}`);
    router.refresh();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeil("");
    if (leiesatsEndret && form.leiesats_override.trim() !== "") {
      setVisLeiesatsPrompt(true);
      return;
    }
    setLaster(true);
    await lagreAlt(false);
  }

  if (henter) {
    return (
      <>
        <Navbar />
        <main className="max-w-4xl mx-auto px-4 py-8">
          <p className="text-gray-500">Laster...</p>
        </main>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <Link
          href={`/kunder/${kundeId}`}
          className="flex items-center gap-1 text-gray-500 hover:text-brand-700 mb-6 text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Tilbake til kunde
        </Link>

        <h1 className="text-2xl font-bold text-gray-900 mb-6">Rediger objekt</h1>

        {/* Leiesats-prompt */}
        {visLeiesatsPrompt && (
          <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl p-5">
            <p className="font-semibold text-amber-800 mb-1">Endre leiesats</p>
            <p className="text-sm text-amber-700 mb-4">
              Du endrer leiesatsen til <strong>{form.leiesats_override}%</strong>. Vil du endre kun for dette objektet, eller for alle objekter tilknyttet <strong>{kundeNavn}</strong>?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => { setLaster(true); setVisLeiesatsPrompt(false); lagreAlt(false); }}
                disabled={laster}
                className="flex-1 bg-brand-700 hover:bg-brand-900 text-white font-semibold py-2 rounded-lg transition-colors disabled:opacity-50 text-sm"
              >
                {laster ? "Lagrer..." : "Kun dette objektet"}
              </button>
              <button
                onClick={() => { setLagrerAlle(true); setVisLeiesatsPrompt(false); lagreAlt(true); }}
                disabled={lagrerAlle}
                className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-semibold py-2 rounded-lg transition-colors disabled:opacity-50 text-sm"
              >
                {lagrerAlle ? "Oppdaterer..." : `Alle objekter for ${kundeNavn}`}
              </button>
              <button
                onClick={() => setVisLeiesatsPrompt(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 text-sm"
              >
                Avbryt
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Objektinformasjon */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 space-y-5">
            <h2 className="font-semibold text-gray-700 text-sm uppercase tracking-wide">
              Objektinformasjon
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Objektnummer</label>
                <input
                  name="objektnummer"
                  value={form.objektnummer}
                  onChange={oppdater}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Avtale­type</label>
                <select
                  name="type"
                  value={form.type}
                  onChange={oppdater}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                >
                  <option value="leasing">Leasing</option>
                  <option value="serviceavtale">Serviceavtale</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Produkttype</label>
                <select
                  name="produkt_type"
                  value={form.produkt_type}
                  onChange={oppdater}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 bg-white"
                >
                  {PRODUKT_TYPER.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Produktnavn / beskrivelse
                </label>
                <input
                  name="produktnavn"
                  value={form.produktnavn}
                  onChange={oppdater}
                  placeholder="f.eks. PC-pakke til Per Hansen"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            {erAnnet && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Beskriv utstyret</label>
                <input
                  name="produkt_type_annet"
                  value={form.produkt_type_annet}
                  onChange={oppdater}
                  autoFocus
                  className="w-full px-3 py-2 border border-brand-500 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                  placeholder="f.eks. Projektor, Headset, Dock..."
                />
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Bruker <span className="text-gray-400 font-normal">(hvem bruker objektet)</span>
              </label>
              <input
                name="bruker"
                value={form.bruker}
                onChange={oppdater}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Første gang utlevert</label>
                <input
                  name="utlevert_dato"
                  type="date"
                  value={form.utlevert_dato}
                  onChange={oppdater}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Sist justert</label>
                <input
                  name="sist_justert"
                  type="date"
                  value={form.sist_justert}
                  onChange={oppdater}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Leiesats (%)
              </label>
              <div className="relative max-w-xs">
                <input
                  name="leiesats_override"
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={form.leiesats_override}
                  onChange={oppdater}
                  placeholder={`${kundeLeiesats} (kundensats)`}
                  className="w-full px-3 py-2 pr-8 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
                <span className="absolute right-3 top-2.5 text-gray-400">%</span>
              </div>
              <p className="text-xs text-gray-400 mt-1">Tom = bruk kundens sats ({kundeLeiesats}%)</p>
            </div>
          </div>

          {/* Produktlinjer */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="font-semibold text-gray-700 text-sm uppercase tracking-wide mb-4">
              Produktlinjer
            </h2>
            <ProduktlinjeEditor
              linjer={linjer}
              onChange={setLinjer}
              kundeLeiesats={kundeLeiesats}
              leiesatsOverride={form.leiesats_override}
            />
          </div>

          {feil && (
            <p className="text-red-600 text-sm bg-red-50 px-3 py-2 rounded-lg">{feil}</p>
          )}

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={laster || lagrerAlle}
              className="flex-1 bg-brand-700 hover:bg-brand-900 text-white font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-50"
            >
              {laster || lagrerAlle ? "Lagrer..." : "Lagre endringer"}
            </button>
            <Link
              href={`/kunder/${kundeId}`}
              className="px-4 py-2.5 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 transition-colors text-center"
            >
              Avbryt
            </Link>
          </div>
        </form>
      </main>
    </>
  );
}
