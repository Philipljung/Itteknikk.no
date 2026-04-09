import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { KundeMedObjekter, Objekt, Varelinje } from "@/types";
import { formatKr, formatDato, beregnLeie } from "./utils";

type DocWithAutoTable = jsPDF & { lastAutoTable: { finalY: number } };

function effektivSats(obj: Objekt, kundeLeiesats: number): number {
  return obj.leiesats_override ?? kundeLeiesats;
}

const BRAND = [30, 58, 138] as const;
const GRAY_BG = [241, 245, 249] as const;

// ── Hjelpefunksjon: info-felt ────────────────────────────────────────────────
function lagInfoFelt(doc: jsPDF) {
  return (label: string, verdi: string, x: number, y: number) => {
    doc.setTextColor(130, 130, 130);
    doc.setFontSize(7.5);
    doc.setFont("helvetica", "normal");
    doc.text(label.toUpperCase(), x, y);
    doc.setTextColor(30, 30, 30);
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    doc.text(verdi, x, y + 6);
    doc.setFont("helvetica", "normal");
  };
}

// ── Bunntekst ────────────────────────────────────────────────────────────────
function lagBunntekst(doc: jsPDF, kundeNavn: string, bunnY: number) {
  const infoFelt = lagInfoFelt(doc);
  doc.setDrawColor(200, 200, 200);
  doc.line(14, bunnY, 196, bunnY);
  infoFelt("UTLEIER", "IT Teknikk AS", 14, bunnY + 6);
  infoFelt("LEIETAGER", kundeNavn, 80, bunnY + 6);
  infoFelt("DATO", new Date().toLocaleDateString("nb-NO"), 160, bunnY + 6);
}

