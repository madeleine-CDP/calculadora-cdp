# Impostos de PE (IPI e ICMS-ST) na Real e pela tela (29/12/2026), com banco SIMULADO.
# Exemplo do portal da Real (CDP-0039): Horizontal 25mm Básico Color Normal 1,14x1,16 = R$ 159,28 de custo.
import json, sys
from playwright.sync_api import sync_playwright
S=sys.argv[1]; errs=[]; POSTS=[]; CFG={}; FALHA_AJUSTES=[False]
def rest(route):
    r=route.request; u=r.url
    J=lambda b,st=200: route.fulfill(status=st, content_type='application/json', body=json.dumps(b))
    if '/precos_ajustes' in u and FALHA_AJUSTES[0]: return J({'message':'erro'},500)
    if '/configuracoes' in u:
        if r.method=='POST':
            b=json.loads(r.post_data); POSTS.append(b); CFG[b['chave']]=b['valor']; return J([dict(b,atualizado_por='Bruna')],201)
        return J([{'chave':'impostos','valor':CFG['impostos']}] if 'impostos' in u and 'impostos' in CFG else [])
    J([])
CALC="""([fab,key,col,w,h])=>{ const [cat,prod,fam]=key.split('|');
 Object.assign(STATE,{fab,cat,prod,fam,col,w,h,qty:1,ambiente:'Sala',tubo:null,reducao:false});
 window.alert=m=>{throw new Error(m)}; calcular(); const r=STATE.lastResult;
 return [r.totalUnitario.toFixed(2), r.avista, r.impostoDesc]; }"""
PH25=['real','PERSIANAS|PERSIANA HORIZONTAL|25MM','Básico Color Normal',1.14,1.16]
with sync_playwright() as p:
    b=p.chromium.launch(); pg=b.new_page(viewport={'width':360,'height':800},service_workers='block')
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('dialog', lambda d: d.accept())
    pg.route('**/rest/v1/**', rest); pg.route('**/functions/v1/**', lambda r: r.fulfill(status=200, content_type='application/json', body='{}'))
    pg.add_init_script("localStorage.setItem('cdp_auth', JSON.stringify({access_token:'tk',refresh_token:'rf',expires_at:4102444800,email:'x@y.com',nome:'Bruna',papel:'admin',provisoria:false}))")
    pg.goto('http://localhost:8766/'); pg.wait_for_timeout(2500)
    c=pg.evaluate(CALC,PH25); print('1 custo 1,14x1,16 (portal 159,28):', c, 'OK' if c[0]=='159.28' else 'ERRADO')
    print('  resultado mostra imposto:', pg.evaluate("document.body.textContent.includes('IPI 3,25%') && document.body.textContent.includes('ICMS-ST 9,87%')"))
    print('  aviso item antigo sem imposto:', 'sem o IPI' in pg.evaluate("avisoTabelaItem({fab:'real',full:{tipoImp:'aluminio',imp:{ipi:0.0325,st:0.0987},impostoValor:0}})"),
          '| item novo sem aviso:', pg.evaluate("avisoTabelaItem({fab:'real',full:STATE.lastResult})")=='')
    # tela: mudar a alíquota do alumínio da Real
    pg.evaluate('abrirTabelasPreco()'); pg.wait_for_timeout(800)
    pg.locator('#tp-conteudo .hist-chip', has_text='Real').click(); pg.wait_for_timeout(300)
    print('2 tela:', pg.locator('#imp-bloco .imp-l b').all_inner_texts())
    pg.locator('#imp-bloco .camp-nova').click(); pg.wait_for_timeout(200)
    pg.fill('#imp-aluminio-st','10'); pg.locator('#imp-bloco .btn', has_text='Salvar impostos').click(); pg.wait_for_timeout(400)
    v=POSTS[-1]['valor'] if POSTS else None
    print('  salvou só a diferença:', v, 'OK' if v=={'real':{'aluminio':{'ipi':0.0325,'st':0.1}}} else 'ERRADO')
    pg.screenshot(path=S+'/impostos.png', full_page=True)
    c2=pg.evaluate(CALC,PH25); print('3 com ST 10%:', c2)
    print('  item calculado com 9,87% agora pede recalcular:', pg.evaluate("impItemDesatualizado({fab:'real',full:{tipoImp:'aluminio',imp:{ipi:0.0325,st:0.0987},impostoValor:18.87}})"))
    pg.locator('.aviso-desfazer').first.click(); pg.wait_for_timeout(400)
    c3=pg.evaluate(CALC,PH25); print('4 desfazer:', c3, 'OK' if c3[0]=='159.28' else 'ERRADO', '| guardado:', POSTS[-1]['valor'], 'OK' if POSTS[-1]['valor']=={} else 'ERRADO')
    # leitura dos reajustes falha: as alíquotas da tela têm que valer mesmo assim
    CFG['impostos']={'real':{'aluminio':{'ipi':0.0325,'st':0.1}}}; FALHA_AJUSTES[0]=True
    pg.evaluate('carregarAjustesPreco()'); pg.wait_for_timeout(500)
    c4=pg.evaluate(CALC,PH25); print('5 reajustes falharam, alíquota da tela vale:', c4, 'OK' if c4[0]=='159.47' else 'ERRADO')
    print('ERROS JS:', errs); b.close()
