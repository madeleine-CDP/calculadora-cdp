// ═══════════════════════════════════════════════════════
// PASTA DO ORÇAMENTO (Etapa C3b)
// Tela única do orçamento aberto: cliente + etapa, itens por ambiente, totais,
// "Adicionar item" (vai à calculadora e volta) e "Salvar e fechar" (volta à lista).
// Não mexe em nenhuma fórmula: só mostra o que já está no carrinho (CART).
// ═══════════════════════════════════════════════════════

function orcamentoAberto(){ return CART.length > 0 || !!EDITING_ORC_ID; }

// Pergunta antes de descartar alterações não salvas (o salvamento é manual, por "Salvar e fechar").
// Responde (Promise) true = pode sair · false = continua no orçamento.
// 💾 Salvar e sair · 🗑️ Sair sem salvar · ↩️ Continuar editando
function confirmarSairOrc(){
  if(!ORC_SUJO) return Promise.resolve(true);
  return new Promise(resolve => {
    let m = $('modal-sair');
    if(!m){
      m = document.createElement('div');
      m.id = 'modal-sair'; m.className = 'modal'; m.hidden = true;
      m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'modal-sair-titulo');
      m.innerHTML = `<div class="modal-fundo" data-r="ficar"></div>
        <div class="modal-caixa">
          <div class="modal-titulo" id="modal-sair-titulo">Sair do orçamento?</div>
          <div class="modal-corpo"><p>Você está saindo deste orçamento. Deseja salvar as alterações antes de sair?</p></div>
          <div class="sair-botoes">
            <button type="button" class="btn" data-r="salvar">Salvar e sair</button>
            <button type="button" class="btn-outline" data-r="descartar">Sair sem salvar</button>
            <button type="button" class="btn-outline sair-ficar" data-r="ficar">↩️ Continuar editando</button>
          </div>
        </div>`;
      document.body.appendChild(m);
    }
    const fechar = r => { m.hidden = true; m.onclick = null; document.removeEventListener('keydown', esc); resolve(r); };
    const esc = e => { if(e.key === 'Escape') fechar(false); };
    m.onclick = async e => {
      const b = e.target.closest('[data-r]'); if(!b) return;
      if(b.dataset.r === 'ficar') return fechar(false);
      if(b.dataset.r === 'descartar') return fechar(true);
      m.hidden = true;                        // salvar: as perguntas do salvamento aparecem por cima
      const ok = await salvarOrcamentoGravar();
      if(ok){ avisoSalvo(ok); fechar(true); } else fechar(false);
    };
    document.addEventListener('keydown', esc);
    m.hidden = false;
    const b = m.querySelector('[data-r="salvar"]'); if(b) b.focus();
  });
}

async function voltarParaLista(destino){
  if(!(await confirmarSairOrc())) return;
  limparOrcamentoEmAndamento();
  document.body.classList.remove('cli-aberto');
  const d = ['inicio', 'ret', 'agenda', 'gar', 'ped'].includes(destino) ? destino : 'hist';
  irParaTab(d);
  if(d === 'inicio') renderInicio(true); else if(d === 'ret') renderRetornos(true); else if(d === 'agenda') renderAgenda(true); else if(d === 'gar') renderGarantias(true); else if(d === 'ped') renderPedidos(); else renderHistory();
  window.scrollTo({top:0});
}

function abrirPasta(){
  pararEdicaoItem();               // voltou sem substituir → o item original fica como estava
  irParaTab('orc');
  renderPasta();
  window.scrollTo({top:0});
}

function orcEmEdicao(){ return HISTORY_CACHE.find(x => x.id === EDITING_ORC_ID) || null; }

