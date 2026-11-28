/* Painel da loja. A segurança está no banco (funções admin_* só rodam para admin); aqui é só a tela. */
(()=>{
const FL=["recebido","em_producao","embalado","enviado","entregue","cancelado"];
const lab=s=>(STATUS[s]||[s])[0];
const Ds=d=>new Date(d).toLocaleDateString("pt-BR",{day:"2-digit",month:"short"}).replace(".","");
const D=d=>new Date(d).toLocaleDateString("pt-BR",{day:"2-digit",month:"short",year:"numeric"});
const wa=p=>{const d=String(p||"").replace(/\D/g,"");return d?`https://wa.me/${d.length<=11?"55"+d:d}`:""};
const nm=o=>String(o.customer_name||"").trim()||o.customer_email||"(sem nome)";
const ini=t=>((String(t||"").trim()[0])||"?").toUpperCase();
const PX=window.TL_CONFIG||{};
const pixMsg=(o,first)=>{const code=window.PIXLIB.payload({key:PX.PIX_KEY,name:PX.PIX_NAME,city:PX.PIX_CITY,amount:Number(o.total||0),txid:String(o.order_code||"").replace(/[^A-Za-z0-9]/g,"")});
  return `Oi${first?` ${first}`:""}! Aqui é da Thau Luna Studio 💖 Pedido ${o.order_code} confirmado. Valor final: ${R(o.total)}.\n\nPix copia e cola:\n${code}\n\nChave Pix: ${PX.PIX_KEY}\n\nDepois de pagar, é só me mandar o comprovante por aqui 💖`};
const rpc=async(n,a)=>{const r=await sb.rpc(n,a);if(r.error)throw r.error;return r.data};
let tab="pedidos",filt="todos",q="",pre=null,orders=[],custs=[];
function ask(title,text,ok,fn){const w=document.createElement("div");w.className="sheet-bg";
  w.innerHTML=`<div class="sheet" role="dialog" aria-modal="true"><h3>${E(title)}</h3><p>${E(text)}</p><div class="srow"><button class="pill" data-x>Cancelar</button><button class="btn dang2" data-ok>${E(ok)}</button></div></div>`;
  document.body.appendChild(w);const c=()=>w.remove();w.onclick=e=>{if(e.target===w)c()};w.querySelector("[data-x]").onclick=c;w.querySelector("[data-ok]").onclick=async()=>{c();await fn()}}
const fail=x=>toast(/forbidden|42501/i.test(x.message||"")?"Sem permissão de admin.":/function|schema cache|could not find/i.test(x.message||"")?"O painel ainda não foi ativado no banco (rode o supabase-admin.sql).":"Erro: "+(x.message||x));

const FLOW5=["recebido","em_producao","embalado","enviado","entregue"];
const ICO='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"/></svg>';
const pill=s=>`<span class="spill st-${s}">${lab(s)}</span>`;
const prog=s=>`<div class="prog" aria-hidden="true">${FLOW5.map((x,i)=>`<i class="${s!=="cancelado"&&i<=FLOW5.indexOf(s)?"on":""}"></i>`).join("")}</div>`;
const sumItems=o=>{const it=o.items||[];if(!it.length)return "Sem itens";return `${it[0].quantity||1}× ${it[0].productName||""}${it.length>1?` +${it.length-1}`:""}`};
let per="todos";
const inPer=o=>{if(per==="todos")return true;const d=new Date(o.created_at),n=new Date();if(per==="hoje")return d.toDateString()===n.toDateString();return (n-d)/864e5<=(+per)};
const MSG={recebido:"recebemos o seu pedido com muito carinho",em_producao:"o seu pedido já está em produção",embalado:"o seu pedido está embaladinho e pronto para envio",enviado:"o seu pedido foi enviado",entregue:"o seu pedido foi entregue. Esperamos que você ame!",cancelado:"o seu pedido foi cancelado"};

async function render(el){
  if(!sb){el.innerHTML=needCfg();return}
  if(!user){location.hash="#/entrar";return}
  el.innerHTML='<div class="adm"><p class="acc-load">Carregando…</p></div>';
  let ok=false;try{ok=(await sb.rpc("is_admin")).data===true}catch{}
  if(!ok){el.innerHTML='<div class="page c"><h1>Acesso restrito</h1><p>Esta área é só para quem administra a loja.</p><a class="btn go" href="#/">Voltar ao catálogo</a></div>';return}
  try{[orders,custs]=await Promise.all([rpc("admin_orders"),rpc("admin_customers")])}catch(x){el.innerHTML=`<div class="page c"><h1>Painel da loja</h1><p class="err">${E(/function|schema cache|could not find/i.test(x.message||"")?"O painel ainda não foi ativado no banco (rode o supabase-admin.sql).":x.message)}</p></div>`;return}
  paint(el)}

const si=p=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const QT=[["recebido","Recebidos",'<path d="M4 5h16v11H9l-5 4V5z"/>'],["em_producao","Em produção",'<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'],["embalado","Embalados",'<path d="M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"/>'],["enviado","Enviados",'<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7M7 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3z"/>']];
const COL={recebido:"#EEC3C7",em_producao:"#E2A3AC",embalado:"#D68491",enviado:"#C85E71",entregue:"#A94558"};

function paint(el){
  const live=orders.filter(o=>o.status!=="cancelado"),cnt=s=>orders.filter(o=>o.status===s).length;
  const and=cnt("recebido")+cnt("em_producao"),rev=live.reduce((a,o)=>a+Number(o.total||0),0);
  const first=((user.user_metadata?.full_name||user.user_metadata?.name||"")+"").trim().split(" ")[0];
  const n=FLOW5.map(cnt),sum=n.reduce((a,b)=>a+b,0);let acc=0;
  const stops=sum?FLOW5.map((s,i)=>{const from=acc/sum*100;acc+=n[i];return `${COL[s]} ${from}% ${acc/sum*100}%`}).join(","):"#F7DCDC 0 100%";
  el.innerHTML=`<div class="adm"><div class="adm-h"><div><span class="kick">Painel da loja</span><h1>Olá${first?`, ${E(first)}`:""}!</h1><p class="sub">Aqui está o resumo do estúdio.</p></div></div>
  <section class="hero-card"><div class="hc-top"><span>Faturamento</span><span class="hc-chip">${live.length} ${live.length===1?"pedido":"pedidos"}</span></div>
    <b class="hc-amt">${R(rev)}</b><small class="hc-sub">sem contar pedidos cancelados</small>
    <div class="hc-row"><div><small>Em andamento</small><b>${and}</b></div><div><small>Entregues</small><b>${cnt("entregue")}</b></div><div><small>Cancelados</small><b>${cnt("cancelado")}</b></div></div></section>
  <div class="qtiles">${QT.map(([k,l,p])=>`<button type="button" class="qt" data-qf="${k}"><span class="qi">${si(p)}</span><b>${cnt(k)}</b><small>${l}</small></button>`).join("")}</div>
  <section class="ov"><div class="donut" style="background:conic-gradient(${stops})" role="img" aria-label="Pedidos por status"><span><b>${sum}</b><small>pedidos</small></span></div>
    <ul class="leg">${FLOW5.map((s,i)=>`<li><i style="background:${COL[s]}"></i><span>${lab(s)}</span><b>${n[i]}</b></li>`).join("")}</ul></section>
  <div class="adm-tabs" role="tablist">${[["pedidos","Pedidos"],["novo","Novo pedido"],["clientes","Clientes"]].map(([k,l])=>`<button role="tab" class="${tab===k?"on":""}" data-t="${k}">${l}</button>`).join("")}</div>
  <div id="adBody"></div></div>`;
  el.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{tab=b.dataset.t;paint(el)});
  el.querySelectorAll("[data-qf]").forEach(b=>b.onclick=()=>{tab="pedidos";filt=b.dataset.qf;per="todos";q="";paint(el);el.querySelector(".adm-tabs").scrollIntoView({behavior:"smooth",block:"start"})});
  const body=el.querySelector("#adBody");({pedidos:pPed,novo:pNovo,clientes:pCli})[tab](body,el)}

function openOrder(o,el){
  const w=document.createElement("div");w.className="sheet-bg";const first=String(o.customer_name||"").trim().split(" ")[0]||"";
  w.innerHTML=`<div class="sheet big" role="dialog" aria-modal="true"><div class="sh-h"><div><b class="sh-code">${E(o.order_code)}</b><small>${D(o.created_at)}</small></div><button class="x2" data-x aria-label="Fechar">✕</button></div>
   <div class="who"><div class="wh-av">${E(ini(nm(o)))}</div><div><b>${E(nm(o))}</b><p>${E(o.customer_email||"")}${o.customer_phone?` · ${E(o.customer_phone)}`:""}</p></div></div>
   <ul class="its">${(o.items||[]).map(x=>`<li><span>${x.quantity||1}× ${E(x.productName||"")}${x.variationName?` — ${E(x.variationName)}`:""}${x.details?`<small>${E(x.details)}</small>`:""}</span></li>`).join("")}<li class="tt"><span>Total</span><b>${R(o.total)}</b></li></ul>
   <div class="fld"><label>Status</label><div class="schips" id="sc">${FL.map(s=>`<button type="button" class="spill st-${s} ${o.status===s?"sel":""}" data-s="${s}">${lab(s)}</button>`).join("")}</div></div>
   <div class="ogrid"><div class="fld"><label>Transportadora</label><input data-k="carrier" value="${E(o.carrier||"")}"></div><div class="fld"><label>Código de rastreio</label><input data-k="tracking_code" value="${E(o.tracking_code||"")}"></div>
   <div class="fld full"><label>Link de rastreio</label><input data-k="tracking_url" value="${E(o.tracking_url||"")}" inputmode="url"></div><div class="fld full"><label>Observações</label><input data-k="notes" value="${E(o.notes||"")}"></div></div>
   <div class="shf"><button class="btn" data-save>Salvar</button>${o.customer_phone?`<a class="pill" data-wa target="_blank" rel="noopener" href="#">Avisar no WhatsApp</a>`:""}${o.customer_phone&&PX.PIX_KEY&&window.PIXLIB?`<a class="pill" data-pix target="_blank" rel="noopener" href="#">Enviar Pix</a>`:""}<button class="dang" data-del>Excluir</button></div></div>`;
  document.body.appendChild(w);let st=o.status;const c=()=>w.remove(),g=k=>w.querySelector(`[data-k=${k}]`).value.trim();
  const wa_=()=>{const a=w.querySelector("[data-wa]");if(!a)return;const t=`Oi${first?` ${first}`:""}! Aqui é da Thau Luna Studio 💖 Pedido ${o.order_code}: ${MSG[st]}.${st==="enviado"&&(g("tracking_code")||g("tracking_url"))?` Rastreio: ${g("tracking_code")} ${g("tracking_url")}`:""}`;a.href=wa(o.customer_phone)+"?text="+encodeURIComponent(t)};
  wa_();
  const px=w.querySelector("[data-pix]");if(px)px.addEventListener("click",()=>{px.href=wa(o.customer_phone)+"?text="+encodeURIComponent(pixMsg(o,first))});
  w.onclick=e=>{if(e.target===w)c()};w.querySelector("[data-x]").onclick=c;
  w.querySelectorAll("[data-s]").forEach(b=>b.onclick=()=>{st=b.dataset.s;w.querySelectorAll("[data-s]").forEach(x=>x.classList.toggle("sel",x===b));wa_()});
  w.querySelectorAll("[data-k]").forEach(i=>i.oninput=wa_);
  w.querySelector("[data-save]").onclick=async()=>{try{await rpc("admin_update_order",{p_id:o.id,p_status:st,p_tracking_code:g("tracking_code"),p_tracking_url:g("tracking_url"),p_carrier:g("carrier"),p_notes:g("notes")});
    Object.assign(o,{status:st,tracking_code:g("tracking_code"),tracking_url:g("tracking_url"),carrier:g("carrier"),notes:g("notes")});c();paint(el);toast("Pedido atualizado 💖")}catch(x){fail(x)}};
  w.querySelector("[data-del]").onclick=()=>ask("Excluir este pedido?","O pedido some também para a cliente. Não dá para desfazer.","Excluir",async()=>{try{await rpc("admin_delete_order",{p_id:o.id});orders=orders.filter(x=>x.id!==o.id);c();paint(el);toast("Pedido excluído.")}catch(x){fail(x)}})}

function pPed(b,el){
  const base=orders.filter(o=>inPer(o)&&(!q||[o.order_code,o.customer_name||"",o.customer_email||"",o.customer_phone||""].join(" ").toLowerCase().includes(q.toLowerCase())));
  const list=base.filter(o=>filt==="todos"||o.status===filt);
  b.innerHTML=`<div class="adm-bar"><input id="aq" type="search" placeholder="Buscar por código, nome, e-mail ou telefone" value="${E(q)}">
   <div class="perx">${[["todos","Tudo"],["hoje","Hoje"],["7","7 dias"],["30","30 dias"]].map(([k,l])=>`<button class="${per===k?"on":""}" data-p="${k}">${l}</button>`).join("")}</div>
   <div class="chipsx">${["todos",...FL].map(s=>`<button class="${filt===s?"on":""}" data-f="${s}">${s==="todos"?"Todos":lab(s)} <em>${s==="todos"?base.length:base.filter(o=>o.status===s).length}</em></button>`).join("")}</div></div>
   ${list.length?`<div class="olist">${list.map(o=>`<button class="orow" data-id="${o.id}"><span class="oi st-${o.status}">${ICO}</span><span class="om"><b>${E(nm(o))}</b><small>${E(o.order_code)} · ${Ds(o.created_at)}</small><small>${E(sumItems(o))}</small>${prog(o.status)}</span><span class="orr"><b>${R(o.total)}</b>${pill(o.status)}</span></button>`).join("")}</div>`:'<p class="adm-empty">Nenhum pedido por aqui.</p>'}`;
  b.querySelector("#aq").oninput=e=>{q=e.target.value;const p=e.target.selectionStart;pPed(b,el);const n=b.querySelector("#aq");n.focus();n.setSelectionRange(p,p)};
  b.querySelectorAll("[data-f]").forEach(x=>x.onclick=()=>{filt=x.dataset.f;pPed(b,el)});
  b.querySelectorAll("[data-p]").forEach(x=>x.onclick=()=>{per=x.dataset.p;pPed(b,el)});
  b.querySelectorAll(".orow").forEach(r=>r.onclick=()=>openOrder(orders.find(o=>o.id===r.dataset.id),el))}

function pCli(b){
  b.innerHTML=`<div class="adm-bar"><input id="cq" type="search" placeholder="Buscar cliente por nome ou email"></div><div id="cl" class="olist"></div>`;
  const draw=()=>{const t=b.querySelector("#cq").value.toLowerCase();const l=custs.filter(c=>[c.name||"",c.email||"",c.phone||""].join(" ").toLowerCase().includes(t));
    b.querySelector("#cl").innerHTML=l.length?l.map(c=>`<div class="orow cli2"><span class="oi av2">${E(ini(c.name||c.email))}</span><span class="om"><b>${E(String(c.name||"").trim()||"(sem nome)")}</b><small>${E(c.email||"")}</small><small>${c.phone?`<a href="${wa(c.phone)}" target="_blank" rel="noopener">${E(c.phone)}</a>`:"sem telefone"}${c.city?` · ${E(c.city)}`:""}</small></span><span class="orr"><span class="spill st-recebido">${c.orders_count||0} ${(c.orders_count||0)==1?"pedido":"pedidos"}</span><button class="pill" data-n="${c.id}">Criar pedido</button></span></div>`).join(""):'<p class="adm-empty">Nenhum cliente encontrado.</p>';
    b.querySelectorAll("[data-n]").forEach(x=>x.onclick=()=>{pre=x.dataset.n;tab="novo";paint(document.getElementById("view"))})};
  b.querySelector("#cq").oninput=draw;draw()}

function pNovo(b,el){
  const P=window.DATA.products;
  const row=()=>`<div class="irow"><select class="ip">${P.map(p=>`<option value="${p.slug}">${E(p.name)}</option>`).join("")}</select><select class="iv"></select><input class="iq" type="number" min="1" value="1" aria-label="Quantidade"><input class="id" placeholder="Detalhes (nome, cores, tema…)"><button type="button" class="crm" aria-label="Remover linha">✕</button></div>`;
  b.innerHTML=`<form id="nf" class="adm-form"><div class="fld"><label>Cliente *</label><select id="nc" required><option value="">Selecione…</option>${custs.map(c=>`<option value="${c.id}" ${pre===c.id?"selected":""}>${E(c.name||"(sem nome)")} — ${E(c.email||"")}</option>`).join("")}</select></div>
   <div id="its">${row()}</div><button type="button" class="pill" id="addr">+ Adicionar item</button>
   <div class="ogrid"><div class="fld"><label>Total (R$) *</label><input id="nt" type="number" step="0.01" min="0" required></div><div class="fld"><label>Observações</label><input id="nn"></div></div>
   <p class="err" id="ne"></p><button class="btn sm">Criar pedido</button></form>`;
  const fill=r=>{const p=P.find(x=>x.slug===r.querySelector(".ip").value);r.querySelector(".iv").innerHTML=p.variations.map(v=>`<option value="${v.id}">${E(v.name)} — ${R(v.price)}</option>`).join("");if(p.minQuantity>1)r.querySelector(".iq").value=p.minQuantity};
  const calc=()=>{let t=0;b.querySelectorAll(".irow").forEach(r=>{const p=P.find(x=>x.slug===r.querySelector(".ip").value),v=p.variations.find(x=>x.id===r.querySelector(".iv").value);t+=(v?v.price:0)*(+r.querySelector(".iq").value||1)});b.querySelector("#nt").value=t.toFixed(2)};
  const wire=r=>{fill(r);r.querySelector(".ip").onchange=()=>{fill(r);calc()};r.querySelector(".iv").onchange=calc;r.querySelector(".iq").oninput=calc;r.querySelector(".crm").onclick=()=>{if(b.querySelectorAll(".irow").length>1){r.remove();calc()}}};
  b.querySelectorAll(".irow").forEach(wire);calc();
  b.querySelector("#addr").onclick=()=>{const t=document.createElement("div");t.innerHTML=row();const r=t.firstChild;b.querySelector("#its").appendChild(r);wire(r);calc()};
  b.querySelector("#nf").onsubmit=async e=>{e.preventDefault();const ne=b.querySelector("#ne");ne.textContent="";
    const items=[...b.querySelectorAll(".irow")].map(r=>{const p=P.find(x=>x.slug===r.querySelector(".ip").value),v=p.variations.find(x=>x.id===r.querySelector(".iv").value);return{productName:p.name,variationName:v.name,quantity:+r.querySelector(".iq").value||1,unitPrice:v.price,details:r.querySelector(".id").value.trim()}});
    if(!b.querySelector("#nc").value){ne.textContent="Escolha a cliente.";return}
    try{const code=await rpc("admin_create_order",{p_user:b.querySelector("#nc").value,p_items:items,p_total:+b.querySelector("#nt").value,p_notes:b.querySelector("#nn").value.trim()});
      toast(`Pedido ${code} criado 💖`);pre=null;tab="pedidos";render(el)}catch(x){ne.textContent=x.message||"Erro";fail(x)}}}
window.ADMIN={render};
})();
