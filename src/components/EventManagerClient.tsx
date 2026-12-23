"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import {
  ArrowLeft,
  Users,
  ShieldCheck,
  Settings,
  Sparkles,
  Copy,
  Check,
  MessageCircle,
  UserPlus,
  Trash2,
  ListPlus,
  Ban,
  RefreshCw,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  Heart,
  Eye,
  Share2,
  Layers,
} from "lucide-react";
import {
  EVENT_MODE_LIST,
  EVENT_STATUS_LABELS,
  buildParticipantWhatsAppMessage,
  buildWhatsAppUrl,
  formatBudgetRange,
  formatDatePtBr,
  getEventMode,
} from "@/lib/modes";
import { SeniorModeToggle } from "./SeniorModeToggle";

interface EventGroup {
  id: string;
  name: string;
  color: string;
}

interface EventParticipant {
  id: string;
  groupId: string | null;
  name: string;
  nickname: string;
  phone: string;
  cpfLast4: string;
  pin: string;
  magicToken: string;
  confirmed: boolean;
  revealedAt: string | null;
  _count: { wishlistItems: number };
}

interface EventExclusion {
  id: string;
  giverId: string;
  blockedReceiverId: string;
  reason: string;
  giver: { id: string; name: string };
  blockedReceiver: { id: string; name: string };
}

interface EventDetail {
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
  drawnAt: string | null;
  drawVersion: number;
  groups: EventGroup[];
  participants: EventParticipant[];
  exclusions: EventExclusion[];
  drawCheck: {
    feasible: boolean;
    reason?: string;
    warnings: string[];
  };
}

const GROUP_COLORS = [
  "#0F5132",
  "#D93848",
  "#1D4ED8",
  "#B45309",
  "#7E22CE",
  "#0F766E",
  "#BE185D",
];

type TabKey = "overview" | "participants" | "rules" | "settings";

