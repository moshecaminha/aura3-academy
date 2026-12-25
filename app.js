/* aura3academy — área do cliente (PROTÓTIPO navegável / modo DEMONSTRAÇÃO)
   IMPORTANTE: IA e cobrança ainda NÃO estão ligadas. As respostas do "Arquiteto"
   e os números de créditos aqui são EXEMPLOS roteirizados para demonstrar a
   experiência. Quando o backend entrar (config.backend.ligado=true), estas
   funções passam a chamar a API real. Nada aqui finge pagamento aprovado. */
(function(){
  "use strict";
  var C = window.AURA3_CONFIG||{};
  var BRL=function(n){return "R$ "+Number(n||0).toLocaleString("pt-BR");};
  var $=function(s,r){return (r||document).querySelector(s);};
  var app=$("#app");

  /* ---------- estado ---------- */
  var S={};
  try{S=JSON.parse(localStorage.getItem("a3_app")||"{}");}catch(e){S={};}
  function save(){try{localStorage.setItem("a3_app",JSON.stringify(S));}catch(e){}}
  var PLANO = S.plano||"growth";
  var cota = (C.creditos&&C.creditos.cotas_plano&&C.creditos.cotas_plano[PLANO])||5000;
  if(typeof S.creditos_usados!=="number")S.creditos_usados=1240;

  /* ---------- logo ---------- */
  function logo(dark){return '<span class="logo '+(dark?"on-dark":"")+'"><img class="wm" src="logo-aura3-'+(dark?"light":"navy")+'.png" alt="aura3" width="86" height="26"><span class="tag">academy</span></span>';}

  /* ---------- roteamento ---------- */
  var VIEWS=["comando","demandas","calendario","trafego","crm","relatorios","creditos","config","admin"];
  function route(){
    if(!S.logado) return renderLogin();
    if(!S.onboard_done) return renderOnboarding();
    var v=(location.hash||"#comando").replace("#","");
    if(VIEWS.indexOf(v)<0)v="comando";
    renderShell(v);
  }
  window.addEventListener("hashchange",route);

  /* ---------- LOGIN (demo) ---------- */
  function renderLogin(){
    app.innerHTML=
    '<div class="dark-sec" style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px">'+
      '<div class="flow"><canvas id="flow-login"></canvas></div>'+
      '<div class="content card" style="max-width:400px;width:100%;text-align:center">'+
        logo(true)+
        '<h2 class="h-md" style="margin:16px 0 4px">Área do cliente</h2>'+
        '<p class="muted" style="font-size:14px;margin-bottom:18px">Entre para operar sua agência de IA.</p>'+
        '<label class="field" style="text-align:left"><span>E-mail</span><input class="inp" id="lg-email" placeholder="voce@suaempresa.com.br"></label>'+
        '<label class="field" style="text-align:left"><span>Senha</span><input class="inp" type="password" id="lg-pw" placeholder="••••••••"></label>'+
        '<button class="btn primary block" id="lg-btn">Entrar</button>'+
        '<p class="hint" style="margin-top:12px"><span class="demo-tag"><span class="ic"><svg viewBox="0 0 24 24"><path d="M5 14s1-.8 3.5-.8S12 15 14.5 15 18 14 18 14V4s-1 .8-3.5.8S11 3 8.5 3 5 4 5 4z"/><path d="M5 21V4"/></svg></span> demonstração</span> login ainda não ligado — qualquer dado entra na prévia.</p>'+
        '<p style="margin-top:14px;font-size:13px"><a href="index.html" style="color:var(--accent-ink);font-weight:600">← Voltar ao site</a></p>'+
      '</div>'+
    '</div>';
    if(window.initFlow)window.initFlow("flow-login");
    $("#lg-btn").addEventListener("click",function(){
      S.logado=true;S.email=$("#lg-email").value||"cliente@demo.com";save();route();
    });
  }

  /* ---------- ONBOARDING ---------- */
  var STEPS=[
    {k:"empresa",t:"Sua empresa",fields:[["nome","Nome da empresa","text"],["segmento","Segmento","text"],["cidade","Cidade","text"],["site","Site / Instagram","text"]]},
    {k:"oferta",t:"Produtos e oferta",fields:[["produtos","Principais produtos/serviços","area"],["oferta","Oferta principal (o carro-chefe)","area"],["preco","Preços confirmados","area"],["garantia","Garantia possível","text"]]},
    {k:"cliente",t:"Cliente e objeções",fields:[["ideal","Cliente ideal","area"],["objecoes","Objeções mais comuns","area"],["canais","Canais de venda (WhatsApp, loja, site…)","text"]]},
    {k:"marca",t:"Marca e tom de voz",fields:[["tom","Tom de voz (como vocês falam)","area"],["proibicoes","Proibições (o que NÃO dizer/fazer)","area"]]},
    {k:"regras",t:"Regras e metas",fields:[["aprovadores","Quem aprova (nomes)","text"],["teto","Teto de gasto de mídia/mês","text"],["metas","Metas (ex.: 30 conversas/semana)","area"]]},
  ];
  function renderOnboarding(){
    var i=S.ob_step||0, st=STEPS[i]; S.ob=S.ob||{};
    app.innerHTML=
    '<div class="demo-banner"><span class="demo-tag"><span class="ic"><svg viewBox="0 0 24 24"><path d="M5 14s1-.8 3.5-.8S12 15 14.5 15 18 14 18 14V4s-1 .8-3.5.8S11 3 8.5 3 5 4 5 4z"/><path d="M5 21V4"/></svg></span> demonstração</span> &nbsp;Onboarding real: ao concluir, a IA gera memória, ofertas e calendário automaticamente. Aqui os dados ficam salvos só no seu navegador.</div>'+
    '<div class="wrap" style="max-width:720px;padding-top:30px;padding-bottom:60px">'+
      '<div class="row" style="justify-content:space-between;margin-bottom:18px">'+logo(false)+'<span class="chip">Passo '+(i+1)+' de '+STEPS.length+'</span></div>'+
      '<div style="height:6px;background:var(--line);border-radius:999px;overflow:hidden;margin-bottom:24px"><div style="height:100%;width:'+((i+1)/STEPS.length*100)+'%;background:var(--cyan)"></div></div>'+
      '<div class="card">'+
        '<div class="eyebrow">Memória da empresa</div><h2 class="h-md" style="margin:8px 0 16px">'+st.t+'</h2>'+
        st.fields.map(function(f){
          var val=(S.ob[f[0]]||"");
          return '<label class="field"><span>'+f[1]+'</span>'+
            (f[2]==="area"?'<textarea class="inp" data-f="'+f[0]+'">'+val+'</textarea>':'<input class="inp" data-f="'+f[0]+'" value="'+val.replace(/"/g,"&quot;")+'">')+'</label>';
        }).join("")+
        '<div class="row" style="justify-content:space-between;margin-top:14px">'+
          (i>0?'<button class="btn ghost" id="ob-back">← Voltar</button>':'<span></span>')+
          '<button class="btn primary" id="ob-next">'+(i<STEPS.length-1?"Continuar →":"Concluir e gerar memória")+'</button>'+
        '</div>'+
      '</div>'+
    '</div>';
    function grab(){app.querySelectorAll("[data-f]").forEach(function(el){S.ob[el.dataset.f]=el.value;});save();}
    if($("#ob-back"))$("#ob-back").addEventListener("click",function(){grab();S.ob_step=i-1;save();renderOnboarding();});
    $("#ob-next").addEventListener("click",function(){
      grab();
      if(i<STEPS.length-1){S.ob_step=i+1;save();renderOnboarding();}
      else{S.onboard_done=true;save();location.hash="#comando";renderGenerating();}
    });
  }
  function renderGenerating(){
    app.innerHTML='<div class="dark-sec" style="min-height:100vh;display:flex;align-items:center;justify-content:center"><div class="flow"><canvas id="flow-gen"></canvas></div><div class="content center" style="color:#fff"><div class="mono" style="width:56px;height:56px;margin:0 auto 18px"><span>a</span><span class="three">3</span></div><h2 class="h-md" style="color:#fff">Gerando a memória da sua empresa…</h2><p class="lead" style="margin:10px auto 0">Oferta, objeções, calendário e primeiras peças.</p><p class="hint" style="color:#9fc3e2;margin-top:14px"><span class="demo-tag"><span class="ic"><svg viewBox="0 0 24 24"><path d="M5 14s1-.8 3.5-.8S12 15 14.5 15 18 14 18 14V4s-1 .8-3.5.8S11 3 8.5 3 5 4 5 4z"/><path d="M5 21V4"/></svg></span> demonstração</span> no ar, isto é a IA trabalhando de verdade.</p></div></div>';
    if(window.initFlow)window.initFlow("flow-gen");
    setTimeout(function(){route();},1900);
  }

  /* ---------- SHELL ---------- */
  var NAV=[["comando","compass","Comando da agência"],["demandas","board","Quadro de demandas"],["calendario","calendar","Calendário"],["trafego","trend","Tráfego"],["crm","message","WhatsApp / CRM"],["relatorios","chart","Relatórios"],["creditos","zap","Créditos"],["config","gear","Configurações"],["admin","sliders","Admin AURA3"]];
  function renderShell(v){
    var pct=Math.min(100,Math.round(S.creditos_usados/cota*100));
    app.innerHTML=
    '<div class="demo-banner"><span class="demo-tag"><span class="ic"><svg viewBox="0 0 24 24"><path d="M5 14s1-.8 3.5-.8S12 15 14.5 15 18 14 18 14V4s-1 .8-3.5.8S11 3 8.5 3 5 4 5 4z"/><path d="M5 21V4"/></svg></span> demonstração</span> &nbsp;Prévia navegável. A IA, as integrações (Meta/WhatsApp/Google) e a cobrança por créditos entram por fases. Nada aqui gera custo ou finge pagamento.</div>'+
    '<div style="display:grid;grid-template-columns:248px 1fr;min-height:calc(100vh - 36px)">'+
      '<aside class="app-side">'+
        '<div style="padding:18px 18px 10px">'+logo(false)+'</div>'+
        '<nav class="app-nav">'+NAV.map(function(n){return '<a href="#'+n[0]+'" class="'+(v===n[0]?"active":"")+'">'+(window.icon?window.icon(n[1]):"")+n[2]+'</a>';}).join("")+'</nav>'+
        '<div class="app-side-foot">'+
          '<div class="cred-mini"><div class="row" style="justify-content:space-between"><b style="font-family:var(--fdisp);font-size:13px">Créditos AURA</b><span class="tnum" style="font-size:13px">'+(cota-S.creditos_usados)+'</span></div>'+
          '<div class="bar"><div style="width:'+pct+'%"></div></div><div class="hint" style="margin-top:4px">'+S.creditos_usados+' / '+cota+' usados este mês</div></div>'+
          '<a href="index.html" class="hint" style="color:var(--accent-ink);display:block;margin-top:10px">← Sair / voltar ao site</a>'+
        '</div>'+
      '</aside>'+
      '<main class="app-main"><div class="app-top"><button class="burger" id="side-toggle" style="display:none">'+(window.icon?window.ICON.menu:"")+'</button><h1 class="h-md" id="view-title"></h1><div class="grow" style="flex:1"></div><span class="chip cyan">Plano '+PLANO+'</span><span class="chip">'+(window.icon?window.icon("user"):"")+' '+(S.ob&&S.ob.nome||"Sua empresa")+'</span></div><div class="app-body" id="view-body"></div></main>'+
    '</div>';
    var fn={comando:vComando,demandas:vDemandas,calendario:vCalendario,trafego:vTrafego,crm:vCrm,relatorios:vRelatorios,creditos:vCreditos,config:vConfig,admin:vAdmin}[v];
    $("#view-title").textContent=(NAV.find(function(n){return n[0]===v;})||[])[2]||"";
    var tog=$("#side-toggle"),side=$(".app-side");
    if(tog&&side){tog.addEventListener("click",function(){side.classList.toggle("open");});
      $(".app-nav").addEventListener("click",function(e){if(e.target.closest("a"))side.classList.remove("open");});}
    fn($("#view-body"));
  }

  /* ---------- COMANDO (chat) ---------- */
  function vComando(el){
    S.chat=S.chat||[{who:"bot",t:"Oi! Sou o Arquiteto. Me diga a demanda — ex.: \"cria os conteúdos da semana\", \"pesquisa meus concorrentes\", \"monta um anúncio da promoção\". Eu monto o plano, aciono os agentes e te mostro a estimativa de créditos para você aprovar."}];
    el.innerHTML=
      '<div class="card" style="display:flex;flex-direction:column;height:calc(100vh - 220px);min-height:420px">'+
        '<div class="chat" id="chat"></div>'+
        '<div class="chat-input"><input class="inp" id="cmd" placeholder="Escreva a demanda para a agência…"><button class="btn primary" id="cmd-send">Enviar</button></div>'+
        '<p class="hint" style="margin-top:8px"><span class="demo-tag"><span class="ic"><svg viewBox="0 0 24 24"><path d="M5 14s1-.8 3.5-.8S12 15 14.5 15 18 14 18 14V4s-1 .8-3.5.8S11 3 8.5 3 5 4 5 4z"/><path d="M5 21V4"/></svg></span> demonstração</span> respostas roteirizadas. No ar, o Arquiteto aciona a IA de verdade e a estimativa de créditos reflete o uso real.</p>'+
      '</div>';
    var chat=$("#chat");
    function paint(){chat.innerHTML=S.chat.map(function(m){return '<div class="msg '+m.who+'">'+m.t.replace(/\n/g,"<br>")+'</div>';}).join("");chat.scrollTop=chat.scrollHeight;}
    paint();
    function send(){
      var v=$("#cmd").value.trim();if(!v)return;
      S.chat.push({who:"me",t:v});$("#cmd").value="";save();paint();
      setTimeout(function(){
        S.chat.push({who:"bot",t:plan(v)});save();paint();
      },500);
    }
    $("#cmd-send").addEventListener("click",send);
    $("#cmd").addEventListener("keydown",function(e){if(e.key==="Enter")send();});
  }
  function plan(v){
    var low=v.toLowerCase(),ag,cr,pz;
    if(/concorrent|espi|mercado|pesquis/.test(low)){ag="Espião de Mercado + Analista de Dados";cr=90;pz="1 dia";}
    else if(/an[úu]ncio|tr[áa]fego|campanha|meta|google/.test(low)){ag="Copywriter + Designer + Gestor de Tráfego";cr=140;pz="2 dias (sobe só com sua aprovação de verba)";}
    else if(/v[íi]deo|reels|roteiro/.test(low)){ag="Roteirista + Editor de Vídeo";cr=120;pz="2 dias";}
    else if(/p[áa]gina|landing|catal|site/.test(low)){ag="Construtor de Páginas + Copywriter";cr=160;pz="2 dias";}
    else if(/whats|atend/.test(low)){ag="Atendente WhatsApp IA + CRM e Follow-up";cr=80;pz="1 dia";}
    else {ag="Copywriter + Designer";cr=180;pz="2 dias";var peças="6 peças (posts + stories)";
      return "Plano: conteúdos da semana — "+peças+".\nAgentes: "+ag+"\nEstimativa: ~"+cr+" créditos · prazo "+pz+".\nTudo passa pelo Revisor de Qualidade e vai para a sua aprovação antes de publicar.\n\n[Aprovar] [Pedir ajuste] — (botões ligam no ar)";}
    return "Plano para: \""+v+"\".\nAgentes: "+ag+"\nEstimativa: ~"+cr+" créditos · prazo "+pz+".\nAntes de consumir, você confirma. Nada sensível (preço/promessa/verba) vai ao ar sem aprovação humana.\n\n[Aprovar] [Pedir ajuste] — (botões ligam no ar)";
  }

  /* ---------- DEMANDAS (kanban) ---------- */
  function vDemandas(el){
    var cols=["Pedido","Planejando","Produzindo","Revisão IA","Aguardando aprovação","Aprovado","Agendado/Publicado","Medindo"];
    var cards={
      "Pedido":[["Conteúdos da semana","Copywriter · Designer","~180 cr"]],
      "Planejando":[["Campanha de veículos","Gestor de Tráfego","~140 cr"]],
      "Produzindo":[["Reels do produto novo","Roteirista · Editor","~120 cr"]],
      "Revisão IA":[["Página da promoção","Construtor de Páginas","~160 cr"]],
      "Aguardando aprovação":[["Anúncio \"diagnóstico\"","Copywriter","aprovar verba"]],
      "Aprovado":[["Carrossel institucional","Designer","aprovado ✓"]],
      "Agendado/Publicado":[["Story enquete","Designer","publica seg"]],
      "Medindo":[["Campanha WhatsApp","Analista de Dados","12 conversas"]]
    };
    el.innerHTML='<p class="muted" style="font-size:14px;margin-bottom:14px">Cada demanda mostra agente, custo estimado e etapa. <span class="demo-tag"><span class="ic"><svg viewBox="0 0 24 24"><path d="M5 14s1-.8 3.5-.8S12 15 14.5 15 18 14 18 14V4s-1 .8-3.5.8S11 3 8.5 3 5 4 5 4z"/><path d="M5 21V4"/></svg></span> demonstração</span> no ar, arrasta entre colunas e abre a peça para aprovar/corrigir.</p>'+
      '<div class="kanban">'+cols.map(function(c){
        return '<div class="kcol"><div class="kh">'+c+' <span class="kct">'+((cards[c]||[]).length)+'</span></div>'+
          (cards[c]||[]).map(function(cd){return '<div class="kc"><div class="kc-t">'+cd[0]+'</div><div class="kc-m">'+cd[1]+'</div><div class="kc-b"><span class="demo-tag" style="background:rgba(0,187,254,.14);color:var(--accent-ink)">'+cd[2]+'</span></div></div>';}).join("")+
          '</div>';
      }).join("")+'</div>';
  }

  /* ---------- CRÉDITOS ---------- */
  function vCreditos(el){
    var rest=cota-S.creditos_usados,pct=Math.round(S.creditos_usados/cota*100);
    var consumo=[["Comando / Copywriter",420],["Designer",310],["Gestor de Tráfego",260],["Roteirista / Vídeo",150],["Atendente WhatsApp",100]];
    el.innerHTML=
      '<div class="grid g3" style="margin-bottom:18px">'+
        tile("Créditos restantes",rest,"este mês")+
        tile("Cota do plano "+PLANO,cota,"créditos/mês")+
        tile("Consumo",pct+"%","da cota usada")+
      '</div>'+
      '<div class="card"><b style="font-family:var(--fdisp)">Consumo por agente (mês)</b>'+
        consumo.map(function(c){var p=Math.round(c[1]/cota*100);return '<div style="margin-top:12px"><div class="row" style="justify-content:space-between"><span style="font-size:14px">'+c[0]+'</span><span class="tnum" style="font-size:13px">'+c[1]+' cr</span></div><div class="bar"><div style="width:'+p+'%"></div></div></div>';}).join("")+
      '</div>'+
      '<div class="card" style="margin-top:16px"><b style="font-family:var(--fdisp)">Como a cobrança vai funcionar</b>'+
        '<p class="muted" style="font-size:14px;margin-top:8px">Você vê <b>créditos AURA</b>, não token técnico. Nos bastidores, a aura3 contrata as APIs (Claude/OpenAI), mede tokens de entrada/saída, imagem, vídeo e pesquisa, e converte em créditos com margem. Ao chegar em 80% e 100% da cota, você é avisado e pode comprar pacote extra. Sem saldo e sem autorização de excedente, a máquina para antes de gerar custo.</p>'+
        '<p class="hint" style="margin-top:10px"><span class="demo-tag"><span class="ic"><svg viewBox="0 0 24 24"><path d="M5 14s1-.8 3.5-.8S12 15 14.5 15 18 14 18 14V4s-1 .8-3.5.8S11 3 8.5 3 5 4 5 4z"/><path d="M5 21V4"/></svg></span> demonstração</span> medição e cobrança reais entram com o backend. Preço dos pacotes extras: a definir após medir o custo real.</p>'+
      '</div>';
  }
  function tile(t,v,s){return '<div class="card center"><div style="font-family:var(--fdisp);font-weight:800;font-size:32px;color:var(--accent-ink)" class="tnum">'+v+'</div><div style="font-weight:600;font-size:14px;margin-top:2px">'+t+'</div><div class="hint">'+s+'</div></div>';}

  /* ---------- ADMIN ---------- */
  function vAdmin(el){
    var clientes=[["Loja Exemplo","Growth",3760,"ativo"],["Clínica Demo","Start",820,"ativo"],["Veículos Teste","Pro",9100,"ativo"]];
    el.innerHTML='<p class="muted" style="font-size:14px;margin-bottom:14px">Visão da AURA3: clientes, planos, créditos, custo por modelo e margem. <span class="demo-tag"><span class="ic"><svg viewBox="0 0 24 24"><path d="M5 14s1-.8 3.5-.8S12 15 14.5 15 18 14 18 14V4s-1 .8-3.5.8S11 3 8.5 3 5 4 5 4z"/><path d="M5 21V4"/></svg></span> demonstração</span> dados de exemplo.</p>'+
      '<div class="grid g4" style="margin-bottom:16px">'+tile("Clientes",clientes.length,"ativos")+tile("MRR",BRL(8491),"recorrente")+tile("Créditos/mês",13680,"consumidos")+tile("Margem IA","~68%","média")+'</div>'+
      '<div class="card"><b style="font-family:var(--fdisp)">Clientes</b><table class="tbl"><thead><tr><th>Cliente</th><th>Plano</th><th>Créditos/mês</th><th>Status</th></tr></thead><tbody>'+
        clientes.map(function(c){return '<tr><td>'+c[0]+'</td><td>'+c[1]+'</td><td class="tnum">'+c[2]+'</td><td><span class="badge ok">'+c[3]+'</span></td></tr>';}).join("")+
      '</tbody></table></div>';
  }

  /* ---------- stubs honestos ---------- */
  function soon(el,title,desc){el.innerHTML='<div class="card"><div class="eyebrow">Em construção</div><h3 class="h-md" style="margin:8px 0 8px">'+title+'</h3><p class="muted" style="font-size:14px">'+desc+'</p><p class="hint" style="margin-top:12px"><span class="demo-tag"><span class="ic"><svg viewBox="0 0 24 24"><path d="M5 14s1-.8 3.5-.8S12 15 14.5 15 18 14 18 14V4s-1 .8-3.5.8S11 3 8.5 3 5 4 5 4z"/><path d="M5 21V4"/></svg></span> demonstração</span> tela estruturada; a função entra na fase de integrações.</p></div>';}
  function vCalendario(el){soon(el,"Calendário de conteúdo","Grade semanal/mensal com as peças aprovadas, horário de publicação e canal. A IA sugere o calendário inicial a partir da sua memória.");}
  function vTrafego(el){soon(el,"Tráfego","Campanhas Meta/Google com aprovação de verba, públicos e leitura por conversa qualificada. Nada sobe sem sua autorização de gasto.");}
  function vCrm(el){soon(el,"WhatsApp / CRM","Pipeline, etiquetas, follow-up com consentimento e motivo de perda. Integração oficial do WhatsApp entra na fase de integrações.");}
  function vRelatorios(el){soon(el,"Relatórios","Funil, custo por conversa, conversa qualificada, visita, proposta e venda — onde o funil vaza e a próxima decisão.");}
  function vConfig(el){soon(el,"Configurações","Usuários e permissões, canais conectados, teto de gasto, e conexão das APIs (padrão: a aura3 contrata; avançado: BYOK com a sua própria chave em cofre seguro).");}

  route();
})();
