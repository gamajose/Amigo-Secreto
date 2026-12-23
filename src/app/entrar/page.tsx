"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Gift, ArrowRight, KeyRound, HelpCircle } from "lucide-react";
import { SeniorModeToggle } from "@/components/SeniorModeToggle";

export default function EntrarPage() {
  const router = useRouter();
  const [slug, setSlug] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/public/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: slug.trim().toUpperCase(), identifier }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não encontramos seu cadastro.");
        return;
      }
      router.push(`/p/${data.magicToken}`);
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col justify-between px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-lg items-center justify-between">
        <Link
          href="/"
          className="flex items-center gap-2 font-display text-lg font-bold text-ink"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-festive-red text-white">
            <Gift className="h-5 w-5" />
          </span>
          Amigo Secreto
        </Link>
        <SeniorModeToggle />
      </div>

      <main className="mx-auto my-8 w-full max-w-lg">
        <div className="card p-6 sm:p-8">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-festive-green mb-4">
            <KeyRound className="h-6 w-6" />
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Entrar no Meu Amigo Secreto
          </h1>
          <p className="mt-2 text-sm sm:text-base text-stone-600">
            Não precisa criar conta! Digite o <strong>código do evento</strong> e seu{" "}
            <strong>PIN de 6 dígitos</strong> (ou seu CPF / telefone cadastrado).
          </p>

          {error && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label htmlFor="event-code" className="label-field">
                1. Código do Evento
              </label>
              <input
                id="event-code"
                type="text"
                required
                value={slug}
                onChange={(e) => setSlug(e.target.value.toUpperCase())}
                placeholder="Ex: NATAL-SILVA-4821"
                className="input-field font-mono uppercase tracking-wider text-lg"
              />
            </div>

            <div>
              <label htmlFor="identifier" className="label-field">
                2. Seu PIN, CPF ou Telefone
              </label>
              <input
                id="identifier"
                type="text"
                inputMode="numeric"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="Ex: 123456 ou seu CPF/celular"
                className="input-field text-lg"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-secondary w-full py-4 text-base"
            >
              {loading ? "Procurando seu envelope..." : "Ver Meu Amigo Secreto"}
              <ArrowRight className="h-5 w-5" />
            </button>
          </form>

          <div className="mt-6 rounded-xl bg-cream border border-stone-200 p-4 flex items-start gap-3">
            <HelpCircle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
              <strong>Dica fácil:</strong> Se o organizador te mandou um link direto no WhatsApp, basta tocar naquele link que você entra automaticamente sem precisar digitar nada!
            </p>
          </div>
        </div>
      </main>

      <div className="text-center text-xs text-stone-500">
        Quer criar o seu próprio sorteio?{" "}
        <Link href="/cadastro" className="font-bold text-festive-red hover:underline">
          Organizar gratuitamente
        </Link>
      </div>
    </div>
  );
}