function renderPasta(){
  syncCliente();
  const c = STATE.cliente || {};
  const e = orcEmEdicao();
  $('pasta-nome').textContent = c.nome || 'Cliente sem nome';
  $('pasta-sub').innerHTML = [
    e && e.numero ? '<strong>' + numCDP(e.numero) + '</strong>' : '<em>ainda não salvo</em>',
    [c.bairro, [c.cidade, c.uf].filter(v => v && v !== '-').join('/')].filter(v => v && v !== '-').map(escHtml).join(', '),
    c.tel ? escHtml(c.tel) : '',
    c.tiny ? 'Tiny #' + escHtml(c.tiny) : ''
  ].filter(Boolean).join(' · ');

  // etapa (fechado/perdido entram na C4; aqui só aparecem se o orçamento já estiver nelas)
  const atual = (e && e.etapa) || 'orcamento';
  const sel = $('pasta-etapa');
  sel.innerHTML = ETAPAS.filter(([id]) => (id !== 'fechado' && id !== 'perdido') || id === atual)
    .map(([id, nome]) => `<option value="${id}"${id===atual?' selected':''}>${nome}</option>`).join('');
  sel.disabled = !EDITING_ORC_ID;
  sel.title = EDITING_ORC_ID ? '' : 'Salve o orçamento primeiro para escolher a etapa';
  sel.className = 'etapa-' + atual;

  // visual profissional (etapa 5b): faixa "Próximo passo" com a mesma regra da lista e do Início
  const pp = $('pasta-prox');
  if(pp){
    const st = (e && typeof orcSituacao === 'function') ? orcSituacao(e) : null;
    if(!st || !st.prox || st.grupo === 'fim'){ pp.innerHTML = ''; pp.hidden = true; }
    else {
      pp.hidden = false; pp.className = 'pasta-prox s-' + st.cls;
      const acao = (e.etapa === 'orcamento' || e.etapa === 'pre_orcamento') ? `<button type="button" class="btn" onclick="abrirPropostaPasta()">${ic('proposta',16)} Gerar proposta</button>` : '';
      pp.innerHTML = `<span class="pp-ic">${ic(st.cls === 'atr' ? 'alerta' : 'relogio', 18)}</span><div><span class="selo s-${st.cls}">${escHtml(st.selo)}</span><b>Próximo passo: ${escHtml(st.prox)}</b></div>${acao}`;
    }
  }

  // sem nome do cliente: abre os dados do cliente sozinho
  if(!c.nome) document.body.classList.add('cli-aberto');
  $('pasta-dados').setAttribute('aria-expanded', document.body.classList.contains('cli-aberto'));

  // itens agrupados por ambiente
  const grupos = {};
  CART.forEach(item => { const amb = (item.ambiente || 'Sem ambiente').trim(); (grupos[amb] = grupos[amb] || []).push(item); });
  const nAmb = Object.keys(grupos).length;
  $('pasta-n').textContent = CART.length ? CART.length + (CART.length>1?' itens':' item') + ' · ' + nAmb + (nAmb>1?' ambientes':' ambiente') : '';

  $('pasta-lista').innerHTML = !CART.length
    ? '<div class="pasta-vazio">Nenhum item ainda.<br>Toque em <strong>Adicionar o primeiro item</strong> para calcular.</div>'
    : Object.entries(grupos).map(([amb, itens]) => {
        const temOp = itens.some(i => i.opcao);
        // Subtotal do ambiente: com opções mostra a faixa (da opção mais em conta à mais cara), não a soma de tudo
        const fx = temOp ? faixaAmbiente(itens) : null;
        const sub = itens.reduce((s,i)=>s+(i.avista||0),0);
        return `<div class="pasta-amb">
          <div class="pasta-amb-topo"><span>${ic('local',15)} ${escHtml(amb)} <em>· ${itens.length} ${itens.length>1?'itens':'item'}</em></span><span>${fx ? (fx.min === fx.max ? fmt(fx.min) : fmt(fx.min) + ' a ' + fmt(fx.max)) : fmt(sub)}</span></div>
          <label class="amb-opcional"><input type="checkbox" ${itens.some(i => i.ambienteOpcional) ? 'checked' : ''} ${orcTravado() ? 'disabled' : ''} onchange="mudarAmbOpcional('${escHtml(chaveAmb(amb))}', this.checked)"> Ambiente opcional <span>(o cliente pode não fazer)</span></label>
          ${blocosPorVao(itens)}
        </div>`;
      }).join('');

  document.querySelectorAll('#pasta-lista textarea').forEach(autoAltura);
  renderEvolucao();
  // Orçamento vazio: "Adicionar" vira o botão principal da tela
  const add = document.querySelector('.pasta-add');
  if(add){
    add.classList.toggle('principal', !CART.length);
    const txt = [...add.childNodes].find(n => n.nodeType === 3);
    if(txt) txt.textContent = CART.length ? 'Adicionar item a este orçamento' : 'Adicionar o primeiro item';
  }
  renderJornada();
  renderStatus();
  if(typeof renderContatoPasta === 'function') renderContatoPasta();
  renderEncerrar();
  const trav = orcTravado();
  document.body.classList.toggle('orc-travado', trav);
  document.querySelectorAll('#pasta-lista textarea').forEach(t => { t.readOnly = trav; });
  if(trav) $('pasta-etapa').disabled = true;
  $('pasta-salvar').innerHTML = ic('ok',17) + (trav && !ORC_SUJO ? ' Fechar' : ' Salvar e fechar');

  const tAv = CART.reduce((s,i)=>s+(i.avista||0),0);
  const tCa = CART.reduce((s,i)=>s+(i.cartao||0),0);
  const tTa = CART.reduce((s,i)=>s+(i.tabela||0),0);
  $('pasta-totais').style.display = CART.length ? '' : 'none';
  $('pasta-totais').innerHTML = `
    <div class="pasta-total-outros">
      <div><span>${ic('etiqueta',15)} Tabela</span><strong>${fmt(tTa)}</strong></div>
      <div><span>${ic('cartao',15)} Cartão</span><strong>${fmt(tCa)}</strong></div>
    </div>
    <div class="pasta-total-av"><span>${ic('dinheiro',16)} Total à vista / PIX</span><strong>${fmt(tAv)}</strong></div>
    ${(() => { const f = faixaTotais(CART); return f ? `<div class="pasta-faixa">${ic('info',15)} Com as opções: de <strong>${fmt(f.min)}</strong> a <strong>${fmt(f.max)}</strong> à vista · ${f.n} combinações. A soma acima inclui todas as alternativas.</div>` : ''; })()}`;
}

