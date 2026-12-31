/* aura3academy — área do cliente (NÚCLEO REAL, ligado ao Supabase)
   Foto-primeiro: banco de imagens do cliente + tratamento + compositor de anúncio.
   Login/onboarding/marca/catálogo/geração/aprovação/agenda/créditos persistidos.
   Geração: Edge Function ac-generate (teste agora; IA quando a chave for plugada).
   Publicação automática entra depois (Meta/TikTok). */
(function(){
  "use strict";
  var C = window.AURA3_CONFIG||{};
  var SB = (window.supabase && C.supabase) ? window.supabase.createClient(C.supabase.url, C.supabase.anon) : null;
  var BRL=function(n){return "R$ "+Number(n||0).toLocaleString("pt-BR");};
  var $=function(s,r){return (r||document).querySelector(s);};
  var app=$("#app");
  var ST={ session:null, client:null, plano:null, view:"comando" };

  function logo(dark){return '<span class="logo '+(dark?"on-dark":"")+'"><img class="wm" src="logo-aura3-'+(dark?"light":"navy")+'.png" alt="aura3" width="86" height="26"><span class="tag">academy</span></span>';}
  function esc(s){return String(s==null?"":s).replace(/[&<>"]/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c];});}
  function ic(n){return window.icon?window.icon(n):"";}
  function loadImg(url){return new Promise(function(res){ if(!url)return res(null); var im=new Image(); if(/^https?:/.test(url))im.crossOrigin="anonymous"; im.onload=function(){res(im);}; im.onerror=function(){res(null);}; im.src=url; });}
  function iniciais(s){var p=String(s||"").trim().split(/\s+/).filter(Boolean); if(!p.length)return "A"; if(p.length===1)return p[0].slice(0,2).toUpperCase(); return (p[0][0]+p[1][0]).toUpperCase();}
  function uuid(){return (window.crypto&&crypto.randomUUID)?crypto.randomUUID():(""+Date.now()+Math.round(Math.random()*1e9));}
  function st(s){return String(s==null?"":s).replace(/\s*[\u2014\u2013]\s*/g,", ").replace(/,\s*,/g,",").replace(/\s+/g," ").trim();}
  function modalHost(){ return $("#modal-host")||document.body.appendChild(Object.assign(document.createElement('div'),{id:'modal-host'})); }
  // briefing antes de gerar
  function briefModal(cb, opts){
    opts=opts||{};
    var eyebrow=opts.eyebrow||'Briefing da semana', title=opts.title||'Conta pra agência o que você quer';
    var intro=opts.intro||'Leva 30 segundos. A agência usa isso pra criar o conteúdo do seu jeito. Tudo opcional.';
    var prodLabel=opts.prodLabel||'Quais produtos ou serviços entram essa semana?', cta=opts.cta||'Gerar conteúdo';
    var host=modalHost();
    host.innerHTML='<div class="ovl"><div class="modal"><div class="mh"><div><div class="eyebrow">'+esc(eyebrow)+'</div><h3 class="h-md">'+esc(title)+'</h3></div><button class="x" data-close>×</button></div><div class="mb">'+
      '<p class="muted" style="font-size:13.5px;margin-bottom:10px">'+esc(intro)+'</p>'+
      '<label class="field"><span>'+esc(prodLabel)+'</span><textarea class="inp" id="bf-prod" placeholder="Ex.: combo café da manhã, bolo de pote, pão na chapa"></textarea></label>'+
      '<label class="field"><span>Tem preço? Qual? (deixe em branco se não quiser mostrar)</span><input class="inp" id="bf-preco" placeholder="Ex.: R$ 39,90"></label>'+
      '<label class="field"><span>Alguma sugestão do que escrever?</span><textarea class="inp" id="bf-sug" placeholder="Uma frase, um tom ou uma chamada que você gosta"></textarea></label>'+
      '<label class="field"><span>Relato: o que você gostaria nos posts?</span><textarea class="inp" id="bf-relato" placeholder="Descreva a ideia, o clima, o que destacar"></textarea></label>'+
      '<div class="row" style="justify-content:space-between;margin-top:8px"><button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="bf-go">'+esc(cta)+'</button></div>'+
      '</div></div></div>';
    var ovl=host.querySelector('.ovl'), close=function(){host.innerHTML="";};
    ovl.onclick=function(e){if(e.target===ovl)close();}; host.querySelectorAll("[data-close]").forEach(function(b){b.onclick=close;});
    $("#bf-go").onclick=function(){ var brief={produtos:$("#bf-prod").value,preco:$("#bf-preco").value,sugestao:$("#bf-sug").value,relato:$("#bf-relato").value}; close(); cb(brief); };
  }

  if(!SB){ app.innerHTML='<div class="wrap" style="padding:40px"><div class="card">Não foi possível iniciar o sistema (Supabase). Recarregue a página.</div></div>'; return; }

  /* ---------- auth / boot ---------- */
  SB.auth.getSession().then(function(r){ ST.session=r.data.session; boot(); });
  SB.auth.onAuthStateChange(function(_e,s){ ST.session=s; boot(); });

  async function loadClient(){
    if(!ST.session) return null;
    var uid=ST.session.user.id;
    var q=await SB.from('ac_clients').select('*').eq('user_id',uid).maybeSingle();
    var cli=q.data;
    if(!cli){ var ins=await SB.from('ac_clients').insert({user_id:uid, plano:'essencial497'}).select().maybeSingle(); cli=ins.data; }
    ST.client=cli;
    if(cli){ var p=await SB.from('ac_plans').select('*').eq('slug',cli.plano||'essencial497').maybeSingle(); ST.plano=p.data; }
    return cli;
  }

  async function boot(){
    if(!ST.session) return renderAuth();
    await loadClient();
    if(!ST.client) return renderAuth();
    if(!ST.client.onboard_done) return renderOnboarding();
    if(!ST.client.brand_pronto) return renderBrand();
    var hv=(location.hash||"").replace("#",""); if(hv&&NAV.some(function(n){return n[0]===hv;})) ST.view=hv;
    render();
  }

  /* ---------- AUTH ---------- */
  function renderAuth(){
    var mode="login";
    function paint(){
      app.innerHTML=
      '<div class="dark-sec" style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:20px">'+
        '<div class="flow"><canvas id="flow-login"></canvas></div>'+
        '<div class="content card" style="max-width:420px;width:100%;text-align:center">'+
          logo(true)+
          '<h2 class="h-md" style="margin:16px 0 4px">'+(mode==="login"?"Área do cliente":"Criar conta")+'</h2>'+
          '<p class="muted" style="font-size:14px;margin-bottom:18px">Sua agência de IA, no ar.</p>'+
          (mode==="signup"?'<label class="field" style="text-align:left"><span>Empresa</span><input class="inp" id="a-emp" placeholder="Nome da sua empresa"></label>':'')+
          '<label class="field" style="text-align:left"><span>E-mail</span><input class="inp" id="a-email" type="email" placeholder="voce@suaempresa.com.br"></label>'+
          '<label class="field" style="text-align:left"><span>Senha</span><input class="inp" id="a-pw" type="password" placeholder="••••••••"></label>'+
          '<div id="a-msg" style="margin-bottom:10px"></div>'+
          '<button class="btn primary block" id="a-go">'+(mode==="login"?"Entrar":"Criar conta e entrar")+'</button>'+
          '<p style="margin-top:14px;font-size:13.5px">'+(mode==="login"
             ?'Primeira vez? <button class="link" id="a-switch" style="color:var(--accent-ink);font-weight:600">Criar conta</button>'
             :'Já tem conta? <button class="link" id="a-switch" style="color:var(--accent-ink);font-weight:600">Entrar</button>')+'</p>'+
          '<p style="margin-top:10px;font-size:13px"><a href="index.html" style="color:#9fd9f3">← Voltar ao site</a></p>'+
        '</div>'+
      '</div>';
      if(window.initFlow)window.initFlow("flow-login");
      $("#a-switch").onclick=function(){mode=(mode==="login"?"signup":"login");paint();};
      $("#a-go").onclick=submit;
      ["a-email","a-pw","a-emp"].forEach(function(id){var el=$("#"+id);if(el)el.addEventListener("keydown",function(e){if(e.key==="Enter")submit();});});
    }
    async function submit(){
      var email=($("#a-email").value||"").trim(), pw=$("#a-pw").value||"";
      var msg=$("#a-msg"); msg.innerHTML="";
      if(!email||pw.length<6){msg.innerHTML='<div class="err-msg">Informe e-mail e senha (mín. 6 caracteres).</div>';return;}
      $("#a-go").disabled=true; $("#a-go").textContent="...";
      if(mode==="signup"){
        var emp=($("#a-emp")&&$("#a-emp").value||"").trim();
        var r=await SB.auth.signUp({email:email,password:pw});
        if(r.error){ fail(r.error.message); return; }
        if(!r.data.session){
          var li=await SB.auth.signInWithPassword({email:email,password:pw});
          if(li.error){ msg.innerHTML='<div class="ok-msg">Conta criada! Confirme pelo e-mail enviado e depois entre.</div>'; reset(); return; }
        }
        try{ await loadClient(); if(ST.client&&emp){ await SB.from('ac_clients').update({nome_empresa:emp}).eq('id',ST.client.id); } }catch(e){}
      } else {
        var l=await SB.auth.signInWithPassword({email:email,password:pw});
        if(l.error){ fail("E-mail ou senha incorretos."); return; }
      }
      function fail(m){ msg.innerHTML='<div class="err-msg">'+esc(m)+'</div>'; reset(); }
      function reset(){ $("#a-go").disabled=false; $("#a-go").textContent=(mode==="login"?"Entrar":"Criar conta e entrar"); }
    }
    paint();
  }

  /* ---------- ONBOARDING (memória) ---------- */
  var STEPS=[
    {t:"Sua empresa",f:[["nome_empresa","Nome da empresa","text"],["segmento","Segmento","text"],["cidade","Cidade","text"],["site","Site / Instagram","text"]]},
    {t:"Produtos e oferta",f:[["produtos","Principais produtos/serviços","area"],["oferta","Oferta principal (carro-chefe)","area"],["preco","Preços confirmados (ou 'a confirmar')","area"],["garantia","Garantia possível","text"]]},
    {t:"Cliente e objeções",f:[["ideal","Cliente ideal","area"],["objecoes","Objeções mais comuns","area"],["canais","Canais de venda","text"]]},
    {t:"Marca e tom de voz",f:[["tom","Tom de voz (como vocês falam)","area"],["proibicoes","O que NÃO dizer/fazer","area"]]},
    {t:"Regras e metas",f:[["aprovadores","Quem aprova","text"],["teto","Teto de gasto de mídia/mês","text"],["metas","Metas","area"]]},
  ];
  var obStep=0, obData={};
  function renderOnboarding(){
    obData=Object.assign({}, ST.client.memoria||{}, {nome_empresa:ST.client.nome_empresa||"", segmento:ST.client.segmento||"", cidade:ST.client.cidade||""}, obData);
    var i=obStep, st=STEPS[i];
    app.innerHTML=
    '<div class="demo-banner"><span class="demo-tag">'+ic("bot")+'</span> &nbsp;Isto monta a <b>memória da sua empresa</b> — a IA usa pra gerar todo o conteúdo.</div>'+
    '<div class="wrap" style="max-width:720px;padding-top:30px;padding-bottom:60px">'+
      '<div class="row" style="justify-content:space-between;margin-bottom:18px">'+logo(false)+'<span class="chip">Passo '+(i+1)+' de '+STEPS.length+'</span></div>'+
      '<div style="height:6px;background:var(--line);border-radius:999px;overflow:hidden;margin-bottom:24px"><div style="height:100%;width:'+((i+1)/STEPS.length*100)+'%;background:var(--cyan)"></div></div>'+
      '<div class="card"><div class="eyebrow">Memória da empresa</div><h2 class="h-md" style="margin:8px 0 16px">'+st.t+'</h2>'+
        st.f.map(function(f){var v=esc(obData[f[0]]||"");return '<label class="field"><span>'+f[1]+'</span>'+(f[2]==="area"?'<textarea class="inp" data-f="'+f[0]+'">'+v+'</textarea>':'<input class="inp" data-f="'+f[0]+'" value="'+v+'">')+'</label>';}).join("")+
        '<div class="row" style="justify-content:space-between;margin-top:14px">'+(i>0?'<button class="btn ghost" id="ob-back">← Voltar</button>':'<span></span>')+'<button class="btn primary" id="ob-next">'+(i<STEPS.length-1?"Continuar →":"Continuar para a marca →")+'</button></div>'+
      '</div></div>';
    function grab(){app.querySelectorAll("[data-f]").forEach(function(el){obData[el.dataset.f]=el.value;});}
    if($("#ob-back"))$("#ob-back").onclick=function(){grab();obStep--;renderOnboarding();};
    $("#ob-next").onclick=async function(){
      grab();
      if(i<STEPS.length-1){obStep++;renderOnboarding();return;}
      $("#ob-next").disabled=true;$("#ob-next").textContent="...";
      await SB.from('ac_clients').update({
        nome_empresa:obData.nome_empresa||ST.client.nome_empresa, segmento:obData.segmento||null, cidade:obData.cidade||null,
        memoria:obData, onboard_done:true
      }).eq('id',ST.client.id);
      await loadClient(); renderBrand();
    };
  }

  /* ---------- MARCA / LOGO ---------- */
  function renderBrand(){
    var modo="menu"; // menu | tem | gerar
    var brief={texto:ST.client.nome_empresa||"", estilo:"Moderno", cor:ST.client.brand_color||"#00BBFE"};
    var logoDataURL=null, logoKind=null, uploadFile=null;
    function shell(inner){
      app.innerHTML=
      '<div class="demo-banner"><span class="demo-tag">'+ic("palette")+'</span> &nbsp;A <b>marca</b> é a base de tudo: a sua logo entra em cada arte que a agência criar.</div>'+
      '<div class="wrap" style="max-width:720px;padding-top:30px;padding-bottom:60px">'+
        '<div class="row" style="justify-content:space-between;margin-bottom:18px">'+logo(false)+'<span class="chip">Marca</span></div>'+inner+'</div>';
    }
    function preview(){ return '<div style="background:linear-gradient(135deg,#0a4f94,#012F63);border-radius:14px;padding:26px;text-align:center;min-height:120px;display:flex;align-items:center;justify-content:center">'+(logoDataURL?'<img src="'+logoDataURL+'" style="max-height:80px;max-width:80%">':'<span style="color:#9fd9f3;font-size:13px">A prévia da logo aparece aqui</span>')+'</div>'; }
    function menu(){
      shell('<div class="card"><div class="eyebrow">Identidade</div><h2 class="h-md" style="margin:8px 0 6px">Vamos definir a sua logo</h2><p class="muted" style="font-size:14px;margin-bottom:16px">Ela vira a base das artes. Você pode enviar a sua ou a gente cria uma pra você agora.</p>'+
        '<div class="grid g2">'+
          '<button class="card pad-sm" id="b-tem" style="text-align:left;cursor:pointer;border:1px solid var(--line)"><div class="eyebrow">'+ic("check")+' Já tenho logo</div><div style="font-weight:700;margin-top:6px">Enviar minha logo</div><div class="muted" style="font-size:13px;margin-top:2px">PNG ou JPG. Usamos ela em tudo.</div></button>'+
          '<button class="card pad-sm" id="b-ger" style="text-align:left;cursor:pointer;border:1px solid var(--line)"><div class="eyebrow">'+ic("pen")+' Não tenho</div><div style="font-weight:700;margin-top:6px">Criar minha logo</div><div class="muted" style="font-size:13px;margin-top:2px">Responda um briefe rápido e a gente gera.</div></button>'+
        '</div></div>');
      $("#b-tem").onclick=function(){modo="tem";tem();};
      $("#b-ger").onclick=function(){modo="gerar";gerar();};
    }
    function tem(){
      shell('<div class="card"><div class="eyebrow">Enviar logo</div><h2 class="h-md" style="margin:8px 0 10px">Sua logo</h2>'+
        '<input type="file" id="lf" accept="image/*" class="inp">'+
        '<div id="lprev" style="margin-top:14px">'+preview()+'</div>'+
        '<label class="field" style="margin-top:12px"><span>Cor principal da marca</span><input type="color" id="lc" value="'+brief.cor+'" style="width:60px;height:40px;border:none;background:none"></label>'+
        '<div id="bmsg"></div>'+
        '<div class="row" style="justify-content:space-between;margin-top:14px"><button class="btn ghost" id="bk">← Voltar</button><button class="btn primary" id="sv" disabled>Usar esta logo</button></div></div>');
      $("#bk").onclick=menu;
      $("#lc").oninput=function(){brief.cor=$("#lc").value;};
      $("#lf").onchange=function(e){ var f=e.target.files[0]; if(!f)return; uploadFile=f; logoKind="upload"; var u=URL.createObjectURL(f); logoDataURL=u; $("#lprev").innerHTML='<div style="background:#fff;border:1px solid var(--line);border-radius:14px;padding:26px;text-align:center"><img src="'+u+'" style="max-height:90px;max-width:80%"></div>'; $("#sv").disabled=false; };
      $("#sv").onclick=salvar;
    }
    function gerar(){
      var estilos=["Moderno","Clássico","Divertido","Elegante"];
      shell('<div class="card"><div class="eyebrow">Briefe da logo</div><h2 class="h-md" style="margin:8px 0 10px">Criar sua logo</h2>'+
        '<label class="field"><span>Texto da marca</span><input class="inp" id="gt" value="'+esc(brief.texto)+'"></label>'+
        '<label class="field"><span>Estilo</span><div class="row" id="gest" style="flex-wrap:wrap;gap:8px">'+estilos.map(function(s){return '<button class="chip'+(brief.estilo===s?" cyan":"")+'" data-est="'+s+'" style="cursor:pointer">'+s+'</button>';}).join("")+'</div></label>'+
        '<label class="field"><span>Cor principal</span><input type="color" id="gc" value="'+brief.cor+'" style="width:60px;height:40px;border:none;background:none"></label>'+
        '<div class="row" style="margin:6px 0 10px"><button class="btn ghost sm" id="gg">Gerar prévia</button></div>'+
        '<div id="gprev">'+preview()+'</div>'+
        '<div class="row" style="justify-content:space-between;margin-top:14px"><button class="btn ghost" id="bk">← Voltar</button><button class="btn primary" id="sv" disabled>Usar esta logo</button></div></div>');
      $("#bk").onclick=menu;
      $("#gc").oninput=function(){brief.cor=$("#gc").value;};
      $("#gt").oninput=function(){brief.texto=$("#gt").value;};
      app.querySelectorAll("[data-est]").forEach(function(b){b.onclick=function(){brief.estilo=b.dataset.est;gerar();};});
      $("#gg").onclick=function(){ var cv=genLogo(brief.texto||ST.client.nome_empresa||"Marca", brief.estilo, brief.cor); logoDataURL=cv.toDataURL("image/png"); logoKind="gerada"; uploadFile=null; $("#gprev").innerHTML='<div style="background:linear-gradient(135deg,#0a4f94,#012F63);border-radius:14px;padding:26px;text-align:center"><img src="'+logoDataURL+'" style="max-height:90px;max-width:80%"></div>'; $("#sv").disabled=false; };
      $("#sv").onclick=salvar;
    }
    async function salvar(){
      var btn=$("#sv"); btn.disabled=true; btn.textContent="Salvando...";
      try{
        var blob, path=ST.client.id+"/brand/logo-"+Date.now()+".png";
        if(uploadFile){ blob=uploadFile; path=ST.client.id+"/brand/logo-"+Date.now()+"."+((uploadFile.type||"").indexOf("png")>=0?"png":"jpg"); }
        else { var cv=genLogo(brief.texto||ST.client.nome_empresa||"Marca", brief.estilo, brief.cor); blob=await new Promise(function(r){cv.toBlob(r,"image/png");}); }
        var up=await SB.storage.from(C.supabase.bucket).upload(path, blob, {upsert:true, contentType:(uploadFile&&uploadFile.type)||"image/png"});
        var url=up.error?null:SB.storage.from(C.supabase.bucket).getPublicUrl(path).data.publicUrl;
        var mem=Object.assign({}, ST.client.memoria||{}, {logo_kind:logoKind||"gerada"});
        await SB.from('ac_clients').update({logo_url:url, brand_color:brief.cor, brand_pronto:true, memoria:mem}).eq('id',ST.client.id);
        await loadClient(); render();
      }catch(e){ btn.disabled=false; btn.textContent="Usar esta logo"; alert("Não consegui salvar a logo: "+(e.message||e)); }
    }
    menu();
  }

  // wordmark no canvas (versão clara: texto branco + selo na cor da marca) — base para fundo escuro
  function genLogo(texto, estilo, cor){
    var W=1000,H=280, cv=document.createElement("canvas"); cv.width=W; cv.height=H;
    var x=cv.getContext("2d");
    var serif = estilo==="Clássico"; var round = estilo==="Divertido"; var light = estilo==="Elegante";
    // selo
    var bs=190, bx=10, by=(H-bs)/2;
    x.fillStyle=cor; roundRect(x,bx,by,bs,bs, round?bs/2:40); x.fill();
    x.fillStyle="#ffffff"; x.textBaseline="middle"; x.textAlign="center";
    x.font="800 92px Outfit, sans-serif"; x.fillText(iniciais(texto), bx+bs/2, by+bs/2+4);
    // texto
    x.textAlign="left"; x.fillStyle="#ffffff";
    var fam = serif? "Georgia, serif" : "Outfit, sans-serif";
    var weight = light? "300" : (serif? "700":"800");
    var size=120, tx=bx+bs+40, maxw=W-tx-30;
    do{ x.font=weight+" "+size+"px "+fam; size-=4; }while(x.measureText(texto).width>maxw && size>36);
    x.fillText(texto, tx, H/2+2);
    return cv;
  }

  /* ---------- SHELL ---------- */
  var NAV=[["comando","compass","Comando da agência"],["agentes","bot","Agentes"],["plano","flag","Plano do ano"],["demandas","board","Conteúdos & aprovação"],["agenda","calendar","Agenda"],["midia","palette","Fotos & catálogo"],["creditos","zap","Créditos"],["config","gear","Configurações"]];
  function render(){
    var cota=(ST.plano&&ST.plano.creditos_mes)||1500, usados=ST.client.creditos_usados||0, pct=Math.min(100,Math.round(usados/cota*100));
    var extra=ST.client.creditos_extra||0, saldo=Math.max(cota-usados,0)+extra;
    var emp=ST.client.nome_empresa||"Sua empresa";
    app.innerHTML=
    '<div class="demo-banner"><span class="demo-tag">'+ic("bot")+'</span> &nbsp;Núcleo <b>ativo</b>: gerar, enviar foto, compor e aprovar funcionam de verdade. Publicação automática entra por fases.</div>'+
    '<div style="display:grid;grid-template-columns:248px 1fr;min-height:calc(100vh - 36px)">'+
      '<aside class="app-side"><div style="padding:18px 18px 10px">'+logo(false)+'</div>'+
        '<nav class="app-nav">'+NAV.map(function(n){return '<a href="#'+n[0]+'" class="'+(ST.view===n[0]?"active":"")+'">'+ic(n[1])+n[2]+'</a>';}).join("")+'</nav>'+
        '<div class="app-side-foot"><div class="cred-mini"><div class="row" style="justify-content:space-between"><b style="font-family:var(--fdisp);font-size:13px">Créditos AURA</b><span class="tnum" style="font-size:13px">'+saldo+'</span></div><div class="bar"><div style="width:'+pct+'%"></div></div><div class="hint" style="margin-top:4px">'+usados+' / '+cota+' do plano'+(extra?(' · +'+extra+' avulsos'):'')+'</div></div>'+
          '<button class="link" id="sair" style="color:var(--accent-ink);display:block;margin-top:10px;font-size:13px">Sair</button></div>'+
      '</aside>'+
      '<main class="app-main"><div class="app-top"><button class="burger" id="side-toggle">'+(window.ICON?window.ICON.menu:"")+'</button><h1 class="h-md" id="vtitle"></h1><div style="flex:1"></div><span class="chip cyan">Plano '+esc((ST.plano&&ST.plano.nome)||ST.client.plano)+'</span><span class="chip">'+ic("user")+' '+esc(emp)+'</span></div><div class="app-body" id="vbody"></div></main>'+
    '</div>';
    $("#sair").onclick=function(){SB.auth.signOut();};
    var tog=$("#side-toggle"), side=$(".app-side");
    if(tog&&side){tog.onclick=function(){side.classList.toggle("open");};$(".app-nav").onclick=function(e){if(e.target.closest("a"))side.classList.remove("open");};}
    window.onhashchange=function(){var v=(location.hash||"#comando").replace("#","");ST.view=(NAV.some(function(n){return n[0]===v;})?v:"comando");render();};
    var v=ST.view; $("#vtitle").textContent=(NAV.find(function(n){return n[0]===v;})||[])[2]||"";
    ({comando:vComando,agentes:vAgentes,plano:vPlano,demandas:vDemandas,agenda:vAgenda,midia:vMidia,creditos:vCreditos,config:vConfig}[v])($("#vbody"));
  }

  function syncCreditMini(){
    if(!ST.client) return;
    var c=(ST.plano&&ST.plano.creditos_mes)||1500, u=ST.client.creditos_usados||0, e=ST.client.creditos_extra||0, sal=Math.max(c-u,0)+e, pct=Math.min(100,Math.round(u/c*100));
    var mini=document.querySelector('.cred-mini'); if(!mini) return;
    var n=mini.querySelector('.tnum'); if(n) n.textContent=sal;
    var bar=mini.querySelector('.bar > div'); if(bar) bar.style.width=pct+'%';
    var h=mini.querySelector('.hint'); if(h) h.textContent=u+' / '+c+' do plano'+(e?(' · +'+e+' avulsos'):'');
  }

  function reabastecerCard(d){
    return '<div class="card" style="border:1px solid var(--line);background:linear-gradient(135deg,#eaf7ff,#ffffff)">'+
      '<div class="eyebrow" style="color:var(--accent-ink)">'+ic("zap")+' Créditos</div>'+
      '<h3 class="h-md" style="margin:8px 0 6px">Agora você está precisando reabastecer seus créditos, vamos lá?</h3>'+
      '<p class="muted" style="font-size:14px;max-width:54ch">Essa geração usa cerca de <b>'+(d&&d.custo||180)+' créditos</b> e o seu saldo é de <b>'+(d&&d.saldo||0)+'</b>. Escolha um pacote e já volta a gerar.</p>'+
      '<div class="row" style="margin-top:14px"><a class="btn primary" href="#creditos">Reabastecer créditos →</a></div></div>';
  }

  /* ---------- AGENTES (consulta de IA) ---------- */
  async function vAgentes(el){
    var AG=window.AURA3_AGENTS||[];
    el.innerHTML='<div class="card" style="margin-bottom:16px"><div class="eyebrow">'+ic("bot")+' Time de agentes</div><h3 class="h-md" style="margin:6px 0 6px">Seus 15 agentes de IA</h3><p class="muted" style="font-size:14px;max-width:66ch">Cada agente cuida de uma parte da sua agência. Veja o que estão fazendo pela sua empresa e <b>peça algo a qualquer um deles</b>, é só clicar e conversar.</p></div><div class="grid g3" id="aggrid"><div class="muted" style="font-size:13px">Carregando…</div></div>';
    var nPosts=0, temPlano=false;
    try{ var c1=await SB.from('ac_content').select('id',{count:'exact',head:true}).eq('client_id',ST.client.id); nPosts=c1.count||0; var c2=await SB.from('ac_plan_month').select('id',{count:'exact',head:true}).eq('client_id',ST.client.id).not('ordem','is',null); temPlano=(c2.count||0)>0; }catch(e){}
    function statusAgente(i){ var s=['Coordenou '+Math.max(1,Math.ceil(nPosts/4))+' semana(s) de conteúdo','Pronto para mapear seus concorrentes',temPlano?'Estruturou seu plano do ano':'Pronto para montar sua oferta','Escreveu '+nPosts+' legenda(s)','Pronto para roteirizar seus vídeos','Criou '+nPosts+' arte(s)','Pronto para editar seus vídeos','Pronto para montar sua página','Pronto para preparar seu tráfego','Pronto para atender seu WhatsApp','Pronto para organizar seu funil','Pronto para ler seus números','Revisando o que vai ao ar','Cuidando da LGPD e das regras','Acompanhando a sua conta']; if(i===0&&!nPosts) return 'Pronto para montar seu plano'; if(i===3&&!nPosts) return 'Pronto para escrever seus textos'; if(i===5&&!nPosts) return 'Pronto para criar suas artes'; return s[i]||'Ativo'; }
    $("#aggrid").innerHTML=AG.map(function(a,i){ return '<button class="card pad-sm" data-ag="'+i+'" style="text-align:left;border:1px solid var(--line);cursor:pointer;display:block;width:100%"><div class="row" style="gap:10px;align-items:center"><span style="width:34px;height:34px;border-radius:10px;background:rgba(0,187,254,.12);color:var(--accent-ink);display:flex;align-items:center;justify-content:center;font-family:var(--fdisp);font-weight:800;font-size:14px">'+(i+1)+'</span><b style="font-family:var(--fdisp);font-size:15px;color:var(--accent-ink)">'+esc(a.nm)+'</b></div><div class="muted" style="font-size:12.5px;margin-top:8px;min-height:34px">'+esc(a.ds)+'</div><div style="font-size:12px;color:var(--ok);font-weight:600;margin-top:6px">'+ic("check")+' '+esc(statusAgente(i))+'</div><div class="hint" style="margin-top:6px">Conversar com o agente →</div></button>'; }).join("");
    el.querySelectorAll("[data-ag]").forEach(function(b){ b.onclick=function(){ agentChat(+b.dataset.ag); }; });
  }
  function agentChat(i){
    var a=(window.AURA3_AGENTS||[])[i]; if(!a) return;
    var host=modalHost(); var hist=[];
    host.innerHTML='<div class="ovl"><div class="modal" style="max-width:560px"><div class="mh"><div class="row" style="gap:10px;align-items:center"><span style="width:40px;height:40px;border-radius:11px;background:rgba(0,187,254,.14);color:var(--accent-ink);display:flex;align-items:center;justify-content:center;font-family:var(--fdisp);font-weight:800">'+(i+1)+'</span><div><div class="eyebrow">Agente '+(i+1)+' de 15</div><h3 class="h-md">'+esc(a.nm)+'</h3></div></div><button class="x" data-close>×</button></div><div class="mb">'+
      '<p class="muted" style="font-size:13px;margin-bottom:10px">'+esc(a.ds)+'</p>'+
      '<div id="ag-chat" style="max-height:320px;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:4px 0"></div>'+
      '<div id="ag-msg"></div>'+
      '<div class="row" style="gap:8px;margin-top:10px"><input class="inp" id="ag-in" placeholder="Peça algo ao '+esc(a.nm)+'..." style="flex:1"><button class="btn primary sm" id="ag-send">Enviar</button></div>'+
      '<p class="hint" style="margin-top:6px">Cada resposta usa ~10 créditos.</p>'+
      '</div></div></div>';
    var close=function(){host.innerHTML="";};
    host.querySelector('.ovl').onclick=function(e){if(e.target===this)close();};
    host.querySelectorAll('[data-close]').forEach(function(b){b.onclick=close;});
    function bubble(role,txt){ var c=$("#ag-chat"); var d=document.createElement('div'); d.style.cssText='max-width:86%;padding:9px 12px;border-radius:12px;font-size:14px;line-height:1.45;white-space:pre-wrap;'+(role==='user'?'align-self:flex-end;background:var(--accent-ink);color:#fff':'align-self:flex-start;background:var(--bg);border:1px solid var(--line)'); d.textContent=txt; c.appendChild(d); c.scrollTop=c.scrollHeight; }
    async function send(){ var inp=$("#ag-in"); var v=(inp.value||"").trim(); if(!v) return; inp.value=""; bubble('user',v); hist.push({role:'user',content:v}); var sb=$("#ag-send"); sb.disabled=true; var typing=document.createElement('div'); typing.textContent=a.nm+' está pensando...'; typing.style.cssText='align-self:flex-start;color:var(--muted);font-size:13px;padding:4px 8px'; $("#ag-chat").appendChild(typing); $("#ag-chat").scrollTop=$("#ag-chat").scrollHeight;
      try{ var r=await SB.functions.invoke('ac-agent',{body:{agente:i, mensagem:v, historico:hist.slice(-8)}}); var d=r.data||{}; typing.remove();
        if(d.reabastecer){ $("#ag-msg").innerHTML=reabastecerCard(d); sb.disabled=false; return; }
        if(r.error||d.error) throw new Error((r.error&&r.error.message)||d.error);
        bubble('agent', d.resposta||'(sem resposta)'); hist.push({role:'assistant',content:d.resposta||''}); syncCreditMini();
        if(d.acao){ var dest={conteudo:['demandas','Ver em Conteúdos & aprovação'],agenda:['agenda','Ver na Agenda'],plano:['plano','Ver o Plano do ano']}[d.acao]; if(dest){ var c=$("#ag-chat"); var n=document.createElement('div'); n.style.cssText='align-self:flex-start;max-width:90%;background:rgba(0,187,254,.10);border:1px solid var(--line);border-radius:12px;padding:9px 12px;font-size:13px'; n.innerHTML='<b style="color:var(--ok)">'+ic("check")+' Executado</b> <a href="#'+dest[0]+'" style="color:var(--accent-ink);font-weight:600;text-decoration:underline;margin-left:4px">'+dest[1]+' →</a>'; c.appendChild(n); c.scrollTop=c.scrollHeight; n.querySelector('a').onclick=function(){ close(); }; } try{ loadClient(); }catch(_){ } }
      }catch(e){ try{typing.remove();}catch(_){ } bubble('agent','Tive um problema agora: '+(e.message||e)); }
      sb.disabled=false; inp.focus();
    }
    $("#ag-send").onclick=send;
    $("#ag-in").addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); send(); } });
    bubble('agent','Oi! Sou o '+a.nm+'. '+a.missao+' Posso te dar ideias ou já executar de verdade (gerar a semana de posts, agendar algo, montar o plano). É só pedir.');
  }

  /* ---------- COMANDO ---------- */
  async function vComando(el){
    el.innerHTML='<div class="card"><div class="eyebrow">Comando da agência</div><h3 class="h-md" style="margin:6px 0 6px">Peça pra agência trabalhar</h3><p class="muted" style="font-size:14px;max-width:56ch">A IA monta o <b>planejamento do mês</b> e os <b>4 posts da semana</b> a partir da memória e do seu catálogo. Posts de produto usam a <b>foto real</b> do seu banco; se faltar, a agência te pede a foto (nunca inventa o produto).</p>'+
      '<p class="hint" style="margin-top:10px">Cada geração cria <b>4 posts da próxima semana</b> e soma na sua agenda. Os posts aprovados ficam salvos, então gere semana a semana pra encher o calendário.</p>'+
      '<div class="row" style="margin-top:14px"><button class="btn primary" id="gerar">Gerar a próxima semana (4 posts)</button><span class="hint" id="gstat"></span></div>'+
      '<div id="gout" style="margin-top:16px"></div></div>'+
      '<div id="planobox" style="margin-top:16px"></div>';
    var pm=await SB.from('ac_plan_month').select('*').eq('client_id',ST.client.id).order('created_at',{ascending:false}).limit(1).maybeSingle();
    if(pm.data) $("#planobox").innerHTML=planoCard(pm.data);
    $("#gerar").onclick=function(){ briefModal(async function(brief){
      $("#gerar").disabled=true; $("#gstat").textContent="Gerando..."; $("#gout").innerHTML="";
      try{
        var r=await SB.functions.invoke('ac-generate',{body:{tipo:'semana', brief:brief}});
        if(r.error){ throw new Error(r.error.message||'falha'); }
        var d=r.data||{};
        if(d.reabastecer){ $("#gstat").textContent=""; $("#gout").innerHTML=reabastecerCard(d); $("#gerar").disabled=false; return; }
        if(d.error){ $("#gstat").textContent=""; $("#gout").innerHTML='<div class="err-msg">'+esc(d.error)+'</div>'; $("#gerar").disabled=false; return; }
        $("#gstat").textContent="";
        var extra = d.precisam_foto? ' <b>'+d.precisam_foto+'</b> post(s) estão esperando a foto real — vá em <a href="#midia" style="color:var(--accent-ink);font-weight:700">Fotos & catálogo</a>.':'';
        $("#gout").innerHTML='<div class="ok-msg">Pronto! '+(d.posts?d.posts.length:0)+' posts criados ('+esc(d.modo||'')+') · '+(d.custo||0)+' créditos. <a href="#demandas" style="color:var(--accent-ink);font-weight:700">Ver fila →</a>'+extra+'</div>';
        if(d.plano) $("#planobox").innerHTML=planoCard({tema:d.plano.tema,campanha:d.plano.campanha,semanas:d.plano.semanas});
        try{ var pids=(d.posts||[]).map(function(p){return p.id;}).filter(Boolean); if(pids.length) await SB.from('ac_content').update({origem:'Motor semanal'}).in('id',pids); }catch(_){ }
        await loadClient(); syncCreditMini();
      }catch(e){ $("#gstat").textContent=""; $("#gout").innerHTML='<div class="err-msg">Erro ao gerar: '+esc(e.message||e)+'</div>'; }
      $("#gerar").disabled=false;
    }); };
  }
  function planoCard(p){
    var sem=Array.isArray(p.semanas)?p.semanas:[];
    return '<div class="card"><div class="eyebrow">Plano do mês</div><h3 class="h-md" style="margin:6px 0 4px">'+esc(p.tema||"")+'</h3><p class="muted" style="font-size:14px">'+esc(p.campanha||"")+'</p>'+
      '<div class="grid g4" style="margin-top:14px">'+sem.map(function(s,i){return '<div class="card pad-sm"><div class="eyebrow">Semana '+(s.semana||i+1)+'</div><div style="font-weight:600;font-size:14px;margin-top:4px">'+esc(s.quadro||"")+'</div><div class="muted" style="font-size:12.5px;margin-top:2px">'+esc(s.foco||"")+'</div></div>';}).join("")+'</div></div>';
  }

  /* ---------- DEMANDAS ---------- */
  var COLS=[["foto","Precisa de foto"],["aguardando","Aguardando aprovação"],["ajuste","Ajuste pedido"],["aprovado","Aprovado"],["agendado","Agendado/Publicado"]];
  function dataHora(iso){ if(!iso)return ""; var d=new Date(iso); return d.toLocaleDateString("pt-BR",{day:"2-digit",month:"2-digit"})+" "+d.toLocaleTimeString("pt-BR",{hour:"2-digit",minute:"2-digit"}); }
  async function vDemandas(el){
    el.innerHTML='<div class="row" style="justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px"><p class="muted" style="font-size:14px;margin:0;max-width:62ch">Cada post é real e salvo no banco. Abra para ver a arte com a sua marca, ajustar a data, aprovar ou pedir ajuste.</p><span id="bulkwrap"></span></div><div id="kb">Carregando…</div>';
    var q=await SB.from('ac_content').select('*').eq('client_id',ST.client.id).order('created_at',{ascending:false});
    var items=q.data||[];
    if(!items.length){ $("#kb").innerHTML='<div class="empty card">Nenhum conteúdo ainda. Vá em <a href="#comando" style="color:var(--accent-ink);font-weight:700">Comando</a> e clique em “Gerar conteúdo da semana”.</div>'; return; }
    var by={}; COLS.forEach(function(c){by[c[0]]=[];}); items.forEach(function(it){var st=it.status||"aguardando"; if(st==="publicado")st="agendado"; (by[st]||(by["aguardando"])).push(it);});
    $("#kb").innerHTML='<div class="kanban">'+COLS.map(function(c){return '<div class="kcol"><div class="kh">'+c[1]+' <span class="kct">'+(by[c[0]]||[]).length+'</span></div>'+(by[c[0]]||[]).map(function(it){
        var badge = it.needs_photo? '<span class="demo-tag" style="background:rgba(255,176,32,.16);color:#b8791f">precisa de foto</span>' : '<span class="demo-tag" style="background:rgba(0,187,254,.14);color:var(--accent-ink)">'+esc(it.image_source==='cliente'?'foto real':(it.formato||'feed'))+'</span>';
        var orig = it.origem? '<span class="demo-tag" style="background:rgba(10,20,40,.05);color:var(--ink);border:1px solid var(--line)" title="Como foi criado">'+ic("bot")+' '+esc(it.origem)+'</span>' : '';
        return '<button class="kc" data-id="'+it.id+'" style="width:100%;text-align:left;border:1px solid var(--line)"><div class="kc-t">'+esc(it.titulo||it.quadro)+'</div><div class="kc-m">'+esc(it.dia||"")+' · '+(it.publicar_em?dataHora(it.publicar_em):esc(it.quadro||""))+'</div><div class="kc-b" style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">'+badge+orig+'</div></button>';}).join("")+'</div>';}).join("")+'</div>';
    el.querySelectorAll("[data-id]").forEach(function(b){b.onclick=function(){openPost(items.find(function(x){return x.id===b.dataset.id;}));};});
    var pend=items.filter(function(it){return (!it.status||it.status==='aguardando')&&!it.needs_photo;});
    var bw=$("#bulkwrap");
    if(bw&&pend.length){ bw.innerHTML='<button class="btn primary sm" id="aprovatodos">'+ic("check")+' Aprovar todos os pendentes ('+pend.length+')</button>';
      $("#aprovatodos").onclick=async function(){ var b=$("#aprovatodos"); b.disabled=true; b.textContent='Aprovando...'; try{ await SB.from('ac_content').update({status:'aprovado', approved_at:new Date().toISOString()}).in('id',pend.map(function(x){return x.id;})); }catch(e){} vDemandas(el); };
    }
  }

  /* ---------- POST (modal) ---------- */
  async function openPost(it){
    var host=$("#modal-host")||document.body.appendChild(Object.assign(document.createElement('div'),{id:'modal-host'}));
    var needPhoto = it.needs_photo && !(it.spec&&it.spec.photo_url) && !it._photo;
    host.innerHTML='<div class="ovl"><div class="modal"><div class="mh"><div><div class="eyebrow">'+esc(it.quadro||"")+' · '+esc(it.formato||"feed")+(it.origem?' · criado por '+esc(it.origem):'')+'</div><h3 class="h-md">'+esc(it.titulo||"")+'</h3></div><button class="x" data-close>×</button></div><div class="mb" id="mbody"></div></div></div>';
    var ovl=host.querySelector('.ovl'), close=function(){host.innerHTML="";};
    ovl.onclick=function(e){if(e.target===ovl)close();}; host.querySelectorAll("[data-close]").forEach(function(b){b.onclick=close;});
    var mb=$("#mbody");
    if(needPhoto){
      mb.innerHTML='<div class="card pad-sm" style="background:rgba(255,176,32,.08);border:1px solid rgba(255,176,32,.35)"><div class="eyebrow" style="color:#b8791f">Este post mostra o seu produto</div><p style="font-size:14px;margin:8px 0">Pra entregar com excelência, a agência usa a <b>foto real do seu produto</b> — nunca uma imagem inventada. Envie uma foto e a arte é montada na hora, tratada e com a sua marca.</p>'+
        '<input type="file" id="pf" accept="image/*" class="inp">'+
        '<label class="row" style="gap:8px;margin-top:10px;font-size:13.5px;align-items:center"><input type="checkbox" id="pconf" checked> Confirmo que esta é uma foto real do meu produto.</label>'+
        '<div id="pmsg"></div>'+
        '<div class="row" style="margin-top:12px;justify-content:flex-end"><button class="btn primary sm" id="penviar" disabled>Enviar foto e montar arte</button></div></div>';
      $("#pf").onchange=function(e){ $("#penviar").disabled=!e.target.files[0]; };
      $("#penviar").onclick=async function(){
        var f=$("#pf").files[0]; if(!f)return;
        if(!$("#pconf").checked){ $("#pmsg").innerHTML='<div class="err-msg">Confirme que a foto é real pra continuar.</div>'; return; }
        $("#penviar").disabled=true; $("#penviar").textContent="Enviando...";
        var media=await addMedia(f,'produto', (it.spec&&it.spec.quadro)||it.quadro, true);
        if(!media){ $("#pmsg").innerHTML='<div class="err-msg">Falha no upload. Tente outra foto.</div>'; $("#penviar").disabled=false; $("#penviar").textContent="Enviar foto e montar arte"; return; }
        it._photo=URL.createObjectURL(f);
        it.spec=Object.assign({}, it.spec||{}, {photo_url:media.url});
        it.base_media_id=media.id; it.needs_photo=false;
        await SB.from('ac_content').update({spec:it.spec, base_media_id:media.id, needs_photo:false, image_source:'cliente', status:'aguardando'}).eq('id',it.id);
        await SB.from('ac_shot_requests').update({status:'enviada', media_id:media.id}).eq('para_conteudo',it.id);
        postEditor();
      };
    } else {
      postEditor();
    }
    async function postEditor(){
      mb.innerHTML='<div id="artwrap" style="background:var(--surface);border-radius:14px;padding:12px;text-align:center"><div class="muted" style="font-size:13px;padding:30px">Compondo a arte…</div></div>'+
      '<div class="row" style="margin-top:10px;justify-content:center;gap:8px"><button class="btn ghost sm" id="genai">'+ic("zap")+' Gerar imagem com IA</button><span class="hint" id="aistat"></span></div>'+
      '<div class="field" style="margin-top:14px"><span>Legenda</span><textarea class="inp" id="leg">'+esc(st(it.legenda||""))+'</textarea></div>'+
      '<div class="field"><span>Dia e horário da publicação</span><input class="inp" id="dp" type="datetime-local" value="'+toLocalInput(it.publicar_em)+'"></div>'+
      '<div id="pmsg"></div>'+
      '<div class="row" style="margin-top:12px;justify-content:space-between;flex-wrap:wrap;gap:8px"><button class="btn ghost sm" id="ajuste">Pedir ajuste</button><div class="row" style="gap:8px"><a class="btn ghost sm" id="baixar" download="post.png">Baixar</a><button class="btn ghost sm" id="salvar">Salvar</button></div></div>'+
      '<div class="card pad-sm" style="margin-top:12px;background:var(--surface)"><div class="eyebrow">Publicação</div><div class="row" style="gap:8px;margin-top:8px;flex-wrap:wrap"><button class="btn ghost sm" id="aprovar">'+ic("check")+' Aprovar</button><button class="btn ghost sm" id="agendar">'+ic("calendar")+' Agendar p/ o dia e hora acima</button><button class="btn primary sm" id="postar">'+ic("zap")+' Publicar agora</button></div>'+
      '<p class="hint" style="margin-top:8px"><b>Aprovar</b>: libera a peça. <b>Agendar</b>: entra na fila para o dia e hora escolhidos. <b>Publicar agora</b>: prepara pra sair neste momento (hoje no modo assistido, baixando a arte e copiando a legenda; automático no Instagram/TikTok quando a conexão for liberada).</p></div>';
      var cv=await composeAd(it);
      var durl=cv.toDataURL("image/png");
      $("#artwrap").innerHTML='<img src="'+durl+'" style="max-width:320px;width:100%;border-radius:10px">';
      $("#baixar").href=durl;
      uploadArt(cv, it);
      $("#genai").onclick=async function(){
        $("#genai").disabled=true; $("#aistat").textContent="Gerando imagem… (pode levar ~30s)"; $("#pmsg").innerHTML="";
        try{
          var r=await SB.functions.invoke('ac-image',{body:{segmento:ST.client.segmento, cidade:ST.client.cidade, produto:(it.spec&&(it.spec.produto||it.spec.headline))||it.quadro, relato:(it.spec&&it.spec.relato)||'', quadro:it.quadro, quality:'medium'}});
          if(r.error) throw new Error(r.error.message||'falha');
          var d=r.data||{}; if(d.error) throw new Error(d.error);
          var blob=await (await fetch('data:image/png;base64,'+d.b64)).blob();
          var path=ST.client.id+'/scene-'+it.id+'.png';
          var up=await SB.storage.from(C.supabase.bucket).upload(path, blob, {upsert:true, contentType:'image/png'});
          var url=up.error?('data:image/png;base64,'+d.b64):SB.storage.from(C.supabase.bucket).getPublicUrl(path).data.publicUrl;
          it.spec=Object.assign({}, it.spec||{}, {photo_url:url}); it.image_source='ia'; it.needs_photo=false; it._photo=null;
          await SB.from('ac_content').update({spec:it.spec, image_source:'ia', needs_photo:false, status:(it.status==='foto'?'aguardando':it.status)}).eq('id',it.id);
          var cv2=await composeAd(it); var durl2=cv2.toDataURL('image/png');
          $("#artwrap").innerHTML='<img src="'+durl2+'" style="max-width:320px;width:100%;border-radius:10px">';
          $("#baixar").href=durl2; uploadArt(cv2, it);
          $("#aistat").textContent="";
          $("#pmsg").innerHTML='<div class="ok-msg">Imagem gerada por IA aplicada.'+(/oferta|produto/i.test(it.quadro||"")?' <b>Ilustrativa</b> — para o produto exato, envie a foto real na aba Fotos.':'')+'</div>';
        }catch(e){
          $("#aistat").textContent="";
          var m=String(e.message||e); if(/credit|billing|quota/i.test(m)) m="Sua conta OpenAI está sem créditos — adicione créditos em platform.openai.com pra gerar imagens.";
          $("#pmsg").innerHTML='<div class="err-msg">'+esc(m)+'</div>';
        }
        $("#genai").disabled=false;
      };
      $("#salvar").onclick=async function(){ await save(false); $("#pmsg").innerHTML='<div class="ok-msg">Salvo.</div>'; };
      $("#aprovar").onclick=async function(){ $("#aprovar").disabled=true; await save(true); close(); vDemandas($("#vbody")); };
      $("#agendar").onclick=async function(){
        var dt=fromLocalInput($("#dp").value);
        if(!dt){ $("#pmsg").innerHTML='<div class="err-msg">Escolha o dia e o horário no campo acima para agendar.</div>'; return; }
        $("#agendar").disabled=true;
        await SB.from('ac_content').update({legenda:$("#leg").value, publicar_em:dt, status:'agendado', approved_at:new Date().toISOString(), arte_url:it.arte_url||null}).eq('id',it.id);
        $("#pmsg").innerHTML='<div class="ok-msg">Agendado para '+esc(dataHora(dt))+'. Está na coluna Agendado/Publicado.</div>';
        setTimeout(function(){ close(); vDemandas($("#vbody")); }, 1400);
      };
      $("#postar").onclick=async function(){
        $("#postar").disabled=true; var now=new Date().toISOString();
        await SB.from('ac_content').update({legenda:$("#leg").value, publicar_em:now, status:'publicado', approved_at:now, arte_url:it.arte_url||null}).eq('id',it.id);
        try{ await navigator.clipboard.writeText($("#leg").value||''); }catch(_){ }
        try{ var a=$("#baixar"); if(a) a.click(); }catch(_){ }
        $("#pmsg").innerHTML='<div class="ok-msg">Pronto pra sair agora. Baixei a arte e copiei a legenda — é só colar no Instagram/TikTok. A publicação 100% automática entra assim que conectarmos o Meta/TikTok.</div>';
        setTimeout(function(){ close(); vDemandas($("#vbody")); }, 2600);
      };
      $("#ajuste").onclick=async function(){
        var fb=prompt("O que você quer ajustar nesta peça? O agente refaz na hora.\n\nEx: deixa a chamada mais forte · troca a foto por algo mais claro · escreve a legenda mais curta · tira o preço");
        if(fb===null)return; fb=(fb||"").trim(); if(!fb)return;
        // guarda legenda/data que o cliente possa ter mexido antes de ajustar
        try{ await SB.from('ac_content').update({legenda:$("#leg").value, publicar_em:fromLocalInput($("#dp").value)}).eq('id',it.id); it.legenda=$("#leg").value; }catch(_){ }
        var btn=$("#ajuste"); btn.disabled=true; btn.textContent="Ajustando…"; $("#pmsg").innerHTML='<div class="muted" style="font-size:13px">O agente está refazendo a peça com o seu pedido… se mexer na imagem pode levar ~30s.</div>';
        try{
          var r=await SB.functions.invoke('ac-adjust',{body:{id:it.id, feedback:fb}});
          var d=r.data||{};
          if(d.reabastecer){ $("#pmsg").innerHTML=reabastecerCard(d); btn.disabled=false; btn.textContent="Pedir ajuste"; return; }
          if(r.error||d.error) throw new Error((r.error&&r.error.message)||d.error);
          it.spec=d.spec||it.spec; if(typeof d.legenda==='string') it.legenda=d.legenda; if(d.spec&&d.spec.image_source) it.image_source=d.spec.image_source; it.status='aguardando'; it._photo=null;
          await loadClient(); syncCreditMini();
          await postEditor();
          var pm=$("#pmsg"); if(pm) pm.innerHTML='<div class="ok-msg">Ajuste aplicado'+(d.regenerou_imagem?' com nova imagem':'')+' ('+(d.custo||0)+' créditos). Confira acima e, se gostou, é só Aprovar.</div>';
        }catch(e){ var pm2=$("#pmsg"); if(pm2) pm2.innerHTML='<div class="err-msg">Não consegui ajustar: '+esc(e.message||e)+'</div>'; var b=$("#ajuste"); if(b){ b.disabled=false; b.textContent="Pedir ajuste"; } }
      };
      async function save(aprovar){
        var upd={legenda:$("#leg").value, publicar_em:fromLocalInput($("#dp").value), arte_url:it.arte_url||null};
        if(aprovar){ upd.status='aprovado'; upd.approved_at=new Date().toISOString(); }
        await SB.from('ac_content').update(upd).eq('id',it.id);
      }
    }
  }
  function toLocalInput(iso){ if(!iso)return ""; var d=new Date(iso); var p=function(n){return (n<10?"0":"")+n;}; return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes()); }
  function fromLocalInput(v){ if(!v)return null; return new Date(v).toISOString(); }

  async function uploadArt(cv, it){
    try{
      var blob=await new Promise(function(res){cv.toBlob(res,"image/png",0.92);});
      var path=ST.client.id+"/"+it.id+".png";
      var up=await SB.storage.from(C.supabase.bucket).upload(path, blob, {upsert:true, contentType:"image/png"});
      if(up.error) return null;
      var url=SB.storage.from(C.supabase.bucket).getPublicUrl(path).data.publicUrl;
      it.arte_url=url;
      await SB.from('ac_content').update({arte_url:url}).eq('id',it.id);
      return url;
    }catch(e){ return null; }
  }

  /* ---------- COMPOSITOR DE ANÚNCIO (canvas) ---------- */
  async function composeAd(it){
    var spec=it.spec||{}; var fmt=it.formato||'feed';
    var W=1080, H=(fmt==='stories'?1920:1350);
    var cv=document.createElement("canvas"); cv.width=W; cv.height=H; var x=cv.getContext("2d");
    var accent=spec.accent || ST.client.brand_color || '#17c6ff';
    var photoUrl = it._photo || spec.photo_url || null;
    var ph = photoUrl? await loadImg(photoUrl) : null;
    if(ph){
      // foto cover-crop (tratamento: enquadra no formato) + leve realce
      var r=Math.max(W/ph.width, H/ph.height), dw=ph.width*r, dh=ph.height*r;
      x.drawImage(ph, (W-dw)/2, (H-dh)/2, dw, dh);
      // realce sutil
      x.fillStyle="rgba(1,47,99,.10)"; x.fillRect(0,0,W,H);
      // scrim inferior pra legibilidade
      var sc=x.createLinearGradient(0,H*0.40,0,H); sc.addColorStop(0,"rgba(1,20,40,0)"); sc.addColorStop(.6,"rgba(1,20,40,.72)"); sc.addColorStop(1,"rgba(1,20,40,.94)");
      x.fillStyle=sc; x.fillRect(0,0,W,H);
      var sct=x.createLinearGradient(0,0,0,H*0.28); sct.addColorStop(0,"rgba(1,20,40,.55)"); sct.addColorStop(1,"rgba(1,20,40,0)");
      x.fillStyle=sct; x.fillRect(0,0,W,H);
    } else {
      var g=x.createLinearGradient(0,0,W,H); g.addColorStop(0,"#0a4f94"); g.addColorStop(.45,"#012F63"); g.addColorStop(1,"#011d3f");
      x.fillStyle=g; x.fillRect(0,0,W,H);
      var rg=x.createRadialGradient(W*0.82,120,40,W*0.82,120,560); rg.addColorStop(0,"rgba(0,187,254,.28)"); rg.addColorStop(1,"rgba(0,187,254,0)");
      x.fillStyle=rg; x.fillRect(0,0,W,H);
    }
    var pad=84;
    // logo topo-esq
    var logoImg = ST.client.logo_url ? await loadImg(ST.client.logo_url) : null;
    var lk=(ST.client.memoria&&ST.client.memoria.logo_kind)||'gerada';
    if(logoImg){
      var lh=72, lw=logoImg.width*(lh/logoImg.height); if(lw>W*0.6){lw=W*0.6; lh=logoImg.height*(lw/logoImg.width);}
      if(lk==='upload'){ x.fillStyle="rgba(255,255,255,.94)"; roundRect(x,pad-14,70,lw+28,lh+24,16); x.fill(); x.drawImage(logoImg,pad,82,lw,lh); }
      else { x.drawImage(logoImg,pad,80,lw,lh); }
    } else {
      x.fillStyle="#cfe8fb"; x.font="700 30px Outfit, sans-serif"; x.textBaseline="top"; x.fillText(String(ST.client.nome_empresa||"").toUpperCase(), pad, 80);
    }
    x.textBaseline="top";
    // bloco de texto: foto -> embaixo; marca -> ~meio
    var topY = ph ? (H - (fmt==='stories'?760:620)) : 250;
    // chip do quadro
    var chip=(spec.quadro||"CONTEÚDO").toString().toUpperCase();
    x.font="700 22px Outfit, sans-serif"; var cw=x.measureText(chip).width+44;
    x.fillStyle=accent; roundRect(x,pad,topY,cw,52,26); x.fill();
    x.fillStyle=contrast(accent); x.fillText(chip, pad+22, topY+14);
    // headline
    x.fillStyle="#ffffff"; x.font="800 82px Outfit, sans-serif";
    var hy=wrap(x, st(spec.headline||ST.client.nome_empresa||""), pad, topY+74, W-pad*2, 86);
    // sub
    x.fillStyle="#d6e6f5"; x.font="400 34px Inter, sans-serif";
    var sy=wrap(x, st(spec.sub||""), pad, hy+14, W-pad*2-40, 46);
    // chip de preço (preço real do briefing; nunca inventa)
    if(spec.preco || it.image_source==='cliente' || it.image_source==='ia' || it.needs_photo){
      var pv = spec.preco ? spec.preco : "Valor a confirmar";
      x.font="700 28px Outfit, sans-serif"; var pw=x.measureText(pv).width+40;
      x.fillStyle="rgba(255,255,255,.14)"; roundRect(x,pad,sy+8,pw,56,14); x.fill();
      x.strokeStyle="rgba(255,255,255,.4)"; x.lineWidth=1.5; roundRect(x,pad,sy+8,pw,56,14); x.stroke();
      x.fillStyle="#ffffff"; x.fillText(pv, pad+20, sy+22);
    }
    // cta
    var cy=H-210; x.fillStyle=accent; roundRect(x,pad,cy,W-pad*2,116,22); x.fill();
    x.fillStyle=contrast(accent); x.font="800 36px Outfit, sans-serif"; x.fillText(spec.cta||"Chama no WhatsApp", pad+34, cy+40);
    // rodapé
    x.fillStyle=ph?"rgba(255,255,255,.75)":"#8fb3d6"; x.font="400 24px Inter, sans-serif"; x.fillText("feito pela sua agência de IA · aura3academy", pad, H-66);
    return cv;
  }
  function contrast(hex){ try{ var c=hex.replace('#',''); if(c.length===3)c=c.split('').map(function(h){return h+h;}).join(''); var r=parseInt(c.slice(0,2),16),g=parseInt(c.slice(2,4),16),b=parseInt(c.slice(4,6),16); return (0.299*r+0.587*g+0.114*b)>150?"#042033":"#ffffff"; }catch(e){ return "#042033"; } }
  function roundRect(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
  function wrap(x,text,ax,ay,maxw,lh){var words=String(text).split(/\s+/),line="",y=ay;for(var i=0;i<words.length;i++){var t=line+words[i]+" ";if(x.measureText(t).width>maxw&&line){x.fillText(line.trim(),ax,y);line=words[i]+" ";y+=lh;}else line=t;}x.fillText(line.trim(),ax,y);return y+lh;}

  /* ---------- MÍDIA: banco de imagens + lista de fotos + catálogo ---------- */
  async function addMedia(fileOrBlob, tipo, rotulo, isReal){
    try{
      var isPng=((fileOrBlob.type||"").indexOf("png")>=0);
      var path=ST.client.id+"/media/"+uuid()+(isPng?".png":".jpg");
      var up=await SB.storage.from(C.supabase.bucket).upload(path, fileOrBlob, {upsert:true, contentType:fileOrBlob.type||"image/jpeg"});
      if(up.error) return null;
      var url=SB.storage.from(C.supabase.bucket).getPublicUrl(path).data.publicUrl;
      var ins=await SB.from('ac_media').insert({client_id:ST.client.id, url:url, path:path, tipo:tipo||'produto', rotulo:rotulo||null, is_real_product:isReal!==false}).select().maybeSingle();
      return ins.data;
    }catch(e){ return null; }
  }
  async function vMidia(el){
    el.innerHTML='<div class="card" style="margin-bottom:16px"><div class="eyebrow">'+ic("palette")+' Fotos & catálogo</div><h3 class="h-md" style="margin:6px 0 6px">O combustível dos seus anúncios</h3><p class="muted" style="font-size:14px;max-width:66ch">Aqui ficam as <b>fotos reais</b> e os <b>produtos</b> que a agência usa pra criar seus posts. Post de produto sempre usa a sua foto, nunca uma inventada. Três coisas pra fazer: <b>enviar fotos</b>, atender a <b>lista de fotos da semana</b> e manter o seu <b>catálogo</b>.</p></div>'+
      '<div id="shots"></div><div id="bank" style="margin-top:18px"></div><div id="cat" style="margin-top:18px"></div>';
    renderShots(); renderBank(); renderCatalogo();
  }
  async function renderShots(){
    var q=await SB.from('ac_shot_requests').select('*').eq('client_id',ST.client.id).eq('status','pendente').order('created_at',{ascending:false});
    var items=q.data||[];
    var box=$("#shots");
    box.innerHTML='<div class="card"><div class="eyebrow">'+ic("camera")+' Lista de fotos da semana</div><h3 class="h-md" style="margin:6px 0 6px">O que fotografar</h3><p class="muted" style="font-size:14px;margin-bottom:12px">Fotos simples do celular bastam. Cada envio entra no seu banco e vira anúncio.</p>'+
      (items.length? '<div class="grid g2">'+items.map(function(s){return '<div class="card pad-sm" style="border:1px solid var(--line)"><div style="font-weight:700;font-size:14px">'+esc(s.titulo)+'</div><div class="muted" style="font-size:13px;margin:4px 0 10px">'+esc(s.descricao||"")+'</div><input type="file" accept="image/*" class="inp shotf" data-id="'+s.id+'" data-cont="'+(s.para_conteudo||"")+'"></div>';}).join("")+'</div>' : '<p class="muted" style="font-size:14px">Nenhuma foto pendente agora. Quando você gerar conteúdo no <a href="#comando" style="color:var(--accent-ink);font-weight:700">Comando</a>, a agência lista aqui o que fotografar.</p>')+
    '</div>';
    box.querySelectorAll(".shotf").forEach(function(inp){ inp.onchange=async function(e){ var f=e.target.files[0]; if(!f)return; inp.disabled=true; var media=await addMedia(f, 'produto', null, true); if(media){ await SB.from('ac_shot_requests').update({status:'enviada', media_id:media.id}).eq('id',inp.dataset.id); var cont=inp.dataset.cont; if(cont){ var spec0=(await SB.from('ac_content').select('spec').eq('id',cont).maybeSingle()).data; var ns=Object.assign({}, (spec0&&spec0.spec)||{}, {photo_url:media.url}); await SB.from('ac_content').update({spec:ns, base_media_id:media.id, needs_photo:false, image_source:'cliente', status:'aguardando'}).eq('id',cont); } renderShots(); renderBank(); } else { inp.disabled=false; alert("Falha no upload."); } }; });
  }
  async function renderBank(){
    var q=await SB.from('ac_media').select('*').eq('client_id',ST.client.id).order('created_at',{ascending:false});
    var items=q.data||[];
    var box=$("#bank");
    box.innerHTML='<div class="card"><div class="eyebrow">'+ic("palette")+' Banco de imagens</div><h3 class="h-md" style="margin:6px 0 4px">Suas fotos</h3><p class="muted" style="font-size:13.5px;margin-bottom:12px">Envie fotos reais de produtos, bastidores, ambiente e equipe. Elas viram anúncio com a sua marca.</p>'+
      '<div class="card pad-sm" style="background:var(--bg);border:1px dashed var(--line)"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><input type="file" id="upf" accept="image/*" class="inp" style="max-width:230px"><select class="inp" id="uptipo" style="max-width:150px"><option value="produto">Produto</option><option value="bastidores">Bastidores</option><option value="ambiente">Ambiente</option><option value="equipe">Equipe</option></select><input class="inp" id="uprot" placeholder="Rótulo (ex.: Bolo de pote)" style="max-width:200px"><button class="btn primary sm" id="upgo">Enviar foto</button></div><div class="hint" id="upmsg" style="margin-top:6px"></div></div>'+
      (items.length? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(120px,1fr));gap:10px;margin-top:14px">'+items.map(function(m){return '<div style="position:relative"><img src="'+esc(m.url)+'" style="width:100%;height:120px;object-fit:cover;border-radius:10px;border:1px solid var(--line)"><span class="demo-tag" style="position:absolute;top:6px;left:6px;background:rgba(1,20,40,.7);color:#fff">'+esc(m.tipo)+'</span><button class="x" data-del="'+m.id+'" data-path="'+esc(m.path||"")+'" style="position:absolute;top:4px;right:4px;background:rgba(1,20,40,.7);color:#fff;border-radius:50%;width:24px;height:24px;line-height:1">×</button></div>';}).join("")+'</div>' : '<p class="muted" style="font-size:14px;margin-top:12px">Banco vazio ainda. Envie a primeira foto acima.</p>')+
    '</div>';
    $("#upgo").onclick=async function(){ var f=$("#upf").files[0]; if(!f){ $("#upmsg").textContent="Escolha uma foto primeiro."; return; } $("#upgo").disabled=true; $("#upmsg").textContent="Enviando..."; var m=await addMedia(f, $("#uptipo").value, $("#uprot").value, true); $("#upgo").disabled=false; if(m){ renderBank(); } else { $("#upmsg").textContent="Falha no upload. Tente outra foto."; } };
    box.querySelectorAll("[data-del]").forEach(function(b){ b.onclick=async function(){ if(!confirm("Remover esta foto do banco?"))return; await SB.from('ac_media').delete().eq('id',b.dataset.del); if(b.dataset.path){ try{ await SB.storage.from(C.supabase.bucket).remove([b.dataset.path]); }catch(e){} } renderBank(); }; });
  }
  async function renderCatalogo(){
    var cat=Array.isArray(ST.client.catalogo)?ST.client.catalogo:[];
    var box=$("#cat");
    box.innerHTML='<div class="card"><div class="eyebrow">'+ic("tag")+' Catálogo</div><h3 class="h-md" style="margin:6px 0 6px">Seus produtos</h3><p class="muted" style="font-size:14px;margin-bottom:12px">O catálogo alimenta as ofertas. Preço é opcional — sem preço, a arte mostra “a confirmar”.</p>'+
      (cat.length? '<table class="tbl"><tbody>'+cat.map(function(p,i){return '<tr><td style="font-weight:600">'+esc(p.nome||"")+'</td><td>'+esc(p.preco||"a confirmar")+'</td><td style="text-align:right"><button class="link" data-rm="'+i+'" style="color:var(--crit)">remover</button></td></tr>';}).join("")+'</tbody></table>' : '<p class="muted" style="font-size:14px">Catálogo vazio.</p>')+
      '<div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><input class="inp" id="cnome" placeholder="Nome do produto" style="max-width:220px"><input class="inp" id="cpreco" placeholder="Preço (opcional)" style="max-width:160px"><button class="btn primary sm" id="cadd">Adicionar</button></div></div>';
    $("#cadd").onclick=async function(){ var nome=($("#cnome").value||"").trim(); if(!nome)return; var preco=($("#cpreco").value||"").trim(); cat.push({nome:nome,preco:preco||""}); await SB.from('ac_clients').update({catalogo:cat}).eq('id',ST.client.id); ST.client.catalogo=cat; renderCatalogo(); };
    box.querySelectorAll("[data-rm]").forEach(function(b){ b.onclick=async function(){ cat.splice(+b.dataset.rm,1); await SB.from('ac_clients').update({catalogo:cat}).eq('id',ST.client.id); ST.client.catalogo=cat; renderCatalogo(); }; });
  }

  /* ---------- AGENDA ---------- */
  /* ---------- PLANO DO ANO ---------- */
  async function vPlano(el){
    el.innerHTML='<div class="card"><div class="eyebrow">'+ic("flag")+' Plano do ano</div><h3 class="h-md" style="margin:6px 0 6px">Roteiro de 12 meses, pré-aprovado</h3><p class="muted" style="font-size:14px;max-width:62ch">A agência monta o planejamento do ano inteiro a partir do seu briefing: tema e campanha de cada mês, já com as 4 semanas. Você aprova uma vez e o conteúdo da semana sai sempre dentro dessa estratégia.</p><div class="row" style="margin-top:14px"><button class="btn primary" id="genyear">Gerar plano do ano</button><span class="hint" id="ystat"></span></div></div><div id="ybox" style="margin-top:16px"></div>';
    function nomeMes(mo){ try{ var p=(mo.mes||"").split("-"); if(p.length===2){ var s=new Date(+p[0],+p[1]-1,1).toLocaleDateString("pt-BR",{month:"long",year:"numeric"}); return s.charAt(0).toUpperCase()+s.slice(1); } }catch(e){} return "Mês "+(mo.ordem||""); }
    async function loadYear(){
      var q=await SB.from('ac_plan_month').select('*').eq('client_id',ST.client.id).not('ordem','is',null).order('ordem',{ascending:true});
      var ms=q.data||[];
      if(!ms.length){ $("#ybox").innerHTML=''; return; }
      var aprovado=ms.every(function(x){return x.aprovado;});
      $("#ybox").innerHTML='<div class="card"><div class="row" style="justify-content:space-between;align-items:center"><b style="font-family:var(--fdisp)">Seu ano, mês a mês</b>'+(aprovado?'<span class="chip cyan">'+ic("check")+' Aprovado</span>':'<button class="btn primary sm" id="apv">Aprovar plano do ano</button>')+'</div><div class="grid g4" style="margin-top:14px">'+ms.map(function(mo){return '<div class="card pad-sm" style="border:1px solid var(--line)"><div class="eyebrow">'+esc(nomeMes(mo))+'</div><div style="font-weight:700;font-size:13.5px;margin-top:4px">'+esc(mo.tema||"")+'</div><div class="muted" style="font-size:12px;margin-top:3px">'+esc(mo.campanha||"")+'</div></div>';}).join("")+'</div></div>';
      var apv=$("#apv"); if(apv) apv.onclick=async function(){ apv.disabled=true; apv.textContent="Aprovando..."; await SB.from('ac_plan_month').update({aprovado:true}).eq('client_id',ST.client.id); loadYear(); };
    }
    loadYear();
    $("#genyear").onclick=function(){ briefModal(async function(brief){ $("#genyear").disabled=true; $("#ystat").textContent="Montando os 12 meses... (pode levar ~20s)"; try{ var r=await SB.functions.invoke('ac-plan-year',{body:{brief:brief}}); if(r.error) throw new Error(r.error.message||'falha'); var d=r.data||{}; if(d.error) throw new Error(d.error); $("#ystat").textContent=""; loadYear(); }catch(e){ $("#ystat").textContent=""; var m=String(e.message||e); if(/credit|billing|quota/i.test(m)) m="Sua conta OpenAI está sem créditos."; alert("Erro ao gerar o plano do ano: "+m); } $("#genyear").disabled=false; }, {eyebrow:'Briefing do ano', title:'Conta pra agência o foco do seu ano', intro:'Leva 30 segundos. A agência usa isso para montar o planejamento dos 12 meses. Tudo opcional.', prodLabel:'Quais produtos ou serviços são o carro-chefe do negócio?', cta:'Gerar plano do ano'}); };
  }

  /* ---------- AGENDA (calendário) ---------- */
  var agMes=new Date();
  var AG_TIPOS=[["tarefa","Tarefa"],["evento","Evento"],["reuniao","Reunião"],["lembrete","Lembrete"]];
  function agCor(t){ return t==="evento"?"#7c3aed":(t==="reuniao"?"var(--ok)":(t==="lembrete"?"#b8791f":"var(--accent-ink)")); }
  function agTipoNome(t){ var f=AG_TIPOS.find(function(x){return x[0]===t;}); return f?f[1]:"Item"; }
  async function vAgenda(el){
    el.innerHTML='<div class="card"><div class="muted" style="font-size:13px">Carregando…</div></div>';
    var qp=await SB.from('ac_content').select('*').eq('client_id',ST.client.id).not('publicar_em','is',null);
    var qa=await SB.from('ac_agenda').select('*').eq('client_id',ST.client.id);
    renderCal(el, qp.data||[], qa.data||[]);
  }
  function renderCal(el, posts, agenda){
    var y=agMes.getFullYear(), m=agMes.getMonth();
    var startDow=new Date(y,m,1).getDay(), ndays=new Date(y,m+1,0).getDate();
    var byDay={}; function put(day,h){ (byDay[day]=byDay[day]||[]).push(h); }
    posts.forEach(function(it){ var d=new Date(it.publicar_em); if(d.getFullYear()===y&&d.getMonth()===m){ var col=it.status==='aprovado'?'var(--ok)':(it.needs_photo?'#b8791f':'var(--accent-ink)'); put(d.getDate(), '<button class="cal-ev" data-id="'+it.id+'" style="display:block;width:100%;text-align:left;font-size:10.5px;line-height:1.2;padding:2px 4px;margin-top:3px;border-radius:4px;background:rgba(0,0,0,.04);border:none;border-left:3px solid '+col+';cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(it.titulo||it.quadro)+'</button>'); } });
    agenda.forEach(function(it){ var d=new Date(it.quando); if(d.getFullYear()===y&&d.getMonth()===m){ var col=agCor(it.tipo); put(d.getDate(), '<button class="cal-ag" data-ag="'+it.id+'" style="display:block;width:100%;text-align:left;font-size:10.5px;line-height:1.2;padding:2px 4px;margin-top:3px;border-radius:4px;background:rgba(0,0,0,.03);border:none;border-left:3px solid '+col+';cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis'+(it.feito?';opacity:.5;text-decoration:line-through':'')+'">'+esc(it.titulo)+'</button>'); } });
    var titulo=new Date(y,m,1).toLocaleDateString("pt-BR",{month:"long",year:"numeric"}); titulo=titulo.charAt(0).toUpperCase()+titulo.slice(1);
    var wd=["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
    var cellSt='min-height:88px;border:1px solid var(--line);border-radius:8px;padding:4px;background:var(--surface);overflow:hidden';
    var cells='';
    for(var i=0;i<startDow;i++) cells+='<div></div>';
    for(var day=1;day<=ndays;day++){
      var hoje=(new Date().toDateString()===new Date(y,m,day).toDateString());
      cells+='<div style="'+cellSt+(hoje?';outline:2px solid var(--cyan)':'')+'"><div style="font-size:12px;font-weight:700;color:var(--muted)">'+day+'</div>'+(byDay[day]||[]).join("")+'</div>';
    }
    el.innerHTML='<div class="card"><div class="row" style="justify-content:space-between;align-items:center;margin-bottom:12px"><div class="row" style="gap:8px;align-items:center"><button class="btn ghost sm" id="cal-prev">‹</button><b style="font-family:var(--fdisp);font-size:18px;min-width:170px;text-align:center">'+titulo+'</b><button class="btn ghost sm" id="cal-next">›</button></div><button class="btn primary sm" id="ag-add">+ Adicionar</button></div><div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px">'+wd.map(function(w){return '<div style="text-align:center;font-size:11px;font-weight:700;color:var(--muted);padding-bottom:4px">'+w+'</div>';}).join("")+cells+'</div><p class="hint" style="margin-top:10px">Posts gerados entram automático. Use <b>+ Adicionar</b> para pôr tarefas, reuniões, eventos e lembretes. Clique em qualquer item para abrir.</p></div>';
    $("#cal-prev").onclick=function(){ agMes=new Date(y,m-1,1); renderCal(el,posts,agenda); };
    $("#cal-next").onclick=function(){ agMes=new Date(y,m+1,1); renderCal(el,posts,agenda); };
    $("#ag-add").onclick=function(){ agModal(function(){ vAgenda(el); }); };
    el.querySelectorAll(".cal-ev").forEach(function(b){ b.onclick=function(){ openPost(posts.find(function(x){return x.id===b.dataset.id;})); }; });
    el.querySelectorAll(".cal-ag").forEach(function(b){ b.onclick=function(){ agItemModal(agenda.find(function(x){return x.id===b.dataset.ag;}), function(){ vAgenda(el); }); }; });
  }
  function agModal(cb){
    var host=modalHost();
    host.innerHTML='<div class="ovl"><div class="modal"><div class="mh"><div><div class="eyebrow">Agenda</div><h3 class="h-md">Adicionar à agenda</h3></div><button class="x" data-close>×</button></div><div class="mb">'+
      '<label class="field"><span>O que é</span><input class="inp" id="ag-tit" placeholder="Ex.: Reunião com cliente, gravar vídeo, pagar fornecedor"></label>'+
      '<label class="field"><span>Tipo</span><select class="inp" id="ag-tipo">'+AG_TIPOS.map(function(t){return '<option value="'+t[0]+'">'+t[1]+'</option>';}).join("")+'</select></label>'+
      '<label class="field"><span>Quando</span><input class="inp" id="ag-when" type="datetime-local"></label>'+
      '<label class="field"><span>Nota (opcional)</span><textarea class="inp" id="ag-nota" placeholder="Detalhes, link, responsável"></textarea></label>'+
      '<div id="ag-msg"></div>'+
      '<div class="row" style="justify-content:flex-end;margin-top:8px;gap:8px"><button class="btn ghost" data-close>Cancelar</button><button class="btn primary" id="ag-save">Adicionar</button></div>'+
      '</div></div></div>';
    var close=function(){host.innerHTML="";};
    host.querySelector('.ovl').onclick=function(e){if(e.target===this)close();};
    host.querySelectorAll('[data-close]').forEach(function(b){b.onclick=close;});
    $("#ag-when").value=toLocalInput(new Date(new Date().setHours(9,0,0,0)));
    $("#ag-save").onclick=async function(){
      var titulo=$("#ag-tit").value.trim(); if(!titulo){ $("#ag-msg").innerHTML='<div class="err-msg">Dê um nome ao item.</div>'; return; }
      var when=fromLocalInput($("#ag-when").value); if(!when){ $("#ag-msg").innerHTML='<div class="err-msg">Escolha a data e a hora.</div>'; return; }
      $("#ag-save").disabled=true;
      var r=await SB.from('ac_agenda').insert({client_id:ST.client.id, titulo:titulo, tipo:$("#ag-tipo").value, quando:when, nota:$("#ag-nota").value||null}).select();
      if(r.error){ $("#ag-save").disabled=false; $("#ag-msg").innerHTML='<div class="err-msg">Erro: '+esc(r.error.message)+'</div>'; return; }
      close(); if(cb)cb();
    };
  }
  function agItemModal(it, cb){
    if(!it) return; var host=modalHost();
    host.innerHTML='<div class="ovl"><div class="modal"><div class="mh"><div><div class="eyebrow" style="color:'+agCor(it.tipo)+'">'+esc(agTipoNome(it.tipo))+'</div><h3 class="h-md">'+esc(it.titulo)+'</h3></div><button class="x" data-close>×</button></div><div class="mb">'+
      '<p class="muted" style="font-size:13.5px">'+esc(dataHora(it.quando))+(it.feito?' · concluído':'')+'</p>'+
      (it.nota?'<p style="font-size:14px;margin-top:10px;white-space:pre-wrap">'+esc(it.nota)+'</p>':'')+
      '<div class="row" style="justify-content:space-between;margin-top:18px"><button class="btn ghost sm" id="ag-del" style="color:var(--crit)">Excluir</button><button class="btn primary sm" id="ag-done">'+(it.feito?'Reabrir':'Marcar como feito')+'</button></div>'+
      '</div></div></div>';
    var close=function(){host.innerHTML="";};
    host.querySelector('.ovl').onclick=function(e){if(e.target===this)close();};
    host.querySelectorAll('[data-close]').forEach(function(b){b.onclick=close;});
    $("#ag-done").onclick=async function(){ $("#ag-done").disabled=true; await SB.from('ac_agenda').update({feito:!it.feito}).eq('id',it.id); close(); if(cb)cb(); };
    $("#ag-del").onclick=async function(){ $("#ag-del").disabled=true; await SB.from('ac_agenda').delete().eq('id',it.id); close(); if(cb)cb(); };
  }

  /* ---------- CRÉDITOS ---------- */
  async function vCreditos(el){
    var cota=(ST.plano&&ST.plano.creditos_mes)||1500, usados=ST.client.creditos_usados||0, extra=ST.client.creditos_extra||0;
    var rest=Math.max(cota-usados,0), saldo=rest+extra, pct=Math.min(100,Math.round(usados/cota*100));
    var log=await SB.from('ac_credit_log').select('*').eq('client_id',ST.client.id).order('created_at',{ascending:false}).limit(10);
    var packs=[['p100',100,'9,90'],['p300',300,'26,90'],['p600',600,'49,90'],['p1500',1500,'109,90',true],['p5000',5000,'299,00']];
    function perc(cr,preco){ var v=parseFloat(preco.replace('.','').replace(',','.')); return 'R$ '+(v/cr).toFixed(2).replace('.',',')+' por crédito'; }
    el.innerHTML='<div class="grid g3" style="margin-bottom:18px">'+tile(saldo,"Créditos disponíveis","plano + avulso")+tile(rest,"Do plano","restam este ciclo")+tile(extra,"Avulsos","comprados")+'</div>'+
      '<div class="card"><div class="row" style="justify-content:space-between;align-items:baseline"><b style="font-family:var(--fdisp)">Reabastecer créditos</b><span class="hint">quanto maior o pacote, menor o preço por crédito</span></div>'+
      '<div class="grid g3" style="margin-top:14px">'+packs.map(function(pk){ return '<div class="card pad-sm" style="border:1px solid '+(pk[3]?"var(--accent-ink)":"var(--line)")+';position:relative">'+(pk[3]?'<span class="chip cyan" style="position:absolute;top:-10px;right:10px">melhor valor</span>':'')+'<div style="font-family:var(--fdisp);font-weight:800;font-size:28px;color:var(--accent-ink)">'+pk[1]+' <span style="font-size:14px;color:var(--muted);font-weight:600">créditos</span></div><div style="font-weight:700;font-size:20px;margin-top:4px">R$ '+pk[2]+'</div><div class="hint">'+perc(pk[1],pk[2])+'</div><button class="btn primary sm buy" data-pack="'+pk[0]+'" data-cr="'+pk[1]+'" style="margin-top:12px;width:100%">Comprar</button></div>'; }).join("")+'</div>'+
      '<div class="row" style="margin-top:12px"><span class="hint" id="cr-stat"></span></div>'+
      '<p class="hint" style="margin-top:4px">O pagamento pelo Mercado Pago entra por fase. Por enquanto a compra credita na hora pra você testar.</p></div>'+
      '<div class="card" style="margin-top:16px"><b style="font-family:var(--fdisp)">Últimos lançamentos</b>'+((log.data||[]).length?('<table class="tbl"><tbody>'+(log.data||[]).map(function(l){return '<tr><td>'+esc(l.motivo||"")+'</td><td class="tnum" style="text-align:right;color:'+(l.delta<0?"var(--crit)":"var(--ok)")+'">'+(l.delta>0?"+":"")+l.delta+' cr</td><td style="text-align:right;color:var(--muted);font-size:12px">'+new Date(l.created_at).toLocaleDateString("pt-BR")+'</td></tr>';}).join("")+'</tbody></table>'):'<p class="muted" style="font-size:14px;margin-top:8px">Nada ainda.</p>')+'</div>';
    el.querySelectorAll('.buy').forEach(function(b){ b.onclick=async function(){ var cr=b.dataset.cr; b.disabled=true; var old=b.textContent; b.textContent="Processando..."; try{ var r=await SB.functions.invoke('ac-credits',{body:{action:'buy',pack:b.dataset.pack}}); var d=r.data||{}; if(r.error||d.error) throw new Error((r.error&&r.error.message)||d.error); await loadClient(); await vCreditos(el); syncCreditMini(); var s=$("#cr-stat"); if(s){ s.style.color="var(--ok)"; s.textContent="Pronto! "+cr+" créditos adicionados ao seu saldo."; } }catch(e){ b.disabled=false; b.textContent=old; var s=$("#cr-stat"); if(s){ s.style.color="var(--crit)"; s.textContent="Erro: "+(e.message||e); } } }; });
  }
  function tile(v,t,s){return '<div class="card center"><div style="font-family:var(--fdisp);font-weight:800;font-size:32px;color:var(--accent-ink)" class="tnum">'+v+'</div><div style="font-weight:600;font-size:14px;margin-top:2px">'+t+'</div><div class="hint">'+s+'</div></div>';}

  /* ---------- CONFIG ---------- */
  function vConfig(el){
    var m=ST.client.memoria||{};
    var nf=ST.client.notif||{email:true,whatsapp:false};
    var cEmail=ST.client.email||(ST.session&&ST.session.user&&ST.session.user.email)||"";
    var planoNome=(ST.plano&&ST.plano.nome)||ST.client.plano||"";
    var canWa=/pro|growth|premium|plus|avan/i.test(planoNome);
    var notifCard='<div class="card" style="margin-top:16px"><b style="font-family:var(--fdisp)">Notificações</b><p class="muted" style="font-size:13px;margin:6px 0 12px">A agência te avisa quando algo precisa de você: conteúdo da semana pronto, post esperando foto, plano do ano pra aprovar. Você escolhe por onde.</p>'+
      '<label class="row" style="gap:10px;align-items:center;padding:8px 0"><input type="checkbox" id="nt-email"'+(nf.email!==false?" checked":"")+'><span style="font-size:14px"><b>E-mail</b>'+(cEmail?' <span class="muted">('+esc(cEmail)+')</span>':'')+'</span></label>'+
      '<label class="row" style="gap:10px;align-items:center;padding:8px 0"><input type="checkbox" id="nt-wa"'+(nf.whatsapp&&canWa?" checked":"")+(canWa?"":" disabled")+'><span style="font-size:14px"><b>WhatsApp</b> '+(canWa?'':'<span class="muted">(disponível a partir do plano Pro)</span>')+'</span></label>'+
      (canWa?'<label class="field" style="max-width:300px"><span>Número do WhatsApp (com DDD)</span><input class="inp" id="nt-wanum" placeholder="Ex.: 81 90000-0000" value="'+esc(ST.client.whatsapp||"")+'"></label>':'')+
      '<div class="row" style="margin-top:10px;align-items:center;gap:12px"><button class="btn primary sm" id="nt-save">Salvar notificações</button><span class="hint" id="nt-stat"></span></div>'+
      '<p class="hint" style="margin-top:10px">O e-mail entra no ar assim que o remetente aura3 for verificado, e o WhatsApp quando o provedor for conectado. Até lá, suas preferências já ficam salvas.</p></div>';
    var logoBox = ST.client.logo_url? '<div style="background:linear-gradient(135deg,#0a4f94,#012F63);border-radius:12px;padding:20px;text-align:center;max-width:300px"><img src="'+esc(ST.client.logo_url)+'" style="max-height:70px;max-width:80%"></div>' : '<p class="muted" style="font-size:14px">Sem logo definida.</p>';
    el.innerHTML='<div class="card"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><b style="font-family:var(--fdisp)">Marca</b><p class="muted" style="font-size:13px;margin:6px 0 12px">Sua logo entra em todas as artes.</p></div><button class="btn ghost sm" id="re-brand">Trocar logo/marca</button></div>'+logoBox+
      '<div class="row" style="align-items:center;gap:10px;margin-top:12px"><span class="muted" style="font-size:13px">Cor da marca</span><span style="display:inline-block;width:26px;height:26px;border-radius:6px;border:1px solid var(--line);background:'+esc(ST.client.brand_color||"#00BBFE")+'"></span><span class="tnum" style="font-size:13px">'+esc(ST.client.brand_color||"#00BBFE")+'</span></div></div>'+
      '<div class="card" style="margin-top:16px"><b style="font-family:var(--fdisp)">Memória da empresa</b><p class="muted" style="font-size:13px;margin:6px 0 12px">A IA usa isto pra gerar o conteúdo.</p>'+
      '<div class="grid g2">'+Object.keys(m).filter(function(k){return m[k]&&k!=="logo_kind";}).map(function(k){return '<div class="card pad-sm"><div class="eyebrow">'+esc(k)+'</div><div style="font-size:13.5px;margin-top:4px;white-space:pre-wrap">'+esc(m[k])+'</div></div>';}).join("")+'</div>'+
      '<div class="row" style="margin-top:14px"><button class="btn ghost sm" id="re-ob">Refazer onboarding</button></div></div>'+
      notifCard+
      '<div class="card" style="margin-top:16px"><b style="font-family:var(--fdisp)">Conexões e imagens (próxima fase)</b><p class="muted" style="font-size:14px;margin-top:8px">Instagram/TikTok (postagem automática), WhatsApp (receber fotos), banco licenciado de imagens e IA de fundo entram quando ligarmos as integrações e as chaves. Até lá: foto do cliente + tratamento + fundo de marca, e os aprovados saem em modo assistido.</p></div>';
    $("#re-brand").onclick=function(){ ST.client.brand_pronto=false; renderBrand(); };
    $("#re-ob").onclick=function(){obStep=0;obData={};renderOnboarding();};
    var ntSave=$("#nt-save"); if(ntSave) ntSave.onclick=async function(){ var notif={email:$("#nt-email").checked, whatsapp: canWa && $("#nt-wa") && $("#nt-wa").checked}; var wa=canWa && $("#nt-wanum")? $("#nt-wanum").value.trim() : (ST.client.whatsapp||""); ntSave.disabled=true; $("#nt-stat").textContent="Salvando..."; try{ await SB.from('ac_clients').update({notif:notif, whatsapp:wa}).eq('id',ST.client.id); ST.client.notif=notif; ST.client.whatsapp=wa; $("#nt-stat").textContent="Salvo."; }catch(e){ $("#nt-stat").textContent="Erro ao salvar."; } ntSave.disabled=false; };
  }

})();
