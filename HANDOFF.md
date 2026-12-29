# HANDOFF — CDP Sistema (atualizado em 29/12/2026)

Documento de passagem para continuar o trabalho numa nova sessão do Claude Code.
**Leia nesta ordem:** este arquivo → `CLAUDE.md` (regras, fórmulas, mapa do código) → `testes/README.md`.
Plano geral do projeto (fases e jornada): https://claude.ai/code/artifact/e1ec3be8-5b99-4263-abe4-fefec201edda

---

## 1. Como trabalhar com a Bru (resumo — o detalhe está no CLAUDE.md)
- Bruna (Bru), administradora da Central das Persianas (Recife). **Não é programadora.** Português do Brasil simples, sem jargão; se usar termo técnico, explique em uma frase. Respostas em blocos com título, tabelas e emojis nos painéis (ela gosta).
- **Antes de mexer, apresente o plano e espere o ok.** Uma mudança por vez; pedido grande = etapas.
- Banco (criar/alterar tabelas e colunas), login/senhas e **fórmulas de preço** = só com aprovação explícita.
- Nunca digitar senhas, chaves ou tokens; nunca criar contas; nunca colocar chave `service_role`, senha ou dado de cliente no repositório. Ao relatar dados reais, só **contagens**, nunca nomes de clientes.
- Equipe que usa: Bruna (admin), Mirelle (atendimento), Madeleine (dona — única que valida pagamento no extrato) (Ricardo saiu em 21/11/2026; não criar conta). Pensar no uso **no celular**.
- Mensagens para cliente seguem o **Guia de Mensagens** da loja; padrão do sistema: mensagem para **copiar** (nunca link wa.me), botão "Já enviei" registra, **toda ação tem desfazer**.

## 2. Onde está cada coisa (acessos)
| O quê | Onde |
|---|---|
| Código | GitHub `madeleine-CDP/calculadora-cdp`. Trabalhar **sempre na branch `dev`**. `main` = site oficial |
| Site oficial | https://sistemacdp.netlify.app (Netlify, conta da loja; publica a `main` sozinho) |
| Site de testes | https://dev--sistemacdp.netlify.app (publica a `dev`; **grátis**; usa o MESMO banco real) |
| Banco | Supabase, projeto `cdp-calculadora`, id `hvgtbwkpavrclndacder` (sa-east-1). Ferramentas MCP do Supabase funcionam (execute_sql, apply_migration, deploy_edge_function, query_logs) |
| Funções do servidor | Edge Functions `olist` (v13, `verify_jwt=false`, confere a equipe por dentro) e `agenda` (v5). Código em `supabase/functions/*/index.ts`. Publicar = ferramenta do Supabase (`deploy_edge_function`), não a Netlify. Depois de publicar, confira que o código publicado é igual ao do repositório |
| Agenda Google | Ponte Apps Script na conta da Madeleine (`google/agenda-ponte.gs`); segredos `AGENDA_URL`/`AGENDA_SEGREDO` |
| Olist (Tiny API v3) | App da CDP; segredos `OLIST_CLIENT_ID`/`OLIST_CLIENT_SECRET`; autorização em `olist_conexao` (renovada a cada 3h pelo pg_cron `olist-renovar`). **Permissões confirmadas em 22/10: clientes, pedidos, notas fiscais e produtos (leitura)** |
| Segredos do GitHub | `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_BACKUP_KEY` (workflows `despertador.yml` diário 08:17 e `backup.yml` às segundas) |
| Docs da loja | Projeto "CDP · Central das Persianas" no claude.ai (Contexto base, mapeamento das fábricas, sistemática do ateliê, ficha de visita etc.) + Google Drive (Guia de Processos, Guia de Mensagens, Guia das Fábricas) |
| Planilha de produtos | "PLANILHA PRODUTOS E CÁLCULOS - CDP.xlsx" no Drive da loja (id `1zaBMV4eopt_ng2xMPo14eCtP8w7DFTjG`, dona madeleine@centraldaspersianas.com) |

