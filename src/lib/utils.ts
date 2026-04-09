export function formatKr(value: number): string {
  return new Intl.NumberFormat("nb-NO", {
    style: "currency",
    currency: "NOK",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatDato(dateStr: string): string {
  return new Intl.DateTimeFormat("nb-NO").format(new Date(dateStr));
}

export function beregnLeie(verdi: number, leiesats: number): number {
  return verdi * (leiesats / 100);
}