// ── Descritivo completo de um item (só lê o que o cálculo já guardou) ──
function numBR(v, casas){ return (Number(v)||0).toLocaleString('pt-BR', {minimumFractionDigits: casas, maximumFractionDigits: casas}); }
function linhasDescritivo(item){
  const f = item.full || {};
  const L = [];
  const fam = item.fam || f.fam;
  L.push(['Modelo', [item.prod || f.prod, fam].filter(Boolean).join(' · ')]);
  if(item.fab === 'cdp'){
    L.push(['Tecido', item.col || f.colLabel || '']);
  } else {
    L.push(['Coleção', item.col || f.colLabel || '']);
  }
  const w = item.w || f.w, h = item.h || f.h, qty = item.qty || f.qty || 1;
  if(w){
    let med = numBR(w,2) + (h ? ' × ' + numBR(h,2) : '') + ' m';
    if(item.fab === 'cdp' && !h) med = numBR(w,2) + ' m de largura';
    const area = f.usedArea || f.area;
    if(item.fab !== 'cdp' && area) med += '  (' + numBR(area,2) + ' m²' + (qty>1 ? ' por peça' : '') + ')';
    L.push(['Medidas', med]);
  }
  L.push(['Quantidade', qty + (qty>1 ? ' peças' : ' peça')]);
  if(f.tubo && f.tubo.label) L.push(['Tubo', f.tubo.label]);
  const acc = (f.acc && Array.isArray(f.acc.lines)) ? f.acc.lines.map(l => l.label).filter(Boolean) : [];
  if(f.reducao && !acc.some(a => /redu/i.test(a))) acc.push('Redução de peso');
  if(item.fab === 'cdp'){
    if(f.ilhosAplicado) acc.push('Ilhós');
    if(f.curvoAplicado) acc.push('Trilho curvo');
  }
  if(acc.length) L.push(['Acessórios', acc.join(' · ')]);
  const extras = (f.extras || []).map(e => e.desc).filter(Boolean);
  if(extras.length) L.push(['Adicionais', extras.join(' · ')]);
  return L.filter(([, v]) => v);
}

// Item calculado com uma tabela que não é mais a vigente → avisa para recalcular
function avisoTabelaItem(item){
  const atual = (typeof TABELAS_INFO !== 'undefined' && TABELAS_INFO[item.fab]) ? TABELAS_INFO[item.fab].tabela : null;
  // Impostos mudaram desde o cálculo (ex.: Real sem IPI/ICMS-ST antes de 29/12/2026): só avisa, não recalcula sozinho
  const impVelho = typeof impItemDesatualizado === 'function' && impItemDesatualizado(item);
  const avisoImp = impVelho ? `<div class="pasta-alerta">${ic('alerta',14)} Calculado ${item.fab === 'real' && !(item.full && item.full.impostoValor > 0) ? 'sem o IPI e o ICMS-ST da Real' : 'com impostos diferentes dos de agora'}: o custo real é maior. Toque em editar ${ic('editar',13)} e adicione de novo para recalcular.</div>` : '';
  if(!item.tabelaVer || !atual || item.tabelaVer === atual) return avisoImp;
  return avisoImp + `<div class="pasta-alerta">${ic('alerta',14)} Calculado com a tabela de ${escHtml(item.tabelaVer)}; a vigente agora é ${escHtml(atual)}. Toque em editar ${ic('editar',13)} e adicione de novo para recalcular.</div>`;
}

// ── Pasta organizada por Vão e Opção (12/11/2026) ──
// Dentro do ambiente: um bloco por vão; dentro do vão, os itens sem letra (entram sempre) e uma caixa por opção, com o total dela.
function blocosPorVao(itens){
  const vaos = [];
  itens.forEach(i => { const v = (i.vao || '').trim(); let g = vaos.find(x => x.chave === v.toLowerCase()); if(!g){ g = { chave: v.toLowerCase(), nome: v, itens: [] }; vaos.push(g); } g.itens.push(i); });
  const soUmSemNome = vaos.length === 1 && !vaos[0].nome;
  return vaos.map(g => {
    const fixos = g.itens.filter(i => !i.opcao);
    const letras = [...new Set(g.itens.filter(i => i.opcao).map(i => i.opcao))].sort();
    const corpo = fixos.map(cardItemPasta).join('')
      + letras.map(l => {
          const its = g.itens.filter(i => i.opcao === l);
          const tot = its.reduce((s, i) => s + (i.avista || 0), 0);
          return `<div class="pasta-opbloco"><div class="pasta-opbloco-topo"><span>Opção ${l}</span><strong>${fmt(tot)}</strong></div>${its.map(cardItemPasta).join('')}</div>`;
        }).join('');
    if(soUmSemNome) return corpo;
    return `<div class="pasta-vaobloco"><div class="pasta-vao-topo">${ic('janela',14)}<span>${g.nome ? escHtml(g.nome) : 'Sem vão definido'}</span>${letras.length ? `<em>${letras.length} opç${letras.length > 1 ? 'ões' : 'ão'} · o cliente escolhe uma</em>` : ''}</div>${corpo}</div>`;
  }).join('');
}
// Faixa do ambiente quando há opções (usa as mesmas regras das combinações)
function faixaAmbiente(itens){
  if(typeof ambientesComEscolhas !== 'function') return null;
  const a = ambientesComEscolhas(itens)[0]; if(!a) return null;
  const tots = a.escolhas.filter(e => e.letra !== 'sem').map(e => e.itens.reduce((s, i) => s + (i.avista || 0), 0));
  return tots.length ? { min: Math.min(...tots), max: Math.max(...tots) } : null;
}
function mudarVaoItem(id, vao){
  const it = CART.find(x => x.id === id); if(!it) return;
  const auto = it.label === rotuloItem(it) || !it.vao;
  it.vao = (vao || '').trim();
  if(auto) it.label = rotuloItem(it);
  if(typeof COMBOS_SEL !== 'undefined') COMBOS_SEL = null;
  ORC_SUJO = true;
  renderPasta();
}

