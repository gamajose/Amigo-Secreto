import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/auth";
import { generateMagicToken, generatePin, hashCpf } from "../src/lib/crypto";

const prisma = new PrismaClient();

async function main() {
  console.log("🎁 Populando dados de demonstração do Amigo Secreto 2.0...");

  const demoEmail = "demo@amigosecreto.app";
  const organizer = await prisma.organizer.upsert({
    where: { email: demoEmail },
    update: {},
    create: {
      name: "Organizador Demo",
      email: demoEmail,
      passwordHash: hashPassword("demo1234"),
    },
  });

  const existing = await prisma.event.findUnique({
    where: { slug: "NATAL-DEMO-2026" },
  });

  if (existing) {
    console.log("✅ Evento de demonstração NATAL-DEMO-2026 já existe.");
    return;
  }

  const event = await prisma.event.create({
    data: {
      slug: "NATAL-DEMO-2026",
      organizerId: organizer.id,
      title: "Natal da Família Demo 2026",
      description:
        "Ceia na casa da Vó Maria às 20h! Preencha sua lista de desejos e capriche no presente.",
      mode: "NATAL",
      status: "OPEN",
      grouped: true,
      allowSelfJoin: true,
      minBudget: 80,
      maxBudget: 150,
      eventDate: new Date("2026-12-24T23:00:00Z"),
      location: "Casa da Vó Maria",
      rules:
        "Pessoas da mesma família não se tiram. Mantenha segredo absoluto e aproveite o chat anônimo!",
    },
  });

  const [gSilva, gSouza, gAvos] = await Promise.all([
    prisma.eventGroup.create({
      data: { eventId: event.id, name: "Família Silva", color: "#0F5132" },
    }),
    prisma.eventGroup.create({
      data: { eventId: event.id, name: "Família Souza", color: "#D93848" },
    }),
    prisma.eventGroup.create({
      data: { eventId: event.id, name: "Avós", color: "#B45309" },
    }),
  ]);

  const people = [
    {
      name: "Vó Maria",
      nickname: "Vovó",
      groupId: gAvos.id,
      phone: "11999990001",
      cpf: "11111111101",
      clothingSize: "Blusa G, Calçado 37",
      dislikes: "Perfumes muito doces",
      wishlist: ["Livro de receitas mineiras", "Chá artesanal de camomila"],
    },
    {
      name: "Vô João",
      nickname: "Vovô",
      groupId: gAvos.id,
      phone: "11999990002",
      cpf: "22222222202",
      clothingSize: "Camisa G, Calçado 41",
      dislikes: "Doces com amendoim",
      wishlist: ["Café especial em grãos", "Boné azul marinho"],
    },
    {
      name: "Carlos Silva",
      nickname: "Tio Carlos",
      groupId: gSilva.id,
      phone: "11999990003",
      cpf: "33333333303",
      clothingSize: "Camiseta GG, Calçado 42",
      dislikes: "Gravatas",
      wishlist: ["Kit churrasco", "Camiseta básica preta"],
    },
    {
      name: "Ana Silva",
      nickname: "Tia Ana",
      groupId: gSilva.id,
      phone: "11999990004",
      cpf: "44444444404",
      clothingSize: "Blusa M, Calçado 36",
      dislikes: "Chocolate branco",
      wishlist: ["Vela aromática de lavanda", "Garrafa térmica 500ml"],
    },
    {
      name: "Lucas Souza",
      nickname: "Luquinhas",
      groupId: gSouza.id,
      phone: "11999990005",
      cpf: "55555555505",
      clothingSize: "Camiseta M, Tênis 40",
      dislikes: "Meias estampadas",
      wishlist: ["Fone Bluetooth", "Livro de ficção científica"],
    },
    {
      name: "Julia Souza",
      nickname: "Juju",
      groupId: gSouza.id,
      phone: "11999990006",
      cpf: "66666666606",
      clothingSize: "Blusa P, Calçado 35",
      dislikes: "Canecas comuns",
      wishlist: ["Caderno pontilhado + canetas", "Chocolate 70% cacau"],
    },
  ];

  for (const p of people) {
    const cpfInfo = hashCpf(p.cpf);
    await prisma.participant.create({
      data: {
        eventId: event.id,
        groupId: p.groupId,
        name: p.name,
        nickname: p.nickname,
        phone: p.phone,
        cpfHash: cpfInfo.hash,
        cpfLast4: cpfInfo.last4,
        pin: generatePin(),
        magicToken: generateMagicToken(),
        confirmed: true,
        clothingSize: p.clothingSize,
        dislikes: p.dislikes,
        wishlistItems: {
          create: p.wishlist.map((title, idx) => ({
            title,
            priority: idx === 0 ? 1 : 2,
          })),
        },
      },
    });
  }

  console.log("✅ Seed concluído!");
  console.log("   Organizador demo: demo@amigosecreto.app / demo1234");
  console.log("   Evento demo:      NATAL-DEMO-2026");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
