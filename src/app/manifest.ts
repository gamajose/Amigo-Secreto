import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Amigo Secreto — Sorteio Inteligente",
    short_name: "Amigo Secreto",
    description:
      "Organize seu Amigo Secreto com sorteio criptografado, restrições de grupos/casais, lista de desejos, convite no WhatsApp e chat anônimo.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFBF5",
    theme_color: "#D93848",
    orientation: "portrait-primary",
    categories: ["lifestyle", "social", "entertainment"],
    icons: [
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Criar Evento",
        short_name: "Criar",
        url: "/dashboard",
        description: "Criar e gerenciar eventos de Amigo Secreto",
      },
      {
        name: "Entrar no Sorteio",
        short_name: "Entrar",
        url: "/entrar",
        description: "Acessar seu Amigo Secreto com código, PIN ou CPF",
      },
    ],
  };
}
