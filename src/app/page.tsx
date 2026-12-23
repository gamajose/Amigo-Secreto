import Link from "next/link";
import {
  Gift,
  ShieldCheck,
  Users,
  Heart,
  MessageCircle,
  Sparkles,
  Smartphone,
  ArrowRight,
  KeyRound,
  CheckCircle2,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { getCurrentOrganizer } from "@/lib/auth";
import { EVENT_MODE_LIST } from "@/lib/modes";

export default async function HomePage() {
  const organizer = await getCurrentOrganizer();

  return (
    <div className="min-h-dvh flex flex-col">
      <Navbar organizerName={organizer?.name} />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden px-4 pt-12 pb-16 sm:px-6 sm:pt-20 sm:pb-24">
          <div className="pointer-events-none absolute inset-0 -z-10">
            <div className="absolute -top-24 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-festive-red/10 blur-3xl" />
            <div className="absolute top-24 right-8 h-64 w-64 rounded-full bg-festive-gold/20 blur-3xl" />
            <div className="absolute bottom-0 left-8 h-64 w-64 rounded-full bg-festive-green/10 blur-3xl" />
          </div>

          <div className="mx-auto max-w-4xl text-center">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-festive-gold/50 bg-festive-gold-soft px-4 py-1.5 text-xs sm:text-sm font-semibold text-amber-950">
              <Sparkles className="h-4 w-4 text-amber-600" />
              <span>100% gratuito · Sem anúncios · Funciona no celular como app</span>
            </div>

            <h1 className="font-display text-4xl font-bold tracking-tight text-ink sm:text-6xl leading-[1.1]">
              O Amigo Secreto{" "}
              <span className="text-festive-red">mais fácil</span> e{" "}
              <span className="text-festive-green">seguro</span> para toda a família
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-stone-600 leading-relaxed">
              Organize em minutos, compartilhe links mágicos no WhatsApp —{" "}
              <strong className="text-ink">ninguém precisa criar conta ou baixar nada</strong>.
              Com sorteio criptografado, restrições para casais e famílias, lista de desejos e chat anônimo.
            </p>

            <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                href={organizer ? "/dashboard" : "/cadastro"}
                className="btn-primary w-full sm:w-auto px-7 py-4 text-base shadow-card-hover"
              >
                <Gift className="h-5 w-5" />
                {organizer ? "Ir para Meus Eventos" : "Criar Meu Amigo Secreto"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/entrar"
                className="btn-outline w-full sm:w-auto px-7 py-4 text-base"
              >
                <KeyRound className="h-5 w-5 text-festive-green" />
                Já recebi um Código / PIN
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs sm:text-sm text-stone-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-festive-green" />
                À prova de idosos (Modo Letra Grande)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-festive-green" />
                Criptografia AES-256 no banco
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-festive-green" />
                Instalável como App (PWA)
              </span>
            </div>
          </div>
        </section>

        {/* Event Modes Strip */}
        <section className="border-y border-stone-200/80 bg-white/80 py-10 px-4 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <p className="text-center text-xs font-bold uppercase tracking-widest text-stone-400 mb-6">
              Modos prontos para qualquer ocasião
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {EVENT_MODE_LIST.map((mode) => (
                <div
                  key={mode.id}
                  className="rounded-2xl border border-stone-200/80 bg-cream/60 p-4 text-center transition-all hover:border-festive-red/40 hover:shadow-sm"
                >
                  <div className="text-3xl mb-2">{mode.emoji}</div>
                  <p className="text-sm font-bold text-ink">{mode.label}</p>
                  <p className="mt-1 text-xs text-stone-500 line-clamp-2">
                    {mode.tagline}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Feature Grid */}
        <section className="py-16 sm:py-24 px-4 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-ink">
                Tudo o que os melhores apps têm — sem dor de cabeça
              </h2>
              <p className="mt-3 text-stone-600">
                Pensado tanto para quem organiza grandes festas quanto para a tia ou o avô que só quer clicar no link do WhatsApp.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <FeatureCard
                icon={<ShieldCheck className="h-6 w-6 text-festive-green" />}
                title="Segredo Real com Criptografia"
                description="Todos os pares são cifrados com AES-256-GCM no banco de dados. Nem o organizador nem quem acessar o banco consegue descobrir quem tirou quem."
              />
              <FeatureCard
                icon={<Users className="h-6 w-6 text-festive-red" />}
                title="Grupos & Restrições Inteligentes"
                description="Evite que casais, pessoas da mesma família ou quem já se tirou no ano passado saiam juntos. Nosso algoritmo valida automaticamente antes de sortear."
              />
              <FeatureCard
                icon={<Heart className="h-6 w-6 text-pink-600" />}
                title="Lista de Desejos Completa"
                description="Cada participante cadastra links de presentes, faixa de preço, tamanhos de roupa/calçado e o que NÃO quer ganhar (alergias e preferências)."
              />
              <FeatureCard
                icon={<Smartphone className="h-6 w-6 text-emerald-600" />}
                title="WhatsApp em 1 Toque (Sem Cadastro)"
                description="Envie um link mágico personalizado direto no WhatsApp de cada pessoa. Também funciona entrando com PIN de 6 dígitos, CPF ou telefone."
              />
              <FeatureCard
                icon={<MessageCircle className="h-6 w-6 text-amber-600" />}
                title="Chat Anônimo de Dicas"
                description="Ficou em dúvida sobre cor, tamanho ou gosto? Mande uma pergunta anônima para quem você tirou e receba a resposta sem revelar sua identidade!"
              />
              <FeatureCard
                icon={<Gift className="h-6 w-6 text-purple-600" />}
                title="Revelação com Envelope & Status"
                description="Quem abre o link vive um momento divertido abrindo o presente com confetes — e o organizador acompanha quem já visualizou o sorteio em tempo real."
              />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="bg-festive-green text-white py-16 sm:py-20 px-4 sm:px-6">
          <div className="mx-auto max-w-5xl">
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-center">
              Como funciona em 3 passos
            </h2>
            <div className="mt-12 grid gap-8 sm:grid-cols-3">
              <StepItem
                number="1"
                title="Crie o evento e adicione a galera"
                text="Escolha o modo (Natal, Amigo da Onça, Chocolate...), cole a lista do WhatsApp ou libere o link de auto-inscrição."
              />
              <StepItem
                number="2"
                title="Defina grupos e realize o sorteio"
                text="Configure casais ou famílias que não podem se tirar e clique em Sortear. Tudo fica criptografado na hora."
              />
              <StepItem
                number="3"
                title="Envie no WhatsApp e curta a festa"
                text="Cada participante toca no link, abre seu presente secreto, vê a lista de desejos e pode até mandar dicas anônimas!"
              />
            </div>
            <div className="mt-12 text-center">
              <Link
                href={organizer ? "/dashboard" : "/cadastro"}
                className="inline-flex items-center gap-2 rounded-xl bg-festive-gold px-7 py-4 text-base font-bold text-stone-950 shadow-lg transition-transform hover:scale-[1.02]"
              >
                Começar agora gratuitamente
                <ArrowRight className="h-5 w-5" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-white py-8 px-4 text-center text-sm text-stone-500">
        <p className="font-medium text-stone-700">
          Amigo Secreto 2.0 · Web App & PWA Mobile-First
        </p>
        <p className="mt-1 text-xs">
          Sorteios criptografados com privacidade real. Feito para famílias, amigos e equipes.
        </p>
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="card p-6 transition-all hover:shadow-card-hover">
      <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-cream border border-stone-200">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-ink">{title}</h3>
      <p className="mt-2 text-sm text-stone-600 leading-relaxed">{description}</p>
    </div>
  );
}

function StepItem({
  number,
  title,
  text,
}: {
  number: string;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-2xl bg-white/10 border border-white/15 p-6 backdrop-blur-sm">
      <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-festive-gold text-stone-950 font-bold text-lg">
        {number}
      </div>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="mt-2 text-sm text-emerald-100 leading-relaxed">{text}</p>
    </div>
  );
}