function cardItemPasta(item, n){
  const f = item.full || {};
  const pend = (item.detail||'').toUpperCase().includes('A DEFINIR');
  const fora = item.foraDoPadrao || f.foraDoPadrao;
  // Nome do item dentro da pasta: o produto (o ambiente, o vão e a opção já estão nos títulos dos blocos)
  const nomeProd = [String(item.prod || f.prod || '').replace(/^(CORTINA|PERSIANA)\s+/i, '').toLowerCase().replace(/(^|\s|\/)\S/g, c => c.toUpperCase()), item.col || f.colLabel || ''].filter(Boolean).join(' · ') || item.label;
  // visual profissional (etapa 5b): a descrição vira uma linha só; o preço fica alinhado à direita do nome
  const desc = linhasDescritivo(item).filter(([k]) => k !== 'Modelo' && k !== 'Coleção' && k !== 'Tecido');
  return `<div class="pasta-item">
    <div class="pasta-item-cab">
      <div class="pasta-item-tx">
        <div class="pasta-item-nome"><span class="pasta-fab fab-${item.fab}">${escHtml(fabName(item.fab))}</span>${escHtml(nomeProd)}</div>
        <div class="pasta-item-esp">${desc.map(([k, v]) => `<span title="${escHtml(k)}">${k === 'Medidas' || k === 'Quantidade' || String(v).toLowerCase().startsWith(k.toLowerCase()) ? '' : '<em>' + escHtml(k) + ':</em> '}${escHtml(v)}</span>`).join('')}</div>
      </div>
      <div class="pasta-item-preco"><strong>${fmt(item.avista)}</strong><span>à vista · tabela ${fmt(item.tabela)} · cartão ${fmt(item.cartao)}</span>${typeof campEtiquetaItem === 'function' ? campEtiquetaItem(item) : ''}</div>
      <span class="pasta-botoes">
        <button type="button" onclick="editarItemCarrinho(${item.id})" title="Editar" aria-label="Editar ${escHtml(item.label)}">${ic('editar',16)}</button>
        <button type="button" onclick="duplicarItemCarrinho(${item.id})" title="Duplicar" aria-label="Duplicar ${escHtml(item.label)}">${ic('copiar',16)}</button>
        <button type="button" onclick="removerItemPasta(${item.id})" title="Remover" aria-label="Remover ${escHtml(item.label)}">${ic('lixeira',16)}</button>
      </span>
    </div>
    ${avisoTabelaItem(item)}
    ${fora ? `<div class="pasta-alerta">${ic('alerta',14)} Medida fora do padrão de fabricação${f.minFab ? ' (mín. ' + numBR(f.minFab,2) + ' m)' : ''}: cobrado pelo mínimo.</div>` : ''}
    <label class="pasta-detalhe${pend ? ' pendente' : ''}">
      <span>${pend ? ic('alerta',14) + ' Detalhamento — troque os "A DEFINIR"' : 'Detalhamento'}</span>
      <textarea rows="2" oninput="autoAltura(this); updateItemDetail(${item.id}, this.value); this.closest('.pasta-detalhe').classList.toggle('pendente', this.value.toUpperCase().includes('A DEFINIR'))">${escHtml(item.detail||'')}</textarea>
    </label>
    <div class="pasta-item-ctrl">
      <label class="pasta-vao" title="Janela, porta ou parede deste item">Vão
        <input type="text" value="${escHtml(item.vao || '')}" placeholder="—" onchange="mudarVaoItem(${item.id}, this.value)" ${orcTravado() ? 'disabled' : ''}></label>
      <label class="pasta-opcao" title="Outra opção para o mesmo vão (o cliente escolhe uma). Sem letra = entra sempre">Opção
        <select onchange="mudarOpcaoItem(${item.id}, this.value)" ${orcTravado() ? 'disabled' : ''}>
          <option value="">—</option>${LETRAS_OPCAO.map(l => `<option value="${l}"${item.opcao === l ? ' selected' : ''}>${l}</option>`).join('')}
        </select></label>
    </div>
  </div>`;
}

// Caixa de texto cresce para mostrar o detalhamento inteiro
function autoAltura(el){ el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2) + 'px'; }

function removerItemPasta(id){
  const item = CART.find(x => x.id === id);
  if(!item) return;
  if(!confirm('Remover "' + item.label + '" deste orçamento?')) return;
  removeFromCart(id);
}

