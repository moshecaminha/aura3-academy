/* ==========================================================================
   aura3academy — CONFIGURAÇÃO CENTRAL (edite SÓ aqui)
   --------------------------------------------------------------------------
   Tudo que é preço, contato, link, pixel, gateway e API fica neste arquivo.
   Nada de preço "hardcoded" espalhado pelas páginas.
   Campos marcados com PREENCHER:... precisam ser completados por você.
   O site NUNCA finge pagamento aprovado nem dispara compra sem o gateway real.
   ========================================================================== */
window.AURA3_CONFIG = {

  marca: {
    nome: "aura3academy",
    assinatura: "Inteligência que irradia.",
    tagline: "Uma agência inteira de IA, instalada na sua empresa.",
    cidade: "Recife/PE · atendemos todo o Brasil",
    site_principal: "https://aura3.com.br",
    instagram: "https://instagram.com/aura3hub",
    instagram_handle: "@aura3hub",
  },

  contato: {
    // Número no formato internacional, só dígitos (55 + DDD + número)
    whatsapp: "5581987593444",
    whatsapp_label: "(81) 98759-3444",
    email: "moshe@aura3.com.br",
    porta_voz: "Moshe Caminha",
  },

  /* ---- PRODUTOS E PREÇOS (lançamento) — valores em reais ---- */
  precos: {
    diagnostico: { id: "diagnostico", nome: "Diagnóstico Máquina de Vendas", valor: 497, tipo: "unico",
      nota: "Valor abatido da implantação se fechar em até 7 dias." },
    planos: [
      { id: "start",        nome: "aura3academy Start",     implantacao: 990,  mensal: 497,  selo: "" },
      { id: "essencial497", nome: "aura3academy Essencial", implantacao: 1490, mensal: 1297, selo: "" },
      { id: "growth",       nome: "aura3academy Growth",    implantacao: 2490, mensal: 2597, selo: "Mais escolhido" },
      { id: "pro",          nome: "aura3academy Pro",       implantacao: 3990, mensal: 5997, selo: "" },
      { id: "scale",        nome: "aura3academy Scale",     implantacao: 4990, mensal: 8779, selo: "Operador dedicado" },
    ],
    addons: [
      { id: "sprint",      nome: "Sprint extra de oferta",            valor: 2997 },
      { id: "pagina",      nome: "Página/catálogo adicional",         valor: 1497 },
      { id: "whatsapp",    nome: "Implantação WhatsApp IA adicional", valor: 2997 },
      { id: "treinamento", nome: "Treinamento extra da equipe",       valor: 997  },
      { id: "criativos",   nome: "Pacote de 10 criativos",            valor: 997  },
      { id: "auditoria",   nome: "Auditoria de tráfego",              valor: 497  },
    ],
  },

  /* ---- CRÉDITOS AURA (área do cliente) — cotas internas editáveis ---- */
  creditos: {
    cotas_plano: { start: 1000, growth: 5000, pro: 15000 }, // créditos/mês
    pacotes_extra: [
      { creditos: 500,  valor: null }, // PREENCHER:preço após medir custo real
      { creditos: 2000, valor: null },
      { creditos: 5000, valor: null },
    ],
    alerta_consumo: [0.8, 1.0], // avisa em 80% e 100%
  },

  /* ---- GATEWAY DE PAGAMENTO — PREENCHER (não finge aprovação) ---- */
  gateway: {
    provedor: "", // PREENCHER:"mercadopago" | "stripe" | "asaas" | ...
    // Links de pagamento diretos (mais simples p/ começar). Cole o link de cada produto:
    // Para vender ASSINATURA: cole o link de assinatura recorrente (Mercado Pago) em *_mensal.
    // O checkout usa o link *_mensal do plano; se vazio, cai no *_implantacao; se tudo vazio, fecha no WhatsApp.
    links: {
      diagnostico: "", // link de pagamento do diagnóstico (R$497)
      start_implantacao: "",        start_mensal: "",
      essencial497_implantacao: "", essencial497_mensal: "",
      growth_implantacao: "",       growth_mensal: "",
      pro_implantacao: "",          pro_mensal: "",
      scale_implantacao: "",        scale_mensal: "",
    },
    // OU chave pública p/ checkout transparente (avançado):
    chave_publica: "", // PREENCHER (nunca coloque chave secreta aqui — é público)
    aceita: { pix: true, cartao: true, boleto: true },
  },

  /* ---- ANALYTICS / TRACKING — PREENCHER ---- */
  tracking: {
    ga4_id: "",        // PREENCHER:"G-XXXXXXX"
    meta_pixel_id: "", // PREENCHER:"000000000000000"
    gtm_id: "",        // PREENCHER:"GTM-XXXXXXX"
  },

  /* ---- BACKEND / IA (área do cliente) — ainda NÃO ligado ----
     Quando o SaaS entrar no ar, a AURA3 contrata as APIs (Claude/OpenAI),
     mede tokens no servidor e converte em créditos com margem.           */
  backend: {
    api_base: "", // PREENCHER:URL do backend quando existir (ex.: https://api.aura3.com.br)
    ligado: true, // núcleo (gerar+aprovar) ligado no Supabase
  },

  /* ---- SUPABASE (núcleo do sistema) ---- */
  supabase: {
    url: "https://mibjtydtdnlsshkjbjom.supabase.co",
    anon: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1pYmp0eWR0ZG5sc3Noa2piam9tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE3MTMyODEsImV4cCI6MjA5NzI4OTI4MX0.gUaNwbpdm-vwPul3mtUUzDw6ee1uV3O6LohHkMXZD7s",
    bucket: "ac-artes",
  },
};
