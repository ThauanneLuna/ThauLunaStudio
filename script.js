const {products,categories,boxThemes,paletteColors}=window.DATA;
const WA="5585987511775";
const brl=n=>n.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const $=id=>document.getElementById(id);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let cart=load("tl_cart",[]),fav=load("tl_fav",[]),onlyFav=false;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const from=p=>Math.min(...p.variations.map(v=>v.price));
const lineTotal=(p,v,q)=>p.extraUnit!=null&&p.minQuantity?v.price+Math.max(0,q-p.minQuantity)*(v.extra??p.extraUnit):v.price*q;
const T=i=>i.total??i.unitPrice*i.quantity;
const isPack=i=>{const p=products.find(x=>x.slug===i.slug);return !!(p&&p.extraUnit!=null)};
const open=(el)=>{el.hidden=false;$("overlay").hidden=false};
const closeAll=()=>{["modal","overlay"].forEach(i=>$(i).hidden=true)};
$("overlay").onclick=closeAll;
/* ---- Frete ----
   modo "desligado": carrinho como era antes (frete combinado no WhatsApp) — padrão até haver pesos e medidas reais
   modo "estimativa": tabela por região abaixo (valores provisórios, só para teste)
   modo "api": cotação real via backend/serverless (ver frete-backend/README.md); precisa de "endpoint" */
const FRETE={cepOrigem:"61814-901",modo:"desligado",endpoint:null};
/* Tabela do modo "estimativa" (edite os valores aqui; a 1ª regra que combinar vale) */
const FRETE_REGRAS=[
  {nome:"Pacatuba",valor:5,prazo:"1 a 2 dias úteis após a produção",uf:"CE",cidades:["pacatuba"]},
  {nome:"Grande Fortaleza",valor:10,prazo:"1 a 3 dias úteis após a produção",uf:"CE",cidades:["fortaleza","maracanau","maranguape","caucaia","eusebio","itaitinga","aquiraz","horizonte","pacajus","guaiuba","sao goncalo do amarante"]},
  {nome:"Interior do Ceará",valor:15,prazo:"3 a 6 dias úteis após a produção",ufs:["CE"]},
  {nome:"Nordeste",valor:20,prazo:"4 a 8 dias úteis após a produção",ufs:["MA","PI","RN","PB","PE","AL","SE","BA"]},
  {nome:"Outras regiões",valor:25,prazo:"5 a 10 dias úteis após a produção",ufs:"*"}
];
const semAcento=t=>String(t||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
const achaRegra=(uf,cidade)=>{const c=semAcento(cidade);return FRETE_REGRAS.find(r=>r.cidades?(r.uf===uf&&r.cidades.includes(c)):(r.ufs==="*"||r.ufs.includes(uf)))};
const fmtCep=v=>{const d=String(v).replace(/\D/g,"").slice(0,8);return d.length>5?d.slice(0,5)+"-"+d.slice(5):d};
let freteInfo=load("tl_frete",null);
async function cotarFreteApi(cep){
  if(!FRETE.endpoint)throw new Error("sem endpoint");
  const res=await fetch(FRETE.endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({
    cepOrigem:FRETE.cepOrigem.replace(/\D/g,""),cepDestino:cep,
    itens:cart.map(i=>({slug:i.slug,variacao:i.variationName,quantidade:i.quantity}))})});
  if(!res.ok)throw new Error("http "+res.status);
  const d=await res.json(),o=(d.opcoes||[]).filter(x=>Number.isFinite(x.valor)).sort((a,b)=>a.valor-b.valor)[0];
  if(!o)throw new Error("sem opções");
  return{nome:o.servico||"Frete",valor:o.valor,prazo:o.prazoDias?o.prazoDias+" dias úteis":"prazo a confirmar"};
}


document.addEventListener("keydown",e=>e.key==="Escape"&&closeAll());