async function mudarEtapa(etapa){
  const e = orcEmEdicao();
  if(!EDITING_ORC_ID || !e) return;
  const antes = e.etapa;
  try{
    const res = await sbFetch('/rest/v1/orcamentos?id=eq.' + EDITING_ORC_ID, {
      method: 'PATCH', headers: { 'Prefer': 'return=representation' },
      body: JSON.stringify({ etapa })
    });
    if(!res.ok) throw new Error(res.status);
    e.etapa = etapa;
    $('pasta-etapa').className = 'etapa-' + etapa;
    avisoTopo('Etapa alterada para <strong>' + (ETAPA_NOME[etapa] || etapa) + '</strong>.');
  } catch(err){
    $('pasta-etapa').value = antes;
    alert('⚠️ Não foi possível mudar a etapa. Verifique a conexão e tente de novo.');
  }
}

function toggleDadosCliente(){
  const aberto = document.body.classList.toggle('cli-aberto');
  $('pasta-dados').setAttribute('aria-expanded', aberto);
  if(document.body.classList.contains('lado-a-lado')){ ajustarLado(); return; }
  if(aberto) window.scrollTo({top:0, behavior:'smooth'});
}

function adicionarItemPasta(){
  if(orcTravado()){ alert('Este orçamento está ' + (ETAPA_NOME[orcEmEdicao().etapa]||'').toLowerCase() + '. Reabra para adicionar itens.'); return; }
  pararEdicaoItem();
  resetCalc();
  document.body.classList.remove('cli-aberto');
  irParaTab('calc');
  window.scrollTo({top:0});
  setTimeout(() => { const a = $('item-ambiente'); if(a && window.innerWidth > 720) a.focus(); }, 50);
}

function abrirPropostaPasta(){ switchTab('proposta'); if(typeof prepararTipoProposta === 'function') prepararTipoProposta(); window.scrollTo({top:0}); }

function salvarEFechar(){
  if(orcTravado() && !ORC_SUJO){ voltarParaLista(); return; }
  if(!CART.length){
    if(EDITING_ORC_ID && !ORC_SUJO){ voltarParaLista(); return; }
    alert('Adicione pelo menos um item antes de salvar.');
    return;
  }
  saveOrcamento();
}

// Mudou algo nos dados do cliente → tem alteração por salvar
['cli-nome','cli-tel','cli-bairro','cli-cidade','cli-uf','cli-tiny','cli-cpf','cli-email','cli-end','cli-contato'].forEach(id => {
  const el = document.getElementById(id);
  if(el) el.addEventListener('input', () => { ORC_SUJO = true; if(document.body.dataset.tela === 'orc') renderPasta(); });
});

// Fechar a aba/recarregar com alteração não salva → o navegador pergunta
window.addEventListener('beforeunload', ev => {
  if(ORC_SUJO){ ev.preventDefault(); ev.returnValue = ''; }
});


// ═══════════════════════════════════════════════════════
// JORNADA DO CLIENTE (Etapa C3c)
// Pré-orçamento → "Evoluir" cria um novo orçamento ligado ao anterior (anterior_id),
// com cópia dos itens. O anterior fica guardado como "Evoluído → CDP-xxxx".
// ═══════════════════════════════════════════════════════

function renderEvolucao(){
  const box = $('pasta-evol');
  const e = orcEmEdicao();
  if(!e){ box.innerHTML = ''; return; }
  const filho = evoluidoPara(e.id);
  if(filho){
    box.innerHTML = `<div class="pasta-evol-aviso">${ic('raio',16)}<span>Este orçamento já evoluiu para o <strong>${numCDP(filho.numero)}</strong>. Os valores aqui são os que o cliente recebeu antes.</span>
      <button type="button" class="btn-outline" onclick="abrirOutroOrc(${filho.id})">Abrir ${numCDP(filho.numero)}</button></div>`;
    return;
  }
  const pai = e.anteriorId ? HISTORY_CACHE.find(x => x.id === e.anteriorId) : null;
  const semRegistro = CART.some(i => !i.tabelaVer);
  const avisoCopia = (e.anteriorId && semRegistro) ? `<div class="pasta-evol-aviso aviso-preco">${ic('alerta',16)}<span>Itens copiados ${pai ? 'do <strong>' + numCDP(pai.numero) + '</strong> ' : ''}com os preços da época${pai && pai.date ? ' (' + escHtml(pai.date) + ')' : ''}. Se a tabela de alguma fábrica mudou desde então, edite o item e adicione de novo para recalcular.</span></div>` : '';
  if(e.etapa === 'fechado' || e.etapa === 'perdido' || !CART.length){ box.innerHTML = avisoCopia; return; }   // sem itens não há o que evoluir
  const destino = (e.etapa === 'pre_orcamento' || e.etapa === 'pre_enviado') ? 'visita / orçamento final' : 'nova versão do orçamento';
  box.innerHTML = avisoCopia + `<button type="button" class="pasta-evoluir" onclick="evoluirOrcamento()">
      ${ic('raio',18)}<span><strong>Evoluir para ${destino}</strong><em>Cria um novo orçamento com cópia dos itens; este fica guardado.</em></span></button>`;
}