### ⚠️ Créditos do Netlify e como publicar
- Cada publicação na `main` gasta **15 créditos**. Se acabarem, **o site sai do ar** até a renovação. Depois das publicações de 07/10 e 13/10 sobraram ~15 créditos até a renovação (~25/10). **Confirme com a Bru o saldo antes de qualquer publicação.** Junte várias etapas numa publicação só.
- O envio direto para a `main` a partir da sessão é recusado. Publicação = **pull request `dev` → `main`** no GitHub, no Chrome da Bru logado como **madeleine-CDP**. O Claude cria o PR pelo Chrome; **o clique em "Merge" é bloqueado para o Claude** (classificador "Production Deploy") → a Bru clica em "Merge pull request" → "Confirm merge". **Nunca apagar a branch `dev`.**
- Para conferir depois: abrir um arquivo novo no site oficial pelo Chrome (o `curl` da sessão não alcança a Netlify).

## 3. Estado em 29/12/2026
- **No ar (site oficial):** tudo até o PR #13 (29/12/2026, IPI e ICMS-ST no custo da Real + alíquotas pela tela). A lista completa das publicações está no `CLAUDE.md`.
- **PR #14 (dev → main), aguardando publicação:** (1) "Impostos de PE" guarda só os tipos diferentes do padrão e carrega mesmo se os reajustes falharem; (2) varredura de 29/12: comparar fábricas com as mesmas travas do cálculo (`cmpTravas()`, `cmpAvisosMedida()`), proposta com os textos escapados (`escHtml()`) e botões de 40px no celular. Testado (37/37 de tela, 297 cálculos iguais, `teste_comparacao_proposta.js`) e conferido no site da dev. Depois de publicar: registrar o PR #14 na lista do `CLAUDE.md`.
- **Orçamentos marcados "recalcular" pelos impostos da Real:** CDP-0039 (6 de 6 itens) e CDP-0037 (2 de 8). Nada foi mudado neles; a Bru decide quando recalcular.
- **Pendências que dependem da Bru:**
  - Conferir no portal da Real: Vertical PVC Básico 1,20×1,40 (sistema: custo R$ 205,35, IPI R$ 6,46, sem ST) e Horizontal 50mm PVC Curve c/ Cadarço 1,20×1,40 (R$ 447,13, IPI R$ 14,07, sem ST); e se o portal põe imposto nos acessórios (ex.: monocomando numa horizontal 25mm alumínio). Se for diferente, ajustar pela tela "Impostos de PE".
  - Ligar a proteção de senhas vazadas no Supabase (Authentication → configuração de senha, "Leaked password protection"). Aviso do próprio Supabase na varredura de segurança.
  - "Etapa A" do Raio-X do sistema (https://claude.ai/artifact/4buoHPTDyjYvXYk7a6XKze): ficou sem resposta; perguntar antes de começar.
- **Varredura de segurança (29/12):** todas as tabelas fechadas para quem não está logado e abertas só para a equipe (`eh_da_equipe()`); conferência de pagamento travada pelo banco; funções `olist`/`agenda` só atendem a equipe (a rota aberta `renovar` tem limite de 30 min). Os avisos "função SECURITY DEFINER" (`eh_da_equipe`, `eh_gestora`) e "pg_net no public" são do jeito que o sistema foi montado.
- A campanha Black November (até 30/11/2026) continua cadastrada, mas vencida: não vale mais nos cálculos.

## 3A. Estado em 22/10/2026 (histórico)
- **No ar (site oficial, PR #2 de 13/10):** tudo listado no CLAUDE.md — orçamentos em pasta, calculadora em passos, cálculo rápido, combinações A–D, proposta fiel ao Word, cidade/UF com lista de todos os municípios, Início por urgência, retornos com gestão à vista por responsável, agenda (leitura) e confirmações, garantia e pós-venda 6 meses, Configurações e links úteis, tabelas de preço pela tela, Fechamento (6 passos + lembrete de cobrança da OS), Pedidos por fase (status lidos do Tiny), nota fiscal das entregues (regra do e-mail), detalhamento automático com TAMANHO CORTINA + acessórios + motor, janela de saída Salvar/Sair/Continuar, painel do item que recolhe no computador.
- **Só na `dev` (ainda não publicado):** atualização do CLAUDE.md (créditos), pasta `testes/` e este HANDOFF. Nada de funcionalidade pendente de publicação.
- **Dados reais conferidos em 22/10:** 33 OS entregues com NF ligada e número da nota lido; 31 marcadas "enviada por e-mail pelo Olist". `/produtos` do Olist responde (1.170 produtos).
- **E-mail "projeto pausado" (14/10):** era o projeto vazio "madeleine-CDP's Project" (id `bwopvylmakbuskfewspt`, outra organização), **não** o do sistema. A Bru pode apagá-lo se estiver vazio.
- O Olist às vezes responde "Sua consulta levou muito tempo" na busca por nome: é lentidão do Olist (a função já tenta 2 vezes); na tela aparece "Olist indisponível".

## 4. Banco de dados (tabelas e regras)
Tabelas (todas com RLS: só quem está em `perfis` enxerga; `eh_da_equipe()`, `eh_gestora()`; gatilhos gravam quem/quando pelo login):
`perfis`, `orcamentos`, `retornos`, `precos_ajustes`, `agenda_confirmacoes`, `garantias`, `posvenda`, `links_uteis`, `fechamentos`, `os_acompanhamento`, `conferencias_fabrica`, `olist_conexao` (trancada), `olist_estado`. Login antigo (`usuarios`, `verificar_login`) desligado e guardado. Função `ping()` para o despertador.
Histórico dos comandos aplicados: pasta `sql/` (um arquivo por mudança; alguns trazem o comando de desfazer).
Regras:
- Mudança de estrutura: escrever o SQL, **ensaiar num Postgres local** (o ensaio anterior usava Postgres 16 em `/tmp/pgensaio`, porta 5499, banco `e3c`, com `auth.email()` simulado lendo `request.jwt.claim.email`; numa sessão nova pode ser preciso recriar), explicar à Bru, aplicar com o ok dela, guardar em `sql/`.
- `apply_migration` **cancela qualquer comando que contenha a palavra "drop"** (até em comentário) → use `create or replace`, `add column if not exists` etc. e tire o "desfazer" do texto enviado.
- `upsert` em lote do supabase-js grava NULL nas colunas que faltam em algumas linhas → manter sempre as mesmas colunas em todas as linhas (ver `sincronizarOS()`).
- Leitura exploratória no Olist sem expor o token: `select net.http_get(url := 'https://api.tiny.com.br/public-api/v3/...', headers := jsonb_build_object('Authorization','Bearer '||(select access_token from olist_conexao where id=1),'Accept','application/json'));` e depois `select status_code, content from net._http_response where id = <n>;`. **Só GET (leitura)**, nunca mostrar o token, respeitar o limite de 60 consultas/min.

## 5. Decisões já tomadas pela Bru (não contradizer)
- Fórmulas e regras de sobra: ver CLAUDE.md (Romana +55cm; redução de peso Decore ≥ 1,80m ou ≥ 2,00m; Real ×0,975 extra; CDP não multiplica por 2).
- Status das OS é mudado **no Tiny**; o sistema só lê. A proposta/orçamento **não** é lançada no Tiny.
- Salvamento do orçamento é **manual** (Salvar e fechar) com janela de saída de 3 botões.
- Detalhamento: `TAMANHO CORTINA` (ou PERSIANA) quando a medida é da peça pronta; motor/controle na linha ACIONAMENTO; resto em `ACESSÓRIOS: …`.
- Lembrete de cobrança da OS: 1 dia útil, depois a cada 2; 5+ dias úteis → avisar a Madeleine (dia útil = seg–sex).
- NF: entregue sem NF = emitir; com NF = enviar; cliente com e-mail no Olist = considera enviada por e-mail pelo Olist (com desfazer); NF de serviço (Tinus) = botão "fora do Tiny"; olhar entregues dos últimos 30 dias.
- Links úteis visíveis para todos; sem o doc de Credenciais e sem o Notion.
- **Passos do orçamento (20/11/2026):** Pré-orçamento → Pré enviado → Visita agendada → Pós-visita → Pós enviado → Fechado ou perdido. Depois do pré enviado: visita agendada ou perdido; perdido pode ser marcado em qualquer passo. Visita direta (sem pré) e quem espera a visita sem pré entram direto em "Visita agendada". **Aplicado em 20/11/2026** (`sql/2026-11-passos-orcamento.sql`): só `pre_enviado` é valor novo; os outros passos reaproveitam os valores antigos com nome novo na tela.
- 3B (agendar pelo sistema) **adiado de propósito** até a equipe usar o sistema no dia a dia. Make (automações do SOP) não está rodando.

## 6. TRABALHO EM ANDAMENTO — revisão do cadastro de produtos do Olist
**Pedido da Bru (16/10):** melhorar a nomenclatura (nomes repetitivos/ruins), **manter o SKU** dos que já existem, cadastrar os produtos que ficaram de fora desde 2023, **inativar** os que saíram de linha e criar uma hierarquia de categorias/taxonomia melhor. Isso também prepara a Fase 6 (o sistema criar o pedido de venda no Olist), que depende de cada item do orçamento apontar para um produto/SKU.

**O que já se sabe**
- Planilha (abas principais): `DEPARA` (1.250 linhas; colunas FORNECEDOR, CÓDIGO, TIPO, CATEGORIA MASTER, PRODUTO, COLEÇÃO, DESCRIÇÃO, UNIDADE, NCM, IPI/ISS, preços de custo/CDP, DATA ATUALIZAÇÃO = **todas de 05/2023**, MARKUP) e `Modelo importação` (1.192 produtos no formato de importação do Olist: Código, Descrição, Preço de compra, Preço de venda, Unidade, NCM, Categoria…). Outras abas: tabelas Decore/Real/CDP, cortina tradicional, restrições/medidas das fábricas, calculadora m², checklist de pedido e abas avulsas.
- Contagem na `Modelo importação`: Decore 648 · Real 524 · CDP 20. Categorias: Cortinas 608 · Acessórios, peças e componentes 328 · Persianas 210 · Motor e controle 38 · Catálogos 6 · Almofadas 2. A DEPARA também tem **serviços** (instalação, lavagem, manutenção) com preço — útil para o Módulo de Serviços.
- No Olist hoje: **1.170 produtos** (`GET /produtos`, campos: id, sku, descricao, tipo, situacao A/I, dataCriacao, dataAlteracao, unidade, precos{preco, precoCusto…}). ⚠️ O SKU no Olist tem sufixo "A" (ex.: `CDP11A`) e na `Modelo importação` aparece sem (ex.: `CDP11`) → conferir a regra antes de montar qualquer importação.
- Problemas de nome encontrados: palavra repetida ("REAL CORTINAS CORTINA ROLÔ Peça Rolô…", "BANDÔ Bandô Rolô Maxi"), família repetida na coleção ("BLACKOUT BK Pétala"), duplicados de promoção que não existe mais (`DECORE2PROMOA` × `DECORE2A`), maiúsculas/minúsculas misturadas, categoria única gigante de acessórios.

**Proposta apresentada à Bru (aguardando as 3 decisões abaixo)**
- Hierarquia: Nível 1 Linha (Cortinas · Persianas · Motorização · Acessórios e peças · Serviços · Casa · Catálogos) → Nível 2 Tipo (Rolô, Romana, Painel, Double Vision/Elegance, Celular, Nuette, Tradicional; Vertical, Horizontal 25mm, 50mm; Motores, Controles, Automação; Bandôs, Guias, Barras, Trilhos, Peças) → Nível 3 Família/tecido (Blackout, Translúcida, Tela solar, Linho, Voil…). Fornecedor vira campo próprio, não categoria.
- Nome: `TIPO + FAMÍLIA + COLEÇÃO + DETALHE/COR – FORNECEDOR`, maiúsculas, sem repetir palavra, igual aos nomes da calculadora. Ex.: "CORTINA ROLÔ BLACKOUT PÉTALA – REAL", "BANDÔ ROLÔ MAXI PRETO – REAL".
- SKU: manter os existentes; novos continuando a sequência atual (recomendação) ou padrão novo legível.
- **Decisões da Bru (29/10/2026):** nome com o **fornecedor no começo** (as duas fábricas têm linhas com nomes parecidos e isso confunde), ex.: "REAL – CORTINA ROLÔ BLACKOUT PÉTALA"; SKU dos novos = **continuar a sequência atual**. Ainda falta confirmar a hierarquia de categorias.

**Andamento em 29/10/2026**
- Decisões da Bru: 4 níveis = Linha (categoria master) → Modelo (produto) → Material (família) → Coleção, + observação nas exceções; fornecedor no começo do nome ("REAL – CORTINA ROLÔ BLACKOUT BK PINPOINT"); padronizar grafia mesmo que mude o que a fábrica digitou; a "tabela promocional" da Decore é só destaque comercial: a calculadora segue com a tabela normal e os SKUs `…PROMOA` vão para inativar; `…AUXILIARA` = pontas de estoque (inativar se não estiverem na tabela atual).
- Feito: leitura dos 1.170 produtos (só leitura) e de-para cruzando Olist × planilha 2023 (aba DEPARA, por SKU) × tabelas da calculadora × planilha base das tradicionais (Google Sheets "CDP_Preencher_Ateliê_Tecido_Tradicional"). Resultado entregue à Bru como "Revisao_Produtos_Olist_CDP.xlsx" (abas Leia-me, Conferir, Cadastrar, Inativar, Manter e renomear, Todos, Categorias): manter/renomear 781 · inativar 251 · conferir 137 · cadastrar 112. Não está no repositório (dados do Olist).
- Proposta em aberto: tradicionais todas com fornecedor "CDP" no nome (inclusive os SKUs DECORE473A–515A); produto sem SKU (Blackout Flat Linen 100%) → sugerido CDP133TA.
- Conferência com as tabelas oficiais enviadas pela Bru (29/10): Decore Out/2026 (xlsx, aba "Tabela") e Real Ago/2026 (PDFs principal, componentes, tradicionais, serviços, toldos) → **os preços da calculadora batem 100%**. Faltam na calculadora: Decore Painel Double Vision (Opala 113,13 · Jade/Babel 152,83 · Diamante 127,66 · Topázio SBK 156,70; manual = com comando) e Horizontal 25mm com cabeçote/base revestido (122,98 · Semi-BK 135,28 · Decorada 152,94); Real Romana de Teto (BK Pinpoint, BK Cardano, Screens) e Motor Celular. Saíram da Real: Romana Cascade, Plissada, Celular de teto, Soltex, PH25 Texturizado, PH50 Carvalho. Decore trocou a linha de motores (T38/Mecânico/Eletrônico/Wi-Fi). O rodapé do PDF principal da Real diz "Vigência a partir de 08/08/2025" (conferir com a Bru). Planilha de revisão atualizada: manter 751 · inativar 343 · cadastrar 142 · conferir 75.
- Decisões da Bru (29/10, 2ª rodada): Romana de Teto fica de fora por enquanto (inativar); cadastrar Painel Double Vision novos (Diamante, Topázio SBK); Horizontal 25mm com cabeçote/base revestido = acessório OPCIONAL; motores Decore antigos inativar e novos cadastrar; tradicionais em 3 fornecedores (CDP ateliê / DECORE pela tabela de Costura Set/2026 / REAL pela tabela de Tradicionais Ago/2026), atualizar, inativar e cadastrar; a tabela Real é mesmo de Ago/2026 (o "2025" do rodapé é erro de digitação); desconto de 20% vale para componentes da Real; toldos NÃO serão revendidos. Quer as **cores disponíveis** de cada item: a Real informa nas tabelas (coluna nova na planilha); a Decore não traz cores na tabela (o site da Decore está bloqueado na rede desta sessão; pedir à Bru um catálogo/mostruário ou exportação do portal).
- **Cores da Decore** lidas do portal de pedidos da Decore (persianasdecore.ddns.net, liberado na rede da sessão; acesso autorizado pela Bru em 29/10 como exceção, só leitura pela tela "Orçamento" → Linha/Grupo/Coleção/Cor, sem gravar nada; a senha não foi guardada). 407 produtos com cor. No portal NÃO aparecem Delta, Carlota e BK Elise; 9 tecidos de costura que saíram da tabela ainda aparecem no portal; 5 tecidos só no portal (BK 2380, BK Lina, Catania, Cordone, Fiora).
- Planilha de revisão atualizada: manter 772 · inativar 339 · cadastrar 188 · conferir 63. Os scripts do cruzamento ficaram só na pasta temporária da sessão.
- Aguardando a revisão da Bru (coluna "Sua decisão").

**Próximos passos combinados**
1. Ler todos os produtos do Olist (paginado, 100 por vez; leitura apenas) e cruzar com a planilha e com as tabelas vigentes do sistema (`js/precos.js`: Decore Out/2026, Real Ago/2026, CDP/Ateliê).
2. Entregar à Bru uma planilha de revisão (uma linha por produto): SKU · nome atual · nome novo · categoria nova · preço novo · ação (manter / renomear / inativar / cadastrar). Ela revisa.
3. Teste pequeno: importar 3–5 produtos no Olist para confirmar que a importação **atualiza pelo SKU** e não duplica. **Quem importa é a Bru**; o sistema/Claude não grava no Olist sem aprovação.
4. Importação completa em lotes (renomeados → novos → inativados).
Não colocar a planilha nem dados exportados do Olist no repositório (usar a pasta temporária da sessão).

## 6B. Tabela Decore Novembro/2026 (11/11/2026)
- **Caso Viviane (07/11):** o portal da Decore cobrou as guias de parede 6cm a 163,84 (lateral) e 81,92 (inferior), contra 144,21 e 72,11 da tabela de outubro. Explicação: a Decore subiu as guias no portal antes de mandar tabela; 163,84 × 1,03 = 168,76 (preço de novembro). A Bru ia falar com o gerente.
- **Tabela Novembro/2026 (vigência 16/11/2026)** recebida em 10/11 e aplicada em `js/precos.js` na `dev` em 11/11 (todos os 249 preços da Decore conferidos um a um): tecidos +3% (210 itens), bandôs e barras +3%, guias +17% sobre outubro, motores e controles +5%, Madeira 50mm +5%, Celular sem mudança, itens de preço fixo sem mudança (junção 20, redução 75, monocomandos 60/120, entre-vidros 80, junção c/ tração 47). Cor cinza/bege de bandô/guia continua +15%.
- Promoções da Decore (a partir de 16/11) = tabela −12% em todos os 45 itens → mesmo custo final; não entram no sistema. Exceção real: PH16 e PH25 em cores específicas a R$ 91,08 (ponta de estoque).
- **Costura Decore Novembro/2026:** os 33 tecidos +10%, trilhos +5%, regras iguais. Não está na calculadora; afeta a planilha de revisão do Olist.
- **Publicado em 11/11/2026** (PR #3, merge da Bru; ela preferiu valer já). Recálculo feito em 21/11/2026: 14 itens de 12 orçamentos em aberto (Decore para Novembro/2026 e Rolô da Real acima de 2,00m) foram recalculados pelo motor do sistema (`item.recalculadoEm`). Ficou de fora só a opção 2 do CDP-0022 (Bandô Box 70 com 1,72m, que o bandô não atende: a Bru escolhe outro bandô).
- **Inclusões feitas na `dev` em 11/11 (aprovadas pela Bru, uma por commit):** (1) acessório incompatível com a medida avisa ao mudar a medida e bloqueia o Calcular (Box 70 > 1,70m; Box 70 x redução; bandô x tubo da Real); (2) Trilho da Rolô Móvel Decore (42,25 e 54,92/ml; não serve com a Barra Comum); (3) motores da Celular Real (1.001,10 · 1.230,77 · 2.367,97 + fonte; sem desconto); (4) cabeçote/base revestido da horizontal 25mm Decore como **acessório** (pedido da Bru), cobrando a diferença do m² revestido; (5) Painel Double Vision Decore (família nova na Cortina Painel); (6) Bandô do Painel Decore (6 tipos, 31,51 a 43,59/ml, PVC ou alumínio).
- **Bug corrigido em 11/11:** o detalhamento ignorava os acessórios da Decore (conferia `'decore'`, mas é `'dec'`) e dizia "SEM BANDÔ E SEM GUIAS". Orçamentos salvos com texto errado: Viviane (nº 22) e Douglas (nº 4) — corrigir o texto ao reabrir.
- Testes de tela: `testes/tela/_isolar/sitecustomize.py` bloqueia pedidos ao Supabase de verdade que o teste não simula (o rodar_tela.sh já usa). Nesta máquina foi preciso `pip install playwright==1.63.0` (mesma versão do Node).
- Planilha de revisão do Olist **atualizada para novembro em 11/11** (Decore e Costura; scripts em `depara_nov/` no scratchpad, com `nov_map.py` traduzindo os preços da planilha de outubro para o PDF de novembro, e `ajustes4.py` anotando o estoque da Decore de 30/10). Mesmos produtos de antes: manter 772 · inativar 339 · cadastrar 188 · conferir 63. Aguardando a revisão da Bru.
- **Tradicionais CDP e Serviços (11/11):** entregue à Bru a planilha "Tradicionais_e_Servicos_para_preencher.xlsx". Tradicionais: a base dela no Drive (`1dBivaPFhBmoeTCNk36Dz70Qf7fY05MWTNIr9FbCNQjs`) tem 145 linhas, 53 com preço novo e 92 sem; o padrão dos preços dela é **venda ≈ 117 + 8 × custo Vidal/ml** (±31), forro de blackout ≈ 65% da cortina; 5 tecidos sem preço travam a calculadora (Linho Nature, Mônaco, Nilo, Primavera, Tulipa). Conferir com ela: forros do Ares/Zeus/Flat Linen com o mesmo preço da cortina; Persa e Prime abaixo do padrão. Serviços: 6 SKUs no Olist (instalação persiana 90 / cortina 140, lavagem 100/100, manutenção 130/160) + taxa de visita 80; referência = tabela de serviços da Real Ago/2026. Falta a Bru definir unidade e preço de cada serviço e a data da tabela CDP.
- Decore respondeu (30/10) o estoque dos tecidos de costura fora da tabela; proposta de "ponta de estoque" aguardando a Bru (e decisão do Loppiano).


## 6C. Publicação de 12/11/2026 (PR #4)
- No ar: redução de peso não cobrada em dobro; itens antigos recuperam acessórios ao editar; comparação com redução automática; tubo 55mm da Real pela tabela; orçamento novo abre a pasta; calculadora em gaveta no computador; Ambiente · Vão · Opção (passo 1, pasta, proposta com 3 jeitos de total); "cotar na outra fábrica como outra opção"; cores por coleção (`js/cores.js`); detalhamento acompanha as medidas.
- Com a Bru: recalcular orçamentos da Decore em aberto (nº 1, 3, 4, 5, 6, 7, 11, 15, 18, 22, 23); nº 29 (Juliana) desmarcar a redução manual; nº 22 (Viviane) trocar o Box 70; nº 4 (Douglas) e 22 corrigir o texto "SEM BANDÔ".
- Resolvido em 21/11/2026: os R\$ 20 por peça da Real (caso Joseane, nº 28) são da **altura acima de 2,00m** na Rolô (não do tubo); entrou no cálculo. Pendente: planilhas (revisão do Olist; tradicionais e serviços) com a Bru.

## 6D. Visual novo do sistema (protótipo aprovado em 20/11/2026)
- Protótipo clicável: https://claude.ai/artifact/XkMRyQH9nAjdvSwubd55VP (curadoria de referências: https://claude.ai/artifact/7qok6Z9ZF3bC5zWm1uZhk3).
- Direção: cara de sistema profissional. Letra única Inter; cinzas puxados para o cinza-areia da logo; vinho só na ação principal e no menu; 4 cores de situação (atrasado, fazer hoje, esperando, ok); cantos de 8px; ícones de traço **no lugar dos emojis**; Cormorant só no logo e na proposta. Logo completa no menu lateral, símbolo (ripas) no celular, tela de entrada escura com as ripas da marca; etiquetas Decore/Real com as cores atuais.
- Navegação: menu lateral no computador; barra embaixo no celular com "+" (orçamento, cálculo rápido, retorno, garantia, tarefa); busca com Ctrl+K.
- Orçamentos (pedido da Bru: escaneabilidade e hierarquia): resumo por passo no topo, lista agrupada por urgência com "próximo passo" escrito e valor alinhado; pasta com nome em destaque, passos compactos, faixa "Próximo passo" com a ação, itens com preços numa coluna e total à vista grande na lateral.
- Ordem combinada para construir na `dev`: 1) peças, cores, letra, logo e tela de entrada; 2) menu lateral + barra do celular; 3) Início novo; 4) Pedidos em colunas; 5) pasta e calculadora. Passos novos do orçamento = etapa separada (mexe no banco). A proposta ao cliente (Word) não muda.