const SIZES=["PP","P","M","G","GG"];
const typeOf=p=>/pulseira/.test(p.slug)?"Pulseiras":/chaveiro/.test(p.slug)?"Chaveiros":/box/.test(p.slug)?"Boxes":/polaroid/.test(p.slug)?"Polaroids":"Papelaria";
const sizeOf=p=>{const c=p.customizations.find(x=>x.key==="tamanho"&&x.options);const o=c?c.options.map(x=>x.split(" ")[0]):[];const n=p.name.match(/Mini|Big|Tradicional/);return n?[n[0]]:o};
const hasTheme=p=>p.customizations.some(c=>c.type==="theme"||c.key==="tema");
const hasColor=p=>p.customizations.some(c=>c.type==="color");
const F=()=>{const q=new URLSearchParams(location.search);return{q:q.get("q")||"",cat:q.get("cat")||"",tipo:q.get("tipo")||"",tamanho:q.get("tamanho")||"",tema:q.get("tema")||"",cor:q.get("cor")||"",ordem:q.get("ordem")||"relevancia"}};
function setF(k,v){const q=new URLSearchParams(location.search);v&&v!=="relevancia"?q.set(k,v):q.delete(k);history.replaceState(null,"",location.pathname+(q.toString()?"?"+q:"")+location.hash);render()}
function filtros(f){
  const types=[...new Set(products.map(typeOf))],sizes=[...SIZES,"Mini","Tradicional","Big"];
  const sel=(k,l,o)=>`<label class="ff"><span>${l}</span><select data-f="${k}"><option value="">Todos</option>${o.map(x=>`<option ${f[k]===x?"selected":""}>${esc(x)}</option>`).join("")}</select></label>`;
  $("filtros").innerHTML=sel("tipo","Tipo",types)+sel("tamanho","Tamanho",sizes)+sel("tema","Tema",boxThemes.filter(t=>t!=="Criar outro tema"))+sel("cor","Cor",paletteColors);
  $("filtros").querySelectorAll("select").forEach(el=>el.onchange=()=>setF(el.dataset.f,el.value));
}
const IC={"":'<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>',presentes:'<path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-3 0-4.500-3-2-3.500 2-.4 2 2.500 2 3.500zm0 0c3 0 4.500-3 2-3.500-2-.4-2 2.500-2 3.500z"/>',boxes:'<path d="M3 8l9-4 9 4v9l-9 4-9-4zM3 8l9 4 9-4M12 12v9"/>',acessorios:'<path d="M12 3l1.800 5.200L19 10l-5.200 1.800L12 17l-1.800-5.200L5 10l5.200-1.800zM18 16l.8 2.200L21 19l-2.200.8L18 22l-.8-2.200L15 19l2.200-.8z"/>'};
function chips(f){
  const items=[["","Todos"],...categories.map(c=>[c.slug,c.label])];
  $("chips").innerHTML=items.map(([s,l])=>`<button class="${s===f.cat&&!onlyFav?"on":""}" data-c="${s}"><span class="ico"><svg viewBox="0 0 24 24">${IC[s]||IC[""]}</svg></span>${l}</button>`).join("");
  $("chips").querySelectorAll("button").forEach(b=>b.onclick=()=>{onlyFav=false;setF("cat",b.dataset.c)});
}
function render(){
  const f=F();chips(f);filtros(f);
  if(document.activeElement!==$("q"))$("q").value=f.q;
  $("sort").value=f.ordem;
  let list=products.filter(p=>(onlyFav?fav.includes(p.slug):(!f.cat||p.categories.includes(f.cat)))
    &&(!f.q||(p.name+" "+p.tagline).toLowerCase().includes(f.q.toLowerCase()))
    &&(!f.tipo||typeOf(p)===f.tipo)&&(!f.tamanho||sizeOf(p).includes(f.tamanho))
    &&(!f.tema||hasTheme(p))&&(!f.cor||hasColor(p)));
  if(f.ordem==="menor")list.sort((a,b)=>from(a)-from(b));
  if(f.ordem==="maior")list.sort((a,b)=>from(b)-from(a));
  if(f.ordem==="nome")list.sort((a,b)=>a.name.localeCompare(b.name,"pt-BR"));
  $("count").textContent=`${list.length} ${list.length===1?"peça encontrada":"peças encontradas"}`;
  $("grid").innerHTML=list.map(p=>`<article class="card" data-s="${p.slug}">
    <div class="ph"><img src="${p.images?.[0]||"img/logo.png"}" alt="${esc(p.name)}" loading="lazy"><span class="badge">${typeOf(p)}</span>
    <button class="heart ${fav.includes(p.slug)?"on":""}" data-h="${p.slug}" aria-label="Favoritar">${fav.includes(p.slug)?"♥":"♡"}</button></div>
    <div class="b"><h3>${esc(p.name)}</h3><p>${esc(p.tagline)}</p><div class="pr"><span class="price"><small>a partir de</small>${brl(from(p))}</span><span class="add" aria-hidden="true">+</span></div></div></article>`).join("");
  $("empty").hidden=list.length>0;
  $("emptyMsg").textContent=onlyFav?"Você ainda não favoritou nenhuma peça. 💗":"Nada por aqui ainda. 🌙";
  $("clear").textContent=onlyFav?"Ver todas as peças":"Limpar filtros";
  $("favBtn").setAttribute("aria-pressed",onlyFav);$("favBtn").classList.toggle("on",onlyFav);$("bnFav").classList.toggle("on",onlyFav);
  $("grid").querySelectorAll(".card").forEach(c=>c.onclick=e=>{
    if(e.target.dataset.h){toggleFav(e.target.dataset.h);return}
    showProduct(c.dataset.s)});
  $("favCount").textContent=fav.length;
  $("cartCount").textContent=cart.reduce((a,i)=>a+i.quantity,0);
}
$("q").oninput=e=>{clearTimeout(window._t);window._t=setTimeout(()=>setF("q",e.target.value),300)};
$("sort").onchange=e=>setF("ordem",e.target.value);
$("filtBtn").onclick=()=>{const o=$("filtros").hidden;$("filtros").hidden=!o;$("filtBtn").setAttribute("aria-expanded",o)};
$("clear").onclick=()=>{onlyFav=false;history.replaceState(null,"",location.pathname+location.hash);render()};
document.querySelectorAll('.brand,.bnav a[href="#/"],#nav a[href="#/"]').forEach(a=>a.addEventListener("click",()=>{onlyFav=false;history.replaceState(null,"",location.pathname+location.hash);render();if(!location.hash||location.hash==="#/")scrollTo({top:0,behavior:"smooth"})}));
$("bnFav").onclick=()=>$("favBtn").click();$("bnCart").onclick=()=>$("cartBtn").click();
function toggleFav(s){fav=fav.includes(s)?fav.filter(x=>x!==s):[...fav,s];save("tl_fav",fav);render()}
$("favBtn").onclick=()=>{onlyFav=!onlyFav;render();scrollTo({top:0,behavior:"smooth"})};

