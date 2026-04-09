export interface Varelinje {
  id: string;
  objekt_id: string;
  beskrivelse: string;
  pris: number;
  antall: number;
  dato: string | null;
  referanse: string | null;
  sort_order: number;
  created_at: string;
}

export interface Objekt {
  id: string;
  kunde_id: string;
  objektnummer: string;
  produkt_type: string; // PC, Bærbar PC, Skjerm, etc. (type for hele pakken)
  produktnavn: string; // f.eks. "PC-pakke til Per Hansen"
  type: "leasing" | "serviceavtale";
  bruker: string | null;
  utlevert_dato: string | null; // Første gang utlevert
  sist_justert: string | null; // Sist justert leiesats
  verdi: number; // Beregnet = sum(pris × antall) fra varelinjer
  leiesats_override: number | null; // null = bruk kundens leiesats
  varelinjer?: Varelinje[];
  deleted_at?: string | null;
  created_at: string;
}

export interface Kunde {
  id: string;
  firmanavn: string;
  brukernavn: string;
  leiesats: number; // e.g. 8 = 8%
  sist_justert: string | null;
  created_at: string;
}

export interface KundeMedObjekter extends Kunde {
  objekter: Objekt[];
  sum_verdi: number;
  sum_leie: number;
}
