"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import {
  Gift,
  Heart,
  MessageCircle,
  Eye,
  EyeOff,
  ExternalLink,
  Plus,
  Trash2,
  Send,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Wallet,
  MapPin,
  Shirt,
  ThumbsDown,
  Lock,
} from "lucide-react";
import {
  formatBudgetRange,
  formatCurrencyBRL,
  formatDatePtBr,
  getEventMode,
} from "@/lib/modes";
import { SeniorModeToggle } from "./SeniorModeToggle";

interface WishlistItem {
  id: string;
  title: string;
  url: string;
  notes: string;
  priceEstimate: number | null;
  priority: number;
}

interface TargetInfo {
  id: string;
  name: string;
  nickname: string;
  clothingSize: string;
  dislikes: string;
  wishlistNotes: string;
  group: { name: string; color: string } | null;
  wishlistItems: WishlistItem[];
}

interface PortalData {
  event: {
    id: string;
    slug: string;
    title: string;
    description: string;
    mode: string;
    status: string;
    minBudget: number | null;
    maxBudget: number | null;
    eventDate: string | null;
    location: string;
    rules: string;
    organizer: { name: string };
    _count: { participants: number };
  };
  participant: {
    id: string;
    name: string;
    nickname: string;
    pin: string;
    confirmed: boolean;
    revealedAt: string | null;
    clothingSize: string;
    dislikes: string;
    wishlistNotes: string;
    group: { id: string; name: string; color: string } | null;
    wishlistItems: WishlistItem[];
  };
  matchReady: boolean;
  target: TargetInfo | null;
}

interface ChatMessage {
  id: string;
  fromMe: boolean;
  body: string;
  createdAt: string;
}

type PortalTab = "reveal" | "wishlist" | "chat";

const PRIORITY_LABELS: Record<number, { label: string; badge: string }> = {
  1: { label: "⭐ Adoraria muito", badge: "bg-amber-100 text-amber-900" },
  2: { label: "👍 Gostaria", badge: "bg-emerald-100 text-emerald-900" },
  3: { label: "🎁 Legal ganhar", badge: "bg-stone-100 text-stone-700" },
};

const QUICK_QUESTIONS = [
  "Qual sua cor favorita?",
  "Prefere algo útil pro dia a dia ou mais criativo?",
  "Tem alguma alergia ou algo que não gosta?",
  "Você gosta de doces, livros ou roupas?",
];