function showProduct(slug){
  const p=products.find(x=>x.slug===slug),min=p.minQuantity||1;
  const f=p.customizations.map(c=>{
    const n=`c_${c.key}`,opt=c.optional||c.type==="color";
    const lab=`${esc(c.label)}${opt?"":" *"}`;
    if(c.type==="text")return`<div class="field"><label>${lab}</label><input name="${n}" maxlength="${c.maxLength||200}" placeholder="${esc(c.placeholder||"")}"></div>`;
    if(c.type==="color")return`<div class="field"><b>${lab}</b><div class="cols">${paletteColors.map(x=>`<label><input type="${c.multi?"checkbox":"radio"}" name="${n}" value="${x}">${x}</label>`).join("")}</div></div>`;
    const o=c.type==="theme"?boxThemes:c.options;
    return`<div class="field"><label>${lab}</label><select name="${n}"><option value="">Selecione…</option>${o.map(x=>`<option>${esc(x)}</option>`).join("")}</select></div>`}).join("");
  $("modal").innerHTML=`<button class="x" id="mx" aria-label="Fechar">✕</button>
   <img class="main" src="${p.images?.[0]||"img/logo.png"}" alt="${esc(p.name)}">
   <h2>${esc(p.name)}</h2><p>${esc(p.description)}</p>
   ${p.highlights?`<ul>${p.highlights.map(h=>`<li>${esc(h)}</li>`).join("")}</ul>`:""}
   ${p.dimensoesCaixa?`<p class="dim"><b>Dimensões da caixa</b><span>${p.dimensoesCaixa.comprimento} × ${p.dimensoesCaixa.largura} × ${p.dimensoesCaixa.altura} cm</span></p>`:""}
   <form id="pf"><div class="field"><b>Opção *</b>${p.variations.map((v,i)=>`<label class="opt"><input type="radio" name="v" value="${v.id}" ${i===0?"checked":""}><span>${esc(v.name)} — <b class="price">${brl(v.price)}</b>${v.description?`<small>${esc(v.description)}</small>`:""}</span></label>`).join("")}</div>
   ${f}
   ${p.includes?`<p><b>Inclui:</b> ${p.includes.map(esc).join(" · ")}</p>`:""}
   <div class="field"><label>Observações (opcional)</label><textarea name="notes" rows="2"></textarea></div>
   ${p.photosViaWhatsApp?`<p><small>📸 ${esc(p.photosViaWhatsApp)}</small></p>`:""}
   <div class="field"><b>Quantidade${min>1?` (mínimo ${min})`:""}</b><span class="qty"><button type="button" id="qm">−</button><b id="qv">${min}</b><button type="button" id="qp">+</button></span></div>
   <p class="tot">Total: <b id="tp"></b>${p.extraUnit!=null?` <small id="tn"></small>`:""}</p>
   <p class="err" id="err"></p><button class="btn" type="submit">Adicionar ao carrinho</button></form>`;
  let q=min;
  const upd=()=>{const v=p.variations.find(x=>x.id===new FormData($("pf")).get("v"));$("tp").textContent=brl(lineTotal(p,v,q));if($("tn"))$("tn").textContent=`(${min} unidades + ${brl(v.extra??p.extraUnit)} por unidade extra)`};
  $("qm").onclick=()=>{q=Math.max(min,q-1);$("qv").textContent=q;upd()};
  $("qp").onclick=()=>{q++;$("qv").textContent=q;upd()};
  $("pf").querySelectorAll("[name=v]").forEach(r=>r.onchange=upd);upd();
  $("mx").onclick=closeAll;
  $("pf").onsubmit=e=>{
    e.preventDefault();const fd=new FormData(e.target),custom={};
    for(const c of p.customizations){
      const vals=fd.getAll(`c_${c.key}`).map(s=>String(s).trim()).filter(Boolean);
      if(!vals.length&&!(c.optional||c.type==="color")){$("err").textContent=`Preencha: ${c.label}`;return}
      if(vals.length)custom[c.label]=vals.join(", ");
    }
    const v=p.variations.find(x=>x.id===fd.get("v"));
    cart.push({id:Date.now(),slug:p.slug,productName:p.name,variationName:v.name,unitPrice:v.price,quantity:q,total:lineTotal(p,v,q),customizations:custom,notes:String(fd.get("notes")||"").trim(),photos:!!p.photosViaWhatsApp});
    save("tl_cart",cart);render();showCart();
  };
  open($("modal"));
}