async function evoluirOrcamento(){
  const e = orcEmEdicao();
  if(!e) return;
  if(ORC_SUJO){ alert('Este orçamento tem alterações não salvas.\n\nToque em "Salvar e fechar" primeiro e depois abra de novo para evoluir.'); return; }
  const novaEtapa = (e.etapa === 'pre_orcamento' || e.etapa === 'pre_enviado') ? 'visita' : 'orcamento';
  if(!confirm('Criar um novo orçamento a partir do ' + numCDP(e.numero) + '?\n\n• Os itens são copiados para você ajustar (ex.: medidas da visita), com os preços de quando foram calculados — se a tabela da fábrica mudou, edite o item para recalcular.\n• O ' + numCDP(e.numero) + ' fica guardado como "Evoluído", com os valores que o cliente recebeu.\n• O novo começa na etapa "' + ETAPA_NOME[novaEtapa] + '".')) return;
  const itens = (e.items || []).map((it, i) => ({ ...it, id: Date.now() + i }));
  let linha;
  try{
    const res = await sbFetch('/rest/v1/orcamentos', {
      method: 'POST', headers: { 'Prefer': 'return=representation' },
      body: JSON.stringify({
        ref: '', client: e.client, date: new Date().toLocaleDateString('pt-BR'), items: itens,
        total_tabela: itens.reduce((s,i)=>s+(i.tabela||0),0),
        total_cartao: itens.reduce((s,i)=>s+(i.cartao||0),0),
        total_avista: itens.reduce((s,i)=>s+(i.avista||0),0),
        telefone: e.telefone || null, bairro: e.bairro || null, cidade: e.cidade || null, uf: e.uf || null, origem: e.origem || null,
        como_comecou: e.comoComecou || null, etapa: novaEtapa, anterior_id: e.id,
        criado_por: getUsuarioLogado()
      })
    });
    if(!res.ok) throw new Error(res.status + ' ' + await res.text());
    const j = await res.json(); linha = Array.isArray(j) ? j[0] : j;
    if(!linha || !linha.id) throw new Error('sem id');
  } catch(err){
    alert('⚠️ Não foi possível criar o novo orçamento. Verifique a conexão e tente de novo.');
    return;
  }
  await renderHistory();            // atualiza a lista (o anterior passa a aparecer como "Evoluído")
  ORC_SUJO = false;
  reopenOrc(linha.id);
  avisoTopo('<strong>' + numCDP(linha.numero) + '</strong> criado a partir do ' + numCDP(e.numero) + '. Ajuste os itens com as medidas da visita.');
}

// Todos os orçamentos do mesmo cliente (mesmo WhatsApp) + a corrente de evolução
function orcamentosDoCliente(e){
  const k = chaveTel(e.telefone);
  const ids = new Set([e.id]);
  let mudou = true;
  while(mudou){                     // segue a corrente anterior ↔ evoluído
    mudou = false;
    HISTORY_CACHE.forEach(x => {
      if(ids.has(x.id)) return;
      if((x.anteriorId && ids.has(x.anteriorId)) || [...ids].some(id => (HISTORY_CACHE.find(y=>y.id===id)||{}).anteriorId === x.id)){ ids.add(x.id); mudou = true; }
    });
  }
  return HISTORY_CACHE.filter(x => ids.has(x.id) || (k && chaveTel(x.telefone) === k))
    .sort((a,b) => (a.numero||0) - (b.numero||0));
}

function renderJornada(){
  const box = $('pasta-jornada');
  const e = orcEmEdicao();
  const lista = e ? orcamentosDoCliente(e) : [];
  if(lista.length < 2){ box.style.display = 'none'; box.innerHTML = ''; return; }
  box.style.display = '';
  box.innerHTML = `<div class="pasta-sec"><span>Jornada do cliente</span><span class="pasta-sec-n">${lista.length} orçamentos</span></div>
    <ol class="jornada">${lista.map(x => {
      const filho = evoluidoPara(x.id);
      const atual = x.id === e.id;
      return `<li class="${atual ? 'atual' : ''}">
        <span class="jornada-ponto etapa-${x.etapa}"></span>
        <div class="jornada-info">
          <div><strong>${numCDP(x.numero)}</strong> · <span class="hist-etapa etapa-${x.etapa}">${ETAPA_NOME[x.etapa] || x.etapa}</span>${filho ? ' <span class="hist-evol">' + ic('raio',12) + ' evoluiu</span>' : ''}</div>
          <div class="jornada-sub">${escHtml(x.date || '')}${x.criadoPor ? ' · ' + escHtml(x.criadoPor) : ''} · ${fmt(x.totalAvista || 0)} à vista</div>
        </div>
        ${atual ? '<span class="jornada-aqui">você está aqui</span>' : `<button type="button" class="btn-outline" onclick="abrirOutroOrc(${x.id})">Abrir</button>`}
      </li>`;
    }).join('')}</ol>`;
}

async function abrirOutroOrc(id){
  if(!(await confirmarSairOrc())) return;
  ORC_SUJO = false;
  reopenOrc(id);
}


// ═══════════════════════════════════════════════════════
// FECHAR · PERDIDO · REABRIR (Etapa C4)
// Fechado/perdido = travado (o banco também recusa mudar itens/valores de um fechado).
// ═══════════════════════════════════════════════════════
const MOTIVOS_PERDA = ['Preço', 'Sem retorno', 'Escolheu concorrente', 'Desistiu', 'Outro'];