## 7. Backlog completo (ordem sugerida; confirmar com a Bru)
1. **Revisão de produtos do Olist** (seção 6) — em andamento.
2. **Fase 6 · CDP → Olist** (pedido da Bru, item 6 da lista de melhorias de 13/10): criar/atualizar **cliente** e criar **pedido de venda (OS)** pelo sistema no Fechamento.
   - Cliente: procurar no Olist por CPF/CNPJ → celular → nome; se achar, confirmar "é este?" e completar; se não, criar. Guardar o **id do contato** no orçamento.
   - Pedido: itens da opção escolhida + forma de pagamento + parcelas + observações (detalhamento), cada item apontando para o **SKU** do produto. Guardar **id e número do pedido** (`pedido_tiny`) e conferir o valor (como o passo 2 do Fechamento já faz).
   - Precisa: permissão de **escrita** no app do Olist; 2–3 colunas novas (ex.: `olist_contato_id`, `olist_pedido_id`) com aprovação; mapeamento item da calculadora → SKU (depende do item 1). Preenche sozinho os passos 1–2 do Fechamento. Testar com um cliente "TESTE" combinado com a Bru.
3. **Tecido Ateliê**: atualizar a tabela com os preços novos e o custo da Vidal (aguarda dados da Bru).
4. **Módulo de Serviços** (manutenção, lavagem, instalação): aguarda a planilha de preços que a Bru vai preencher com a Madeleine (a DEPARA já tem serviços de 2023 como ponto de partida).
5. Data/versão da tabela **CDP** em `TABELAS_INFO` (pedir à Bru).
6. Fase 5 restante: **alçada de desconto** (Bru e Mirelle até 3–5%; acima, aprovação da Madeleine).
7. 4B: ficha do ateliê. 3B: agendar pelo sistema (adiado).
8. Apresentação do sistema para a Madeleine.