export function EventManagerClient({ eventId }: { eventId: string }) {
  const router = useRouter();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabKey>("overview");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [origin, setOrigin] = useState("");

  // Participant single form
  const [pName, setPName] = useState("");
  const [pPhone, setPPhone] = useState("");
  const [pCpf, setPCpf] = useState("");
  const [pGroupId, setPGroupId] = useState("");
  const [addingP, setAddingP] = useState(false);

  // Bulk import form
  const [showBulk, setShowBulk] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [bulkGroupId, setBulkGroupId] = useState("");
  const [importingBulk, setImportingBulk] = useState(false);

  // Group form
  const [groupName, setGroupName] = useState("");
  const [groupColor, setGroupColor] = useState(GROUP_COLORS[0]);

  // Exclusion form
  const [exGiver, setExGiver] = useState("");
  const [exReceiver, setExReceiver] = useState("");
  const [exBidi, setExBidi] = useState(true);
  const [exReason, setExReason] = useState("Casal");

  // Draw state
  const [drawing, setDrawing] = useState(false);

  // Settings form
  const [sTitle, setSTitle] = useState("");
  const [sDesc, setSDesc] = useState("");
  const [sMode, setSMode] = useState("TRADICIONAL");
  const [sMin, setSMin] = useState("");
  const [sMax, setSMax] = useState("");
  const [sDate, setSDate] = useState("");
  const [sLocation, setSLocation] = useState("");
  const [sRules, setSRules] = useState("");
  const [sGrouped, setSGrouped] = useState(false);
  const [sSelfJoin, setSSelfJoin] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const flash = (type: "ok" | "err", text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  const loadEvent = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/${eventId}`);
      if (res.status === 401) {
        router.push("/login");
        return;
      }
      if (!res.ok) {
        router.push("/dashboard");
        return;
      }
      const data = await res.json();
      const ev: EventDetail = data.event;
      setEvent(ev);
      setSTitle(ev.title);
      setSDesc(ev.description);
      setSMode(ev.mode);
      setSMin(ev.minBudget !== null ? String(ev.minBudget) : "");
      setSMax(ev.maxBudget !== null ? String(ev.maxBudget) : "");
      setSDate(ev.eventDate ? ev.eventDate.slice(0, 10) : "");
      setSLocation(ev.location);
      setSRules(ev.rules);
      setSGrouped(ev.grouped);
      setSSelfJoin(ev.allowSelfJoin);
    } finally {
      setLoading(false);
    }
  }, [eventId, router]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      flash("err", "Não foi possível copiar automaticamente.");
    }
  };

  const handleAddParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingP(true);
    try {
      const res = await fetch(`/api/events/${eventId}/participants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: pName,
          phone: pPhone,
          cpf: pCpf,
          groupId: pGroupId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Erro ao adicionar.");
      setPName("");
      setPPhone("");
      setPCpf("");
      flash("ok", `${data.participant.name} adicionado(a) com sucesso!`);
      await loadEvent();
    } finally {
      setAddingP(false);
    }
  };

  const handleBulkImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setImportingBulk(true);
    try {
      const res = await fetch(`/api/events/${eventId}/participants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rawText: bulkText,
          groupId: bulkGroupId || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Erro na importação.");
      setBulkText("");
      setShowBulk(false);
      flash("ok", `${data.count} participantes importados com sucesso!`);
      await loadEvent();
    } finally {
      setImportingBulk(false);
    }
  };

  const handleDeleteParticipant = async (pid: string, name: string) => {
    if (!confirm(`Remover ${name} do evento?`)) return;
    const res = await fetch(`/api/events/${eventId}/participants/${pid}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) return flash("err", data.error || "Não foi possível remover.");
    flash("ok", `${name} removido(a).`);
    await loadEvent();
  };

  const handleChangeParticipantGroup = async (pid: string, groupId: string) => {
    const res = await fetch(`/api/events/${eventId}/participants/${pid}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ groupId: groupId || null }),
    });
    if (res.ok) await loadEvent();
  };

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    const res = await fetch(`/api/events/${eventId}/groups`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: groupName, color: groupColor }),
    });
    const data = await res.json();
    if (!res.ok) return flash("err", data.error || "Erro ao criar grupo.");
    setGroupName("");
    setGroupColor(GROUP_COLORS[(event?.groups.length ?? 0 + 1) % GROUP_COLORS.length]);
    flash("ok", `Grupo "${data.group.name}" criado!`);
    await loadEvent();
  };

  const handleDeleteGroup = async (gid: string) => {
    if (!confirm("Remover este grupo? Os participantes continuam no evento.")) return;
    const res = await fetch(`/api/events/${eventId}/groups/${gid}`, {
      method: "DELETE",
    });
    if (res.ok) {
      flash("ok", "Grupo removido.");
      await loadEvent();
    }
  };

  const handleCreateExclusion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exGiver || !exReceiver) return;
    const res = await fetch(`/api/events/${eventId}/exclusions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        giverId: exGiver,
        blockedReceiverId: exReceiver,
        bidirectional: exBidi,
        reason: exReason,
      }),
    });
    const data = await res.json();
    if (!res.ok) return flash("err", data.error || "Erro ao criar restrição.");
    setExGiver("");
    setExReceiver("");
    flash("ok", "Restrição adicionada!");
    await loadEvent();
  };

  const handleDeleteExclusion = async (exId: string) => {
    const res = await fetch(`/api/events/${eventId}/exclusions/${exId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      flash("ok", "Restrição removida.");
      await loadEvent();
    }
  };

  const handleToggleGrouped = async (next: boolean) => {
    const res = await fetch(`/api/events/${eventId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ grouped: next }),
    });
    if (res.ok) {
      await loadEvent();
    }
  };

  const handleDraw = async (forceRedraw = false) => {
    if (
      forceRedraw &&
      !confirm(
        "Atenção: Refazer o sorteio vai gerar novos pares criptografados e zerar quem já abriu o envelope. Deseja continuar?"
      )
    ) {
      return;
    }
    setDrawing(true);
    try {
      const res = await fetch(`/api/events/${eventId}/draw`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ forceRedraw }),
      });
      const data = await res.json();
      if (!res.ok) {
        flash("err", data.error || "Não foi possível realizar o sorteio.");
        return;
      }
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#D93848", "#0F5132", "#E5A93B", "#FFFBF5"],
      });
      flash(
        "ok",
        `🎉 Sorteio realizado com criptografia! Agora envie o link secreto para cada participante no WhatsApp.`
      );
      await loadEvent();
      setTab("participants");
    } finally {
      setDrawing(false);
    }
  };

  const handleReopen = async () => {
    if (
      !confirm(
        "Reabrir o evento vai apagar o sorteio atual para você poder adicionar/remover participantes. Confirmar?"
      )
    ) {
      return;
    }
    const res = await fetch(`/api/events/${eventId}/draw`, { method: "DELETE" });
    if (res.ok) {
      flash("ok", "Evento reaberto para edições!");
      await loadEvent();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: sTitle,
          description: sDesc,
          mode: sMode,
          minBudget: sMin ? Number(sMin) : null,
          maxBudget: sMax ? Number(sMax) : null,
          eventDate: sDate || null,
          location: sLocation,
          rules: sRules,
          grouped: sGrouped,
          allowSelfJoin: sSelfJoin,
        }),
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Erro ao salvar.");
      flash("ok", "Configurações atualizadas!");
      await loadEvent();
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!confirm("Tem certeza absoluta? Isso apaga o evento, participantes e mensagens permanentemente.")) {
      return;
    }
    const res = await fetch(`/api/events/${eventId}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/dashboard");
    }
  };

  if (loading || !event) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-stone-200 border-t-festive-red" />
          <p className="mt-3 text-sm font-medium text-stone-500">Carregando evento...</p>
        </div>
      </div>
    );
  }

  const modeCfg = getEventMode(event.mode);
  const statusCfg = EVENT_STATUS_LABELS[event.status] ?? EVENT_STATUS_LABELS.OPEN;
  const isDrawn = event.status === "DRAWN" || event.status === "COMPLETED";
  const publicJoinUrl = origin ? `${origin}/e/${event.slug}` : `/e/${event.slug}`;
  const confirmedCount = event.participants.filter((p) => p.confirmed).length;
  const revealedCount = event.participants.filter((p) => p.revealedAt !== null).length;
  const wishlistCount = event.participants.filter((p) => p._count.wishlistItems > 0).length;

  return (
    <div className="min-h-dvh flex flex-col pb-12">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-cream/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/dashboard"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
              aria-label="Voltar para Meus Eventos"
            >
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-lg">{modeCfg.emoji}</span>
                <h1 className="font-display text-lg sm:text-xl font-bold text-ink truncate">
                  {event.title}
                </h1>
              </div>
              <div className="flex items-center gap-2 text-xs text-stone-500">
                <span className="font-mono font-bold text-stone-700">{event.slug}</span>
                <span>·</span>
                <span
                  className={`inline-flex rounded-full border px-2 py-0.2 text-[11px] font-semibold ${statusCfg.className}`}
                >
                  {statusCfg.label}
                </span>
              </div>
            </div>
          </div>
          <SeniorModeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 sm:px-6">
        {feedback && (
          <div
            className={`mb-5 rounded-2xl border px-4 py-3 text-sm font-semibold flex items-center gap-2 ${
              feedback.type === "ok"
                ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                : "border-red-200 bg-red-50 text-red-900"
            }`}
          >
            {feedback.type === "ok" ? (
              <CheckCircle2 className="h-5 w-5 shrink-0" />
            ) : (
              <AlertTriangle className="h-5 w-5 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
          {(
            [
              { key: "overview", label: "Painel & Sorteio", icon: Sparkles },
              {
                key: "participants",
                label: `Participantes (${event.participants.length})`,
                icon: Users,
              },
              {
                key: "rules",
                label: `Grupos & Restrições (${event.groups.length + event.exclusions.length})`,
                icon: ShieldCheck,
              },
              { key: "settings", label: "Configurações", icon: Settings },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all ${
                  active
                    ? "bg-ink text-white shadow-sm"
                    : "bg-white border border-stone-200 text-stone-600 hover:bg-stone-50"
                }`}
              >
                <Icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: OVERVIEW & DRAW */}
        {tab === "overview" && (
          <div className="space-y-6">
            {/* Live Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <StatBox
                icon={<Users className="h-5 w-5 text-festive-red" />}
                label="Participantes"
                value={String(event.participants.length)}
                sub={`${confirmedCount} confirmados`}
              />
              <StatBox
                icon={<Heart className="h-5 w-5 text-pink-600" />}
                label="Listas de Desejos"
                value={`${wishlistCount}/${event.participants.length}`}
                sub="Com presentes cadastrados"
              />
              <StatBox
                icon={<Eye className="h-5 w-5 text-festive-green" />}
                label="Já Revelaram"
                value={`${revealedCount}/${event.participants.length}`}
                sub={isDrawn ? "Abriram o envelope" : "Aguardando sorteio"}
              />
              <StatBox
                icon={<Layers className="h-5 w-5 text-amber-600" />}
                label="Regras Ativas"
                value={String(event.exclusions.length + (event.grouped ? event.groups.length : 0))}
                sub={event.grouped ? "Grupos + Restrições" : "Restrições de pares"}
              />
            </div>

            {/* Draw Action Hero Card */}
            <div
              className={`rounded-3xl bg-gradient-to-br ${modeCfg.gradientClass} p-6 sm:p-8 text-white shadow-lg`}
            >
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div className="max-w-xl">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold backdrop-blur-xs">
                    <ShieldCheck className="h-4 w-4" />
                    Criptografia AES-256-GCM · Privacidade Garantida
                  </span>
                  <h2 className="mt-3 font-display text-2xl sm:text-3xl font-bold">
                    {isDrawn
                      ? "Sorteio realizado com sucesso! 🎉"
                      : "Pronto para realizar o sorteio?"}
                  </h2>
                  <p className="mt-2 text-sm text-white/90 leading-relaxed">
                    {isDrawn
                      ? "Os pares estão protegidos e criptografados no banco. Nem você consegue ver quem tirou quem — agora envie os links mágicos no WhatsApp na aba Participantes!"
                      : "Nosso motor inteligente garante que ninguém tira a si mesmo e respeita todas as regras de grupos e restrições de casais/famílias."}
                  </p>

                  {!isDrawn && (
                    <div
                      className={`mt-4 rounded-xl px-4 py-3 text-sm font-medium flex items-start gap-2.5 ${
                        event.drawCheck.feasible
                          ? "bg-white/15 text-white"
                          : "bg-black/30 text-amber-200"
                      }`}
                    >
                      {event.drawCheck.feasible ? (
                        <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5 text-emerald-300" />
                      ) : (
                        <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-300" />
                      )}
                      <div>
                        <p>
                          {event.drawCheck.feasible
                            ? "Tudo validado! Combinação 100% viável com as regras atuais."
                            : event.drawCheck.reason}
                        </p>
                        {event.drawCheck.warnings.length > 0 && (
                          <p className="mt-1 text-xs opacity-85">
                            Aviso: {event.drawCheck.warnings[0]}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-2.5 shrink-0">
                  {!isDrawn ? (
                    <button
                      type="button"
                      disabled={!event.drawCheck.feasible || drawing}
                      onClick={() => handleDraw(false)}
                      className="inline-flex items-center justify-center gap-2 rounded-2xl bg-festive-gold px-7 py-4 text-base font-bold text-stone-950 shadow-lg transition-all hover:scale-[1.02] disabled:opacity-50 disabled:hover:scale-100"
                    >
                      <Sparkles className="h-5 w-5" />
                      {drawing ? "Sorteando..." : "Realizar Sorteio Agora"}
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setTab("participants")}
                        className="inline-flex items-center justify-center gap-2 rounded-2xl bg-festive-gold px-6 py-3.5 text-sm font-bold text-stone-950 shadow-lg hover:scale-[1.02] transition-all"
                      >
                        <MessageCircle className="h-5 w-5" />
                        Enviar Links no WhatsApp
                      </button>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={drawing}
                          onClick={() => handleDraw(true)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/25"
                        >
                          <RefreshCw className="h-4 w-4" />
                          Refazer Sorteio
                        </button>
                        <button
                          type="button"
                          onClick={handleReopen}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/15 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/25"
                        >
                          <Unlock className="h-4 w-4" />
                          Reabrir Lista
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Public Share / Self Join Card */}
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="card p-6">
                <div className="flex items-center gap-2 text-festive-green font-bold text-sm">
                  <Share2 className="h-4 w-4" />
                  Link Público do Evento
                </div>
                <h3 className="mt-1 font-display text-xl font-bold text-ink">
                  {event.allowSelfJoin && !isDrawn
                    ? "Convide no grupo do WhatsApp para auto-inscrição"
                    : "Página pública do evento (entrada por PIN / CPF)"}
                </h3>
                <p className="mt-1 text-sm text-stone-600">
                  Código do evento:{" "}
                  <strong className="font-mono text-ink">{event.slug}</strong>
                </p>

                <div className="mt-4 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    readOnly
                    value={publicJoinUrl}
                    className="input-field text-sm font-mono bg-stone-50"
                  />
                  <button
                    type="button"
                    onClick={() => copyText("public-link", publicJoinUrl)}
                    className="btn-outline shrink-0"
                  >
                    {copiedId === "public-link" ? (
                      <>
                        <Check className="h-4 w-4 text-festive-green" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copiar
                      </>
                    )}
                  </button>
                </div>

                <a
                  href={buildWhatsAppUrl(
                    "",
                    `${modeCfg.emoji} Pessoal! Está aberto o nosso *${event.title}*!\n\n👉 Acesse aqui para ${
                      isDrawn ? "ver quem você tirou" : "se inscrever e montar sua Lista de Desejos"
                    }:\n${publicJoinUrl}\n\nCódigo do evento: *${event.slug}*`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary mt-3 w-full"
                >
                  <MessageCircle className="h-5 w-5" />
                  Compartilhar no Grupo do WhatsApp
                </a>
              </div>

              <div className="card p-6">
                <h3 className="font-display text-xl font-bold text-ink">
                  Resumo do Evento
                </h3>
                <dl className="mt-4 space-y-2.5 text-sm">
                  <div className="flex justify-between gap-2 border-b border-stone-100 pb-2">
                    <dt className="text-stone-500">Data</dt>
                    <dd className="font-semibold text-ink">{formatDatePtBr(event.eventDate)}</dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-stone-100 pb-2">
                    <dt className="text-stone-500">Faixa de preço</dt>
                    <dd className="font-semibold text-ink">
                      {formatBudgetRange(event.minBudget, event.maxBudget)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 border-b border-stone-100 pb-2">
                    <dt className="text-stone-500">Local</dt>
                    <dd className="font-semibold text-ink">{event.location || "A definir"}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-stone-500">Grupos exclusivos</dt>
                    <dd className="font-semibold text-ink">
                      {event.grouped ? "Ativado (mesmo grupo não se tira)" : "Desativado"}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PARTICIPANTS */}
        {tab === "participants" && (
          <div className="space-y-6">
            {!isDrawn && (
              <div className="card p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
                    <UserPlus className="h-5 w-5 text-festive-red" />
                    Adicionar Participantes
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowBulk((v) => !v)}
                    className="btn-outline text-xs py-2"
                  >
                    <ListPlus className="h-4 w-4" />
                    {showBulk ? "Voltar ao cadastro individual" : "Colar lista do WhatsApp"}
                  </button>
                </div>

                {showBulk ? (
                  <form onSubmit={handleBulkImport} className="space-y-3">
                    <p className="text-xs text-stone-600">
                      Cole um nome por linha. Você pode incluir o WhatsApp separado por traço ou vírgula (ex:{" "}
                      <code className="bg-stone-100 px-1.5 py-0.5 rounded">João Silva - 11999998888</code>).
                    </p>
                    <textarea
                      rows={5}
                      required
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                      placeholder={"1. Vó Maria - 11988887777\n2. Tio Carlos - 11977776666\n3. Ana Paula"}
                      className="input-field font-mono text-sm"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      {event.groups.length > 0 ? (
                        <select
                          value={bulkGroupId}
                          onChange={(e) => setBulkGroupId(e.target.value)}
                          className="input-field w-full sm:w-64"
                        >
                          <option value="">Sem grupo definido</option>
                          {event.groups.map((g) => (
                            <option key={g.id} value={g.id}>
                              Grupo: {g.name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <div />
                      )}
                      <button type="submit" disabled={importingBulk} className="btn-primary">
                        {importingBulk ? "Importando..." : "Importar Lista"}
                      </button>
                    </div>
                  </form>
                ) : (
                  <form
                    onSubmit={handleAddParticipant}
                    className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
                  >
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={pName}
                      onChange={(e) => setPName(e.target.value)}
                      placeholder="Nome *"
                      className="input-field"
                    />
                    <input
                      type="tel"
                      value={pPhone}
                      onChange={(e) => setPPhone(e.target.value)}
                      placeholder="WhatsApp (opcional)"
                      className="input-field"
                    />
                    <input
                      type="text"
                      value={pCpf}
                      onChange={(e) => setPCpf(e.target.value)}
                      placeholder="CPF (opcional)"
                      className="input-field"
                    />
                    <select
                      value={pGroupId}
                      onChange={(e) => setPGroupId(e.target.value)}
                      className="input-field"
                    >
                      <option value="">Sem grupo</option>
                      {event.groups.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                    <button type="submit" disabled={addingP} className="btn-primary">
                      {addingP ? "Salvando..." : "Adicionar"}
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* Participants List */}
            <div className="space-y-3">
              {event.participants.length === 0 ? (
                <div className="card p-8 text-center text-stone-500">
                  Nenhum participante ainda. Adicione acima ou compartilhe o link de auto-inscrição!
                </div>
              ) : (
                event.participants.map((p) => {
                  const magicUrl = origin ? `${origin}/p/${p.magicToken}` : `/p/${p.magicToken}`;
                  const waText = buildParticipantWhatsAppMessage({
                    participantName: p.name,
                    eventTitle: event.title,
                    mode: event.mode,
                    isDrawn,
                    magicUrl,
                    pin: p.pin,
                    eventSlug: event.slug,
                  });
                  const waUrl = buildWhatsAppUrl(p.phone, waText);
                  const group = event.groups.find((g) => g.id === p.groupId);

                  return (
                    <div
                      key={p.id}
                      className="card p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-ink">{p.name}</h3>
                          {group && (
                            <span
                              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                              style={{ backgroundColor: group.color }}
                            >
                              {group.name}
                            </span>
                          )}
                          {p.revealedAt ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-900">
                              <Eye className="h-3 w-3" />
                              Já abriu o sorteio
                            </span>
                          ) : isDrawn ? (
                            <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                              Ainda não abriu
                            </span>
                          ) : null}
                          {p._count.wishlistItems > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-pink-100 px-2.5 py-0.5 text-xs font-semibold text-pink-900">
                              <Heart className="h-3 w-3" />
                              {p._count.wishlistItems}{" "}
                              {p._count.wishlistItems === 1 ? "desejo" : "desejos"}
                            </span>
                          )}
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
                          <span>
                            PIN: <strong className="font-mono text-stone-800">{p.pin}</strong>
                          </span>
                          {p.phone && <span>Tel: {p.phone}</span>}
                          {p.cpfLast4 && <span>CPF final: •••-{p.cpfLast4}</span>}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {!isDrawn && event.groups.length > 0 && (
                          <select
                            value={p.groupId ?? ""}
                            onChange={(e) => handleChangeParticipantGroup(p.id, e.target.value)}
                            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium text-ink"
                            aria-label={`Grupo de ${p.name}`}
                          >
                            <option value="">Sem grupo</option>
                            {event.groups.map((g) => (
                              <option key={g.id} value={g.id}>
                                {g.name}
                              </option>
                            ))}
                          </select>
                        )}

                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-festive-green px-3.5 py-2 text-xs font-bold text-white hover:bg-festive-green-light"
                        >
                          <MessageCircle className="h-4 w-4" />
                          {isDrawn ? "Enviar Revelação" : "Enviar Convite"}
                        </a>

                        <button
                          type="button"
                          onClick={() => copyText(p.id, magicUrl)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
                        >
                          {copiedId === p.id ? (
                            <>
                              <Check className="h-4 w-4 text-festive-green" />
                              Copiado!
                            </>
                          ) : (
                            <>
                              <Copy className="h-4 w-4" />
                              Link Mágico
                            </>
                          )}
                        </button>

                        {!isDrawn && (
                          <button
                            type="button"
                            onClick={() => handleDeleteParticipant(p.id, p.name)}
                            className="rounded-xl p-2 text-stone-400 hover:bg-red-50 hover:text-red-600"
                            aria-label={`Remover ${p.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 3: GROUPS & EXCLUSIONS */}
        {tab === "rules" && (
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Groups */}
            <div className="card p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-ink">
                    Grupos / Famílias
                  </h2>
                  <p className="mt-1 text-xs text-stone-500">
                    Organize por núcleo familiar, casal ou setor da empresa.
                  </p>
                </div>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink cursor-pointer">
                  <input
                    type="checkbox"
                    checked={event.grouped}
                    onChange={(e) => handleToggleGrouped(e.target.checked)}
                    className="h-4 w-4 accent-festive-green"
                  />
                  Bloquear mesmo grupo
                </label>
              </div>

              <form onSubmit={handleCreateGroup} className="mt-4 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  required
                  minLength={2}
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="Ex: Família Silva, Casal João & Ana"
                  className="input-field flex-1"
                />
                <div className="flex items-center gap-1.5">
                  {GROUP_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setGroupColor(c)}
                      className={`h-7 w-7 rounded-full border-2 ${
                        groupColor === c ? "border-ink scale-110" : "border-transparent"
                      }`}
                      style={{ backgroundColor: c }}
                      aria-label={`Cor ${c}`}
                    />
                  ))}
                </div>
                <button type="submit" className="btn-primary shrink-0">
                  Criar
                </button>
              </form>

              <div className="mt-5 space-y-2">
                {event.groups.length === 0 ? (
                  <p className="text-sm text-stone-400 py-4 text-center">
                    Nenhum grupo criado ainda.
                  </p>
                ) : (
                  event.groups.map((g) => {
                    const members = event.participants.filter((p) => p.groupId === g.id);
                    return (
                      <div
                        key={g.id}
                        className="flex items-center justify-between rounded-xl border border-stone-200 bg-cream/60 px-4 py-3"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="h-3.5 w-3.5 rounded-full shrink-0"
                            style={{ backgroundColor: g.color }}
                          />
                          <div>
                            <p className="text-sm font-bold text-ink">{g.name}</p>
                            <p className="text-xs text-stone-500">
                              {members.length === 0
                                ? "Sem membros atribuídos"
                                : members.map((m) => m.name).join(", ")}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteGroup(g.id)}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Excluir grupo ${g.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Individual Exclusions */}
            <div className="card p-6">
              <h2 className="font-display text-xl font-bold text-ink flex items-center gap-2">
                <Ban className="h-5 w-5 text-festive-red" />
                Restrições Específicas
              </h2>
              <p className="mt-1 text-xs text-stone-500">
                Defina pares específicos que não podem se tirar (ex: casais ou quem já se tirou ano passado).
              </p>

              <form onSubmit={handleCreateExclusion} className="mt-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    required
                    value={exGiver}
                    onChange={(e) => setExGiver(e.target.value)}
                    className="input-field"
                  >
                    <option value="">Pessoa A...</option>
                    {event.participants.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>

                  <select
                    required
                    value={exReceiver}
                    onChange={(e) => setExReceiver(e.target.value)}
                    className="input-field"
                  >
                    <option value="">Não pode tirar Pessoa B...</option>
                    {event.participants
                      .filter((p) => p.id !== exGiver)
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5 sm:items-center">
                  <input
                    type="text"
                    value={exReason}
                    onChange={(e) => setExReason(e.target.value)}
                    placeholder="Motivo (ex: Casal, Ano passado)"
                    className="input-field flex-1"
                  />
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700 shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={exBidi}
                      onChange={(e) => setExBidi(e.target.checked)}
                      className="h-4 w-4 accent-festive-red"
                    />
                    Nos dois sentidos (A ↔ B)
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={event.participants.length < 2}
                  className="btn-primary w-full"
                >
                  Adicionar Restrição
                </button>
              </form>

              <div className="mt-5 space-y-2">
                {event.exclusions.length === 0 ? (
                  <p className="text-sm text-stone-400 py-4 text-center">
                    Nenhuma restrição individual cadastrada.
                  </p>
                ) : (
                  event.exclusions.map((ex) => (
                    <div
                      key={ex.id}
                      className="flex items-center justify-between rounded-xl border border-stone-200 bg-cream/60 px-4 py-2.5 text-sm"
                    >
                      <div>
                        <span className="font-bold text-ink">{ex.giver.name}</span>
                        <span className="mx-2 text-festive-red font-bold">✕ não tira</span>
                        <span className="font-bold text-ink">{ex.blockedReceiver.name}</span>
                        {ex.reason && (
                          <span className="ml-2 rounded-full bg-stone-200/80 px-2 py-0.5 text-[11px] text-stone-700">
                            {ex.reason}
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteExclusion(ex.id)}
                        className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Remover restrição"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: SETTINGS */}
        {tab === "settings" && (
          <div className="card p-6 max-w-2xl">
            <h2 className="font-display text-2xl font-bold text-ink">
              Configurações do Evento
            </h2>
            <form onSubmit={handleSaveSettings} className="mt-5 space-y-4">
              <div>
                <label className="label-field">Título</label>
                <input
                  type="text"
                  required
                  value={sTitle}
                  onChange={(e) => setSTitle(e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label className="label-field">Modo de Jogo</label>
                <select
                  value={sMode}
                  onChange={(e) => setSMode(e.target.value)}
                  className="input-field"
                >
                  {EVENT_MODE_LIST.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.emoji} {m.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label-field">Descrição</label>
                <textarea
                  rows={2}
                  value={sDesc}
                  onChange={(e) => setSDesc(e.target.value)}
                  className="input-field"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label-field">Valor mínimo (R$)</label>
                  <input
                    type="number"
                    min={0}
                    value={sMin}
                    onChange={(e) => setSMin(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-field">Valor máximo (R$)</label>
                  <input
                    type="number"
                    min={0}
                    value={sMax}
                    onChange={(e) => setSMax(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label-field">Data</label>
                  <input
                    type="date"
                    value={sDate}
                    onChange={(e) => setSDate(e.target.value)}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-field">Local</label>
                  <input
                    type="text"
                    value={sLocation}
                    onChange={(e) => setSLocation(e.target.value)}
                    className="input-field"
                  />
                </div>
              </div>

              <div>
                <label className="label-field">Regras do Amigo Secreto</label>
                <textarea
                  rows={3}
                  value={sRules}
                  onChange={(e) => setSRules(e.target.value)}
                  className="input-field"
                />
              </div>

              <div className="space-y-2 rounded-xl border border-stone-200 bg-cream p-3.5">
                <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sGrouped}
                    onChange={(e) => setSGrouped(e.target.checked)}
                    className="h-4 w-4 accent-festive-green"
                  />
                  Pessoas do mesmo grupo não podem se tirar
                </label>
                <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sSelfJoin}
                    onChange={(e) => setSSelfJoin(e.target.checked)}
                    className="h-4 w-4 accent-festive-green"
                  />
                  Permitir auto-inscrição pelo link público
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-100">
                <button
                  type="button"
                  onClick={handleDeleteEvent}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="h-4 w-4" />
                  Excluir Evento
                </button>
                <button type="submit" disabled={savingSettings} className="btn-primary">
                  {savingSettings ? "Salvando..." : "Salvar Alterações"}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

function StatBox({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub: string;
}) {
  return (
    <div className="card p-4 sm:p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-stone-500">{label}</span>
        {icon}
      </div>
      <p className="mt-2 font-display text-2xl sm:text-3xl font-bold text-ink">
        {value}
      </p>
      <p className="mt-0.5 text-xs text-stone-500">{sub}</p>
    </div>
  );
}
