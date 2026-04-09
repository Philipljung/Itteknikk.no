"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { LogOut, Monitor, Search, Trash2 } from "lucide-react";

export default function Navbar() {
  const router = useRouter();
  const supabase = createClient();

  async function loggUt() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <nav className="bg-brand-900 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg">
            <Monitor className="w-6 h-6" />
            IT Teknikk – Leasing
          </Link>
          <div className="flex items-center gap-6">
            <Link href="/" className="hover:text-brand-100 transition-colors">
              Dashboard
            </Link>
            <Link
              href="/kunder"
              className="hover:text-brand-100 transition-colors"
            >
              Kunder
            </Link>
            <Link
              href="/sok"
              className="flex items-center gap-1 hover:text-brand-100 transition-colors"
            >
              <Search className="w-4 h-4" />
              Søk
            </Link>
            <Link
              href="/nylig-slettet"
              className="flex items-center gap-1 hover:text-brand-100 transition-colors opacity-70 hover:opacity-100"
            >
              <Trash2 className="w-4 h-4" />
              Nylig slettet
            </Link>
            <button
              onClick={loggUt}
              className="flex items-center gap-1 hover:text-brand-100 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Logg ut
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
