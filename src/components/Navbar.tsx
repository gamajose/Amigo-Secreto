import Link from "next/link";
import { Gift } from "lucide-react";
import { SeniorModeToggle } from "./SeniorModeToggle";

interface NavbarProps {
  organizerName?: string | null;
}

export function Navbar({ organizerName }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-stone-200/80 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-festive-red to-festive-red-dark text-white shadow-sm transition-transform group-hover:scale-105">
            <Gift className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <span className="font-display text-lg font-bold tracking-tight text-ink block">
              Amigo Secreto
            </span>
            <span className="text-[11px] font-medium text-stone-500 hidden sm:block">
              Sorteio Inteligente 2.0
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          <SeniorModeToggle />
          <Link
            href="/entrar"
            className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-stone-700 hover:bg-stone-50 transition-colors"
          >
            Entrar com Código
          </Link>
          {organizerName ? (
            <Link
              href="/dashboard"
              className="rounded-xl bg-festive-red px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-festive-red-dark transition-colors"
            >
              Meus Eventos
            </Link>
          ) : (
            <Link
              href="/login"
              className="rounded-xl bg-festive-red px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-festive-red-dark transition-colors"
            >
              Organizar
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
