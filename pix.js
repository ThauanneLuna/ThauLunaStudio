/* Pix "copia e cola" (BR Code estático, padrão do Banco Central). Gera o código no navegador. */
(()=>{
const f=(id,v)=>id+String(v.length).padStart(2,"0")+v;
const clean=(s,n)=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^A-Za-z0-9 .\-]/g,"").trim().toUpperCase().slice(0,n);
function crc16(str){let c=0xFFFF;for(let i=0;i<str.length;i++){c^=str.charCodeAt(i)<<8;for(let j=0;j<8;j++)c=(c&0x8000)?((c<<1)^0x1021):(c<<1);c&=0xFFFF}return c.toString(16).toUpperCase().padStart(4,"0")}
function payload({key,name,city,amount,txid}){
  const k=String(key||"").trim();
  const body=f("00","01")+f("01","11")+f("26",f("00","br.gov.bcb.pix")+f("01",k))+f("52","0000")+f("53","986")
    +(amount>0?f("54",Number(amount).toFixed(2)):"")+f("58","BR")+f("59",clean(name,25)||"LOJA")+f("60",clean(city,15)||"BRASIL")
    +f("62",f("05",String(txid||"***").replace(/[^A-Za-z0-9]/g,"").slice(0,25)||"***"))+"6304";
  return body+crc16(body);
}
window.PIXLIB={payload,crc16};
if(typeof module!=="undefined")module.exports=window.PIXLIB;
})();