const cartImg=i=>{const p=products.find(x=>x.slug===i.slug);return(p&&p.images&&p.images[0])||"img/logo.png"};
const TRASH='<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V4h6v3"/></svg>';
const CART_SKEL=()=>`<div class="cartpg">${STEPS(0)}<h1>Seu carrinho <small id="ccount"></small></h1><div class="cgrid"><section id="cartItems" class="cl"></section><aside id="cartFoot" class="cr"></aside></div></div>`;
function showCart(){if(location.hash==="#/carrinho")paintCart();else location.hash="#/carrinho"}
function confirmRemove(id){const it=cart.find(x=>x.id==id);if(!it)return;
  const w=document.createElement("div");w.className="sheet-bg";
  w.innerHTML=`<div class="sheet" role="dialog" aria-modal="true"><h3>Remover do carrinho?</h3><div class="sit"><img src="${cartImg(it)}" alt=""><div><b>${esc(it.productName)}</b><p>${esc(it.variationName)}</p><span class="price">${brl(T(it))}</span></div></div><div class="srow"><button class="pill" data-x>Cancelar</button><button class="btn" data-ok>Sim, remover</button></div></div>`;
  document.body.appendChild(w);const close=()=>w.remove();
  w.onclick=e=>{if(e.target===w)close()};w.querySelector("[data-x]").onclick=close;
  w.querySelector("[data-ok]").onclick=()=>{cart=cart.filter(x=>x.id!=id);save("tl_cart",cart);close();render();showCart()}}
