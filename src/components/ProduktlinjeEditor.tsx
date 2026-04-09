"use client";

import { Plus, Trash2 } from "lucide-react";
import { formatKr } from "@/lib/utils";

export interface ProduktlinjeFelt {
  id?: string;
  beskrivelse: string;
  pris: string;
  antall: string;
  dato: string;
  referanse: string;
}

const MAX_LINJER = 15;

interface Props {
  linjer: ProduktlinjeFelt[];
  onChange: (linjer: ProduktlinjeFelt[]) => void;
  kundeLeiesats: number;
  leiesatsOverride: string;
}

function parseNum(s: string): number {
  const n = parseFloat(s.replace(",", "."));
  return isNaN(n) ? 0 : n;
}

export default function ProduktlinjeEditor({
  linjer,
  onChange,
  kundeLeiesats,
  leiesatsOverride,
}: Props) {
  const sats = leiesatsOverride.trim() !== "" ? parseNum(leiesatsOverride) : kundeLeiesats;

  const sumPris = linjer.reduce((s, v) => s + parseNum(v.pris), 0);
  const sumBelop = linjer.reduce((s, v) => s + parseNum(v.pris) * parseNum(v.antall || "1"), 0);
  const beregnetLeie = sumBelop * (sats / 100);

  function oppdater(idx: number, felt: keyof ProduktlinjeFelt, verdi: string) {
    onChange(linjer.map((v, i) => (i === idx ? { ...v, [felt]: verdi } : v)));
  }

  function leggTil() {
    if (linjer.length >= MAX_LINJER) return;
    onChange([...linjer, { beskrivelse: "", pris: "", antall: "1", dato: "", referanse: "" }]);
  }

  function fjern(idx: number) {
    onChange(linjer.filter((_, i) => i !== idx));
  }

  return (
    <div className="space-y-3">
      {/* Kolonneoverskrifter */}
      {linjer.length > 0 && (
        <div className="grid grid-cols-[24px_1fr_90px_70px_90px_110px_1fr_32px] gap-2 px-1">
          <div />
          <div className="text-xs text-gray-400 uppercase tracking-wide">Beskrivelse</div>
          <div className="text-xs text-gray-400 uppercase tracking-wide">Pris (kr)</div>
          <div className="text-xs text-gray-400 uppercase tracking-wide">Antall</div>
          <div className="text-xs text-gray-400 uppercase tracking-wide text-right">Beløp</div>
          <div className="text-xs text-gray-400 uppercase tracking-wide">Dato</div>
          <div className="text-xs text-gray-400 uppercase tracking-wide">Referanse</div>
          <div />
        </div>
      )}

      {linjer.map((v, idx) => {
        const belop = parseNum(v.pris) * parseNum(v.antall || "1");
        const bokstav = String.fromCharCode(65 + idx);
        return (
          <div
            key={idx}
            className="grid grid-cols-[24px_1fr_90px_70px_90px_110px_1fr_32px] gap-2 items-center"
          >
            {/* Linjebokstav */}
            <div className="text-xs font-bold text-brand-700 text-center">{bokstav}</div>

            {/* Beskrivelse */}
            <input
              type="text"
              value={v.beskrivelse}
              onChange={(e) => oppdater(idx, "beskrivelse", e.target.value)}
              placeholder="Beskrivelse"
              className="w-full px-2 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm"
            />

            {/* Pris */}
            <input
              type="number"
              step="0.01"
              min="0"
              value={v.pris}
              onChange={(e) => oppdater(idx, "pris", e.target.value)}
              placeholder="0"
              className="w-full px-2 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm text-right"
            />

            {/* Antall */}
            <input
              type="number"
              step="0.001"
              min="0"
              value={v.antall}
              onChange={(e) => oppdater(idx, "antall", e.target.value)}
              placeholder="1"
              className="w-full px-2 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm text-right"
            />

            {/* Beløp (lest kun) */}
            <div className="text-sm text-right font-medium text-gray-700 px-2 py-1.5 bg-gray-50 rounded-lg border border-gray-200">
              {belop > 0 ? formatKr(belop) : "–"}
            </div>

            {/* Dato */}
            <input
              type="date"
              value={v.dato}
              onChange={(e) => oppdater(idx, "dato", e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm"
            />

            {/* Referanse */}
            <input
              type="text"
              value={v.referanse}
              onChange={(e) => oppdater(idx, "referanse", e.target.value)}
              placeholder="Referanse/notat"
              className="w-full px-2 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 text-sm"
            />

            {/* Slett */}
            <button
              type="button"
              onClick={() => fjern(idx)}
              className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
              title="Fjern linje"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}

      {linjer.length === 0 && (
        <p className="text-gray-400 text-sm italic py-2">
          Ingen produktlinjer ennå. Klikk «Legg til linje» for å legge til.
        </p>
      )}

      {/* Footer med summer */}
      {linjer.length > 0 && (
        <div className="grid grid-cols-[24px_1fr_90px_70px_90px_110px_1fr_32px] gap-2 items-center border-t border-gray-200 pt-2 mt-1">
          <div />
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Sum</div>
          <div className="text-sm font-semibold text-right text-gray-700 px-2">
            {formatKr(sumPris)}
          </div>
          <div />
          <div className="text-sm font-bold text-right text-brand-700 px-2 py-1 bg-brand-50 rounded-lg border border-brand-100">
            {formatKr(sumBelop)}
          </div>
          <div />
          <div />
          <div />
        </div>
      )}

      {/* Legg til + beregnet leiebeløp */}
      <div className="flex items-center justify-between pt-1">
        <button
          type="button"
          onClick={leggTil}
          disabled={linjer.length >= MAX_LINJER}
          className="flex items-center gap-1 text-brand-700 hover:text-brand-900 text-sm font-medium disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" />
          Legg til linje ({linjer.length}/{MAX_LINJER})
        </button>

        {sumBelop > 0 && (
          <div className="text-sm text-gray-500">
            Verdi:{" "}
            <span className="font-semibold text-gray-800">{formatKr(sumBelop)}</span>
            {" · "}Leiebeløp/mnd ({sats}%){": "}
            <span className="font-bold text-brand-700">{formatKr(beregnetLeie)}</span>
          </div>
        )}
      </div>
    </div>
  );
}
