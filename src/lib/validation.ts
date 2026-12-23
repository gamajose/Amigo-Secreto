import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome (mínimo 2 caracteres)").max(80),
  email: z.string().trim().email("Informe um e-mail válido").toLowerCase(),
  password: z
    .string()
    .min(6, "A senha deve ter pelo menos 6 caracteres")
    .max(100),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Informe um e-mail válido").toLowerCase(),
  password: z.string().min(1, "Informe sua senha"),
});

export const eventModeEnum = z.enum([
  "TRADICIONAL",
  "NATAL",
  "AMIGO_ONCA",
  "AMIGO_CHOCOLATE",
  "CORPORATIVO",
  "PERSONALIZADO",
]);

export const createEventSchema = z.object({
  title: z.string().trim().min(3, "Título precisa ter ao menos 3 caracteres").max(100),
  description: z.string().trim().max(500).optional().default(""),
  mode: eventModeEnum.optional().default("TRADICIONAL"),
  grouped: z.boolean().optional().default(false),
  allowSelfJoin: z.boolean().optional().default(true),
  minBudget: z.coerce.number().int().min(0).max(100000).nullable().optional(),
  maxBudget: z.coerce.number().int().min(0).max(100000).nullable().optional(),
  eventDate: z.string().nullable().optional(),
  location: z.string().trim().max(200).optional().default(""),
  rules: z.string().trim().max(1000).optional().default(""),
});

export const updateEventSchema = createEventSchema.partial().extend({
  status: z.enum(["DRAFT", "OPEN", "DRAWN", "COMPLETED"]).optional(),
});

export const createGroupSchema = z.object({
  name: z.string().trim().min(2, "Nome do grupo muito curto").max(60),
  color: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Cor inválida")
    .optional()
    .default("#0F5132"),
});

export const createParticipantSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do participante").max(80),
  nickname: z.string().trim().max(40).optional().default(""),
  phone: z.string().trim().max(25).optional().default(""),
  cpf: z.string().trim().max(20).optional().default(""),
  groupId: z.string().nullable().optional(),
});

export const updateParticipantSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  nickname: z.string().trim().max(40).optional(),
  phone: z.string().trim().max(25).optional(),
  cpf: z.string().trim().max(20).optional(),
  groupId: z.string().nullable().optional(),
  confirmed: z.boolean().optional(),
});

export const bulkParticipantsSchema = z.object({
  rawText: z.string().trim().min(2, "Cole pelo menos um participante"),
  groupId: z.string().nullable().optional(),
});

export const createExclusionSchema = z.object({
  giverId: z.string().min(1),
  blockedReceiverId: z.string().min(1),
  bidirectional: z.boolean().optional().default(true),
  reason: z.string().trim().max(80).optional().default(""),
});

export const participantLookupSchema = z.object({
  slug: z.string().trim().min(2, "Informe o código do evento"),
  identifier: z.string().trim().min(3, "Informe seu PIN, CPF ou telefone"),
});

export const selfJoinSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome completo").max(80),
  nickname: z.string().trim().max(40).optional().default(""),
  phone: z.string().trim().max(25).optional().default(""),
  cpf: z.string().trim().max(20).optional().default(""),
  groupId: z.string().nullable().optional(),
});

export const updateProfileSchema = z.object({
  confirmed: z.boolean().optional(),
  nickname: z.string().trim().max(40).optional(),
  clothingSize: z.string().trim().max(120).optional(),
  dislikes: z.string().trim().max(500).optional(),
  wishlistNotes: z.string().trim().max(500).optional(),
});

export const createWishlistItemSchema = z.object({
  title: z.string().trim().min(2, "Informe o presente desejado").max(120),
  url: z
    .string()
    .trim()
    .max(400)
    .refine(
      (v) => v === "" || /^https?:\/\/.+/i.test(v),
      "O link deve começar com http:// ou https://"
    )
    .optional()
    .default(""),
  notes: z.string().trim().max(240).optional().default(""),
  priceEstimate: z.coerce.number().int().min(0).max(100000).nullable().optional(),
  priority: z.coerce.number().int().min(1).max(3).optional().default(2),
});

export const sendAnonymousMessageSchema = z.object({
  channel: z.enum(["TO_TARGET", "TO_SANTA"]),
  body: z
    .string()
    .trim()
    .min(1, "Escreva uma mensagem")
    .max(500, "Mensagem muito longa (máximo 500 caracteres)"),
});
