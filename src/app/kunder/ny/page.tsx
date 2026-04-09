"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Navbar from "@/components/Navbar";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function NyKundePage() {
  const router = useRouter();
  const supabase = createClient();
  const [laster, setLaster] = useState(false);
  const [feil, setFeil] = useState("");

  const [form, setForm] = useState({
    firmanavn: "",
    brukernavn: "",
    leiesats: "8",
  });

  function oppdater(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFeil("");
    setLaster(true);

    const { error } = await supabase.from("kunder").insert({
      firmanavn: form.firmanavn.trim(),
      brukernavn: form.brukernavn.trim(),
      leiesats: parseFloat(form.leiesats),
      sist_justert: new Date().toISOString().split("T")[0],
    });

    if (error) {
      setFeil("Kunne ikke lagre kunde: " + error.message);
      setLaster(false);
      return;
    }

    router.push("/kunder");
    router.refresh();
  }

  return (
    <>
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
        <Link
          href="/kunder"
          className="flex items-center gap-1 text-gray-500 hover:text-brand-700 mb-6 text-sm"
        >
          <ArrowLeft className="w-4 h-4" />
          Tilbake
        </Link>

        <h1 className="text-2xl font-bold text-gray-900 mb-6">Ny kunde</h1>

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
              placeholder="Firmanavn"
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
              placeholder="Kontaktperson"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Leiesats (%)
            </label>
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
              {laster ? "Lagrer..." : "Opprett kunde"}
            </button>
            <Link
              href="/kunder"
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
