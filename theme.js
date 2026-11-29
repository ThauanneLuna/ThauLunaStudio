/* Tema claro/escuro: respeita a escolha salva; sem escolha, segue o sistema. */
(()=>{
  const root=document.documentElement,KEY="tl-theme";
  const saved=()=>{try{const v=localStorage.getItem(KEY)||localStorage.getItem("ll-theme");return v==="dark"?"dark":(v==="light"||v==="sepia")?"light":null}catch(e){return null}};
  const sys=()=>matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";
  const apply=t=>{
    root.setAttribute("data-theme",t);
    const m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",t==="dark"?"#1b1216":"#FFF7F1");
    const b=document.getElementById("themeBtn");
    if(b){b.setAttribute("aria-pressed",String(t==="dark"));b.setAttribute("title",t==="dark"?"Usar modo claro":"Usar modo escuro");b.setAttribute("aria-label",t==="dark"?"Ativar modo claro":"Ativar modo escuro")}
  };
  apply(saved()||sys());
  document.addEventListener("DOMContentLoaded",()=>{
    apply(root.getAttribute("data-theme")||sys());
    const b=document.getElementById("themeBtn");
    if(b)b.addEventListener("click",()=>{
      const n=root.getAttribute("data-theme")==="dark"?"light":"dark";
      apply(n);try{localStorage.setItem(KEY,n)}catch(e){}
    });
  });
  try{matchMedia("(prefers-color-scheme: dark)").addEventListener("change",()=>{if(!saved())apply(sys())})}catch(e){}
})();