function orcTravado(){ const e = orcEmEdicao(); return !!e && (e.etapa === 'fechado' || e.etapa === 'perdido'); }
function dataBR(iso){ if(!iso) return ''; const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('pt-BR'); }

function renderStatus(){
  const box = $('pasta-status');
  const e = orcEmEdicao();
  if(!e || !orcTravado()){ box.innerHTML = ''; return; }
  if(e.etapa === 'fechado'){
    box.innerHTML = `<div class="pasta-fechado">
      <div class="pasta-fechado-tit">${ic('ok',18)} Fechado${e.fechadoEm ? ' em ' + dataBR(e.fechadoEm) : ''}</div>
      <div class="pasta-fechado-sub">${e.pedidoTiny ? 'Pedido de venda Tiny <strong>#' + escHtml(e.pedidoTiny) + '</strong>' : 'Nº do pedido de venda no Tiny ainda não informado.'} Itens e valores travados.</div>
      <div class="pasta-fechado-acoes">
        <button type="button" class="btn-outline" onclick="informarPedidoTiny()">${ic('editar',15)} ${e.pedidoTiny ? 'Alterar nº do pedido' : 'Informar nº do pedido'}</button>
        <button type="button" class="btn-outline" onclick="reabrirOrcamento()">${ic('limpar',15)} Reabrir</button>
      </div></div><div id="pasta-fechamento"></div>`;
    if(typeof renderFechamentoPasta === 'function') renderFechamentoPasta();
  } else {
    box.innerHTML = `<div class="pasta-fechado perdido">
      <div class="pasta-fechado-tit">${ic('fechar',18)} Perdido${e.motivoPerda ? ' · ' + escHtml(e.motivoPerda) : ''}</div>
      <div class="pasta-fechado-sub">Fora do funil, mas guardado. Itens e valores travados.</div>
      <div class="pasta-fechado-acoes"><button type="button" class="btn-outline" onclick="reabrirOrcamento()">${ic('limpar',15)} Reabrir</button></div></div>`;
  }
}

function renderEncerrar(){
  const box = $('pasta-encerrar');
  if(!EDITING_ORC_ID || orcTravado()){ box.innerHTML = ''; return; }
  box.innerHTML = `<div class="pasta-encerrar">
    <button type="button" class="btn-fechar-orc" onclick="fecharOrcamento()">${ic('ok',17)} Marcar como fechado</button>
    <button type="button" class="btn-outline btn-perdido" onclick="perdidoOrcamento()">${ic('fechar',16)} Marcar como perdido</button>
  </div>`;
}

// ── janela de confirmação ──
let MODAL_OK = null;
function abrirModal(titulo, corpoHtml, rotuloOk, aoConfirmar){
  $('modal-titulo').textContent = titulo;
  $('modal-corpo').innerHTML = corpoHtml;
  $('modal-erro').textContent = '';
  const ok = $('modal-ok'); ok.innerHTML = rotuloOk; ok.disabled = false;
  MODAL_OK = aoConfirmar;
  ok.onclick = async () => { ok.disabled = true; try{ await MODAL_OK(); } finally { ok.disabled = false; } };
  $('modal').hidden = false;
  setTimeout(() => { const i = document.querySelector('#modal-corpo input:not([type=radio])'); if(i) i.focus(); }, 50);
}
function fecharModal(){ $('modal').hidden = true; MODAL_OK = null; $('modal-ok').style.display = ''; }

// grava o orçamento aberto (itens + cliente) junto com campos extras, sem fechar a pasta
async function gravarOrcamentoAtual(extra){
  syncCliente();
  const c = STATE.cliente || {};
  const corpo = Object.assign({
    ref: c.tiny || '', client: c.nome, items: CART.map(i => ({...i})),
    total_tabela: CART.reduce((s,i)=>s+(i.tabela||0),0),
    total_cartao: CART.reduce((s,i)=>s+(i.cartao||0),0),
    total_avista: CART.reduce((s,i)=>s+(i.avista||0),0),
    telefone: c.tel || null, bairro: c.bairro || null, cidade: c.cidade || null, uf: c.uf || null
  }, extra || {});
  return patchOrcamento(corpo);
}
async function patchOrcamento(corpo){
  const res = await sbFetch('/rest/v1/orcamentos?id=eq.' + EDITING_ORC_ID, {
    method: 'PATCH', headers: { 'Prefer': 'return=representation' }, body: JSON.stringify(corpo)
  });
  if(!res.ok){ const t = await res.text(); throw new Error(t.includes('está fechado') ? 'fechado' : res.status + ' ' + t); }
  const j = await res.json(); const linha = Array.isArray(j) ? j[0] : j;
  const e = orcEmEdicao();
  if(e && linha){
    Object.assign(e, { etapa: linha.etapa, pedidoTiny: linha.pedido_tiny || '', fechadoEm: linha.fechado_em || null,
      motivoPerda: linha.motivo_perda || '', client: linha.client, telefone: linha.telefone || '', bairro: linha.bairro || '', cidade: linha.cidade || '', uf: linha.uf || '',
      ref: linha.ref || '', items: linha.items, totalTabela: Number(linha.total_tabela), totalCartao: Number(linha.total_cartao), totalAvista: Number(linha.total_avista) });
  }
  return linha;
}

