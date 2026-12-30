/* aura3academy — lógica do site de vendas */
(function(){
  "use strict";
  var C = window.AURA3_CONFIG;
  var BRL = function(n){return "R$ "+Number(n||0).toLocaleString("pt-BR",{minimumFractionDigits:0,maximumFractionDigits:0});};
  window.BRL = BRL;

  /* ---------- WhatsApp ---------- */
  function waUrl(msg){ return "https://wa.me/"+C.contato.whatsapp+(msg?"?text="+encodeURIComponent(msg):""); }
  window.waUrl = waUrl;

  /* ---------- UTM capture ---------- */
  function getUTM(){
    var p=new URLSearchParams(location.search), o={};
    ["utm_source","utm_medium","utm_campaign","utm_content","utm_term","gclid","fbclid"].forEach(function(k){if(p.get(k))o[k]=p.get(k);});
    try{var s=localStorage.getItem("a3_utm");if(s){var old=JSON.parse(s);o=Object.assign(old,o);}localStorage.setItem("a3_utm",JSON.stringify(o));}catch(e){}
    return o;
  }

  /* ---------- analytics (só se configurado) ---------- */
  function initAnalytics(){
    var t=C.tracking||{};
    if(t.ga4_id){var s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtag/js?id="+t.ga4_id;document.head.appendChild(s);
      window.dataLayer=window.dataLayer||[];window.gtag=function(){dataLayer.push(arguments);};gtag("js",new Date());gtag("config",t.ga4_id);}
    if(t.meta_pixel_id){!function(f,b,e,v,n,t2,s2){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t2=b.createElement(e);t2.async=!0;t2.src=v;s2=b.getElementsByTagName(e)[0];s2.parentNode.insertBefore(t2,s2)}(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");fbq("init",t.meta_pixel_id);fbq("track","PageView");}
  }
  var FB_STD={add_to_cart:"AddToCart",begin_checkout:"InitiateCheckout",click_whatsapp:"Lead",purchase:"Purchase"};
  function track(ev,data){ try{ if(window.gtag)gtag("event",ev,data||{}); if(window.fbq){ if(FB_STD[ev])fbq("track",FB_STD[ev],data||{}); else fbq("trackCustom",ev,data||{}); } }catch(e){} }
  window.a3track=track;

  /* ---------- nav ---------- */
  function initNav(){
    var burger=document.getElementById("burger"), nav=document.getElementById("nav");
    if(burger&&nav){burger.addEventListener("click",function(){nav.classList.toggle("open");});
      nav.querySelectorAll("a").forEach(function(a){a.addEventListener("click",function(){nav.classList.remove("open");});});}
  }

  /* ---------- aura flow (canvas) ---------- */
  function initFlow(id){
    var cv=document.getElementById(id); if(!cv) return; var ctx=cv.getContext("2d");
    var reduce=window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches;
    function size(){var r=cv.parentElement.getBoundingClientRect();cv.width=r.width*devicePixelRatio;cv.height=r.height*devicePixelRatio;}
    size(); addEventListener("resize",size);
    var waves=[{a:.18,y:.42,len:.9,sp:.00018,col:"0,187,254",amp:46},
               {a:.14,y:.58,len:1.3,sp:.00012,col:"60,180,255",amp:60},
               {a:.10,y:.72,len:.7,sp:.00024,col:"0,140,220",amp:38}];
    function draw(t){
      var w=cv.width,h=cv.height;ctx.clearRect(0,0,w,h);
      waves.forEach(function(wv){
        ctx.beginPath();
        for(var x=0;x<=w;x+=8){
          var y=wv.y*h + Math.sin(x*wv.len/160 + t*wv.sp + wv.y*10)*wv.amp*devicePixelRatio
                      + Math.sin(x*wv.len/70 + t*wv.sp*1.7)*wv.amp*.4*devicePixelRatio;
          x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
        }
        ctx.lineTo(w,h);ctx.lineTo(0,h);ctx.closePath();
        var g=ctx.createLinearGradient(0,wv.y*h-80,0,h);
        g.addColorStop(0,"rgba("+wv.col+","+wv.a+")");g.addColorStop(1,"rgba("+wv.col+",0)");
        ctx.fillStyle=g;ctx.fill();
      });
      if(!reduce) raf=requestAnimationFrame(draw);
    }
    var raf; if(reduce){draw(6000);} else {raf=requestAnimationFrame(draw);}
  }
  window.initFlow=initFlow;

  /* ---------- pricing render ---------- */
  function renderPricing(){
    var host=document.getElementById("plans"); if(host){
      host.innerHTML=C.precos.planos.map(function(p){
        var feat=!!p.selo;
        return '<div class="plan'+(feat?" feat":"")+'">'+
          (p.selo?'<span class="pl-selo badge cyan">'+p.selo+'</span>':'')+
          '<div class="pname">'+p.nome+'</div>'+
          '<div class="price"><span class="imp tnum">'+BRL(p.mensal)+'</span> <span class="mo">/mês</span><br>'+
          '<span class="mo">+ '+BRL(p.implantacao)+' de ativação única</span></div>'+
          '<ul>'+planFeatures(p.id).map(function(f){return "<li>"+f+"</li>";}).join("")+'</ul>'+
          '<button class="btn '+(feat?"primary":"dark")+' block" data-addplan="'+p.id+'">Adicionar ao carrinho</button>'+
          '</div>';
      }).join("");
      host.querySelectorAll("[data-addplan]").forEach(function(b){b.addEventListener("click",function(){addPlan(b.dataset.addplan);});});
    }
    var ah=document.getElementById("addons"); if(ah){
      ah.innerHTML=C.precos.addons.map(function(a){
        return '<div class="addon-row"><span class="ad-nm">'+(a.nome||a.nm)+'</span><span class="ad-pr tnum">'+BRL(a.valor)+'</span>'+
          '<button class="btn ghost sm" data-addon="'+a.id+'">+ Adicionar</button></div>';
      }).join("");
      ah.querySelectorAll("[data-addon]").forEach(function(b){b.addEventListener("click",function(){addAddon(b.dataset.addon);});});
    }
  }
  function planFeatures(id){
    var f={
      start:["15 agentes de IA","Workflows essenciais","Memória da empresa","1 oferta · 1 canal principal","Treinamento de 2 horas","Suporte assíncrono","Atualizações enquanto assinante"],
      essencial497:["Tudo do Start","Mais créditos de IA por mês","Conteúdo da semana sempre pronto","Planejamento do ano (12 meses)","Agenda e aprovação dos posts","Suporte por e-mail"],
      growth:["Tudo do Essencial","Conteúdo e criativos mensais","Campanha Meta/Google preparada e otimizada","WhatsApp IA + CRM + follow-up","Relatório semanal","Reunião mensal"],
      pro:["Tudo do Growth","Múltiplas ofertas e canais","Dashboard de funil","Testes contínuos (A/B)","Treinamento da equipe","Prioridade de suporte"],
      scale:["Tudo do Pro","Operador de marketing dedicado full-time, tocando a sua agência de IA no dia a dia","Operação conduzida de ponta a ponta","Maior volume de créditos de IA","Outros perfis (designer, tráfego, sênior) sob negociação","Prioridade máxima de suporte"]
    };return f[id]||[];
  }

  /* ---------- cart ---------- */
  var cart=[];
  try{var sv=localStorage.getItem("a3_cart");if(sv)cart=JSON.parse(sv)||[];}catch(e){}
  function save(){try{localStorage.setItem("a3_cart",JSON.stringify(cart));}catch(e){}}
  function addPlan(id){
    var p=C.precos.planos.find(function(x){return x.id===id;});if(!p)return;
    cart=cart.filter(function(i){return i.kind!=="plano";}); // 1 plano por vez
    cart.push({kind:"plano",id:p.id,nome:p.nome,implantacao:p.implantacao,mensal:p.mensal});
    save();renderCart();openCart();track("add_to_cart",{item:p.id,tipo:"plano"});toast("Plano "+p.nome+" adicionado.");
  }
  function addDiag(){
    var d=C.precos.diagnostico;
    if(cart.some(function(i){return i.id==="diagnostico";}))return openCart();
    cart.push({kind:"diagnostico",id:"diagnostico",nome:d.nome,valor:d.valor});
    save();renderCart();openCart();track("add_to_cart",{item:"diagnostico"});
  }
  window.addDiag=addDiag;
  function addAddon(id){
    var a=C.precos.addons.find(function(x){return x.id===id;});if(!a)return;
    cart.push({kind:"addon",id:a.id,nome:a.nm||a.nome,valor:a.valor});
    save();renderCart();openCart();track("add_to_cart",{item:a.id,tipo:"addon"});
  }
  function removeItem(idx){cart.splice(idx,1);save();renderCart();}
  function totals(){
    var imp=0,mo=0,once=0;
    cart.forEach(function(i){if(i.kind==="plano"){imp+=i.implantacao;mo+=i.mensal;}else{once+=i.valor;}});
    return {implantacao:imp,mensal:mo,once:once,primeiro:imp+once+mo};
  }
  function count(){return cart.length;}
  function renderCart(){
    var badge=document.getElementById("cart-count");if(badge){badge.textContent=count();badge.style.display=count()?"flex":"none";}
    var body=document.getElementById("cart-body");if(!body)return;
    if(!cart.length){body.innerHTML='<p class="muted" style="padding:20px 0">Seu carrinho está vazio. Escolha um plano ou comece pelo diagnóstico.</p>';
      var f=document.getElementById("cart-foot");if(f)f.innerHTML="";return;}
    body.innerHTML=cart.map(function(i,idx){
      var meta=i.kind==="plano"?("Implantação "+BRL(i.implantacao)+" · "+BRL(i.mensal)+"/mês"):(i.kind==="diagnostico"?"Pagamento único":"Add-on · único");
      var pr=i.kind==="plano"?BRL(i.implantacao):BRL(i.valor);
      return '<div class="cart-line"><div><div class="ci-nm">'+i.nome+'</div><div class="ci-meta">'+meta+'</div>'+
        '<button class="rm" data-rm="'+idx+'">remover</button></div><div class="ci-pr">'+pr+'</div></div>';
    }).join("");
    var t=totals();
    document.getElementById("cart-foot").innerHTML=
      (t.implantacao?'<div class="tot-row"><span>Implantação (única)</span><span class="tnum">'+BRL(t.implantacao)+'</span></div>':'')+
      (t.once?'<div class="tot-row"><span>Add-ons / diagnóstico</span><span class="tnum">'+BRL(t.once)+'</span></div>':'')+
      (t.mensal?'<div class="tot-row"><span>Mensalidade (recorrente)</span><span class="tnum">'+BRL(t.mensal)+'/mês</span></div>':'')+
      '<div class="tot-row big"><span>Primeiro pagamento</span><span class="tnum">'+BRL(t.primeiro)+'</span></div>'+
      (t.mensal?'<div class="hint" style="margin:6px 0 12px">Depois, '+BRL(t.mensal)+'/mês enquanto a assinatura estiver ativa.</div>':'')+
      '<button class="btn primary block" id="checkout-btn">Ir para o checkout</button>'+
      '<p class="hint" style="margin-top:8px;text-align:center">Verba de mídia e ferramentas de terceiros não inclusas.</p>';
    body.querySelectorAll("[data-rm]").forEach(function(b){b.addEventListener("click",function(){removeItem(+b.dataset.rm);});});
    var cb=document.getElementById("checkout-btn");if(cb)cb.addEventListener("click",checkout);
  }
  function openCart(){document.getElementById("cart-drawer").classList.add("open");document.getElementById("cart-ovl").style.display="block";}
  function closeCart(){document.getElementById("cart-drawer").classList.remove("open");document.getElementById("cart-ovl").style.display="none";}
  window.openCart=openCart;

  /* ---------- checkout (NUNCA finge aprovação) ---------- */
  function checkout(){
    track("begin_checkout",{itens:cart.length,valor:totals().primeiro});
    var g=C.gateway||{}, hasLink=g.links&&Object.values(g.links).some(Boolean);
    var host=document.getElementById("modal-host");
    var resumo=cart.map(function(i){return "• "+i.nome+(i.kind==="plano"?(" — "+BRL(i.implantacao)+" + "+BRL(i.mensal)+"/mês"):(" — "+BRL(i.valor)));}).join("\n");
    var body;
    if(g.provedor && hasLink){
      // Gateway configurado → leva ao link real de pagamento
      var link=pickLink();
      body='<p style="font-size:14px;margin-bottom:14px">Você será levado ao pagamento seguro ('+g.provedor+'). Confirme os itens:</p>'+
        '<div class="card pad-sm" style="white-space:pre-wrap;font-size:13.5px">'+resumo+'</div>'+
        '<a class="btn primary block" style="margin-top:16px" href="'+link+'" target="_blank" rel="noopener">Pagar agora ('+BRL(totals().primeiro)+')</a>'+
        '<p class="hint" style="margin-top:10px">O pedido só é confirmado após o retorno real do pagamento. Dúvidas? <a href="'+waUrl("Quero finalizar meu pedido no aura3academy.")+'" style="color:var(--accent-ink);font-weight:600">fale no WhatsApp</a>.</p>';
    } else {
      // Gateway ainda não configurado → honesto, segue pelo WhatsApp
      body='<div class="card pad-sm" style="white-space:pre-wrap;font-size:13.5px;margin-bottom:14px">'+resumo+
        '\n\nPrimeiro pagamento: '+BRL(totals().primeiro)+(totals().mensal?("\nDepois: "+BRL(totals().mensal)+"/mês"):"")+'</div>'+
        '<div class="aviso" style="margin-bottom:14px"><b>Pagamento online ainda não está ligado.</b> Assim que o gateway (Pix/cartão/boleto) for configurado, o botão de pagar aparece aqui. Por enquanto, feche pelo WhatsApp — sem fingir aprovação.</div>'+
        '<a class="btn primary block" id="wa-finalizar" href="'+waUrl("Quero contratar o aura3academy:\n"+resumo+"\n\nTotal do primeiro pagamento: "+BRL(totals().primeiro))+'" target="_blank" rel="noopener" data-close>Finalizar pelo WhatsApp</a>';
    }
    host.innerHTML='<div class="ovl" role="dialog" aria-modal="true"><div class="modal"><div class="mh"><div><div class="eyebrow">Checkout</div><h3 class="h-md">Revisar pedido</h3></div><button class="x" data-close>×</button></div><div class="mb">'+body+'</div></div></div>';
    var ovl=host.querySelector(".ovl");var close=function(){host.innerHTML="";};
    ovl.addEventListener("click",function(e){if(e.target===ovl)close();});
    var wf=document.getElementById("wa-finalizar");if(wf)wf.addEventListener("click",function(){track("click_whatsapp",{etapa:"checkout",valor:totals().primeiro});});
    host.querySelectorAll("[data-close]").forEach(function(b){b.addEventListener("click",close);});
  }
  function pickLink(){
    var g=C.gateway.links||{},plano=cart.find(function(i){return i.kind==="plano";});
    if(cart.some(function(i){return i.id==="diagnostico";})&&g.diagnostico)return g.diagnostico;
    if(plano){ if(g[plano.id+"_mensal"])return g[plano.id+"_mensal"]; if(g[plano.id+"_implantacao"])return g[plano.id+"_implantacao"]; }
    return "#planos";
  }

  /* ---------- toast ---------- */
  function toast(msg){
    var t=document.createElement("div");t.textContent=msg;
    t.style.cssText="position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:200;background:var(--navy);color:#fff;padding:11px 18px;border-radius:999px;font-size:13.5px;font-weight:600;box-shadow:var(--shadow-lg)";
    document.body.appendChild(t);setTimeout(function(){t.style.opacity="0";t.style.transition=".4s";},1800);setTimeout(function(){t.remove();},2300);
  }

  /* ---------- formulário de diagnóstico ---------- */
  function initForm(){
    var f=document.getElementById("diag-form"); if(!f)return;
    f.addEventListener("submit",function(e){
      e.preventDefault();
      var fd=new FormData(f), d={};fd.forEach(function(v,k){d[k]=v;});
      var msgBox=document.getElementById("diag-msg");
      if(!d.nome||!d.empresa||!d.whatsapp){msgBox.innerHTML='<div class="err-msg">Preencha pelo menos nome, empresa e WhatsApp.</div>';return;}
      if(!d.consent){msgBox.innerHTML='<div class="err-msg">É preciso aceitar a Política de Privacidade (LGPD) para enviar.</div>';return;}
      var utm=getUTM();
      track("lead_qualificado",Object.assign({segmento:d.segmento,cidade:d.cidade},utm));
      var wmsg="Olá, sou "+d.nome+", da "+d.empresa+". Quero o diagnóstico do aura3academy."+
        (d.segmento?" Meu segmento é "+d.segmento:"")+(d.cidade?", em "+d.cidade:"")+"."+
        (d.gargalo?" Meu maior gargalo hoje é "+d.gargalo+".":"");
      msgBox.innerHTML='<div class="ok-msg">Recebido, '+d.nome+'! Abrimos o WhatsApp com sua mensagem pronta. Se não abrir, chame em '+C.contato.whatsapp_label+'.</div>';
      f.reset();
      window.open(waUrl(wmsg),"_blank");
    });
  }

  /* ---------- init ---------- */
  function boot(){
    getUTM(); initAnalytics(); initNav(); renderPricing(); renderCart(); initForm();
    if(window.renderAgents)window.renderAgents();
    initFlow("flow-hero");
    track("view_agencia",{});
    // cart open/close
    var ob=document.getElementById("open-cart");if(ob)ob.addEventListener("click",openCart);
    var cc=document.getElementById("close-cart");if(cc)cc.addEventListener("click",closeCart);
    var co=document.getElementById("cart-ovl");if(co)co.addEventListener("click",closeCart);
    // diagnostico buttons
    document.querySelectorAll("[data-adddiag]").forEach(function(b){b.addEventListener("click",function(e){e.preventDefault();addDiag();});});
    // whatsapp links
    document.querySelectorAll("[data-wa]").forEach(function(a){a.setAttribute("href",waUrl(a.dataset.wa||""));a.setAttribute("target","_blank");a.addEventListener("click",function(){track("click_whatsapp",{});});});
    // year
    var y=document.getElementById("year");if(y)y.textContent=new Date().getFullYear();
  }
  if(document.readyState!=="loading")boot();else document.addEventListener("DOMContentLoaded",boot);
})();