**Pendências com a Bru (não são código):** decidir tornar o repositório privado (conferir antes o impacto na Netlify); atualizar Canva e guias; apagar o projeto vazio do Supabase; conferir saldo de créditos da Netlify após ~25/10.

## 8. Como testar (antes de pedir aprovação)
- `bash testes/rodar_tela.sh` → todos "ok" (banco/Olist simulados; 360px).
- Mudou preço/fórmula ou `app.js`/`precos.js`: `testes/calculos/teste.js` antes × depois (288 cálculos iguais, 0 erros de JS).
- Reabrir um orçamento antigo e editar um item; conferir largura 360px.
- Função do servidor: checar sintaxe com `npx -y esbuild@0.24.0 supabase/functions/olist/index.ts --loader:.ts=ts --format=esm --outfile=/dev/null`, publicar com `deploy_edge_function` e depois conferir com `get_edge_function` + `query_logs`.
- Sempre: commit na `dev` com mensagem em português e push. Atualizar o CLAUDE.md quando mudar algo relevante.

## 9. Atenções
- O site de testes usa o **banco real**: cuidado com dados ao testar à mão.
- O Olist limita 60 consultas/min; as rotas da função já têm tetos (25–40 detalhes por leitura) e não insistem em 403/429.
- Mudar o comportamento de uma tela quase sempre exige atualizar o teste correspondente.
- O Chrome da Bru (extensão Claude in Chrome) é usado para o GitHub (PR) e para conferir o site oficial; abrir aba nova e fechar no fim.
