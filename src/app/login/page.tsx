"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Gift, Eye, EyeOff, ArrowRight, KeyRound } from "lucide-react";
import { SeniorModeToggle } from "@/components/SeniorModeToggle";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível entrar.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Erro de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col justify-between px-4 py-6 sm:px-6">
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-bold text-ink">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-festive-red text-white">
            <Gift className="h-5 w-5" />
          </span>
          Amigo Secreto
        </Link>
        <SeniorModeToggle />
      </div>

      <main className="mx-auto my-8 w-full max-w-md">
        <div className="card p-6 sm:p-8">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
            Entrar como Organizador
          </h1>
          <p className="mt-2 text-sm text-stone-600">
            Acesse seus eventos, gerencie participantes e acompanhe o sorteio.
          </p>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="label-field">
                E-mail
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com"
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="password" className="label-field">
                Senha
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Sua senha"
                  className="input-field pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-stone-400 hover:text-stone-700"
                  aria-label="Mostrar ou ocultar senha"
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
              {loading ? "Entrando..." : "Entrar no Painel"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-stone-600">
            Ainda não tem conta?{" "}
            <Link href="/cadastro" className="font-bold text-festive-red hover:underline">
              Criar conta grátis
            </Link>
          </p>
        </div>

        <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
          <p className="text-sm font-semibold text-emerald-950">
            É participante de um sorteio?
          </p>
          <p className="mt-1 text-xs text-emerald-800">
            Você não precisa criar conta! Entre direto com o código do evento e seu PIN ou CPF.
          </p>
          <Link
            href="/entrar"
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-festive-green px-4 py-2 text-xs font-bold text-white hover:bg-festive-green-light"
          >
            <KeyRound className="h-4 w-4" />
            Acessar como Participante
          </Link>
        </div>
      </main>

      <div />
    </div>
  );
}