function fecharOrcamento(){
  const e = orcEmEdicao(); if(!e) return;
  if(!CART.length){ alert('Adicione pelo menos um item antes de fechar.'); return; }
  if(!confirmarPendencias(CART, 'Fechar o orçamento')) return;
  syncCliente();
  abrirModal('Marcar ' + numCDP(e.numero) + ' como fechado',
    `<p>O cliente aprovou? O orçamento fica <strong>travado</strong>: itens e valores não mudam mais (dá para reabrir se precisar).${ORC_SUJO ? '<br><br>As alterações que você fez agora também serão salvas.' : ''}</p>
     <label class="novo-campo"><span>Nº do pedido de venda no Tiny <em>(opcional — dá para informar depois)</em></span>
       <input type="text" id="modal-pedido" inputmode="numeric" autocomplete="off" value="${escHtml(e.pedidoTiny || '')}"></label>`,
    ic('ok',17) + ' Confirmar fechamento',
    async () => {
      try{
        await gravarOrcamentoAtual({ etapa: 'fechado', pedido_tiny: $('modal-pedido').value.trim() || null, motivo_perda: null });
      } catch(err){ $('modal-erro').textContent = 'Não foi possível fechar. Verifique a conexão e tente de novo.'; return; }
      ORC_SUJO = false; fecharModal(); renderPasta(); window.scrollTo({top:0, behavior:'smooth'});
      avisoTopo(ic('ok',16) + ' <strong>' + numCDP(e.numero) + '</strong> fechado. Itens e valores travados.');
    });
}

function perdidoOrcamento(){
  const e = orcEmEdicao(); if(!e) return;
  abrirModal('Marcar ' + numCDP(e.numero) + ' como perdido',
    `<p>Sai do funil, mas fica guardado (dá para reabrir). Por que perdemos?</p>
     <div class="modal-motivos" role="radiogroup">${MOTIVOS_PERDA.map(m => `<label class="motivo"><input type="radio" name="motivo" value="${m}"><span>${m}</span></label>`).join('')}</div>
     <label class="novo-campo" id="modal-outro-wrap" hidden><span>Qual motivo?</span><input type="text" id="modal-outro" autocomplete="off" placeholder="Ex.: mudou de casa"></label>`,
    ic('fechar',16) + ' Marcar como perdido',
    async () => {
      const sel = document.querySelector('#modal-corpo input[name=motivo]:checked');
      if(!sel){ $('modal-erro').textContent = 'Escolha um motivo.'; return; }
      let motivo = sel.value;
      if(motivo === 'Outro'){ const t = $('modal-outro').value.trim(); if(!t){ $('modal-erro').textContent = 'Escreva o motivo.'; return; } motivo = 'Outro: ' + t; }
      try{
        await gravarOrcamentoAtual({ etapa: 'perdido', motivo_perda: motivo });
      } catch(err){ $('modal-erro').textContent = 'Não foi possível salvar. Verifique a conexão e tente de novo.'; return; }
      ORC_SUJO = false; fecharModal(); renderPasta(); window.scrollTo({top:0, behavior:'smooth'});
      avisoTopo('<strong>' + numCDP(e.numero) + '</strong> marcado como perdido (' + escHtml(motivo) + ').');
    });
  document.querySelectorAll('#modal-corpo input[name=motivo]').forEach(r => r.addEventListener('change', () => {
    $('modal-outro-wrap').hidden = r.value !== 'Outro' || !r.checked;
  }));
}

function informarPedidoTiny(){
  const e = orcEmEdicao(); if(!e) return;
  abrirModal('Pedido de venda no Tiny',
    `<label class="novo-campo"><span>Nº do pedido de venda (${numCDP(e.numero)})</span>
       <input type="text" id="modal-pedido" inputmode="numeric" autocomplete="off" value="${escHtml(e.pedidoTiny || '')}"></label>`,
    ic('salvar',16) + ' Salvar',
    async () => {
      try{ await patchOrcamento({ pedido_tiny: $('modal-pedido').value.trim() || null }); }
      catch(err){ $('modal-erro').textContent = 'Não foi possível salvar. Verifique a conexão e tente de novo.'; return; }
      fecharModal(); renderPasta(); avisoTopo('Nº do pedido salvo.');
    });
}

async function reabrirOrcamento(){
  const e = orcEmEdicao(); if(!e) return;
  if(!confirm('Reabrir o ' + numCDP(e.numero) + '?\n\nEle volta para a etapa "Orçamento" e os itens e valores podem ser alterados de novo.' + (e.pedidoTiny ? '\n\nO nº do pedido do Tiny (#' + e.pedidoTiny + ') fica guardado.' : ''))) return;
  try{ await patchOrcamento({ etapa: 'orcamento', motivo_perda: null }); }
  catch(err){ alert('⚠️ Não foi possível reabrir. Verifique a conexão e tente de novo.'); return; }
  renderPasta();
  avisoTopo('<strong>' + numCDP(e.numero) + '</strong> reaberto. Pode editar.');
}
