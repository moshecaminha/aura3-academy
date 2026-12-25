/* 15 agentes do aura3academy — dados + render + modal de detalhe */
window.AURA3_AGENTS = [
 {ic:"1",nm:"Arquiteto",ds:"Recebe o pedido, monta o plano, distribui tarefas e controla as aprovações.",
  missao:"Ser o maestro: entender a demanda do dono e orquestrar os outros 14 agentes até a peça pronta.",
  entradas:"Pedido do dono, memória da empresa, regras de aprovação e teto de gasto.",
  entregas:"Plano de execução, agentes acionados, estimativa de créditos, prazo e pendências.",
  ex:"\"Quero os conteúdos da semana\" → o Arquiteto monta o plano, aciona Espião, Oferta, Copy, Design e devolve tudo para você aprovar."},
 {ic:"2",nm:"Espião de Mercado",ds:"Varre concorrentes, anúncios, preços públicos, avaliações, dores e ângulos que funcionam.",
  missao:"Mapear o que o mercado já está fazendo antes de você investir um real em anúncio.",
  entradas:"Segmento, cidade, concorrentes conhecidos, palavras-chave.",
  entregas:"Dossiê de concorrência, ângulos que convertem, faixas de preço e dores recorrentes.",
  ex:"Antes de anunciar, mostra os 5 anúncios que mais rodam no seu nicho e o ângulo que falta você explorar."},
 {ic:"3",nm:"Estrategista de Oferta",ds:"Transforma produto/serviço em oferta clara, com prova, garantia possível e objeções respondidas.",
  missao:"Deixar a oferta irresistível e honesta — sem promessa que a empresa não pode cumprir.",
  entradas:"Produto, preço confirmado, diferenciais, garantia possível, objeções.",
  entregas:"Oferta estruturada, bônus, ancoragem de preço e quebra de objeções.",
  ex:"Pega \"vendo carros seminovos\" e devolve uma oferta com prova social, condição e CTA claro."},
 {ic:"4",nm:"Copywriter",ds:"Escreve página, anúncios, legendas, e-mails e mensagens de WhatsApp.",
  missao:"Dar voz à oferta no tom da empresa, com CTA em cada peça.",
  entradas:"Oferta aprovada, tom de voz, público, canal.",
  entregas:"Headlines, textos de anúncio, legendas, e-mails e scripts de WhatsApp.",
  ex:"Gera 3 variações de legenda para o mesmo criativo, cada uma com um gancho diferente."},
 {ic:"5",nm:"Roteirista",ds:"Cria reels, stories, VSL e lives com CTA rastreável.",
  missao:"Transformar a oferta em roteiro de vídeo que prende nos 3 primeiros segundos.",
  entradas:"Oferta, persona, formato (reels/story/VSL).",
  entregas:"Roteiro palavra por palavra, texto na tela, sugestão de corte e CTA.",
  ex:"Roteiro de 45s demonstrando um produto, com gancho, prova e chamada para o WhatsApp."},
 {ic:"6",nm:"Designer",ds:"Produz artes, capas e carrosséis legíveis no celular — sem esticar foto.",
  missao:"Peças visuais no padrão da marca, que funcionam na tela pequena.",
  entradas:"Copy aprovada, identidade (cores, fontes, logo), fotos reais autorizadas.",
  entregas:"Capas, carrosséis, cards de tráfego e artes de story.",
  ex:"Carrossel de 6 telas explicando a oferta, com a logo e as cores da sua empresa."},
 {ic:"7",nm:"Editor de Vídeo",ds:"Gancho de 3 segundos, legenda sincronizada, telas de apoio, áudio limpo e trilha baixa.",
  missao:"Montar o vídeo final pronto para publicar, no formato de cada rede.",
  entradas:"Gravação bruta ou telas, roteiro, trilha.",
  entregas:"Vídeo vertical legendado, com cortes e telas de apoio.",
  ex:"Pega o vídeo que você gravou no celular e devolve editado, legendado e com CTA."},
 {ic:"8",nm:"Construtor de Páginas",ds:"Landing page, catálogo, formulário e checkout ligados ao WhatsApp.",
  missao:"Colocar a oferta no ar numa página rápida que converte para conversa ou compra.",
  entradas:"Oferta, copy, identidade, produtos/preços.",
  entregas:"Página publicada, formulário, catálogo e botões de WhatsApp/checkout.",
  ex:"Publica uma landing da promoção do mês com formulário e botão direto pro WhatsApp."},
 {ic:"9",nm:"Gestor de Tráfego",ds:"Meta e Google otimizados por conversa qualificada, visita, proposta e venda.",
  missao:"Fazer o anúncio virar conversa boa — não clique barato.",
  entradas:"Criativos, públicos, verba aprovada, objetivo.",
  entregas:"Campanhas estruturadas, públicos, regras de pausa/escala e leitura de resultado.",
  ex:"Prepara a campanha de Conversas no WhatsApp e só sobe com a sua aprovação de verba."},
 {ic:"10",nm:"Atendente WhatsApp IA",ds:"Responde com base validada, qualifica, agenda o próximo passo e transfere com resumo.",
  missao:"Não deixar lead sem resposta — e passar para o humano no momento certo.",
  entradas:"Base de perguntas/respostas validada, oferta, regras do que pode dizer.",
  entregas:"Conversa qualificada, agendamento e resumo para o vendedor.",
  ex:"Responde o cliente às 23h, qualifica e entrega o resumo pronto pro vendedor de manhã."},
 {ic:"11",nm:"CRM e Follow-up",ds:"Pipeline, etiquetas, lembretes, reativação com consentimento e motivo de perda.",
  missao:"Organizar o funil e não deixar nenhuma venda esfriar.",
  entradas:"Leads, etapas do funil, regras de follow-up e consentimento.",
  entregas:"Pipeline atualizado, lembretes, reativações e motivo de perda.",
  ex:"Lembra o vendedor de retomar o lead que sumiu há 3 dias e registra por que o outro não fechou."},
 {ic:"12",nm:"Analista de Dados",ds:"Cruza conteúdo, mídia, WhatsApp e vendas e mostra onde o funil vaza.",
  missao:"Transformar números soltos em decisão clara.",
  entradas:"Dados de conteúdo, tráfego, WhatsApp e vendas.",
  entregas:"Relatório de funil, custo por conversa, gargalos e próxima decisão.",
  ex:"Aponta que o anúncio traz conversa, mas o vazamento está no follow-up — e o que mudar."},
 {ic:"13",nm:"Revisor de Qualidade",ds:"Confere fato, número, preço, promessa, texto e consistência antes da aprovação.",
  missao:"Barrar erro e promessa indevida antes de ir pro ar.",
  entradas:"Peça pronta, preços confirmados, regras da marca.",
  entregas:"Peça revisada ou devolvida com apontamentos.",
  ex:"Segura um anúncio que prometia \"retorno garantido\" e devolve para ajustar."},
 {ic:"14",nm:"Compliance e LGPD",ds:"Consentimento, privacidade, política de anúncio, direitos autorais e risco.",
  missao:"Manter tudo dentro da lei e das regras das plataformas.",
  entradas:"Peças, fluxos de dados, políticas de Meta/Google.",
  entregas:"Checagem de consentimento, privacidade e risco; opt-out e avisos.",
  ex:"Garante que o disparo só vai para quem consentiu e que a arte não usa imagem de terceiro sem direito."},
 {ic:"15",nm:"Sucesso do Cliente",ds:"Onboarding, treinamento, relatório, renovação, indicação e case autorizado.",
  missao:"Garantir que a máquina gere resultado e que o cliente saiba usar.",
  entradas:"Uso da conta, resultados, metas.",
  entregas:"Onboarding, treinamentos, relatório periódico e plano de renovação.",
  ex:"Faz o treinamento de 2h, acompanha os números e prepara o relatório do mês."},
];