function sendOrder(n,c,o,payLine){const total=cart.reduce((a,i)=>a+T(i),0);
    const L=["*🌙 Novo pedido — Thau Luna Studio*","",`*Nome:* ${n}`,`*Cidade / CEP:* ${c}`];
    if(o)L.push(`*Observações gerais:* ${o}`);
    L.push("","*Produtos:*");
    cart.forEach((i,k)=>{L.push(`\n${k+1}. ${i.productName} — ${i.variationName}`,`   Quantidade: ${i.quantity}`,isPack(i)?`   Valor: ${brl(T(i))} (${products.find(x=>x.slug===i.slug).minQuantity} un. + ${brl(products.find(x=>x.slug===i.slug).variations.find(x=>x.name===i.variationName).extra??products.find(x=>x.slug===i.slug).extraUnit)} por unidade extra)`:`   Valor unitário: ${brl(i.unitPrice)}`,`   Subtotal: ${brl(T(i))}`);
      const cs=Object.entries(i.customizations).map(([k,v])=>`    • ${k}: ${v}`).join("\n");
      if(cs)L.push(`   Personalizações:\n${cs}`);if(i.notes)L.push(`   Observações: ${i.notes}`)});
    L.push("",`*Total:* ${brl(total)}`);
    if(FRETE.modo!=="desligado"&&freteInfo&&freteInfo.cep===c.replace(/\D/g,""))L.push(`*Frete${FRETE.modo==="api"?"":" estimado"} (${freteInfo.regra} — ${freteInfo.local}):* ${brl(freteInfo.valor)}`,`*Total com frete${FRETE.modo==="api"?"":" (estimado)"}:* ${brl(total+freteInfo.valor)}`);
    if(payLine)L.push("",payLine);
    const ph=cart.filter(i=>i.photos);
    if(ph.length){L.push("","*📸 Fotos que vou enviar nesta conversa:*");ph.forEach(i=>L.push(`• ${i.productName} — ${i.variationName}: ${i.quantity} foto(s)`))}
    window.open(`https://wa.me/${WA}?text=${encodeURIComponent(L.join("\n"))}`,"_blank");
}

let ckData=null;
const PXC=window.TL_CONFIG||{},PIXOK=!!PXC.PIX_KEY&&PXC.PIX_NO_CARRINHO===true;
const STEPS=n=>`<ol class="steps">${["Carrinho","Pagamento","Confirmação"].map((t,i)=>`<li class="${i<n?"sdone":i===n?"on":""}">${t}</li>`).join("")}</ol>`;
function freteVal(c){return FRETE.modo!=="desligado"&&freteInfo&&freteInfo.cep===c.replace(/\D/g,"")?freteInfo.valor:0}
function showPay(n,c,o){
  ckData={n,c,o};const v=document.getElementById("view"),total=cart.reduce((a,i)=>a+T(i),0),fv=freteVal(c),amount=total+fv;
  const txid="TL"+Date.now().toString(36).toUpperCase()+Math.random().toString(36).slice(2,5).toUpperCase();
  const code=window.PIXLIB.payload({key:PXC.PIX_KEY,name:PXC.PIX_NAME,city:PXC.PIX_CITY,amount,txid});
  v.innerHTML=`<div class="cartpg paypg">${STEPS(1)}<h1>Pagamento</h1><div class="paygrid">
    <div class="pixcard"><div class="pc-top"><b>Pix</b><span>${esc(PXC.PIX_NAME||"Thau Luna Studio")}</span></div><div class="qrbox" id="qrbox"></div><div class="pc-amt">${brl(amount)}</div></div>
    <div class="paydet"><h2>Pague com Pix</h2>
      <dl class="sum"><div><dt>Produtos</dt><dd>${brl(total)}</dd></div>${fv?`<div><dt>Frete</dt><dd>${brl(fv)}</dd></div>`:`<div><dt>Frete</dt><dd>Entrega opcional · combinada no WhatsApp</dd></div>`}<div class="tt"><dt>Total no Pix</dt><dd>${brl(amount)}</dd></div></dl>
      <label class="fl" for="pixcode">Pix copia e cola</label><textarea id="pixcode" rows="3" readonly>${code}</textarea>
      <button class="btn" id="cpy" type="button">Copiar código</button>
      <ol class="how"><li>Abra o app do seu banco e escolha <b>Pix</b>.</li><li>Leia o QR Code ou use <b>Pix copia e cola</b>.</li><li>Confira o valor, pague e toque no botão abaixo para enviar o comprovante.</li></ol>
      <button class="btn dark" id="paid" type="button">Já paguei — enviar comprovante</button>
      <button class="pill wide" id="backc" type="button">← Voltar ao carrinho</button></div></div></div>`;
  const qb=document.getElementById("qrbox");
  if(window.QRCode){try{new QRCode(qb,{text:code,width:196,height:196,correctLevel:QRCode.CorrectLevel.M})}catch{qb.textContent="Use o código ao lado"}}else qb.textContent="Use o código copia e cola";
  document.getElementById("cpy").onclick=async()=>{const t=document.getElementById("pixcode");try{await navigator.clipboard.writeText(code)}catch{t.select();document.execCommand("copy")}toast("Código Pix copiado 💖")};
  document.getElementById("backc").onclick=()=>{v.innerHTML=CART_SKEL();paintCart()};
  document.getElementById("paid").onclick=()=>{sendOrder(n,c,o,`*💸 Pagamento:* Pix de ${brl(amount)} (código ${txid}) — estou enviando o comprovante nesta conversa.`);showDone()};
  scrollTo(0,0)}