export function ParticipantPortalClient({ token }: { token: string }) {
  const [data, setData] = useState<PortalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [invalid, setInvalid] = useState(false);
  const [tab, setTab] = useState<PortalTab>("reveal");

  // Reveal suspense & privacy toggle
  const [suspenseStep, setSuspenseStep] = useState<number>(0); // 0 idle, 1..3 countdown
  const [revealing, setRevealing] = useState(false);
  const [privacyHidden, setPrivacyHidden] = useState(false);

  // Profile / Wishlist state
  const [clothingSize, setClothingSize] = useState("");
  const [dislikes, setDislikes] = useState("");
  const [wishlistNotes, setWishlistNotes] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSavedMsg, setProfileSavedMsg] = useState("");

  const [wTitle, setWTitle] = useState("");
  const [wUrl, setWUrl] = useState("");
  const [wPrice, setWPrice] = useState("");
  const [wNotes, setWNotes] = useState("");
  const [wPriority, setWPriority] = useState("1");
  const [addingItem, setAddingItem] = useState(false);

  // Anonymous Chat state
  const [chatTab, setChatTab] = useState<"TO_TARGET" | "TO_SANTA">("TO_TARGET");
  const [toTargetMsgs, setToTargetMsgs] = useState<ChatMessage[]>([]);
  const [fromSantaMsgs, setFromSantaMsgs] = useState<ChatMessage[]>([]);
  const [chatText, setChatText] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");

  const loadPortal = useCallback(async () => {
    try {
      const res = await fetch(`/api/participant/${encodeURIComponent(token)}`);
      if (!res.ok) {
        setInvalid(true);
        return;
      }
      const json: PortalData = await res.json();
      setData(json);
      setClothingSize(json.participant.clothingSize || "");
      setDislikes(json.participant.dislikes || "");
      setWishlistNotes(json.participant.wishlistNotes || "");
    } finally {
      setLoading(false);
    }
  }, [token]);

  const loadChat = useCallback(async () => {
    const res = await fetch(`/api/participant/${encodeURIComponent(token)}/chat`);
    if (res.ok) {
      const json = await res.json();
      setToTargetMsgs(json.toTarget ?? []);
      setFromSantaMsgs(json.fromSanta ?? []);
    }
  }, [token]);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  useEffect(() => {
    if (data?.matchReady) {
      loadChat();
    }
  }, [data?.matchReady, data?.participant.revealedAt, loadChat]);

  const handleRevealEnvelope = async () => {
    setErrorMsg("");
    setRevealing(true);
    // Fun suspense buffer ("tela de buffer para sorteio" from original vision!)
    setSuspenseStep(3);
    await new Promise((r) => setTimeout(r, 450));
    setSuspenseStep(2);
    await new Promise((r) => setTimeout(r, 450));
    setSuspenseStep(1);
    await new Promise((r) => setTimeout(r, 450));

    try {
      const res = await fetch(`/api/participant/${encodeURIComponent(token)}/reveal`, {
        method: "POST",
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Não foi possível abrir seu envelope.");
        return;
      }
      confetti({
        particleCount: 110,
        spread: 80,
        origin: { y: 0.55 },
        colors: ["#D93848", "#0F5132", "#E5A93B", "#FFFBF5"],
      });
      setPrivacyHidden(false);
      await loadPortal();
    } finally {
      setSuspenseStep(0);
      setRevealing(false);
    }
  };

  const handleConfirmPresence = async () => {
    const res = await fetch(`/api/participant/${encodeURIComponent(token)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmed: true }),
    });
    if (res.ok) await loadPortal();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSavedMsg("");
    try {
      const res = await fetch(`/api/participant/${encodeURIComponent(token)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clothingSize,
          dislikes,
          wishlistNotes,
          confirmed: true,
        }),
      });
      if (res.ok) {
        setProfileSavedMsg("Preferências salvas com sucesso!");
        setTimeout(() => setProfileSavedMsg(""), 3000);
        await loadPortal();
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddWishlistItem = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setAddingItem(true);
    try {
      const res = await fetch(`/api/participant/${encodeURIComponent(token)}/wishlist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: wTitle,
          url: wUrl,
          notes: wNotes,
          priceEstimate: wPrice ? Number(wPrice) : null,
          priority: Number(wPriority),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Erro ao adicionar presente.");
        return;
      }
      setWTitle("");
      setWUrl("");
      setWPrice("");
      setWNotes("");
      await loadPortal();
    } finally {
      setAddingItem(false);
    }
  };

  const handleDeleteWishlistItem = async (itemId: string) => {
    const res = await fetch(
      `/api/participant/${encodeURIComponent(token)}/wishlist/${itemId}`,
      { method: "DELETE" }
    );
    if (res.ok) await loadPortal();
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatText.trim()) return;
    setSendingMsg(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/participant/${encodeURIComponent(token)}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel: chatTab, body: chatText }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Erro ao enviar mensagem.");
        return;
      }
      setChatText("");
      await loadChat();
    } finally {
      setSendingMsg(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-dvh flex items-center justify-center p-6">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-stone-200 border-t-festive-red" />
          <p className="mt-3 text-base font-semibold text-stone-600">
            Abrindo seu convite secreto...
          </p>
        </div>
      </div>
    );
  }

  if (invalid || !data) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center p-6 text-center">
        <div className="text-5xl mb-4">🔐</div>
        <h1 className="font-display text-2xl font-bold text-ink">
          Link inválido ou expirado
        </h1>
        <p className="mt-2 text-sm text-stone-600 max-w-md">
          Peça seu link mágico novamente ao organizador ou entre usando o código do evento e seu PIN.
        </p>
        <Link href="/entrar" className="btn-primary mt-6">
          Entrar com Código e PIN
        </Link>
      </div>
    );
  }

  const { event, participant, matchReady, target } = data;
  const modeCfg = getEventMode(event.mode);
  const currentMsgs = chatTab === "TO_TARGET" ? toTargetMsgs : fromSantaMsgs;

  return (
    <div className="min-h-dvh flex flex-col pb-16">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-cream/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3 gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-lg">{modeCfg.emoji}</span>
              <span className="font-display text-base sm:text-lg font-bold text-ink truncate">
                {event.title}
              </span>
            </div>
            <p className="text-xs text-stone-500 truncate">
              Olá, <strong className="text-ink">{participant.name}</strong> · Seu PIN:{" "}
              <strong className="font-mono">{participant.pin}</strong>
            </p>
          </div>
          <SeniorModeToggle />
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-5 space-y-5">
        {errorMsg && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 flex items-center gap-2">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Primary Mobile Navigation Tabs */}
        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-white p-1.5 border border-stone-200 shadow-xs">
          <button
            type="button"
            onClick={() => setTab("reveal")}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 rounded-xl py-2.5 px-2 text-xs sm:text-sm font-bold transition-all ${
              tab === "reveal"
                ? "bg-festive-red text-white shadow-xs"
                : "text-stone-600 hover:bg-stone-50"
            }`}
          >
            <Gift className="h-4 w-4" />
            <span>Sorteio</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("wishlist")}
            className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 rounded-xl py-2.5 px-2 text-xs sm:text-sm font-bold transition-all ${
              tab === "wishlist"
                ? "bg-festive-green text-white shadow-xs"
                : "text-stone-600 hover:bg-stone-50"
            }`}
          >
            <Heart className="h-4 w-4" />
            <span>Meus Desejos ({participant.wishlistItems.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setTab("chat")}
            className={`relative flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 rounded-xl py-2.5 px-2 text-xs sm:text-sm font-bold transition-all ${
              tab === "chat"
                ? "bg-ink text-white shadow-xs"
                : "text-stone-600 hover:bg-stone-50"
            }`}
          >
            <MessageCircle className="h-4 w-4" />
            <span>Chat Secreto</span>
            {fromSantaMsgs.length > 0 && tab !== "chat" && (
              <span className="absolute top-1.5 right-2 h-2.5 w-2.5 rounded-full bg-festive-red" />
            )}
          </button>
        </div>

        {/* TAB 1: REVEAL / ENVELOPE */}
        {tab === "reveal" && (
          <div className="space-y-5">
            {!matchReady ? (
              <div className="card p-6 sm:p-8 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-festive-gold-soft text-3xl animate-float">
                  ⏳
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink">
                  O sorteio ainda vai acontecer!
                </h1>
                <p className="mt-2 text-sm sm:text-base text-stone-600">
                  Enquanto <strong>{event.organizer.name}</strong> prepara tudo, aproveite para preencher sua{" "}
                  <strong>Lista de Desejos</strong> e ajudar quem vai te tirar!
                </p>

                <div className="mt-6 flex flex-col sm:flex-row justify-center gap-3">
                  {!participant.confirmed && (
                    <button
                      type="button"
                      onClick={handleConfirmPresence}
                      className="btn-secondary py-3.5"
                    >
                      <CheckCircle2 className="h-5 w-5" />
                      Confirmar Minha Presença
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setTab("wishlist")}
                    className="btn-primary py-3.5"
                  >
                    <Heart className="h-5 w-5" />
                    Montar Minha Lista de Desejos
                  </button>
                </div>

                {participant.confirmed && (
                  <p className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-festive-green">
                    <CheckCircle2 className="h-4 w-4" />
                    Presença confirmada!
                  </p>
                )}
              </div>
            ) : !target ? (
              /* Interactive Sealed Envelope Card */
              <div
                className={`rounded-3xl bg-gradient-to-br ${modeCfg.gradientClass} p-7 sm:p-10 text-center text-white shadow-xl`}
              >
                <div className="mx-auto mb-5 flex h-24 w-24 items-center justify-center rounded-3xl bg-white/15 text-5xl shadow-inner animate-float backdrop-blur-xs">
                  {suspenseStep > 0 ? suspenseStep : "🎁"}
                </div>

                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/20 px-3 py-1 text-xs font-semibold">
                  <Lock className="h-3.5 w-3.5" />
                  Envelope Criptografado · Só você vê
                </span>

                <h1 className="mt-4 font-display text-3xl sm:text-4xl font-bold">
                  {suspenseStep > 0
                    ? "Abrindo seu envelope secreto..."
                    : "Seu Amigo Secreto está pronto!"}
                </h1>

                <p className="mt-2 text-sm sm:text-base text-white/90 max-w-md mx-auto">
                  {suspenseStep > 0
                    ? "Prepare o coração! 🥁"
                    : "Olhe ao redor para garantir que ninguém está espiando a sua tela e toque no botão abaixo!"}
                </p>

                <button
                  type="button"
                  disabled={revealing}
                  onClick={handleRevealEnvelope}
                  className="mt-7 inline-flex items-center justify-center gap-2.5 rounded-2xl bg-festive-gold px-8 py-4 text-lg font-extrabold text-stone-950 shadow-xl transition-transform hover:scale-[1.03] active:scale-[0.98] disabled:opacity-70"
                >
                  <Sparkles className="h-6 w-6" />
                  {revealing ? "Revelando..." : "Abrir Meu Presente Secreto"}
                </button>
              </div>
            ) : (
              /* Revealed Secret Santa Card + Target's Wishlist */
              <div className="space-y-5">
                <div
                  className={`rounded-3xl bg-gradient-to-br ${modeCfg.gradientClass} p-6 sm:p-8 text-center text-white shadow-xl`}
                >
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Segredo absoluto
                    </span>
                    <button
                      type="button"
                      onClick={() => setPrivacyHidden((v) => !v)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-black/25 px-3 py-1.5 text-xs font-bold text-white hover:bg-black/35"
                    >
                      {privacyHidden ? (
                        <>
                          <Eye className="h-4 w-4" />
                          Mostrar Nome
                        </>
                      ) : (
                        <>
                          <EyeOff className="h-4 w-4" />
                          Esconder Tela
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-sm font-medium text-white/85 uppercase tracking-wider">
                    Você tirou:
                  </p>

                  {privacyHidden ? (
                    <div className="my-5 rounded-2xl bg-black/25 py-6 px-4">
                      <p className="font-display text-2xl font-bold">
                        🤫 Nome ocultado
                      </p>
                      <p className="mt-1 text-xs text-white/80">
                        Toque em &ldquo;Mostrar Nome&rdquo; quando estiver sozinho(a).
                      </p>
                    </div>
                  ) : (
                    <div className="my-4">
                      <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">
                        {target.name}
                      </h1>
                      {target.nickname && (
                        <p className="mt-1 text-base text-white/90">
                          ({target.nickname})
                        </p>
                      )}
                      {target.group && (
                        <span className="mt-3 inline-flex rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
                          Grupo: {target.group.name}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setChatTab("TO_TARGET");
                        setTab("chat");
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-festive-gold px-5 py-3 text-sm font-bold text-stone-950 shadow-md hover:scale-[1.02] transition-transform"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Fazer Pergunta Anônima
                    </button>
                  </div>
                </div>

                {/* Target's Wishlist & Preferences */}
                <div className="card p-5 sm:p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-ink flex items-center gap-2">
                      <Heart className="h-5 w-5 text-festive-red" />
                      Dicas de Presente de {privacyHidden ? "quem você tirou" : target.name}
                    </h2>
                  </div>

                  {(target.clothingSize || target.dislikes || target.wishlistNotes) && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {target.clothingSize && (
                        <div className="rounded-xl border border-stone-200 bg-cream p-3.5">
                          <p className="text-xs font-bold text-stone-500 flex items-center gap-1.5">
                            <Shirt className="h-4 w-4 text-festive-green" />
                            Tamanhos (Roupa / Calçado)
                          </p>
                          <p className="mt-1 text-sm font-semibold text-ink">
                            {target.clothingSize}
                          </p>
                        </div>
                      )}
                      {target.dislikes && (
                        <div className="rounded-xl border border-red-200 bg-red-50/70 p-3.5">
                          <p className="text-xs font-bold text-red-700 flex items-center gap-1.5">
                            <ThumbsDown className="h-4 w-4" />
                            O que NÃO quer ganhar / Alergias
                          </p>
                          <p className="mt-1 text-sm font-semibold text-red-950">
                            {target.dislikes}
                          </p>
                        </div>
                      )}
                      {target.wishlistNotes && (
                        <div className="rounded-xl border border-stone-200 bg-cream p-3.5 sm:col-span-2">
                          <p className="text-xs font-bold text-stone-500">
                            Outras observações
                          </p>
                          <p className="mt-1 text-sm text-ink">{target.wishlistNotes}</p>
                        </div>
                      )}
                    </div>
                  )}

                  {target.wishlistItems.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-stone-300 bg-cream/60 p-6 text-center">
                      <p className="text-sm font-semibold text-stone-700">
                        Ainda não cadastrou itens na lista de desejos.
                      </p>
                      <p className="mt-1 text-xs text-stone-500">
                        Que tal mandar uma pergunta anônima no Chat Secreto para descobrir o que gostaria de ganhar?
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {target.wishlistItems.map((item) => {
                        const prio = PRIORITY_LABELS[item.priority] ?? PRIORITY_LABELS[2];
                        return (
                          <div
                            key={item.id}
                            className="rounded-2xl border border-stone-200 bg-cream/50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                          >
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${prio.badge}`}
                                >
                                  {prio.label}
                                </span>
                                {item.priceEstimate !== null && (
                                  <span className="text-xs font-semibold text-stone-500">
                                    ~{formatCurrencyBRL(item.priceEstimate)}
                                  </span>
                                )}
                              </div>
                              <p className="mt-1.5 text-base font-bold text-ink">
                                {item.title}
                              </p>
                              {item.notes && (
                                <p className="mt-0.5 text-xs text-stone-600">{item.notes}</p>
                              )}
                            </div>

                            {item.url && (
                              <a
                                href={item.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-outline text-xs py-2 shrink-0"
                              >
                                Ver na Loja
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Event Info Card */}
            <div className="card p-5 space-y-3">
              <h3 className="text-sm font-bold text-stone-500 uppercase tracking-wider">
                Detalhes da Festa
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-festive-red shrink-0" />
                  <span>{formatDatePtBr(event.eventDate)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Wallet className="h-4 w-4 text-festive-green shrink-0" />
                  <span>{formatBudgetRange(event.minBudget, event.maxBudget)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-amber-600 shrink-0" />
                  <span className="truncate">{event.location || "Local a definir"}</span>
                </div>
              </div>
              {event.rules && (
                <p className="pt-2 border-t border-stone-100 text-xs sm:text-sm text-stone-600 whitespace-pre-line">
                  {event.rules}
                </p>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: MY WISHLIST & PREFERENCES */}
        {tab === "wishlist" && (
          <div className="space-y-5">
            <div className="card p-5 sm:p-6">
              <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
                Adicionar Presente que Gostaria
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-stone-600">
                Quem te tirou vai ver exatamente essa lista! Lembre-se da faixa combinada:{" "}
                <strong>{formatBudgetRange(event.minBudget, event.maxBudget)}</strong>.
              </p>

              <form onSubmit={handleAddWishlistItem} className="mt-4 space-y-3">
                <div>
                  <label className="label-field">O que você gostaria de ganhar? *</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={wTitle}
                    onChange={(e) => setWTitle(e.target.value)}
                    placeholder="Ex: Livro Hábitos Atômicos, Caneca térmica, Chocolate 70%"
                    className="input-field"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="label-field">Link da loja (opcional)</label>
                    <input
                      type="url"
                      value={wUrl}
                      onChange={(e) => setWUrl(e.target.value)}
                      placeholder="https://amazon.com.br/..."
                      className="input-field"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="label-field">Preço aprox. (R$)</label>
                      <input
                        type="number"
                        min={0}
                        value={wPrice}
                        onChange={(e) => setWPrice(e.target.value)}
                        placeholder="80"
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="label-field">Prioridade</label>
                      <select
                        value={wPriority}
                        onChange={(e) => setWPriority(e.target.value)}
                        className="input-field"
                      >
                        <option value="1">⭐ Adoraria</option>
                        <option value="2">👍 Gostaria</option>
                        <option value="3">🎁 Legal</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="label-field">Cor, modelo ou detalhe (opcional)</label>
                  <input
                    type="text"
                    value={wNotes}
                    onChange={(e) => setWNotes(e.target.value)}
                    placeholder="Ex: Cor azul marinho ou preto"
                    className="input-field"
                  />
                </div>

                <button type="submit" disabled={addingItem} className="btn-primary w-full">
                  <Plus className="h-5 w-5" />
                  {addingItem ? "Adicionando..." : "Adicionar à Minha Lista"}
                </button>
              </form>

              {participant.wishlistItems.length > 0 && (
                <div className="mt-6 space-y-2.5 border-t border-stone-100 pt-5">
                  <h3 className="text-sm font-bold text-stone-700">
                    Meus itens salvos ({participant.wishlistItems.length})
                  </h3>
                  {participant.wishlistItems.map((item) => {
                    const prio = PRIORITY_LABELS[item.priority] ?? PRIORITY_LABELS[2];
                    return (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-3 rounded-xl border border-stone-200 bg-cream/60 p-3.5"
                      >
                        <div className="min-w-0">
                          <span
                            className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold ${prio.badge}`}
                          >
                            {prio.label}
                          </span>
                          <p className="mt-1 font-bold text-ink">{item.title}</p>
                          {item.notes && (
                            <p className="text-xs text-stone-600">{item.notes}</p>
                          )}
                          {item.url && (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-festive-green hover:underline"
                            >
                              Abrir link <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteWishlistItem(item.id)}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Remover ${item.title}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Sizes & Dislikes */}
            <div className="card p-5 sm:p-6">
              <h2 className="font-display text-xl font-bold text-ink">
                Tamanhos &amp; O que NÃO quero ganhar
              </h2>
              <form onSubmit={handleSaveProfile} className="mt-4 space-y-4">
                <div>
                  <label className="label-field">Tamanhos de roupa / calçado</label>
                  <input
                    type="text"
                    value={clothingSize}
                    onChange={(e) => setClothingSize(e.target.value)}
                    placeholder="Ex: Camiseta M, Calça 40, Calçado 39"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-field">
                    O que NÃO quero ganhar / Alergias
                  </label>
                  <textarea
                    rows={2}
                    value={dislikes}
                    onChange={(e) => setDislikes(e.target.value)}
                    placeholder="Ex: Tenho alergia a amendoim, não uso perfume doce, já tenho muitas canecas"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-field">Dicas gerais sobre seus gostos</label>
                  <textarea
                    rows={2}
                    value={wishlistNotes}
                    onChange={(e) => setWishlistNotes(e.target.value)}
                    placeholder="Ex: Amo café especial, jardinagem e livros de suspense!"
                    className="input-field"
                  />
                </div>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-semibold text-festive-green">
                    {profileSavedMsg}
                  </span>
                  <button type="submit" disabled={savingProfile} className="btn-secondary">
                    {savingProfile ? "Salvando..." : "Salvar Preferências"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* TAB 3: ANONYMOUS ENCRYPTED CHAT */}
        {tab === "chat" && (
          <div className="card p-5 sm:p-6">
            {!matchReady ? (
              <div className="py-8 text-center">
                <div className="text-4xl mb-3">🕵️</div>
                <h2 className="font-display text-xl font-bold text-ink">
                  Chat Anônimo liberado após o sorteio
                </h2>
                <p className="mt-2 text-sm text-stone-600">
                  Assim que o organizador sortear, você poderá conversar anonimamente com quem você tirou e responder perguntas do seu Amigo Secreto!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-ink">
                    Chat Anônimo &amp; Dicas Secretas
                  </h2>
                  <p className="text-xs text-stone-500">
                    Mensagens criptografadas! Sua identidade nunca é revelada para quem você tirou.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 rounded-xl bg-stone-100 p-1">
                  <button
                    type="button"
                    onClick={() => setChatTab("TO_TARGET")}
                    className={`rounded-lg py-2.5 px-2 text-xs sm:text-sm font-bold transition-all ${
                      chatTab === "TO_TARGET"
                        ? "bg-white text-ink shadow-xs"
                        : "text-stone-600"
                    }`}
                  >
                    🎁 Para quem eu tirei
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatTab("TO_SANTA")}
                    className={`rounded-lg py-2.5 px-2 text-xs sm:text-sm font-bold transition-all ${
                      chatTab === "TO_SANTA"
                        ? "bg-white text-ink shadow-xs"
                        : "text-stone-600"
                    }`}
                  >
                    🕵️ Do meu Amigo Secreto ({fromSantaMsgs.length})
                  </button>
                </div>

                {chatTab === "TO_TARGET" && !target ? (
                  <div className="rounded-2xl bg-cream border border-stone-200 p-6 text-center">
                    <p className="text-sm font-semibold text-stone-700">
                      Abra primeiro o seu envelope na aba &ldquo;Sorteio&rdquo; para mandar perguntas anônimas para quem você tirou!
                    </p>
                    <button
                      type="button"
                      onClick={() => setTab("reveal")}
                      className="btn-primary mt-4"
                    >
                      Abrir Envelope
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Messages List */}
                    <div className="min-h-[220px] max-h-[360px] overflow-y-auto space-y-2.5 rounded-2xl border border-stone-200 bg-cream/70 p-4">
                      {currentMsgs.length === 0 ? (
                        <p className="py-12 text-center text-sm text-stone-400">
                          {chatTab === "TO_TARGET"
                            ? `Envie uma pergunta anônima para ${
                                privacyHidden ? "quem você tirou" : target?.name
                              }!`
                            : "Nenhuma mensagem do seu Amigo Secreto ainda. Você pode mandar uma dica espontânea!"}
                        </p>
                      ) : (
                        currentMsgs.map((m) => (
                          <div
                            key={m.id}
                            className={`flex ${m.fromMe ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-sm shadow-xs ${
                                m.fromMe
                                  ? "bg-festive-green text-white rounded-br-sm"
                                  : "bg-white border border-stone-200 text-ink rounded-bl-sm"
                              }`}
                            >
                              <p className="text-[10px] font-bold opacity-75 mb-0.5">
                                {m.fromMe
                                  ? chatTab === "TO_TARGET"
                                    ? "Você (como Amigo Secreto)"
                                    : "Você"
                                  : chatTab === "TO_TARGET"
                                  ? privacyHidden
                                    ? "Quem você tirou"
                                    : target?.name
                                  : "Seu Amigo Secreto 🎁"}
                              </p>
                              <p className="whitespace-pre-wrap">{m.body}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Quick question chips */}
                    {chatTab === "TO_TARGET" && (
                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_QUESTIONS.map((q) => (
                          <button
                            key={q}
                            type="button"
                            onClick={() => setChatText(q)}
                            className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-stone-700 hover:bg-stone-100"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    )}

                    <form onSubmit={handleSendChat} className="flex gap-2">
                      <input
                        type="text"
                        required
                        maxLength={500}
                        value={chatText}
                        onChange={(e) => setChatText(e.target.value)}
                        placeholder={
                          chatTab === "TO_TARGET"
                            ? "Pergunte algo sem se identificar..."
                            : "Responda ao seu Amigo Secreto..."
                        }
                        className="input-field flex-1"
                      />
                      <button
                        type="submit"
                        disabled={sendingMsg || !chatText.trim()}
                        className="btn-primary px-4 shrink-0"
                        aria-label="Enviar mensagem"
                      >
                        <Send className="h-5 w-5" />
                      </button>
                    </form>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
