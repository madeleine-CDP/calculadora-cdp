// Impostos da Real (IPI + ICMS-ST), 29/12/2026.
// Uso: node teste_impostos_real.js <index.html NOVO> [index.html ANTIGO, para a tabela antes × depois]
// 1) Confere o exemplo do portal da Real (CDP-0039): 1,14 × 1,16 da Horizontal 25mm Básico Color Normal
//    = R$ 159,28 de custo por peça, e as 10 peças (9 × 1,14×1,16 + 1 × 1,14×1,18) = R$ 1.595,55.
// 2) Mostra à vista antes × depois nos casos de sempre (só a horizontal/PVC da Real deve mudar).
const { JSDOM, VirtualConsole } = require('jsdom'); const path = require('path');
async function carregar(arquivo){ const erros=[]; const vc=new VirtualConsole(); vc.on('jsdomError',e=>{const m=String(e&&(e.message||e)); if(!/Could not load link|fonts|CSS/i.test(m)) erros.push(m);});
  const dom=await JSDOM.fromFile(arquivo,{runScripts:'dangerously',resources:'usable',pretendToBeVisual:true,virtualConsole:vc,url:'file://'+path.resolve(arquivo),
    beforeParse(w){ w.alert=()=>{}; w.fetch=async()=>({ok:true,json:async()=>[],text:async()=>''}); w.navigator.serviceWorker=undefined; }});
  await new Promise(r=>dom.window.addEventListener('load',r)); await new Promise(r=>setTimeout(r,300)); return {w:dom.window,erros}; }
const calc=(w,fab,k,col,m,qty)=>JSON.parse(w.eval(`(()=>{const [cat,prod,fam]=${JSON.stringify(k)}.split('|'); Object.assign(STATE,{fab:${JSON.stringify(fab)},cat,prod,fam,col:${JSON.stringify(col)},w:${m[0]},h:${m[1]},qty:${qty||1},ambiente:'T'}); try{updateChips();}catch(e){} STATE.lastResult=null; try{calcular();}catch(e){return JSON.stringify({erro:e.message})} const r=STATE.lastResult; return JSON.stringify(r?{custo:r.totalUnitario,total:r.totalGeral,avista:r.avista,tabela:r.tabela,cartao:r.cartao,ipi:r.impostoIPI,st:r.impostoST,base:r.subtDesconto}:null);})()`));
const r2=x=>Math.round(x*100)/100;
(async()=>{
  const [nova,antiga]=process.argv.slice(2); const B=await carregar(nova); const A=antiga?await carregar(antiga):null;
  let falhas=0; const ok=(c,msg)=>{ console.log((c?'ok   ':'FALHA ')+msg); if(!c) falhas++; };
  const PH25='PERSIANAS|PERSIANA HORIZONTAL|25MM', COL='Básico Color Normal';
  const p1=calc(B.w,'real',PH25,COL,[1.14,1.16]);
  ok(r2(p1.base)===140.41 && r2(p1.ipi)===4.56 && r2(p1.st)===14.31, `peça 1,14×1,16: valor ${r2(p1.base)} · IPI ${r2(p1.ipi)} · ST ${r2(p1.st)} (portal 140,41 · 4,56 · 14,31)`);
  ok(r2(p1.custo)===159.28, `custo da peça 1,14×1,16 = ${r2(p1.custo)} (portal 159,28)`);
  const p2=calc(B.w,'real',PH25,COL,[1.14,1.18]);
  const dez=r2(p1.custo*9+p2.custo);
  ok(dez===1595.55, `10 peças do CDP-0039 = ${dez} (portal 1.595,55)`);
  const q3=calc(B.w,'real',PH25,COL,[1.14,1.16],3);
  ok(r2(q3.total)===r2(p1.custo*3), `quantidade 3 = 3 × peça (${r2(q3.total)})`);
  ok(q3.avista===Math.round(q3.total*2*0.975) && q3.tabela===Math.round(q3.avista/0.85) && q3.cartao===Math.round(q3.tabela*0.95), `markup igual ao de antes: à vista ${q3.avista} · tabela ${q3.tabela} · cartão ${q3.cartao}`);
  if(A){
    const casos=[['real','CORTINAS|CORTINA ROLÔ|BLACKOUT','BK Pinpoint',[1.60,1.80]],['dec','CORTINAS|CORTINA ROLÔ|BLACKOUT',null,[1.60,1.80]],
      ['real','CORTINAS|CORTINA ROMANA|BLACKOUT',null,[1.40,1.60]],['dec','CORTINAS|CORTINA ROMANA|BLACKOUT',null,[1.40,1.60]],
      ['real','PERSIANAS|PERSIANA VERTICAL|BLACKOUT',null,[2.00,1.80]],['real','PERSIANAS|PERSIANA VERTICAL|PVC',null,[2.00,1.80]],['dec','PERSIANAS|PERSIANA VERTICAL|PVC',null,[2.00,1.80]],
      ['real',PH25,COL,[1.14,1.16]],['real','PERSIANAS|PERSIANA HORIZONTAL|50MM — ALUMÍNIO',null,[1.20,1.40]],['real','PERSIANAS|PERSIANA HORIZONTAL|50MM — PVC',null,[1.20,1.40]],['real','PERSIANAS|PERSIANA HORIZONTAL|50MM — MADEIRA / BAMBU',null,[1.20,1.40]],
      ['dec',PH25,null,[1.14,1.16]],['real','CORTINAS|CORTINA ELEGANCE / DOUBLE VISION|TRANSLÚCIDA',null,[1.60,1.80]],['dec','CORTINAS|CORTINA ELEGANCE / DOUBLE VISION|TRANSLÚCIDA',null,[1.60,1.80]]];
    console.log('\nfábrica | produto | coleção | medida | à vista antes → depois');
    for(const [fab,k,c0,m] of casos){
      const col=c0||B.w.eval(`(()=>{const d=(${JSON.stringify(fab)}==='real'?DB_REAL:DB_DECORE)[${JSON.stringify(k)}]; return d?Object.keys(d.cols||{})[0]||'':''})()`);
      if(!col){ console.log('sem coleção: '+k); continue; }
      const a=calc(A.w,fab,k,col,m), b=calc(B.w,fab,k,col,m);
      console.log([fab==='real'?'Real':'Decore',k.split('|').slice(1).join(' '),col,m.join('×'),(a&&a.avista)+' → '+(b&&b.avista),(a&&b&&a.avista===b.avista)?'igual':'MUDOU'].join(' | '));
      if(fab==='dec') ok(a&&b&&a.avista===b.avista, 'Decore não muda: '+k.split('|')[1]+' '+k.split('|')[2]);
    }
  }
  ok(B.erros.length===0, 'erros de JavaScript: '+B.erros.length+(B.erros.length?' '+B.erros.slice(0,3).join(' | '):''));
  console.log(falhas?`\n${falhas} FALHA(S)`:'\nTUDO CERTO'); process.exit(falhas?1:0);
})();
