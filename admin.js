/* Painel da loja. A segurança está no banco (funções admin_* só rodam para admin); aqui é só a tela. */
(()=>{
const FL=["recebido","em_producao","embalado","enviado","entregue","cancelado"];
const lab=s=>(STATUS[s]||[s])[0];
const D=d=>new Date(d).toLocaleDateString("pt-BR",{day:"2-digit",month:"short",year:"numeric"});
const wa=p=>{const d=String(p||"").replace(/\D/g,"");return d?`https://wa.me/${d.length<=11?"55"+d:d}`:""};
const rpc=async(n,a)=>{const r=await sb.rpc(n,a);if(r.error)throw r.error;return r.data};
let tab="pedidos",filt="todos",q="",pre=null,orders=[],custs=[];
function ask(title,text,ok,fn){const w=document.createElement("div");w.className="sheet-bg";
  w.innerHTML=`<div class="sheet" role="dialog" aria-modal="true"><h3>${E(title)}</h3><p>${E(text)}</p><div class="srow"><button class="pill" data-x>Cancelar</button><button class="btn dang2" data-ok>${E(ok)}</button></div></div>`;
  document.body.appendChild(w);const c=()=>w.remove();w.onclick=e=>{if(e.target===w)c()};w.querySelector("[data-x]").onclick=c;w.querySelector("[data-ok]").onclick=async()=>{c();await fn()}}
const fail=x=>toast(/forbidden|42501/i.test(x.message||"")?"Sem permissão de admin.":/function|schema cache|could not find/i.test(x.message||"")?"O painel ainda não foi ativado no banco (rode o supabase-admin.sql).":"Erro: "+(x.message||x));

async function render(el){
  if(!sb){el.innerHTML=needCfg();return}
  if(!user){location.hash="#/entrar";return}
  el.innerHTML='<div class="adm"><p class="acc-load">Carregando…</p></div>';
  let ok=false;try{ok=(await sb.rpc("is_admin")).data===true}catch{}
  if(!ok){el.innerHTML='<div class="page c"><h1>Acesso restrito</h1><p>Esta área é só para quem administra a loja.</p><a class="btn go" href="#/">Voltar ao catálogo</a></div>';return}
  try{[orders,custs]=await Promise.all([rpc("admin_orders"),rpc("admin_customers")])}catch(x){el.innerHTML=`<div class="page c"><h1>Painel da loja</h1><p class="err">${E(/function|schema cache|could not find/i.test(x.message||"")?"O painel ainda não foi ativado no banco (rode o supabase-admin.sql).":x.message)}</p></div>`;return}
  paint(el)}

function paint(el){
  const cnt=s=>orders.filter(o=>o.status===s).length;
  el.innerHTML=`<div class="adm"><div class="adm-h"><div><span class="kick">Painel da loja</span><h1>Olá, admin</h1></div><a class="pill" href="#/conta">Minha conta</a></div>
  <div class="adm-stats"><div><b>${orders.length}</b><span>pedidos</span></div><div><b>${cnt("recebido")+cnt("em_producao")}</b><span>em andamento</span></div><div><b>${cnt("enviado")}</b><span>enviados</span></div><div><b>${custs.length}</b><span>clientes</span></div></div>
  <div class="adm-tabs" role="tablist">${[["pedidos","Pedidos"],["novo","Novo pedido"],["clientes","Clientes"]].map(([k,l])=>`<button role="tab" class="${tab===k?"on":""}" data-t="${k}">${l}</button>`).join("")}</div><div id="adBody"></div></div>`;
  el.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{tab=b.dataset.t;paint(el)});
  const body=el.querySelector("#adBody");({pedidos:pPed,novo:pNovo,clientes:pCli})[tab](body,el)}

function pPed(b,el){
  const list=orders.filter(o=>(filt==="todos"||o.status===filt)&&(!q||[o.order_code,o.customer_name,o.customer_email].join(" ").toLowerCase().includes(q.toLowerCase())));
  b.innerHTML=`<div class="adm-bar"><input id="aq" type="search" placeholder="Buscar por código, nome ou email" value="${E(q)}"><div class="chipsx">${["todos",...FL].map(s=>`<button class="${filt===s?"on":""}" data-f="${s}">${s==="todos"?"Todos":lab(s)}</button>`).join("")}</div></div>
  ${list.length?list.map(o=>`<article class="ord" data-id="${o.id}"><div class="oh"><b>${E(o.order_code)}</b><span>${D(o.created_at)}</span><b class="price">${R(o.total)}</b></div>
   <p class="cu"><b>${E(o.customer_name||"(sem nome)")}</b> · ${E(o.customer_email||"")}${o.customer_phone?` · <a href="${wa(o.customer_phone)}" target="_blank" rel="noopener">${E(o.customer_phone)}</a>`:""}</p>
   <ul>${(o.items||[]).map(x=>`<li>${x.quantity||1}× ${E(x.productName||"")}${x.variationName?` — ${E(x.variationName)}`:""}${x.details?`<small>${E(x.details)}</small>`:""}</li>`).join("")}</ul>
   <div class="ogrid"><div class="fld"><label>Status</label><select data-k="status">${FL.map(s=>`<option value="${s}" ${o.status===s?"selected":""}>${lab(s)}</option>`).join("")}</select></div>
   <div class="fld"><label>Transportadora</label><input data-k="carrier" value="${E(o.carrier||"")}"></div>
   <div class="fld"><label>Código de rastreio</label><input data-k="tracking_code" value="${E(o.tracking_code||"")}"></div>
   <div class="fld"><label>Link de rastreio</label><input data-k="tracking_url" value="${E(o.tracking_url||"")}" inputmode="url"></div>
   <div class="fld full"><label>Observações</label><input data-k="notes" value="${E(o.notes||"")}"></div></div>
   <div class="oact"><button class="btn sm" data-save>Salvar</button><button class="dang" data-del>Excluir</button></div></article>`).join(""):'<p class="adm-empty">Nenhum pedido por aqui.</p>'}`;
  b.querySelector("#aq").oninput=e=>{q=e.target.value;const p=e.target.selectionStart;pPed(b,el);const n=b.querySelector("#aq");n.focus();n.setSelectionRange(p,p)};
  b.querySelectorAll("[data-f]").forEach(x=>x.onclick=()=>{filt=x.dataset.f;pPed(b,el)});
  b.querySelectorAll(".ord").forEach(c=>{const id=c.dataset.id,g=k=>c.querySelector(`[data-k=${k}]`).value.trim();
    c.querySelector("[data-save]").onclick=async()=>{try{await rpc("admin_update_order",{p_id:id,p_status:g("status"),p_tracking_code:g("tracking_code"),p_tracking_url:g("tracking_url"),p_carrier:g("carrier"),p_notes:g("notes")});
      const o=orders.find(x=>x.id===id);Object.assign(o,{status:g("status"),tracking_code:g("tracking_code"),tracking_url:g("tracking_url"),carrier:g("carrier"),notes:g("notes")});toast("Pedido atualizado 💖")}catch(x){fail(x)}};
    c.querySelector("[data-del]").onclick=()=>ask("Excluir este pedido?","O pedido some também para a cliente. Não dá para desfazer.","Excluir",async()=>{try{await rpc("admin_delete_order",{p_id:id});orders=orders.filter(x=>x.id!==id);paint(el);toast("Pedido excluído.")}catch(x){fail(x)}})})}

function pCli(b){
  b.innerHTML=`<div class="adm-bar"><input id="cq" type="search" placeholder="Buscar cliente por nome ou email"></div><div id="cl"></div>`;
  const draw=()=>{const t=b.querySelector("#cq").value.toLowerCase();const l=custs.filter(c=>[c.name,c.email].join(" ").toLowerCase().includes(t));
    b.querySelector("#cl").innerHTML=l.length?l.map(c=>`<article class="cli"><div><b>${E(c.name||"(sem nome)")}</b><p>${E(c.email||"")}${c.phone?` · <a href="${wa(c.phone)}" target="_blank" rel="noopener">${E(c.phone)}</a>`:""}${c.city?` · ${E(c.city)}`:""}</p><small>Desde ${D(c.created_at)} · ${c.orders_count} ${c.orders_count==1?"pedido":"pedidos"}</small></div><button class="pill" data-n="${c.id}">Criar pedido</button></article>`).join(""):'<p class="adm-empty">Nenhum cliente encontrado.</p>';
    b.querySelectorAll("[data-n]").forEach(x=>x.onclick=()=>{pre=x.dataset.n;tab="novo";paint(b.closest("#view")||document.getElementById("view"))})};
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
    try{const code=await rpc("admin_create_order",{p_user:b.querySelector("#nc").value,p_items:items,p_total:+b.querySelector("#nt").value,p_notes:b.querySelector("#nn").value.trim()});
      toast(`Pedido ${code} criado 💖`);pre=null;tab="pedidos";render(el)}catch(x){ne.textContent=x.message||"Erro";fail(x)}}}
window.ADMIN={render};
})();