// ── Produktark per kunde (brukes fra /produktark-siden) ──────────────────────
export function genererProduktarkPDF(kunde: KundeMedObjekter): void {
  const doc = new jsPDF();
  const infoFelt = lagInfoFelt(doc);

  const objekter = [...kunde.objekter].sort((a, b) =>
    a.objektnummer.localeCompare(b.objektnummer, "nb", { numeric: true })
  );

  const sumVerdi = objekter.reduce((s, o) => s + o.verdi, 0);
  const sumLeie = objekter.reduce(
    (s, o) => s + beregnLeie(o.verdi, effektivSats(o, kunde.leiesats)),
    0
  );

  const datoer = objekter.map((o) => o.utlevert_dato).filter(Boolean).sort();
  const brukere = [
    ...new Set(objekter.map((o) => o.bruker).filter(Boolean)),
  ] as string[];

  // ── Header ──
  doc.setFillColor(...BRAND);
  doc.rect(0, 0, 210, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.text("IT Teknikk AS – Produktark", 14, 12);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(kunde.firmanavn, 14, 22);

  // ── Info-grid ──
  const col1 = 14, col2 = 80, col3 = 146;
  const infoY = 35;

  infoFelt("Firma", kunde.firmanavn, col1, infoY);
  infoFelt(
    "Utlevert første gang",
    datoer[0] ? formatDato(datoer[0]) : "–",
    col2, infoY
  );
  infoFelt("Antall objekter", String(objekter.length), col3, infoY);

  const infoY2 = infoY + 16;
  doc.setTextColor(...BRAND);
  doc.setFontSize(7.5);
  doc.text("LEIEBELØP/MND", col1, infoY2);
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text(formatKr(sumLeie), col1, infoY2 + 7);

  doc.setFont("helvetica", "normal");
  infoFelt("Bruker(e)", brukere.join(", ") || "–", col2, infoY2);

  // ── Hoved­tabell ──
  const tabellRader = objekter.map((obj) => [
    obj.objektnummer,
    `${obj.produkt_type} – ${obj.produktnavn}`,
    obj.bruker ?? "–",
    formatKr(obj.verdi),
    formatKr(beregnLeie(obj.verdi, effektivSats(obj, kunde.leiesats))),
  ]);

  autoTable(doc, {
    startY: infoY2 + 18,
    head: [["Objektnr", "Produkt", "Bruker", "Verdi", "Månedsleie"]],
    body: tabellRader,
    foot: [["", "", "Sum", formatKr(sumVerdi), formatKr(sumLeie)]],
    headStyles: { fillColor: [...BRAND], textColor: 255, fontSize: 8 },
    footStyles: { fillColor: [...GRAY_BG], textColor: 30, fontStyle: "bold", fontSize: 9 },
    bodyStyles: { fontSize: 8.5 },
    // Ingen halign: right – alt venstrejustert
  });

  // ── Merknader (referanser fra produktlinjer) ──
  const merknader: string[] = [];
  for (const obj of objekter) {
    if (!obj.varelinjer) continue;
    for (const vl of obj.varelinjer) {
      if (vl.referanse?.trim()) {
        merknader.push(
          `${obj.objektnummer}  –  ${vl.referanse.trim()}  –  ${formatKr(vl.pris * vl.antall)}`
        );
      }
    }
  }

  let sluttY = (doc as DocWithAutoTable).lastAutoTable.finalY;

  if (merknader.length > 0) {
    sluttY += 10;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text("MERKNADER", 14, sluttY);

    const merknadRader = merknader.map((m) => [m]);

    autoTable(doc, {
      startY: sluttY + 4,
      head: [["Objektnr  –  Referanse  –  Beløp"]],
      body: merknadRader,
      headStyles: {
        fillColor: [...GRAY_BG],
        textColor: [80, 80, 80],
        fontSize: 7.5,
      },
      bodyStyles: { fontSize: 8.5 },
    });

    sluttY = (doc as DocWithAutoTable).lastAutoTable.finalY;
  }

  const sidehøyde = doc.internal.pageSize.getHeight();
  const bunnY = Math.max(sluttY + 20, sidehøyde - 30);
  lagBunntekst(doc, kunde.firmanavn, bunnY);

  const dato = new Date().toISOString().split("T")[0];
  doc.save(`produktark_${kunde.firmanavn.replace(/\s+/g, "_")}_${dato}.pdf`);
}

// ── Fakturavedlegg per kunde ─────────────────────────────────────────────────
export function genererFakturavedlegg(kunde: KundeMedObjekter): void {
  const doc = new jsPDF();
  const infoFelt = lagInfoFelt(doc);

  const objekter = [...kunde.objekter].sort((a, b) =>
    a.objektnummer.localeCompare(b.objektnummer, "nb", { numeric: true })
  );

  const sumVerdi = objekter.reduce((s, o) => s + o.verdi, 0);
  const sumLeie = objekter.reduce(
    (s, o) => s + beregnLeie(o.verdi, effektivSats(o, kunde.leiesats)),
    0
  );

  // ── Header ──
  doc.setFillColor(...BRAND);
  doc.rect(0, 0, 210, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.text("IT Teknikk AS – Fakturavedlegg", 14, 12);
  doc.setFontSize(16);
  doc.setFont("helvetica", "bold");
  doc.text(kunde.firmanavn, 14, 22);

  // ── Tabell ──
  const tabellRader = objekter.map((obj) => [
    obj.objektnummer,
    `${obj.produkt_type} – ${obj.produktnavn}`,
    obj.bruker ?? "–",
    formatKr(obj.verdi),
    formatKr(beregnLeie(obj.verdi, effektivSats(obj, kunde.leiesats))),
  ]);

  autoTable(doc, {
    startY: 36,
    head: [["Objektnummer", "Produktnavn", "Bruker", "Verdi", "Leiebeløp"]],
    body: tabellRader,
    foot: [["", "", "Sum", formatKr(sumVerdi), formatKr(sumLeie)]],
    headStyles: { fillColor: [...BRAND], textColor: 255, fontSize: 8.5 },
    footStyles: { fillColor: [...GRAY_BG], textColor: 30, fontStyle: "bold", fontSize: 9 },
    bodyStyles: { fontSize: 9 },
    // Ingen halign: right – alt venstrejustert
  });

  // ── Bunntekst med "Serviceliste / Leasingliste" ──
  const sidehøyde = doc.internal.pageSize.getHeight();
  const lastY = (doc as DocWithAutoTable).lastAutoTable.finalY;
  const bunnY = Math.max(lastY + 20, sidehøyde - 40);

  doc.setDrawColor(200, 200, 200);
  doc.line(14, bunnY, 196, bunnY);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...BRAND);
  doc.text("Serviceliste / Leasingliste", 14, bunnY + 8);

  const kolY = bunnY + 18;
  infoFelt("UTLEIER", "IT Teknikk AS", 14, kolY);
  infoFelt("LEIETAGER", kunde.firmanavn, 80, kolY);
  infoFelt("DATO", new Date().toLocaleDateString("nb-NO"), 160, kolY);

  const dato = new Date().toISOString().split("T")[0];
  doc.save(`fakturavedlegg_${kunde.firmanavn.replace(/\s+/g, "_")}_${dato}.pdf`);
}

// ── Produktark per objekt ────────────────────────────────────────────────────
export function genererProduktarkObjekt(
  obj: Objekt,
  kundeLeiesats: number,
  kundeNavn: string,
  varelinjer: Varelinje[]
): void {
  const doc = new jsPDF();
  const infoFelt = lagInfoFelt(doc);
  const sats = effektivSats(obj, kundeLeiesats);
  const leiebelop = beregnLeie(obj.verdi, sats);
  const sumPris = varelinjer.reduce((s, v) => s + v.pris, 0);
  const sumBelop = varelinjer.reduce((s, v) => s + v.pris * v.antall, 0);
  const typeLabel = obj.type === "serviceavtale" ? "Serviceavtale" : "Leasing";

  // ── Header ──
  doc.setFillColor(...BRAND);
  doc.rect(0, 0, 210, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11);
  doc.text(`IT Teknikk AS – ${typeLabel}`, 14, 12);
  doc.setFontSize(15);
  doc.setFont("helvetica", "bold");
  doc.text(`${obj.objektnummer} – ${obj.produktnavn || obj.produkt_type}`, 14, 22);

  // ── Info-grid ──
  const col1 = 14, col2 = 80, col3 = 146;
  let y = 38;

  infoFelt("Objektnummer", obj.objektnummer, col1, y);
  infoFelt("Produkttype", obj.produkt_type, col2, y);
  infoFelt("Type", typeLabel, col3, y);

  y += 18;
  infoFelt("Bruker", obj.bruker ?? "–", col1, y);
  infoFelt("Første gang utlevert", obj.utlevert_dato ? formatDato(obj.utlevert_dato) : "–", col2, y);
  infoFelt("Sist justert", obj.sist_justert ? formatDato(obj.sist_justert) : "–", col3, y);

  y += 18;
  infoFelt("Kunde", kundeNavn, col1, y);
  infoFelt("Leiesats", `${sats}%`, col2, y);

  doc.setTextColor(130, 130, 130);
  doc.setFontSize(7.5);
  doc.setFont("helvetica", "normal");
  doc.text("LEIEBELØP/MND", col3, y);
  doc.setTextColor(...BRAND);
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.text(formatKr(leiebelop), col3, y + 7);

  y += 22;

  // ── Produktlinjer ──
  if (varelinjer.length > 0) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(100, 100, 100);
    doc.text("PRODUKTLINJER", 14, y);

    const vRader = varelinjer.map((v, i) => [
      String.fromCharCode(65 + i),
      v.beskrivelse,
      formatKr(v.pris),
      String(v.antall).replace(".", ","),
      formatKr(v.pris * v.antall),
      v.dato ? formatDato(v.dato) : "–",
      v.referanse ?? "–",
    ]);

    autoTable(doc, {
      startY: y + 4,
      head: [["", "Beskrivelse", "Pris", "Antall", "Beløp", "Dato", "Referanse"]],
      body: vRader,
      foot: [["", "Sum", formatKr(sumPris), "", formatKr(sumBelop), "", ""]],
      headStyles: { fillColor: [...GRAY_BG], textColor: [80, 80, 80], fontSize: 7.5 },
      footStyles: { fillColor: [...GRAY_BG], textColor: 30, fontStyle: "bold", fontSize: 8 },
      bodyStyles: { fontSize: 8.5 },
      columnStyles: { 0: { cellWidth: 10, fontStyle: "bold" } },
      // Ingen halign: right – alt venstrejustert
    });

    y = (doc as DocWithAutoTable).lastAutoTable.finalY + 10;
  }

  const sidehøyde = doc.internal.pageSize.getHeight();
  const bunnY = Math.max(y + 10, sidehøyde - 30);
  lagBunntekst(doc, kundeNavn, bunnY);

  const dato = new Date().toISOString().split("T")[0];
  doc.save(`produktark_${obj.objektnummer}_${dato}.pdf`);
}

// Alias brukt fra ProduktarkHandlinger
export function genererPDF(kunde: KundeMedObjekter): void {
  genererProduktarkPDF(kunde);
}