window.AG_ICONS = ["compass","search","tag","pen","film","palette","film","layout","megaphone","message","board","chart","badge","shield","star"];
function agIcon(i){ return (window.ICON&&window.ICON[window.AG_ICONS[i]])||""; }
window.renderAgents = function(){
  const grid = document.getElementById("agents-grid"); if(!grid) return;
  grid.innerHTML = window.AURA3_AGENTS.map((a,i)=>`
    <button class="card pad-sm hover agent" data-agent="${i}" aria-label="Ver detalhe do agente ${a.nm}">
      <span class="ic">${agIcon(i)}</span>
      <span class="nm">${a.nm}</span>
      <span class="ds">${a.ds}</span>
      <span class="more">Ver detalhe →</span>
    </button>`).join("");
  grid.querySelectorAll("[data-agent]").forEach(b=>b.addEventListener("click",()=>openAgent(+b.dataset.agent)));
};

function openAgent(i){
  const a = window.AURA3_AGENTS[i]; if(!a) return;
  const host = document.getElementById("modal-host");
  host.innerHTML = `
  <div class="ovl" role="dialog" aria-modal="true" aria-label="${a.nm}">
    <div class="modal">
      <div class="mh">
        <span class="ic" style="width:44px;height:44px;border-radius:12px;background:rgba(0,187,254,.12);color:var(--accent-ink);display:flex;align-items:center;justify-content:center">${agIcon(i)}</span>
        <div><div class="eyebrow">Agente ${a.ic} de 15</div><h3 class="h-md">${a.nm}</h3></div>
        <button class="x" aria-label="Fechar" data-close>×</button>
      </div>
      <div class="mb">
        <p style="font-size:15px;color:var(--muted);margin-bottom:16px">${a.ds}</p>
        ${block("Missão",a.missao)}
        ${block("Entradas",a.entradas)}
        ${block("Entregas",a.entregas)}
        ${block("Exemplo de uso",a.ex)}
        <div class="row" style="margin-top:18px;justify-content:flex-end">
          <button class="btn ghost sm" data-close>Fechar</button>
          <a class="btn primary sm" href="#diagnostico" data-close>Quero esse agente na minha empresa</a>
        </div>
      </div>
    </div>
  </div>`;
  const ovl = host.querySelector(".ovl");
  const close=()=>{host.innerHTML="";document.removeEventListener("keydown",esc)};
  const esc=e=>{if(e.key==="Escape")close()};
  document.addEventListener("keydown",esc);
  ovl.addEventListener("click",e=>{if(e.target===ovl)close()});
  host.querySelectorAll("[data-close]").forEach(b=>b.addEventListener("click",close));
  function _(){}
}
function block(t,v){return `<div style="margin-bottom:12px"><div style="font-family:var(--fdisp);font-weight:700;font-size:13px;color:var(--accent-ink);margin-bottom:3px">${t}</div><div style="font-size:14px;color:var(--ink)">${v}</div></div>`;}