function showDone(){document.getElementById("view").innerHTML=`<div class="cartpg">${STEPS(2)}<div class="done"><h1>Quase pronto!</h1><p>Abrimos o WhatsApp com o seu pedido. Mande o comprovante por lá e, assim que a Thau confirmar o pagamento, seu pedido entra em produção.</p><a class="btn go" href="#/">Voltar ao catálogo</a> <button class="pill" id="clr" type="button">Esvaziar carrinho</button></div></div>`;
  document.getElementById("clr").onclick=()=>{cart=[];ckData=null;save("tl_cart",cart);render();location.hash="#/";toast("Carrinho esvaziado.")}}
function paintCart(){
  const total=cart.reduce((a,i)=>a+T(i),0),n=cart.reduce((a,i)=>a+i.quantity,0),fOn=FRETE.modo!=="desligado"&&freteInfo;
  const cc=document.getElementById("ccount");if(cc)cc.textContent=n?`(${n} ${n===1?"item":"itens"})`:"";
  $("cartItems").innerHTML=cart.length?`<div class="chead"><span>Produto</span><span>Preço</span><span>Qtd</span><span>Total</span></div>`+cart.map(i=>`<article class="cit"><img class="cimg" src="${cartImg(i)}" alt="">
    <div class="cinf"><h3>${esc(i.productName)}</h3><p class="cvar">${esc(i.variationName)}</p>${Object.entries(i.customizations).map(([k,v])=>`<small>${esc(k)}: ${esc(v)}</small>`).join("")}${i.notes?`<small>Obs: ${esc(i.notes)}</small>`:""}</div>
    <span class="cprice">${brl(T(i)/i.quantity)}</span>
    <span class="qty"><button data-d="${i.id}:-1" aria-label="Diminuir">−</button><b>${i.quantity}</b><button class="plus" data-d="${i.id}:1" aria-label="Aumentar">+</button></span>
    <b class="ctot">${brl(T(i))}</b><button class="crm" data-r="${i.id}" aria-label="Remover ${esc(i.productName)}">${TRASH}</button></article>`).join(""):`<div class="cempty"><p>Seu carrinho está vazio.</p><a class="btn go" href="#/">Ver o catálogo</a></div>`;
  $("cartFoot").innerHTML=cart.length?`<h2>Resumo</h2>
    <dl class="sum"><div><dt>Subtotal</dt><dd>${brl(total)}</dd></div><div><dt>Frete</dt><dd id="sfrete">${fOn?brl(freteInfo.valor):"Entrega opcional · combinada no WhatsApp"}</dd></div><div class="tt"><dt>Total</dt><dd id="stot">${brl(total+(fOn?freteInfo.valor:0))}</dd></div></dl>
    <div class="field"><label for="fn">Seu nome *</label><input id="fn" autocomplete="name"></div>
    <div class="field"><label for="fc">Cidade / CEP *</label><input id="fc" inputmode="text" autocomplete="postal-code" value="${FRETE.modo!=="desligado"&&freteInfo?esc(fmtCep(freteInfo.cep)):""}">${FRETE.modo!=="desligado"?`<button type="button" class="pill" id="fcalc">Calcular frete pelo CEP</button><div class="fres" id="fres" aria-live="polite"></div>`:""}</div>
    <div class="field"><label for="fo">Observações gerais</label><textarea id="fo" rows="2"></textarea></div>
    <label class="chk"><input type="checkbox" id="fterms"><span>Li e concordo com os <a href="#/politicas/termos">Termos e Condições de Compra</a> e com as demais <a href="#/politicas">Políticas da Loja</a>.</span></label>
    <p class="err" id="ferr"></p>${PIXOK?'<a class="btn" id="pay" href="#">Continuar para o pagamento</a><a class="pill wide" id="send" href="#">Combinar pelo WhatsApp</a>':'<a class="btn" id="send" href="#">Finalizar pelo WhatsApp</a>'}<a class="lnk2" href="#/">Continuar comprando</a>
    <svg class="bagbg" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 016 0v2"/></svg>`:"";
  $("cartItems").querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{const[id,d]=b.dataset.d.split(":");const it=cart.find(x=>x.id==id);const pr=products.find(x=>x.slug===it.slug),vv=pr.variations.find(x=>x.name===it.variationName);it.quantity=Math.max(pr.minQuantity||1,it.quantity+ +d);it.total=lineTotal(pr,vv,it.quantity);save("tl_cart",cart);render();showCart()});
  $("cartItems").querySelectorAll("[data-r]").forEach(b=>b.onclick=()=>confirmRemove(b.dataset.r));
  const paintFrete=()=>{
    const sf=$("sfrete"),stt=$("stot");if(sf&&stt){const v=freteInfo?freteInfo.valor:null;sf.textContent=v!=null?brl(v):"Entrega opcional · combinada no WhatsApp";stt.textContent=brl(total+(v||0))}
    const r=$("fres");if(!r)return;
    if(!freteInfo){r.innerHTML="";return}
    r.innerHTML=`<p>Entrega para <b>${esc(freteInfo.local)}</b> · ${esc(freteInfo.regra)}</p><p>Frete${FRETE.modo==="api"?"":" estimado"}: <b>${brl(freteInfo.valor)}</b> <small>(${esc(freteInfo.prazo)})</small></p><p><b>Total com frete: ${brl(total+freteInfo.valor)}</b></p><small>${FRETE.modo==="api"?"O frete final é confirmado no WhatsApp.":"Valor estimado por região; o frete final é confirmado no WhatsApp."}</small>`};
  if(cart.length&&FRETE.modo!=="desligado"){
    paintFrete();
    $("fc").addEventListener("input",()=>{const d=$("fc").value.replace(/\D/g,"");if(d.length&&/^[\d\s-]+$/.test($("fc").value))$("fc").value=fmtCep(d)});
    $("fcalc").onclick=async()=>{
      const cep=$("fc").value.replace(/\D/g,""),r=$("fres"),b=$("fcalc");
      if(cep.length!==8){r.innerHTML='<p class="err">Digite o CEP com 8 números para calcular o frete.</p>';return}
      b.disabled=true;b.textContent="Calculando...";
      try{
        const res=await fetch("https://viacep.com.br/ws/"+cep+"/json/");
        if(!res.ok)throw 0;const d=await res.json();
        if(d.erro){freteInfo=null;save("tl_frete",null);r.innerHTML='<p class="err">Não encontrei esse CEP. Confira os números ou finalize pelo WhatsApp que o frete é informado lá.</p>';return}
        const g=FRETE.modo==="api"?await cotarFreteApi(cep):achaRegra(d.uf,d.localidade);
        freteInfo={cep,local:d.localidade+" - "+d.uf,regra:g.nome,valor:g.valor,prazo:g.prazo};
        save("tl_frete",freteInfo);paintFrete();
      }catch{r.innerHTML='<p class="err">Não consegui calcular agora. Finalize pelo WhatsApp que o frete é informado lá.</p>'}
      finally{b.disabled=false;b.textContent="Calcular frete pelo CEP"}
    };
  }
  if(cart.length&&$("pay"))$("pay").onclick=e=>{e.preventDefault();const n=$("fn").value.trim(),c=$("fc").value.trim();
    if(!n||!c){$("ferr").textContent="Informe seu nome e cidade/CEP.";return}
    if(!$("fterms").checked){$("ferr").textContent="Marque que você concorda com os termos para continuar.";return}
    showPay(n,c,$("fo").value.trim())};
  if(cart.length)$("send").onclick=e=>{
    e.preventDefault();const n=$("fn").value.trim(),c=$("fc").value.trim();
    if(!n||!c){$("ferr").textContent="Informe seu nome e cidade/CEP.";return}
    if(!$("fterms").checked){$("ferr").textContent="Marque que você concorda com os termos para continuar.";return}
    sendOrder(n,c,$("fo").value.trim(),"");
  };
  if(ckData&&$("fn")){$("fn").value=ckData.n;$("fc").value=ckData.c;$("fo").value=ckData.o;$("fterms").checked=true}
}
$("cartBtn").onclick=()=>showCart();
const PH="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 5"><rect width="4" height="5" fill="#f6dcdc"/><path d="M2.6 1.2a1.3 1.3 0 100 2.6 1.1 1.1 0 010-2.600z" fill="#fff8f2"/></svg>');
addEventListener("error",e=>{const i=e.target;if(!i||i.tagName!=="IMG"||i.dataset.fb)return;i.dataset.fb=1;
  if(i.closest(".brand")){const t=document.createElement("span");t.className="brand-t";t.textContent="Thau Luna Studio";i.replaceWith(t)}
  else{i.src=PH;i.classList.add("img-fb")}},true);
