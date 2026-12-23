"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Gift,
  Plus,
  LogOut,
  Users,
  Calendar,
  Eye,
  Heart,
  ArrowRight,
  X,
  Sparkles,
  Copy,
  Check,
} from "lucide-react";
import {
  EVENT_MODE_LIST,
  EVENT_STATUS_LABELS,
  EventModeId,
  formatBudgetRange,
  formatDatePtBr,
  getEventMode,
} from "@/lib/modes";
import { SeniorModeToggle } from "./SeniorModeToggle";

interface EventSummary {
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
  drawnAt: string | null;
  stats: {
    totalParticipants: number;
    confirmedCount: number;
    revealedCount: number;
    wishlistReadyCount: number;
    groupsCount: number;
    exclusionsCount: number;
  };
}

export function DashboardClient({
  organizer,
}: {
  organizer: { id: string; name: string; email: string };
}) {
  const router = useRouter();
  const [events, setEvents] = useState<EventSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // Create form state
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [mode, setMode] = useState<EventModeId>("NATAL");
  const [grouped, setGrouped] = useState(true);
  const [allowSelfJoin, setAllowSelfJoin] = useState(true);
  const [minBudget, setMinBudget] = useState("50");
  const [maxBudget, setMaxBudget] = useState("150");
  const [eventDate, setEventDate] = useState("");
  const [location, setLocation] = useState("");
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState("");

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/events");
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      const data = await res.json();
      setEvents(data.events ?? []);
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const handleCopySlug = async (slug: string) => {
    try {
      await navigator.clipboard.writeText(slug);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setCreating(true);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          mode,
          grouped,
          allowSelfJoin,
          minBudget: minBudget ? Number(minBudget) : null,
          maxBudget: maxBudget ? Number(maxBudget) : null,
          eventDate: eventDate || null,
          location,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Erro ao criar evento.");
        return;
      }
      setShowModal(false);
      router.push(`/dashboard/eventos/${data.event.id}`);
    } catch {
      setFormError("Erro de conexão.");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-cream/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-festive-red text-white shadow-sm">
              <Gift className="h-5 w-5" />
            </div>
            <div>
              <span className="font-display text-lg font-bold text-ink block leading-none">
                Amigo Secreto
              </span>
              <span className="text-xs text-stone-500">
                Olá, {organizer.name.split(" ")[0]}
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <SeniorModeToggle />
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-stone-600 hover:bg-stone-50 hover:text-ink"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Sair</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="font-display text-3xl font-bold text-ink">
              Meus Eventos
            </h1>
            <p className="mt-1 text-sm text-stone-600">
              Gerencie seus sorteios, grupos, restrições e acompanhe quem já abriu o presente.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="btn-primary w-full sm:w-auto"
          >
            <Plus className="h-5 w-5" />
            Novo Amigo Secreto
          </button>
        </div>

        {loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="card h-56 animate-pulse bg-stone-100/80" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="card p-10 text-center max-w-xl mx-auto">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-festive-gold-soft text-3xl">
              🎁
            </div>
            <h2 className="font-display text-2xl font-bold text-ink">
              Crie seu primeiro Amigo Secreto
            </h2>
            <p className="mt-2 text-sm text-stone-600">
              Em menos de 2 minutos você configura o tema, adiciona a galera (ou cola a lista do WhatsApp) e dispara os links mágicos!
            </p>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="btn-primary mt-6"
            >
              <Sparkles className="h-4 w-4" />
              Criar Meu Primeiro Evento
            </button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => {
              const modeCfg = getEventMode(ev.mode);
              const statusCfg =
                EVENT_STATUS_LABELS[ev.status] ?? EVENT_STATUS_LABELS.OPEN;
              const revealPct =
                ev.stats.totalParticipants > 0
                  ? Math.round(
                      (ev.stats.revealedCount / ev.stats.totalParticipants) * 100
                    )
                  : 0;

              return (
                <div
                  key={ev.id}
                  className="card flex flex-col justify-between p-5 transition-all hover:shadow-card-hover"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${modeCfg.badgeClass}`}
                      >
                        <span>{modeCfg.emoji}</span>
                        {modeCfg.label}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusCfg.className}`}
                      >
                        {statusCfg.label}
                      </span>
                    </div>

                    <h2 className="mt-3 font-display text-xl font-bold text-ink line-clamp-1">
                      {ev.title}
                    </h2>
                    {ev.description && (
                      <p className="mt-1 text-xs text-stone-500 line-clamp-2">
                        {ev.description}
                      </p>
                    )}

                    <div className="mt-3 flex items-center gap-2 text-xs text-stone-500">
                      <Calendar className="h-3.5 w-3.5 shrink-0" />
                      <span>{formatDatePtBr(ev.eventDate)}</span>
                      <span>·</span>
                      <span>{formatBudgetRange(ev.minBudget, ev.maxBudget)}</span>
                    </div>

                    <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-cream p-3 border border-stone-200/60">
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 text-xs text-stone-500">
                          <Users className="h-3.5 w-3.5" />
                        </div>
                        <p className="text-base font-bold text-ink">
                          {ev.stats.totalParticipants}
                        </p>
                        <p className="text-[10px] text-stone-500">Pessoas</p>
                      </div>
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 text-xs text-stone-500">
                          <Heart className="h-3.5 w-3.5 text-pink-600" />
                        </div>
                        <p className="text-base font-bold text-ink">
                          {ev.stats.wishlistReadyCount}
                        </p>
                        <p className="text-[10px] text-stone-500">Wishlists</p>
                      </div>
                      <div className="text-center">
                        <div className="flex items-center justify-center gap-1 text-xs text-stone-500">
                          <Eye className="h-3.5 w-3.5 text-festive-green" />
                        </div>
                        <p className="text-base font-bold text-ink">
                          {ev.stats.revealedCount}
                        </p>
                        <p className="text-[10px] text-stone-500">Revelaram</p>
                      </div>
                    </div>

                    {ev.status === "DRAWN" && ev.stats.totalParticipants > 0 && (
                      <div className="mt-3">
                        <div className="flex justify-between text-[11px] font-medium text-stone-600 mb-1">
                          <span>Abertura dos envelopes</span>
                          <span>{revealPct}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                          <div
                            className="h-full rounded-full bg-festive-green transition-all"
                            style={{ width: `${revealPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-stone-100 pt-4">
                    <button
                      type="button"
                      onClick={() => handleCopySlug(ev.slug)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-stone-100 px-2.5 py-1.5 text-xs font-mono font-semibold text-stone-700 hover:bg-stone-200"
                      title="Copiar código do evento"
                    >
                      {copiedSlug === ev.slug ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-festive-green" />
                          Copiado!
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          {ev.slug}
                        </>
                      )}
                    </button>

                    <Link
                      href={`/dashboard/eventos/${ev.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition-colors"
                    >
                      Gerenciar
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Modal Criar Evento */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white p-6 sm:p-7 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-100 pb-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink">
                  Novo Amigo Secreto
                </h2>
                <p className="text-xs text-stone-500">
                  Configure os detalhes — você pode alterar tudo antes do sorteio.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl p-2 text-stone-400 hover:bg-stone-100 hover:text-ink"
                aria-label="Fechar modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreate} className="mt-5 space-y-4">
              <div>
                <label className="label-field">Escolha o modo / tema</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {EVENT_MODE_LIST.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMode(m.id)}
                      className={`rounded-xl border p-2.5 text-left transition-all ${
                        mode === m.id
                          ? "border-festive-red bg-red-50/70 ring-2 ring-festive-red/20"
                          : "border-stone-200 hover:border-stone-300"
                      }`}
                    >
                      <span className="text-xl block">{m.emoji}</span>
                      <span className="text-xs font-bold text-ink block mt-1">
                        {m.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="ev-title" className="label-field">
                  Nome do Evento *
                </label>
                <input
                  id="ev-title"
                  type="text"
                  required
                  minLength={3}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: Natal da Família Silva 2026"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="ev-desc" className="label-field">
                  Recado / Descrição (opcional)
                </label>
                <textarea
                  id="ev-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ex: Ceia na casa da Vó Maria às 20h! Não esqueça de preencher sua lista de desejos."
                  className="input-field"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ev-min" className="label-field">
                    Valor mínimo (R$)
                  </label>
                  <input
                    id="ev-min"
                    type="number"
                    min={0}
                    value={minBudget}
                    onChange={(e) => setMinBudget(e.target.value)}
                    placeholder="50"
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="ev-max" className="label-field">
                    Valor máximo (R$)
                  </label>
                  <input
                    id="ev-max"
                    type="number"
                    min={0}
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(e.target.value)}
                    placeholder="150"
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ev-date" className="label-field">
                    Data da revelação
                  </label>
                  <input
                    id="ev-date"
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label htmlFor="ev-location" className="label-field">
                    Local (ou link online)
                  </label>
                  <input
                    id="ev-location"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Ex: Casa da Vó / Google Meet"
                    className="input-field"
                  />
                </div>
              </div>

              <div className="space-y-2.5 rounded-xl border border-stone-200 bg-cream p-3.5">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={grouped}
                    onChange={(e) => setGrouped(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded accent-festive-green"
                  />
                  <span className="text-sm">
                    <strong className="text-ink block">
                      Usar grupos (Famílias / Casais / Equipes)
                    </strong>
                    <span className="text-xs text-stone-500">
                      Pessoas no mesmo grupo nunca tiram umas às outras no sorteio.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowSelfJoin}
                    onChange={(e) => setAllowSelfJoin(e.target.checked)}
                    className="mt-1 h-4 w-4 rounded accent-festive-green"
                  />
                  <span className="text-sm">
                    <strong className="text-ink block">
                      Permitir auto-inscrição por link público
                    </strong>
                    <span className="text-xs text-stone-500">
                      Envie 1 link no grupo do WhatsApp e cada pessoa se cadastra sozinha.
                    </span>
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="btn-outline"
                >
                  Cancelar
                </button>
                <button type="submit" disabled={creating} className="btn-primary">
                  {creating ? "Criando..." : "Criar Evento"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
