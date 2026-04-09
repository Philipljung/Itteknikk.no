import * as XLSX from "xlsx";
import type { KundeMedObjekter } from "@/types";
import { beregnLeie, formatDato } from "./utils";

function effektivSats(obj: { leiesats_override: number | null }, kundeLeiesats: number): number {
  return obj.leiesats_override ?? kundeLeiesats;
}

export function eksporterExcel(kunder: KundeMedObjekter[]): void {
  const rader: Record<string, string | number>[] = [];

  for (const kunde of kunder) {
    for (const obj of kunde.objekter) {
      const sats = effektivSats(obj, kunde.leiesats);
      rader.push({
        Firma: kunde.firmanavn,
        Bruker: obj.bruker ?? "–",
        "Leiesats (%)": sats,
        Objektnummer: obj.objektnummer,
        Produkttype: obj.produkt_type,
        Produktnavn: obj.produktnavn,
        Type: obj.type,
        "Utlevert dato": obj.utlevert_dato ? formatDato(obj.utlevert_dato) : "–",
        "Verdi (kr)": obj.verdi,
        "Leiebeløp/mnd (kr)": Math.round(beregnLeie(obj.verdi, sats)),
      });
    }
  }

  const ws = XLSX.utils.json_to_sheet(rader);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Leasing");

  const colWidths = Object.keys(rader[0] ?? {}).map((key) => ({
    wch: Math.max(key.length, 15),
  }));
  ws["!cols"] = colWidths;

  const dato = new Date().toISOString().split("T")[0];
  XLSX.writeFile(wb, `leasing_alle_kunder_${dato}.xlsx`);
}

export function eksporterExcelKunde(kunde: KundeMedObjekter): void {
  const rader = kunde.objekter.map((obj) => {
    const sats = effektivSats(obj, kunde.leiesats);
    return {
      Objektnummer: obj.objektnummer,
      Produkttype: obj.produkt_type,
      Produktnavn: obj.produktnavn,
      Type: obj.type,
      Bruker: obj.bruker ?? "–",
      "Utlevert dato": obj.utlevert_dato ? formatDato(obj.utlevert_dato) : "–",
      "Leiesats (%)": sats,
      "Verdi (kr)": obj.verdi,
      "Leiebeløp/mnd (kr)": Math.round(beregnLeie(obj.verdi, sats)),
    };
  });

  const ws = XLSX.utils.json_to_sheet(rader);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, kunde.firmanavn.slice(0, 31));

  const dato = new Date().toISOString().split("T")[0];
  XLSX.writeFile(
    wb,
    `leasing_${kunde.firmanavn.replace(/\s+/g, "_")}_${dato}.xlsx`
  );
}
