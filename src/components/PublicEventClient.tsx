"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Gift,
  Calendar,
  MapPin,
  Wallet,
  Users,
  UserPlus,
  KeyRound,
  ArrowRight,
  ScrollText,
} from "lucide-react";
import {
  EVENT_STATUS_LABELS,
  formatBudgetRange,
  formatDatePtBr,
  getEventMode,
} from "@/lib/modes";
import { SeniorModeToggle } from "./SeniorModeToggle";

interface PublicEvent {
  id: string;
  slug: string;
  title: string;
  description: string;
  mode: string;
  status: string;
  grouped: boolean;
  allowSelfJoin: boolean;
  minBudget: number | null;
  maxBudget: number | null;
  eventDate: string | null;
  location: string;
  rules: string;
  organizer: { name: string };
  groups: Array<{ id: string; name: string; color: string }>;
  _count: { participants: number };
}

export function PublicEventClient({ slug }: { slug: string }) {
  const router = useRouter();
  const [event, setEvent] = useState<PublicEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [modeTab, setModeTab] = useState<"join" | "login">("join");

  // Self-join state
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [phone, setPhone] = useState("");
  const [cpf, setCpf] = useState("");
  const [groupId, setGroupId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Lookup state
  const [identifier, setIdentifier] = useState("");

  useEffect(() => {
    fetch(`/api/public/events/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) {
          setNotFound(true);
          return;
        }
        const data = await res.json();
        setEvent(data.event);
        if (
          !data.event.allowSelfJoin ||
          data.event.status === "DRAWN" ||
          data.event.status === "COMPLETED"
        ) {
          setModeTab("login");
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch(`/api/public/events/${encodeURIComponent(slug)}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          nickname,
          phone,
          cpf,
          groupId: groupId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Não foi possível entrar no evento.");
        return;
      }
      router.push(`/p/${data.participant.magicToken}`);
    } catch {
      setError("Erro de conexão.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/public/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug, identifier }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Cadastro não encontrado.");
        return;
      }
      router.push(`/p/${data.magicToken}`);
    } catch {
      setError("Erro de conexão.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-stone-200 border-t-festive-red" />
      </div>
    );
  }

  if (notFound || !event) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center p-6 text-center">
        <div className="text-5xl mb-4">🎁</div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Evento não encontrado
        </h1>
        <p className="mt-2 text-sm text-stone-600 max-w-md">
          Verifique se o código <strong className="font-mono">{slug}</strong> está correto ou peça um novo link ao organizador.
        </p>
        <Link href="/entrar" className="btn-primary mt-6">
          Digitar outro código
        </Link>
      </div>
    );
  }

  const modeCfg = getEventMode(event.mode);
  const statusCfg = EVENT_STATUS_LABELS[event.status] ?? EVENT_STATUS_LABELS.OPEN;
  const canJoin =
    event.allowSelfJoin &&
    event.status !== "DRAWN" &&
    event.status !== "COMPLETED";

  return (
    <div className="min-h-dvh flex flex-col pb-12">
      <header className="border-b border-stone-200/80 bg-cream/95 px-4 py-3">
        <div className="mx-auto flex max-w-2xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-display text-lg font-bold text-ink">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-festive-red text-white">
              <Gift className="h-5 w-5" />
            </span>
            Amigo Secreto
          </Link>
          <SeniorModeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-6 space-y-5">
        {/* Event Banner */}
        <div
          className={`rounded-3xl bg-gradient-to-br ${modeCfg.gradientClass} p-6 sm:p-8 text-white shadow-lg`}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
              {modeCfg.emoji} {modeCfg.label}
            </span>
            <span className="inline-flex rounded-full bg-black/20 px-3 py-1 text-xs font-semibold">
              {statusCfg.label}
            </span>
          </div>

          <h1 className="mt-3 font-display text-3xl sm:text-4xl font-bold">
            {event.title}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-white/80">
            Organizado por <strong>{event.organizer.name}</strong> · Código:{" "}
            <strong className="font-mono">{event.slug}</strong>
          </p>
          {event.description && (
            <p className="mt-3 text-sm sm:text-base text-white/95 leading-relaxed">
              {event.description}
            </p>
          )}

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="rounded-xl bg-white/15 p-2.5">
              <Calendar className="h-4 w-4 mb-1 opacity-80" />
              <p className="font-semibold">{formatDatePtBr(event.eventDate)}</p>
            </div>
            <div className="rounded-xl bg-white/15 p-2.5">
              <Wallet className="h-4 w-4 mb-1 opacity-80" />
              <p className="font-semibold">
                {formatBudgetRange(event.minBudget, event.maxBudget)}
              </p>
            </div>
            <div className="rounded-xl bg-white/15 p-2.5">
              <MapPin className="h-4 w-4 mb-1 opacity-80" />
              <p className="font-semibold truncate">{event.location || "A definir"}</p>
            </div>
            <div className="rounded-xl bg-white/15 p-2.5">
              <Users className="h-4 w-4 mb-1 opacity-80" />
              <p className="font-semibold">{event._count.participants} participantes</p>
            </div>
          </div>
        </div>

        {event.rules && (
          <div className="card p-5 flex items-start gap-3">
            <ScrollText className="h-5 w-5 text-festive-green shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-ink">Regras combinadas</h2>
              <p className="mt-1 text-sm text-stone-600 whitespace-pre-line">
                {event.rules}
              </p>
            </div>
          </div>
        )}

        {/* Action Card */}
        <div className="card p-6 sm:p-7">
          {canJoin && (
            <div className="grid grid-cols-2 gap-2 mb-6 rounded-xl bg-stone-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setModeTab("join");
                  setError("");
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-bold transition-all ${
                  modeTab === "join"
                    ? "bg-white text-ink shadow-xs"
                    : "text-stone-600 hover:text-ink"
                }`}
              >
                <UserPlus className="h-4 w-4" />
                Quero Participar
              </button>
              <button
                type="button"
                onClick={() => {
                  setModeTab("login");
                  setError("");
                }}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-sm font-bold transition-all ${
                  modeTab === "login"
                    ? "bg-white text-ink shadow-xs"
                    : "text-stone-600 hover:text-ink"
                }`}
              >
                <KeyRound className="h-4 w-4" />
                Já Estou na Lista
              </button>
            </div>
          )}

          {error && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800">
              {error}
            </div>
          )}

          {modeTab === "join" && canJoin ? (
            <form onSubmit={handleJoin} className="space-y-4">
              <h2 className="font-display text-xl font-bold text-ink">
                Confirmar minha participação
              </h2>
              <p className="text-sm text-stone-600">
                Preencha seus dados rápidos para entrar e já montar sua Lista de Desejos!
              </p>

              <div>
                <label className="label-field">Seu nome completo *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Ana Clara Souza"
                  className="input-field"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label-field">Apelido (como te chamam)</label>
                  <input
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder="Ex: Aninha / Tia Ana"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-field">WhatsApp (facilita entrar depois)</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(11) 99999-8888"
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label-field">CPF (opcional — protegido com hash)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={cpf}
                    onChange={(e) => setCpf(e.target.value)}
                    placeholder="000.000.000-00"
                    className="input-field"
                  />
                </div>
                {event.groups.length > 0 && (
                  <div>
                    <label className="label-field">Seu Grupo / Família</label>
                    <select
                      value={groupId}
                      onChange={(e) => setGroupId(e.target.value)}
                      className="input-field"
                    >
                      <option value="">Selecione seu grupo (opcional)</option>
                      {event.groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-4">
                {submitting ? "Entrando..." : "Entrar no Amigo Secreto"}
                <ArrowRight className="h-5 w-5" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleLookup} className="space-y-4">
              <h2 className="font-display text-xl font-bold text-ink">
                Acessar meu envelope secreto
              </h2>
              <p className="text-sm text-stone-600">
                Digite seu <strong>PIN de 6 dígitos</strong>, seu <strong>CPF</strong> ou seu{" "}
                <strong>número de celular</strong> cadastrado pelo organizador.
              </p>

              <div>
                <label className="label-field">PIN, CPF ou Telefone</label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Digite aqui..."
                  className="input-field text-lg"
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-secondary w-full py-4">
                {submitting ? "Buscando..." : "Abrir Minha Página"}
                <ArrowRight className="h-5 w-5" />
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
