// Varredura 29/12/2026: (1) a comparação entre fábricas bloqueia tecido que não alcança a largura, como o cálculo normal;
// (2) a proposta mostra nome/detalhamento como texto (não vira código na página).
// Uso: node testes/calculos/teste_comparacao_proposta.js
const { JSDOM, VirtualConsole } = require('./node_modules/jsdom'); const path = require('path');
(async () => {
  const a = path.resolve(__dirname, '../../index.html'); const vc = new VirtualConsole(); const erros = [];
  vc.on('jsdomError', e => { const m = String(e.message || e); if (!/Could not load|fonts|CSS|navigation/i.test(m)) erros.push(m); });
  const d = await JSDOM.fromFile(a, { runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, virtualConsole: vc, url: 'file://' + a,
    beforeParse(w) { w.alert = m => { w.__al = m; }; w.confirm = () => true; w.Element.prototype.scrollIntoView = () => {}; w.scrollTo = () => {}; w.fetch = async () => ({ ok: true, json: async () => [], text: async () => '' }); } });
  await new Promise(r => d.window.addEventListener('load', r)); await new Promise(r => setTimeout(r, 300));
  const r = d.window.eval(`(()=>{const k='CORTINAS|CORTINA ROLÔ|TRANSLÚCIDA';const [cat,prod,fam]=k.split('|');irParaTab('calc');
    Object.assign(STATE,{fab:'real',cat,prod,fam,col:Object.keys(DB_REAL[k].cols)[0],w:2.4,h:2.0,qty:1,ambiente:'Sala'});STATE.tubo=getTuboReal(2.4,2.0);calcular();
    toggleCompare();const s=document.getElementById('cmp-col');
    s.value=Object.keys(DB_DECORE[k].cols).find(c=>DB_DECORE[k].cols[c].fw<2.4);window.__al=null;runCompare();
    const bloqueou=/não atende 2.4m/.test(window.__al||'') && document.getElementById('cmp-results').style.display==='none';
    s.value=Object.keys(DB_DECORE[k].cols).find(c=>!(DB_DECORE[k].cols[c].fw<2.4));window.__al=null;runCompare();
    const larga=!window.__al && document.getElementById('cmp-results').style.display==='grid';
    document.getElementById('cli-nome').value='Ana <img src=x onerror=alert(1)>';document.getElementById('cli-tel').value='81 9999-0000';
    CART=[Object.assign({},STATE.lastResult,{id:1,detail:'COR: BRANCO <b>teste</b>',avista:100,tabela:118,cartao:112})];
    window.__al=null;try{gerarProposta()}catch(e){return {erro:e.message}}const al=window.__al;const pd=(document.getElementById('proposta-doc')||{}).innerHTML||'';
    const h=document.body.innerHTML; return {al,pd:pd.length,trecho:(pd.match(/Ana[^<]{0,40}/)||[''])[0],bloqueou,larga,semImg:!/<img src="x"/.test(h)&&/Ana &lt;img/.test(h),semB:/BRANCO &lt;b&gt;teste/.test(h)};})()`);
  console.log(r, 'erros JS:', erros);
  const ok = r.bloqueou && r.larga && r.semImg && r.semB && !erros.length;
  console.log(ok ? 'TUDO CERTO' : 'FALHOU'); process.exit(ok ? 0 : 1);
})();
