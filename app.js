/* aura3academy — área do cliente (NÚCLEO REAL, ligado ao Supabase)
   Login/onboarding/geração/aprovação/créditos persistidos.
   Geração: Edge Function ac-generate (modo teste agora; IA quando a chave for plugada).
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
    render();
  }

  /* ---------- AUTH screen ---------- */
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
        if(!r.data.session){ // precisa confirmar e-mail → tenta login direto
          var li=await SB.auth.signInWithPassword({email:email,password:pw});
          if(li.error){ msg.innerHTML='<div class="ok-msg">Conta criada! Confirme pelo e-mail enviado e depois entre.</div>'; reset(); return; }
        }
        try{ await loadClient(); if(ST.client&&emp){ await SB.from('ac_clients').update({nome_empresa:emp}).eq('id',ST.client.id); } }catch(e){}
        // onAuthStateChange chama boot()
      } else {
        var l=await SB.auth.signInWithPassword({email:email,password:pw});
        if(l.error){ fail("E-mail ou senha incorretos."); return; }
      }
      function fail(m){ msg.innerHTML='<div class="err-msg">'+esc(m)+'</div>'; reset(); }
      function reset(){ $("#a-go").disabled=false; $("#a-go").textContent=(mode==="login"?"Entrar":"Criar conta e entrar"); }
    }
    paint();
  }

  /* ---------- ONBOARDING ---------- */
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
    '<div class="demo-banner"><span class="demo-tag"><svg viewBox="0 0 24 24"><path d="M5 14s1-.8 3.5-.8S12 15 14.5 15 18 14 18 14V4s-1 .8-3.5.8S11 3 8.5 3 5 4 5 4z"/><path d="M5 21V4"/></svg></span> &nbsp;Isto monta a <b>memória da sua empresa</b> — a IA usa pra gerar todo o conteúdo.</div>'+
    '<div class="wrap" style="max-width:720px;padding-top:30px;padding-bottom:60px">'+
      '<div class="row" style="justify-content:space-between;margin-bottom:18px">'+logo(false)+'<span class="chip">Passo '+(i+1)+' de '+STEPS.length+'</span></div>'+
      '<div style="height:6px;background:var(--line);border-radius:999px;overflow:hidden;margin-bottom:24px"><div style="height:100%;width:'+((i+1)/STEPS.length*100)+'%;background:var(--cyan)"></div></div>'+
      '<div class="card"><div class="eyebrow">Memória da empresa</div><h2 class="h-md" style="margin:8px 0 16px">'+st.t+'</h2>'+
        st.f.map(function(f){var v=esc(obData[f[0]]||"");return '<label class="field"><span>'+f[1]+'</span>'+(f[2]==="area"?'<textarea class="inp" data-f="'+f[0]+'">'+v+'</textarea>':'<input class="inp" data-f="'+f[0]+'" value="'+v+'">')+'</label>';}).join("")+
        '<div class="row" style="justify-content:space-between;margin-top:14px">'+(i>0?'<button class="btn ghost" id="ob-back">← Voltar</button>':'<span></span>')+'<button class="btn primary" id="ob-next">'+(i<STEPS.length-1?"Continuar →":"Concluir e gerar memória")+'</button></div>'+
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
      await loadClient(); render();
    };
  }

  /* ---------- SHELL ---------- */
  var NAV=[["comando","compass","Comando da agência"],["demandas","board","Conteúdos & aprovação"],["creditos","zap","Créditos"],["config","gear","Configurações"]];
  function render(){
    var cota=(ST.plano&&ST.plano.creditos_mes)||1500, usados=ST.client.creditos_usados||0, pct=Math.min(100,Math.round(usados/cota*100));
    var emp=ST.client.nome_empresa||"Sua empresa";
    app.innerHTML=
    '<div class="demo-banner"><span class="demo-tag"><svg viewBox="0 0 24 24"><path d="M5 14s1-.8 3.5-.8S12 15 14.5 15 18 14 18 14V4s-1 .8-3.5.8S11 3 8.5 3 5 4 5 4z"/><path d="M5 21V4"/></svg></span> &nbsp;Núcleo <b>ativo</b>: gerar e aprovar funcionam de verdade. Publicação automática e IA avançada entram por fases.</div>'+
    '<div style="display:grid;grid-template-columns:248px 1fr;min-height:calc(100vh - 36px)">'+
      '<aside class="app-side"><div style="padding:18px 18px 10px">'+logo(false)+'</div>'+
        '<nav class="app-nav">'+NAV.map(function(n){return '<a href="#'+n[0]+'" class="'+(ST.view===n[0]?"active":"")+'">'+(window.icon?window.icon(n[1]):"")+n[2]+'</a>';}).join("")+'</nav>'+
        '<div class="app-side-foot"><div class="cred-mini"><div class="row" style="justify-content:space-between"><b style="font-family:var(--fdisp);font-size:13px">Créditos AURA</b><span class="tnum" style="font-size:13px">'+(cota-usados)+'</span></div><div class="bar"><div style="width:'+pct+'%"></div></div><div class="hint" style="margin-top:4px">'+usados+' / '+cota+' usados</div></div>'+
          '<button class="link" id="sair" style="color:var(--accent-ink);display:block;margin-top:10px;font-size:13px">Sair</button></div>'+
      '</aside>'+
      '<main class="app-main"><div class="app-top"><button class="burger" id="side-toggle">'+(window.ICON?window.ICON.menu:"")+'</button><h1 class="h-md" id="vtitle"></h1><div style="flex:1"></div><span class="chip cyan">Plano '+esc((ST.plano&&ST.plano.nome)||ST.client.plano)+'</span><span class="chip">'+(window.icon?window.icon("user"):"")+' '+esc(emp)+'</span></div><div class="app-body" id="vbody"></div></main>'+
    '</div>';
    $("#sair").onclick=function(){SB.auth.signOut();};
    var tog=$("#side-toggle"), side=$(".app-side");
    if(tog&&side){tog.onclick=function(){side.classList.toggle("open");};$(".app-nav").onclick=function(e){if(e.target.closest("a"))side.classList.remove("open");};}
    window.onhashchange=function(){var v=(location.hash||"#comando").replace("#","");ST.view=(NAV.some(function(n){return n[0]===v;})?v:"comando");render();};
    var v=ST.view; $("#vtitle").textContent=(NAV.find(function(n){return n[0]===v;})||[])[2]||"";
    ({comando:vComando,demandas:vDemandas,creditos:vCreditos,config:vConfig}[v])($("#vbody"));
  }

  /* ---------- COMANDO (gerar) ---------- */
  async function vComando(el){
    el.innerHTML='<div class="card"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><div class="eyebrow">Comando da agência</div><h3 class="h-md" style="margin:6px 0 6px">Peça pra agência trabalhar</h3><p class="muted" style="font-size:14px;max-width:52ch">Clique para a IA montar o <b>planejamento do mês</b> e os <b>4 posts da semana</b> (feed + stories) a partir da memória da sua empresa. Eles caem na fila de aprovação.</p></div></div>'+
      '<div class="row" style="margin-top:16px"><button class="btn primary" id="gerar">Gerar conteúdo da semana</button><span class="hint" id="gstat"></span></div>'+
      '<div id="gout" style="margin-top:16px"></div></div>'+
      '<div id="planobox" style="margin-top:16px"></div>';
    // mostra plano do mês mais recente
    var pm=await SB.from('ac_plan_month').select('*').eq('client_id',ST.client.id).order('created_at',{ascending:false}).limit(1).maybeSingle();
    if(pm.data) $("#planobox").innerHTML=planoCard(pm.data);
    $("#gerar").onclick=async function(){
      $("#gerar").disabled=true; $("#gstat").textContent="Gerando..."; $("#gout").innerHTML="";
      try{
        var r=await SB.functions.invoke('ac-generate',{body:{tipo:'semana'}});
        if(r.error){ throw new Error(r.error.message||'falha'); }
        var d=r.data||{};
        if(d.error){ $("#gstat").textContent=""; $("#gout").innerHTML='<div class="err-msg">'+esc(d.error)+'</div>'; $("#gerar").disabled=false; return; }
        $("#gstat").textContent="";
        $("#gout").innerHTML='<div class="ok-msg">Pronto! '+(d.posts?d.posts.length:0)+' posts criados ('+esc(d.modo||'')+') · '+(d.custo||0)+' créditos. <a href="#demandas" style="color:var(--accent-ink);font-weight:700">Ver na fila de aprovação →</a></div>';
        if(d.plano) $("#planobox").innerHTML=planoCard({tema:d.plano.tema,campanha:d.plano.campanha,semanas:d.plano.semanas});
        await loadClient();
      }catch(e){ $("#gstat").textContent=""; $("#gout").innerHTML='<div class="err-msg">Erro ao gerar: '+esc(e.message||e)+'</div>'; }
      $("#gerar").disabled=false;
    };
  }
  function planoCard(p){
    var sem=Array.isArray(p.semanas)?p.semanas:[];
    return '<div class="card"><div class="eyebrow">Plano do mês</div><h3 class="h-md" style="margin:6px 0 4px">'+esc(p.tema||"")+'</h3><p class="muted" style="font-size:14px">'+esc(p.campanha||"")+'</p>'+
      '<div class="grid g4" style="margin-top:14px">'+sem.map(function(s,i){return '<div class="card pad-sm"><div class="eyebrow">Semana '+(s.semana||i+1)+'</div><div style="font-weight:600;font-size:14px;margin-top:4px">'+esc(s.quadro||"")+'</div><div class="muted" style="font-size:12.5px;margin-top:2px">'+esc(s.foco||"")+'</div></div>';}).join("")+'</div></div>';
  }

  /* ---------- DEMANDAS (fila de aprovação) ---------- */
  var COLS=[["aguardando","Aguardando aprovação"],["ajuste","Ajuste pedido"],["aprovado","Aprovado"],["agendado","Agendado/Publicado"]];
  async function vDemandas(el){
    el.innerHTML='<p class="muted" style="font-size:14px;margin-bottom:14px">Cada post é real e salvo no banco. Abra para ver a arte, aprovar ou pedir ajuste.</p><div id="kb">Carregando…</div>';
    var q=await SB.from('ac_content').select('*').eq('client_id',ST.client.id).order('created_at',{ascending:false});
    var items=q.data||[];
    if(!items.length){ $("#kb").innerHTML='<div class="empty card">Nenhum conteúdo ainda. Vá em <a href="#comando" style="color:var(--accent-ink);font-weight:700">Comando</a> e clique em “Gerar conteúdo da semana”.</div>'; return; }
    var by={}; COLS.forEach(function(c){by[c[0]]=[];}); items.forEach(function(it){var st=it.status||"aguardando"; if(st==="publicado")st="agendado"; (by[st]||(by["aguardando"])).push(it);});
    $("#kb").innerHTML='<div class="kanban">'+COLS.map(function(c){return '<div class="kcol"><div class="kh">'+c[1]+' <span class="kct">'+(by[c[0]]||[]).length+'</span></div>'+(by[c[0]]||[]).map(function(it){return '<button class="kc" data-id="'+it.id+'" style="width:100%;text-align:left;border:1px solid var(--line)"><div class="kc-t">'+esc(it.titulo||it.quadro)+'</div><div class="kc-m">'+esc(it.dia||"")+' · '+esc(it.quadro||"")+'</div><div class="kc-b"><span class="demo-tag" style="background:rgba(0,187,254,.14);color:var(--accent-ink)">'+esc(it.formato||"feed")+'</span></div></button>';}).join("")+'</div>';}).join("")+'</div>';
    el.querySelectorAll("[data-id]").forEach(function(b){b.onclick=function(){openPost(items.find(function(x){return x.id===b.dataset.id;}));};});
  }

  async function openPost(it){
    var host=$("#modal-host")||document.body.appendChild(Object.assign(document.createElement('div'),{id:'modal-host'}));
    host.innerHTML='<div class="ovl"><div class="modal"><div class="mh"><div><div class="eyebrow">'+esc(it.quadro||"")+' · '+esc(it.formato||"feed")+'</div><h3 class="h-md">'+esc(it.titulo||"")+'</h3></div><button class="x" data-close>×</button></div><div class="mb"><div id="artwrap" style="background:var(--surface);border-radius:14px;padding:12px;text-align:center"><div class="muted" style="font-size:13px;padding:30px">Gerando arte…</div></div>'+
      '<div class="field" style="margin-top:14px"><span>Legenda</span><textarea class="inp" id="leg">'+esc(it.legenda||"")+'</textarea></div>'+
      '<div id="pmsg"></div>'+
      '<div class="row" style="margin-top:12px;justify-content:space-between"><button class="btn ghost sm" id="ajuste">Pedir ajuste</button><div class="row"><a class="btn ghost sm" id="baixar" download="post.png">Baixar arte</a><button class="btn primary sm" id="aprovar">Aprovar</button></div></div>'+
      '<p class="hint" style="margin-top:8px">Aprovado = publica no modo assistido (e automático quando o Meta/TikTok liberar).</p>'+
      '</div></div></div>';
    var ovl=host.querySelector('.ovl'), close=function(){host.innerHTML="";};
    ovl.onclick=function(e){if(e.target===ovl)close();}; host.querySelectorAll("[data-close]").forEach(function(b){b.onclick=close;});
    // arte
    var cv=drawArt(it.spec||{}, ST.client.nome_empresa||"Sua empresa");
    var durl=cv.toDataURL("image/png");
    $("#artwrap").innerHTML='<img src="'+durl+'" style="max-width:320px;width:100%;border-radius:10px">';
    $("#baixar").href=durl;
    // upload se ainda não tem
    if(!it.arte_url){ uploadArt(cv, it).then(function(url){ if(url){it.arte_url=url;} }); }
    $("#aprovar").onclick=async function(){
      $("#aprovar").disabled=true;
      var leg=$("#leg").value;
      await SB.from('ac_content').update({status:'aprovado', approved_at:new Date().toISOString(), legenda:leg, arte_url:it.arte_url||null}).eq('id',it.id);
      close(); vDemandas($("#vbody"));
    };
    $("#ajuste").onclick=async function(){
      var fb=prompt("O que ajustar neste post? (vira memória pra IA)");
      if(fb===null)return;
      await SB.from('ac_content').update({status:'ajuste', feedback:fb, legenda:$("#leg").value}).eq('id',it.id);
      close(); vDemandas($("#vbody"));
    };
  }

  async function uploadArt(cv, it){
    try{
      var blob=await new Promise(function(res){cv.toBlob(res,"image/png",0.92);});
      var path=ST.client.id+"/"+it.id+".png";
      var up=await SB.storage.from(C.supabase.bucket).upload(path, blob, {upsert:true, contentType:"image/png"});
      if(up.error) return null;
      var pub=SB.storage.from(C.supabase.bucket).getPublicUrl(path);
      var url=pub.data.publicUrl;
      await SB.from('ac_content').update({arte_url:url}).eq('id',it.id);
      return url;
    }catch(e){ return null; }
  }

  /* ---------- arte no canvas (1080x1350) ---------- */
  function drawArt(spec, empresa){
    var W=1080,H=1350, cv=document.createElement("canvas"); cv.width=W; cv.height=H;
    var x=cv.getContext("2d");
    var g=x.createLinearGradient(0,0,W,H); g.addColorStop(0,"#0a4f94"); g.addColorStop(.45,"#012F63"); g.addColorStop(1,"#011d3f");
    x.fillStyle=g; x.fillRect(0,0,W,H);
    // glow
    var rg=x.createRadialGradient(W*0.82,120,40,W*0.82,120,520); rg.addColorStop(0,"rgba(0,187,254,.30)"); rg.addColorStop(1,"rgba(0,187,254,0)");
    x.fillStyle=rg; x.fillRect(0,0,W,H);
    var pad=84;
    // empresa
    x.fillStyle="#cfe8fb"; x.font="700 30px Outfit, sans-serif"; x.textBaseline="top";
    x.fillText(String(empresa).toUpperCase(), pad, 80);
    // quadro chip
    var chip=(spec.quadro||"CONTEÚDO").toString().toUpperCase();
    x.font="700 22px Outfit, sans-serif"; var cw=x.measureText(chip).width+44;
    x.strokeStyle="rgba(0,187,254,.6)"; x.lineWidth=2; roundRect(x,pad,150,cw,52,26); x.stroke();
    x.fillStyle="#36d3ff"; x.fillText(chip, pad+22, 164);
    // headline
    x.fillStyle="#ffffff"; x.font="800 84px Outfit, sans-serif";
    var hy=wrap(x, spec.headline||empresa, pad, 250, W-pad*2, 88);
    // sub
    x.fillStyle="#bcd6ee"; x.font="400 34px Inter, sans-serif";
    wrap(x, spec.sub||"", pad, hy+24, W-pad*2-60, 46);
    // cta bar
    var cy=H-230; x.fillStyle="#17c6ff"; roundRect(x,pad,cy,W-pad*2,120,22); x.fill();
    x.fillStyle="#042033"; x.font="800 36px Outfit, sans-serif"; x.fillText(spec.cta||"Chama no WhatsApp", pad+34, cy+40);
    // rodapé
    x.fillStyle="#8fb3d6"; x.font="400 24px Inter, sans-serif"; x.fillText("feito pela sua agência de IA · aura3academy", pad, H-72);
    return cv;
  }
  function roundRect(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
  function wrap(x,text,ax,ay,maxw,lh){var words=String(text).split(/\s+/),line="",y=ay;for(var i=0;i<words.length;i++){var t=line+words[i]+" ";if(x.measureText(t).width>maxw&&line){x.fillText(line.trim(),ax,y);line=words[i]+" ";y+=lh;}else line=t;}x.fillText(line.trim(),ax,y);return y+lh;}

  /* ---------- CRÉDITOS ---------- */
  async function vCreditos(el){
    var cota=(ST.plano&&ST.plano.creditos_mes)||1500, usados=ST.client.creditos_usados||0, rest=cota-usados, pct=Math.round(usados/cota*100);
    var log=await SB.from('ac_credit_log').select('*').eq('client_id',ST.client.id).order('created_at',{ascending:false}).limit(10);
    el.innerHTML='<div class="grid g3" style="margin-bottom:18px">'+tile(rest,"Créditos restantes","este ciclo")+tile(cota,"Cota do plano","créditos/mês")+tile(pct+"%","Consumo","da cota")+'</div>'+
      '<div class="card"><b style="font-family:var(--fdisp)">Últimos lançamentos</b>'+((log.data||[]).length?('<table class="tbl"><tbody>'+(log.data||[]).map(function(l){return '<tr><td>'+esc(l.motivo||"")+'</td><td class="tnum" style="text-align:right;color:'+(l.delta<0?"var(--crit)":"var(--ok)")+'">'+l.delta+' cr</td><td style="text-align:right;color:var(--muted);font-size:12px">'+new Date(l.created_at).toLocaleDateString("pt-BR")+'</td></tr>';}).join("")+'</tbody></table>'):'<p class="muted" style="font-size:14px;margin-top:8px">Nada ainda.</p>')+'</div>'+
      '<div class="card" style="margin-top:16px"><b style="font-family:var(--fdisp)">Como funciona</b><p class="muted" style="font-size:14px;margin-top:8px">Cada geração consome créditos AURA. A cobrança real e os pacotes extras entram quando ligarmos o pagamento. A medição por IA entra quando a chave for plugada.</p></div>';
  }
  function tile(v,t,s){return '<div class="card center"><div style="font-family:var(--fdisp);font-weight:800;font-size:32px;color:var(--accent-ink)" class="tnum">'+v+'</div><div style="font-weight:600;font-size:14px;margin-top:2px">'+t+'</div><div class="hint">'+s+'</div></div>';}

  /* ---------- CONFIG ---------- */
  function vConfig(el){
    var m=ST.client.memoria||{};
    el.innerHTML='<div class="card"><b style="font-family:var(--fdisp)">Memória da empresa</b><p class="muted" style="font-size:13px;margin:6px 0 12px">A IA usa isto pra gerar o conteúdo. Edite quando quiser.</p>'+
      '<div class="grid g2">'+Object.keys(m).filter(function(k){return m[k];}).map(function(k){return '<div class="card pad-sm"><div class="eyebrow">'+esc(k)+'</div><div style="font-size:13.5px;margin-top:4px;white-space:pre-wrap">'+esc(m[k])+'</div></div>';}).join("")+'</div>'+
      '<div class="row" style="margin-top:14px"><button class="btn ghost sm" id="re-ob">Refazer onboarding</button></div></div>'+
      '<div class="card" style="margin-top:16px"><b style="font-family:var(--fdisp)">Conexões (próxima fase)</b><p class="muted" style="font-size:14px;margin-top:8px">Instagram e TikTok (postagem automática) e WhatsApp entram quando ligarmos as integrações oficiais. Até lá, os aprovados saem em modo assistido.</p></div>';
    $("#re-ob").onclick=function(){obStep=0;obData={};renderOnboarding();};
  }

})();