render();

/* ---- Rotas (hash) ---- */
/* E-mail oficial: só aparece se TL_CONFIG.EMAIL_OFICIAL estiver preenchido */
function fillEmail(root){const m=((window.TL_CONFIG||{}).EMAIL_OFICIAL||"").trim();
  root.querySelectorAll("[data-email-wrap]").forEach(w=>{if(!m)return;const a=w.querySelector("[data-email]");a.textContent=m;a.href="mailto:"+m;w.hidden=false});
  const f=root===document?document.getElementById("ftEmail"):null;if(f&&m){f.textContent="E-mail · "+m;f.href="mailto:"+m;f.hidden=false}}
fillEmail(document);
window.route=function(){
  const h=decodeURIComponent(location.hash||"");let r=h.startsWith("#/")?h.slice(2).replace(/\/$/,""):"";
  const home=document.getElementById("home"),v=document.getElementById("view");
  closeAll();
  if(r==="sobre"){location.replace("https://thauanneluna.github.io/siteinstitucionalthau/");return}
  if(r.startsWith("politicas/")){window.__polGo=r.slice(10);r="politicas"}
  if(!r){home.hidden=false;v.hidden=true;document.title="Thau Luna Studio — Onde cada detalhe conta!";return}
  home.hidden=true;v.hidden=false;scrollTo(0,0);
  const A=window.ACCOUNT,acc={entrar:A.entrar,conta:A.conta,pedidos:A.pedidos,"reset-password":A.reset,admin:el=>window.ADMIN.render(el)};
  if(r==="carrinho"){v.innerHTML=CART_SKEL();paintCart();document.title="Carrinho — Thau Luna Studio";return}
  if(acc[r])acc[r](v);
  else if(window.PAGES[r]){v.innerHTML=window.PAGES[r];fillEmail(v);if(r==="politicas"){document.title="Políticas da Loja — Thau Luna Studio";const g=({termos:1,privacidade:1,trocas:1,entrega:1,envio:1})[window.__polGo]?(window.__polGo==="envio"?"entrega":window.__polGo):null;window.__polGo=null;const t=g&&document.getElementById("doc-"+g);if(t)requestAnimationFrame(()=>t.scrollIntoView({behavior:"instant",block:"start"}))}}
  else v.innerHTML='<div class="page c"><h1>Página não encontrada</h1><p><a href="#/">Voltar ao catálogo</a></p></div>';
};
addEventListener("hashchange",window.route);
window.route();

/* ---- Menu hambúrguer (celular) ---- */
(()=>{const b=document.getElementById("menuBtn"),n=document.getElementById("nav");
const set=o=>{n.classList.toggle("open",o);b.setAttribute("aria-expanded",o);b.setAttribute("aria-label",o?"Fechar menu":"Abrir menu")};
b.onclick=()=>set(!n.classList.contains("open"));
n.addEventListener("click",e=>{if(e.target.closest("a"))set(false)});
addEventListener("hashchange",()=>set(false));
document.addEventListener("keydown",e=>{if(e.key==="Escape")set(false)});})();

/* ---- Luna's Library ---- */
(()=>{const L=window.TL_CONFIG||{},a=document.getElementById("libBtn");if(!a)return;
 if(L.LUNAS_LIBRARY_URL&&L.LUNAS_LIBRARY_READY){a.href=L.LUNAS_LIBRARY_URL;a.target="_blank";a.rel="noopener"}
 else{a.removeAttribute("href");a.setAttribute("aria-disabled","true");a.textContent="Em breve"}})();
