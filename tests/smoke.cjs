/* ═══════════════════════════════════════════════════════════════
   Smoke-test §35 — Calendário MGC (jsdom, sem navegador/servidor)
   Uso: node smoke.cjs [caminho/do/calendario-mgc.html]
   Sai com código 1 se qualquer checagem falhar.

   O jsdom NÃO fica neste repo (node_modules trava o OneDrive — §2b/r33).
   Rode a partir de uma pasta local com jsdom instalado:
     mkdir %TEMP%\cal-smoke && cd %TEMP%\cal-smoke && npm i jsdom
     node <repo>\tests\smoke.cjs
   (o require resolve o jsdom pelo diretório de trabalho via NODE_PATH
    ou copie este arquivo para a pasta e rode de lá)
═══════════════════════════════════════════════════════════════ */
const fs = require('fs');
const path = require('path');
let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require('jsdom')); }
catch (e) {
  ({ JSDOM, VirtualConsole } = require(path.join(process.cwd(), 'node_modules', 'jsdom')));
}

const HTML_PATH = process.argv[2] || path.join(__dirname, '..', 'calendario-mgc.html');

let html = fs.readFileSync(HTML_PATH, 'utf8');
/* Fonte intocada — as asserções ESTÁTICAS têm de olhar o HTML como ele vai ao ar,
   não a cópia com stubs injetados (§35/r78c: regra que vive no texto-fonte só a
   estática enxerga; o runtime já apagou a evidência). */
const SRC = html;

/* Arquivo COMPANHEIRO do repositório (apresentacao.html, sw.js): ao lado do HTML
   quando existir, senão ao lado deste teste. Sem o fallback, toda rodada de
   mutação — que aponta o harness para uma cópia do app noutra pasta — acende um
   ✗ FIXO do §37; e ruído permanente na saída é exatamente como uma mutação verde
   passa por confirmada, que é o erro que o r72b existe para impedir. */
const arqRepo = (nome) => {
  const aoLado = path.join(path.dirname(HTML_PATH), nome);
  return fs.existsSync(aoLado) ? aoLado : path.join(__dirname, '..', nome);
};

/* ── 1. Neutraliza <script src> de CDN e injeta stubs ─────────── */
html = html.replace(/<script src="https:\/\/[^"]+"[^>]*><\/script>/g, '');
const STUBS = `<script>
  window.QRCode = function(){ }; window.QRCode.CorrectLevel = { M: 0 };
  window.html2canvas = () => Promise.resolve({ toDataURL: () => 'data:,' });
  window.jspdf = { jsPDF: function(){ this.addImage=()=>{}; this.save=()=>{}; this.internal={pageSize:{getWidth:()=>210,getHeight:()=>297}}; } };
  window.DOMPurify = { sanitize: (h) => String(h==null?'':h) };
  window.__sbCalls = [];
  const _sbChain = () => {
    const c = {};
    ['select','eq','order','limit','insert','upsert','update','delete'].forEach(m => {
      c[m] = (...a) => { window.__sbCalls.push({ m, a }); return c; };
    });
    c.single = async () => ({ data: null, error: { code: 'PGRST116' } });
    c.then = (res) => res({ data: null, error: null }); // awaitable
    return c;
  };
  // __fakeSb: o cenário multi-aparelho instala um Supabase falso COM ESTADO no
  // beforeParse; sem esta guarda o stub abaixo o sobrescreveria e nada sincronizaria.
  window.supabase = window.__fakeSb || { createClient: () => ({ from: () => _sbChain() }) };
  // GSI ausente de propósito: o app usa window.google?.accounts (optional chaining)
</script>`;
html = html.replace('</head>', STUBS + '</head>');

/* ── 2. JSDOM com stubs de plataforma no beforeParse ──────────── */
const errors = [];
/* r126b: o jsdom NÃO dispara 'unhandledrejection' na janela — medido no jsdom 29:
   o listener da janela (mais abaixo) recebe 0 eventos e a rejeição vai direto para
   o processo Node, que morre com código 1 — o mesmo de "asserções falharam" — e
   tudo o que vinha depois nem roda. Registrada aqui, a rejeição vira ✗ localizado.
   Ela é cobrada por cenário (os checks de "sem erro de runtime") E na conta final
   (`failed = fail + errors.length`); só por cenário deixaria os demais cenários
   MENOS sensíveis do que antes do handler, porque a queda deixaria de acusar. */
process.on('unhandledRejection', (r) => {
  errors.push('[unhandledRejection] ' + (r && r.message || r));
});
const vc = new VirtualConsole();
vc.on('jsdomError', (e) => {
  const msg = String(e && e.message || e);
  if (/Not implemented|Could not load/i.test(msg)) return;
  errors.push('[jsdomError] ' + msg + (e && e.detail ? ' :: ' + e.detail : ''));
});
vc.on('error', (...a) => { /* console.error do app não é falha */ });

const dom = new JSDOM(html, {
  runScripts: 'dangerously',
  pretendToBeVisual: true,
  url: 'https://localhost/calendario-mgc.html',
  virtualConsole: vc,
  beforeParse(window) {
    window.HTMLCanvasElement.prototype.getContext = () => ({
      fillRect(){}, clearRect(){}, beginPath(){}, arc(){}, fill(){}, stroke(){},
      moveTo(){}, lineTo(){}, save(){}, restore(){}, measureText: () => ({ width: 0 }),
      fillText(){}, translate(){}, scale(){}, setTransform(){}, drawImage(){}
    });
    window.matchMedia = window.matchMedia || ((q) => ({
      matches: false, media: q, addListener(){}, removeListener(){},
      addEventListener(){}, removeEventListener(){}, dispatchEvent(){ return false; }
    }));
    window.scrollTo = () => {};
    window.URL.createObjectURL = window.URL.createObjectURL || (() => 'blob:mock');
    window.URL.revokeObjectURL = window.URL.revokeObjectURL || (() => {});
    const OrigBlob = window.Blob;
    window.Blob = function(parts, opts){ window.__lastBlob = (parts||[]).join(''); return new OrigBlob(parts||[], opts); };
    window.Element.prototype.scrollIntoView = () => {};
    window.structuredClone = window.structuredClone || structuredClone;
    // jsdom não implementa execCommand/queryCommandState (editor rico)
    window.document.execCommand = window.document.execCommand || (() => false);
    window.document.queryCommandState = window.document.queryCommandState || (() => false);
    window.document.queryCommandValue = window.document.queryCommandValue || (() => '');
    window.requestAnimationFrame = window.requestAnimationFrame || ((cb) => setTimeout(cb, 0));
    window.confirm = () => true;   // fluxos de exclusão seguem em frente
    window.alert = () => {};
    window.prompt = (_m, def) => def || 'X';  // aceita o padrão sugerido
    window.onerror = (msg, src, line, col, err) => {
      errors.push('[onerror] ' + msg + ' @' + line + ':' + col + (err && err.stack ? '\n' + err.stack.split('\n').slice(0,3).join('\n') : ''));
    };
    // Mantido para um jsdom futuro que implemente o evento; hoje quem pega é o process.on acima.
    window.addEventListener('unhandledrejection', (e) => {
      errors.push('[unhandledrejection] ' + (e.reason && e.reason.message || e.reason));
    });
  }
});

const { window } = dom;
const $ = (id) => window.document.getElementById(id);

/* ── 3. Assertions ────────────────────────────────────────────── */
let pass = 0, fail = 0;
let harnessFail = null; // r74a: falha do harness é veredito próprio (INCONCLUSIVA)
const results = [];
function check(name, cond, extra) {
  if (cond) { pass++; results.push('  ✓ ' + name); }
  else { fail++; results.push('  ✗ ' + name + (extra ? ' — ' + extra : '')); }
}
/* Leitura/execução TOLERANTE (guia r74a). Um `window.eval` cru derruba a fase
   inteira no primeiro erro — e "sem nenhum ✗ no stdout" é indistinguível de
   "passou", o que faz apagar teste bom. Aqui o erro vira `undefined` e a
   asserção falha LOCALIZADA, sem levar junto as seções seguintes. Aparece na
   prática ao rodar o build ANTERIOR como baseline (r69c): um identificador que
   ainda não existia decapitava tudo depois dele. */
const ev = (expr) => { try { return window.eval(expr); } catch (e) { return undefined; } };

setTimeout(() => {
  try { run(); } catch (e) {
    errors.push('[harness] ' + e.message + '\n' + (e.stack||'').split('\n').slice(0,4).join('\n'));
  }
  // 2ª fase: fluxos com debounce (auto-save do editor de notas = 900ms)
  setTimeout(() => {
    try { runAsync(); } catch (e) {
      errors.push('[harness-async] ' + e.message + '\n' + (e.stack||'').split('\n').slice(0,4).join('\n'));
    }
    // 3ª fase: cenário multi-aparelho (2 jsdom + Supabase falso). Não pode ser
    // síncrona — precisa de dois boots completos e de idas e vindas à nuvem.
    cenarioMultiAparelho()
      .catch((e) => { harnessFail = 'cenário multi-aparelho: ' + (e && e.message || e); })
      .then(() => cenarioMeridiano().catch((e) => { harnessFail = 'cenário Meridiano: ' + (e && e.message || e); }))
      .then(() => cenarioSwFetch().catch((e) => { harnessFail = 'cenário sw.js: ' + (e && e.message || e); }))
      .then(finish);
  }, 1300);
}, 600);

/* Fase assíncrona — precisa que os setTimeout do app tenham disparado */
function runAsync() {
  if (window.__tableCheckPending) {
    check('⊞ insere tabela ne-table 2×3 no editor',
      ev(`document.querySelectorAll('#neEditor table.ne-table td').length`) === 6);
    /* barra contextual de tabela: cursor numa célula → operações */
    const selCell = (row, col) => ev(`(function(){
      const tbl=document.querySelector('#neEditor table.ne-table');if(!tbl)return false;
      const td=tbl.rows[${row}]&&tbl.rows[${row}].children[${col}];if(!td)return false;
      const r=document.createRange();r.selectNodeContents(td);r.collapse(true);
      const s=window.getSelection();s.removeAllRanges();s.addRange(r);return true;
    })()`);
    const clickTbl = (act) => ev(`document.querySelector('#neTablePopup [data-tbl="${act}"]').dispatchEvent(new window.MouseEvent('mousedown',{bubbles:true,cancelable:true}))`);
    selCell(0, 0);
    check('_neCurrentCell acha a célula sob o cursor', ev(`!!_neCurrentCell()`));
    ev(`_neUpdateTableBar()`);
    check('botão ✎ Tabela aparece com o cursor na célula',
      ev(`document.getElementById('neTableEditBtn').style.display`) === 'flex');
    clickTbl('rowAdd');
    check('+ Linha: tabela passa a 4 linhas', ev(`document.querySelector('#neEditor table.ne-table').rows.length`) === 4);
    selCell(0, 0); clickTbl('colAdd');
    check('+ Coluna: linhas passam a 3 células', ev(`document.querySelector('#neEditor table.ne-table').rows[0].children.length`) === 3);
    // marca a célula (0,1), move a coluna p/ a esquerda e confere que mudou de lugar
    ev(`document.querySelector('#neEditor table.ne-table').rows[0].children[1].textContent='MARCA'`);
    selCell(0, 1); clickTbl('colLeft');
    check('Col ←: célula marcada foi para a coluna 0',
      ev(`document.querySelector('#neEditor table.ne-table').rows[0].children[0].textContent`) === 'MARCA');
    selCell(0, 0); clickTbl('rowDel');
    check('− Linha: volta a 3 linhas', ev(`document.querySelector('#neEditor table.ne-table').rows.length`) === 3);
    selCell(0, 0); clickTbl('tblDel');
    check('🗑 remove a tabela, esconde o botão ✎ e fecha o menu',
      ev(`!document.querySelector('#neEditor table.ne-table')`) &&
      ev(`document.getElementById('neTableEditBtn').style.display`) === 'none' &&
      ev(`!document.getElementById('neTablePopup').classList.contains('open')`));
  }
  check('auto-save criou a nota avulsa do teste (após debounce)',
    ev(`!!AppState.standaloneNotes.find(n=>n.title==='Nota Smoke')`));
  /* tags # nas notas (N3) */
  check('noteTags extrai hashtags do título e do conteúdo',
    ev(`JSON.stringify([...noteTags({title:'Plano #trabalho',content:'<div>ver #Mercado e #trabalho</div>'})].sort())`) === '["mercado","trabalho"]');
  ev(`AppState.standaloneNotes.unshift({id:'tsm1',title:'Tag Smoke #teste',content:'x',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()})`);
  ev(`renderNotesView()`);
  check('barra de chips mostra a tag #teste na aba Notas',
    ev(`!!document.querySelector('#nvTagBar [data-ntag="teste"]')`));
  ev(`_noteTagFilter='teste';_renderNotesGrid('')`);
  check('filtro por tag mostra só as notas com a tag',
    ev(`document.querySelectorAll('#nvGrid .note-card').length`) === 1);
  ev(`_noteTagFilter='';AppState.standaloneNotes=AppState.standaloneNotes.filter(n=>n.id!=='tsm1');renderNotesView()`);

  /* busca global encontra a nota avulsa (N2) */
  $('searchInput').value = 'nota smoke';
  ev(`document.getElementById('searchInput').dispatchEvent(new Event('input',{bubbles:true}))`);
  check('busca global lista a nota avulsa (item 🗒 com data-note-id)',
    ev(`!!document.querySelector('#searchResults .search-item[data-note-id]')`));
  $('searchInput').value = '';
  // esvaziar nota existente persiste o vazio (bug N0-5)
  ev(`(function(){
    const n=AppState.standaloneNotes.find(x=>x.title==='Nota Smoke');
    if(n){_editingNoteId=n.id;
      document.getElementById('neEditor').innerHTML='';
      saveNoteEdit();
    }
  })()`);
  check('esvaziar nota existente persiste o vazio (não "volta" o conteúdo antigo)',
    ev(`(AppState.standaloneNotes.find(x=>x.title==='Nota Smoke')||{}).content`) === '');
  ev(`AppState.standaloneNotes=AppState.standaloneNotes.filter(n=>n.title!=='Nota Smoke');saveStandaloneNotes();_editingNoteId=null`);
}

/* ══════ Página pública de apresentação — §37, travada por teste (r84c) ══════
   Nenhum passo do release toca este arquivo: ele não é recompilado, não entra no
   boot do app e ninguém o reabre. Sem teste, ele apodrece em público. A lista de
   internals é DERIVADA do app (r84c) e passa por um filtro de FORMA (r90c) —
   sem ele, metade dos internals de um app em português é palavra comum
   (`categories`, `reviews`, `notes`) e a varredura proibiria o idioma. */
function checkApresentacao() {
  const P = arqRepo('apresentacao.html');
  if (!fs.existsSync(P)) {
    check('§37: apresentacao.html existe', false, P + ' não encontrado');
    return;
  }
  const pag = fs.readFileSync(P, 'utf8');
  const swSrc = (() => { try { return fs.readFileSync(arqRepo('sw.js'), 'utf8'); } catch (e) { return ''; } })();
  // Texto que o leitor vê: sem <script>, sem <style>, sem tags.
  const visivel = pag
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');

  /* Fontes de internals, todas derivadas do fonte do app. */
  const payload = (SRC.match(/function getLocalPayload\(\)\{[\s\S]*?\n\}/) || [''])[0];
  const syncCols = (SRC.match(/const SYNC_COLS=\{[\s\S]*?\n\};/) || [''])[0];
  const fontes = {
    armazenamento: [...SRC.matchAll(/(?:local|session)Storage\.(?:get|set|remove)Item\(\s*'([^']+)'/g)].map(m => m[1]),
    tabelas:       [...SRC.matchAll(/\.from\(\s*'([^']+)'\s*\)/g)].map(m => m[1]),
    colunas:       [...payload.matchAll(/^\s{4}(\w+):/gm)].map(m => m[1]),
    sincronizadas: [...syncCols.matchAll(/^\s{2}(\w+):\s*\{/gm)].map(m => m[1]),
    cacheSW:       [...swSrc.matchAll(/'([\w-]+-v\d+)'/g)].map(m => m[1])
  };
  /* Guarda do r72a/r90c: derivação que SECA em silêncio deixa a regra passar de
     graça — "nenhum dos zero internals apareceu" é sempre verdade. Cada fonte
     tem de devolver pelo menos um item; fonte morta some dentro do total. */
  const secas = Object.keys(fontes).filter(k => fontes[k].length === 0);
  check('§37: nenhuma fonte de internals secou (guarda da derivação)',
    secas.length === 0, 'fontes vazias: ' + JSON.stringify(secas));

  const formaDeIdentificador = (s) => /[_\-.]/.test(s) || /\d/.test(s) || /[a-z][A-Z]/.test(s);
  const internos = [...new Set(Object.values(fontes).flat())].filter(formaDeIdentificador);
  const vazados = internos.filter(n => new RegExp('\\b' + n.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&') + '\\b', 'i').test(visivel));
  check('§37 regra 2: nenhum nome de internal no texto visível',
    internos.length >= 10 && vazados.length === 0,
    internos.length + ' internals derivados; vazados: ' + JSON.stringify(vazados));

  const versoes = visivel.match(/\bv?\d+\.\d+\.\d+\b/g) || [];
  check('§37 regra 3: nenhum número versionado no texto visível',
    versoes.length === 0, JSON.stringify(versoes));

  const externos = [
    ...[...pag.matchAll(/<(?:img|script|link|iframe|source)\b[^>]*?\b(?:src|href)="([^"]+)"/gi)].map(m => m[1]),
    ...[...pag.matchAll(/url\(\s*['"]?([^'")]+)/gi)].map(m => m[1])
  ].filter(u => /^(https?:)?\/\//i.test(u));
  check('§37 regra: zero recurso externo (abre offline e passa na própria CSP)',
    externos.length === 0, JSON.stringify(externos));

  const csp = (pag.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/i) || [])[1] || '';
  check('§37: CSP própria, restritiva e SEM frame-ancestors (ignorado em meta)',
    /default-src 'self'/.test(csp) && /connect-src 'none'/.test(csp) && !/frame-ancestors/i.test(csp),
    csp ? 'frame-ancestors presente ou diretiva faltando' : 'sem CSP');

  const temaOk = /:root\s*\{[^}]*--paper\s*:/.test(pag)
    && /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root:not\(\[data-theme="light"\]\)/.test(pag)
    && /:root\[data-theme="dark"\]\s*\{/.test(pag);
  check('§37: tema nas DUAS formas + fundo de token no body',
    temaOk && /body\s*\{[^}]*background\s*:\s*var\(--/.test(pag),
    'tokens no :root puro / bloco @media / [data-theme] / background do body');
}

function run() {
  /* Boot */
  check('boot sem erro de runtime', errors.length === 0, errors[0]);
  checkApresentacao();
  check('render inicial rodou (today view visível)', $('todayCard') && !$('todayCard').hidden);
  check('AppState existe e expõe events[]', ev('Array.isArray(AppState.events)'));
  /* ── Versão exibida (r38a · r72a · r74b) ──
     A DINÂMICA prova o mecanismo: o rodapé tem de bater com a constante embutida.
     A ESTÁTICA prova a regra: nenhum espelho pode NASCER com o número no HTML —
     com o placeholder trazendo o valor corrente, a dinâmica fica verde mesmo com
     o mecanismo desligado, e o número envelhece sozinho se o hook não rodar. */
  const _appVer = ev('APP_VERSION'); // r74a: undefined no build antigo não pode derrubar a fase
  check('rodapé exibe a versão vinda da constante APP_VERSION',
    !!_appVer && ($('appVersion').textContent||'').trim() === '© MGC · v' + _appVer,
    $('appVersion').textContent + ' vs APP_VERSION=' + _appVer);
  const _vLits = _appVer ? (SRC.match(new RegExp("'" + String(_appVer).replace(/\./g, '\\.') + "'", 'g')) || []) : [];
  check('APP_VERSION é a ÚNICA cópia da semver no HTML (LOCAL_VERSION e ping leem dela)',
    _vLits.length === 1, _vLits.length + ' literais `\'' + ev('APP_VERSION') + '\'` no fonte');
  check('nenhum espelho de versão nasce com o número no HTML (r72a)',
    !/id="appVersion"[^>]*>[^<]*\d+\.\d+\.\d+/.test(SRC),
    (SRC.match(/id="appVersion"[^>]*>[^<]*/) || [''])[0]);

  /* ── Gate do r68(b): transforme a REGRA em teste ──
     Regra: TODA coluna do blob cal_sync que carrega coleção tem de estar inscrita
     num merge — ou no módulo genérico (SYNC_COLS) ou num applyRemote* próprio.
     A lista de colunas é DERIVADA de getLocalPayload, nunca escrita à mão: a
     próxima coluna que nascer fora da união derruba este teste sozinha, sem
     depender de alguém lembrar da regra (o autor do guia já a violou 7 vezes
     no próprio app — categories, routines, quick_tasks, calendars,
     category_colors, top3 e reviews nasceram em last-write-wins). */
  const _payloadSrc = (SRC.match(/function getLocalPayload\(\)\{[\s\S]*?\n\}/) || [''])[0];
  const _colunas = [..._payloadSrc.matchAll(/^\s{4}(\w+):/gm)].map(m => m[1]);
  const _genericas = new Set();
  const _scBloco = (SRC.match(/const SYNC_COLS=\{[\s\S]*?\n\};/) || [''])[0];
  [...(_scBloco.matchAll(/^\s{2}(\w+):\s*\{/gm))].forEach(m => _genericas.add(m[1]));
  const _proprias = new Set([...(SRC.matchAll(/row\.(\w+)\)?return false;|if\(!row\|\|!row\.(\w+)\)/g))]
    .map(m => m[1] || m[2]).filter(Boolean));
  /* r98(e): `routine_checks` SAIU desta lista. Ele é detectado pela regra
     derivada acima (`if(!row||!row.routine_checks)return false;`), e mantê-lo na
     allowlist tornava a asserção permanentemente cega justo para a coluna cujo
     "merge" era uma substituição — o bug do check de rotina da v2.13.1. Exceção
     escrita à mão não verifica nada; corrija o call-site, não abra exceção. */
  ['events','notes','standalone_notes','lists'].forEach(c => _proprias.add(c));
  const _escalares = new Set(['theme','updated_at','id','sync_meta']);
  const _orfas = _colunas.filter(c => !_genericas.has(c) && !_proprias.has(c) && !_escalares.has(c));
  check('toda coleção do blob cal_sync está inscrita num merge (r66a/r68b)',
    _colunas.length >= 14 && _orfas.length === 0,
    _colunas.length + ' colunas derivadas; órfãs: ' + JSON.stringify(_orfas));
  check('as 7 coleções que estavam em last-write-wins estão no SYNC_COLS',
    ['categories','routines','quick_tasks','calendars','category_colors','top3','reviews']
      .every(c => _genericas.has(c)),
    'SYNC_COLS = ' + JSON.stringify([..._genericas]));
  /* r78a/r69a: gravar uma coleção sincronizada SEM passar pelo carimbo por espelho
     é perda de dado silenciosa — o item entra/sai sem carimbo nem tombstone, e o
     merge do outro aparelho decide errado. Era o caso do import de backup, que
     gravava `cal_reviews` na mão. A regra é derivada: para cada chave do
     SYNC_COLS, todo `setItem` dela tem de estar na mesma linha de um
     `carimbarColecao` ou dentro de applyRemoteColecoes (que grava o já fundido). */
  const _lsKeys = [...(_scBloco.matchAll(/ls:'([\w]+)'/g))].map(m => m[1]);
  const _bypass = _lsKeys.filter(k => {
    const re = new RegExp(`localStorage\\.setItem\\('${k}'`, 'g');
    return [...SRC.matchAll(re)].some(m => {
      // janela do trecho que ANTECEDE a gravação: o carimbo costuma vir na linha
      // anterior, dentro da mesma função de save
      const antes = SRC.slice(Math.max(0, m.index - 260), m.index);
      return !/carimbarColecao/.test(antes);
    });
  });
  check('nenhuma gravação de coleção sincronizada escapa do carimbo por espelho (r69a/r78a)',
    _lsKeys.length === 7 && _bypass.length === 0,
    _lsKeys.length + ' chaves derivadas; sem carimbo: ' + JSON.stringify(_bypass));
  check('nenhuma coluna de coleção volta a ser substituída sem união (estado.X = parse(remoto.X))',
    !/AppState\.\w+\s*=\s*JSON\.parse\(row\.\w+\)/.test(SRC) &&
    !/=\s*JSON\.parse\(row\.(routines|categories|quick_tasks|reviews|top3|calendars|category_colors)\)/.test(SRC),
    'atribuição direta de coluna remota ao estado');

  /* ── Evento: criar via modal ── */
  const n0 = ev('AppState.events.length');
  ev(`openNew('2026-07-10')`);
  $('evTitle').value = 'Smoke Reunião';
  $('evStart').value = '09:00'; $('evEnd').value = '10:00';
  $('saveBtn').click();
  check('criar evento aumenta AppState.events', ev('AppState.events.length') === n0 + 1);
  const evId = ev(`(AppState.events.find(e=>e.title==='Smoke Reunião')||{}).id || ''`);
  check('evento criado tem id e localUpdatedAt', !!evId && !!ev(`AppState.events.find(e=>e.id==='${evId}').localUpdatedAt`));

  /* ── Evento: editar ── */
  ev(`openEdit('${evId}')`);
  $('evTitle').value = 'Smoke Reunião v2';
  $('saveBtn').click();
  check('editar evento persiste título', ev(`AppState.events.find(e=>e.id==='${evId}').title`) === 'Smoke Reunião v2');

  /* ── Dois eventos mesmo título+data, horários ≠ (proteção do dedup) ── */
  ev(`openNew('2026-07-11')`);
  $('evTitle').value = 'Dupla'; $('evStart').value = '09:00'; $('evEnd').value = '10:00';
  $('saveBtn').click();
  ev(`openNew('2026-07-11')`);
  $('evTitle').value = 'Dupla'; $('evStart').value = '15:00'; $('evEnd').value = '16:00';
  $('saveBtn').click();
  check('2 eventos mesmo título/data horários ≠ coexistem',
    ev(`AppState.events.filter(e=>e.title==='Dupla'&&e.date==='2026-07-11').length`) === 2);

  /* ── Ocorrências: multi-dia e recorrência ── */
  check('getOccurrences multi-dia (3 dias)',
    ev(`getOccurrences({date:'2026-07-01',dateEnd:'2026-07-03'},'2026-06-25','2026-07-31').length`) === 3);
  check('getOccurrences WEEKLY dentro do range',
    ev(`getOccurrences({date:'2026-07-01',rrule:'WEEKLY'},'2026-07-01','2026-07-31').length`) === 5);
  check('getOccurrences respeita until',
    ev(`getOccurrences({date:'2026-07-01',rrule:'DAILY',until:'2026-07-05'},'2026-07-01','2026-07-31').length`) === 5);

  /* ── Conflito ── */
  check('detectConflicts pega sobreposição',
    ev(`detectConflicts({id:'x',date:'2026-07-11',start:'09:30',end:'09:45'}).length`) >= 1);

  /* ── toggleDone ── */
  ev(`toggleDone('${evId}','2026-07-10')`);
  check('toggleDone marca done', ev(`!!AppState.events.find(e=>e.id==='${evId}').done`));

  /* ── Excluir com undo ── */
  const n1 = ev('AppState.events.length');
  ev(`deleteEventById('${evId}')`);
  check('excluir remove o evento', ev('AppState.events.length') === n1 - 1);
  $('toastUndoBtn').click();
  check('undo restaura o evento', ev(`!!AppState.events.find(e=>e.id==='${evId}')`));

  /* ── Listas: CRUD + merge ── */
  const lid = ev(`(createList('Lista Smoke')||{}).id`);
  ev(`addListItem('${lid}','item A')`);
  ev(`addListItem('${lid}','item B')`);
  check('lista criada com 2 itens', ev(`AppState.lists.find(l=>l.id==='${lid}').items.length`) === 2);
  const iid = ev(`AppState.lists.find(l=>l.id==='${lid}').items[0].id`);
  ev(`toggleListItem('${lid}','${iid}')`);
  check('toggle de item marca done', ev(`AppState.lists.find(l=>l.id==='${lid}').items[0].done`) === true);
  /* ── Aba Listas: grupos por mês + busca + tags ── */
  ev(`(function(){
    AppState.lists.push(
      {id:'lm1',title:'Antiga #velha',createdAt:new Date('2026-05-10T12:00:00').getTime(),updatedAt:Date.now(),items:[{id:'lm1i',title:'comprar pão',done:false,updatedAt:Date.now()}]},
      {id:'lm2',title:'Recente',createdAt:new Date('2026-07-02T12:00:00').getTime(),updatedAt:Date.now(),items:[]}
    );
    _openListId=null;_listsSearch='';_listsTagFilter='';_listsOpenMonths=new Set();
    document.getElementById('listsBody').innerHTML='';
    renderListsView();
  })()`);
  check('aba Listas agrupa por mês de criação (Maio e Julho/2026 presentes)',
    ev(`(function(){const t=document.getElementById('listsGroups').textContent;return t.includes('Maio/2026')&&t.includes('Julho/2026');})()`));
  check('grupos começam recolhidos (sem cards visíveis)',
    ev(`document.querySelectorAll('#listsGroups .list-card').length`) === 0);
  ev(`document.querySelector('#listsGroups [data-mtoggle="2026-05"]').click()`);
  check('clicar no mês abre e mostra a lista com título + (data de criação)',
    ev(`(function(){const c=document.querySelector('#listsGroups .list-card .list-card-title');return !!c&&c.textContent.includes('Antiga')&&c.textContent.includes('(10/05/2026)');})()`));
  ev(`_listsSearch='pão';_renderListsGroups()`);
  check('busca por termo de ITEM encontra a lista (e expande os grupos)',
    ev(`document.querySelectorAll('#listsGroups .list-card').length`) === 1 &&
    ev(`document.querySelector('#listsGroups .list-card-title').textContent.includes('Antiga')`));
  ev(`_listsSearch='';_listsTagFilter='velha';_renderListsGroups()`);
  check('filtro #tag da aba Listas funciona',
    ev(`document.querySelectorAll('#listsGroups .list-card').length`) === 1 &&
    ev(`!!document.querySelector('#listsTagBar [data-ltag="velha"]')`));
  ev(`_listsTagFilter='';AppState.lists=AppState.lists.filter(l=>l.id!=='lm1'&&l.id!=='lm2');document.getElementById('listsBody').innerHTML='';renderListsView()`);

  /* ── L1: arquivar + limpar concluídos ── */
  ev(`(function(){
    AppState.lists=AppState.lists.filter(l=>l.id!=='la1');
    AppState.lists.push({id:'la1',title:'Arquiva Smoke',createdAt:Date.now(),updatedAt:Date.now(),items:[
      {id:'la1a',title:'feito',done:true,updatedAt:Date.now()},
      {id:'la1b',title:'pendente',done:false,updatedAt:Date.now()}]});
    _openListId='la1';_listsSearch='';_listsTagFilter='';document.getElementById('listsBody').innerHTML='';renderListsView();
  })()`);
  ev(`clearDoneItems('la1')`);
  check('limpar concluídos remove só os itens done (+ tombstone)',
    ev(`(function(){const l=AppState.lists.find(x=>x.id==='la1');return l.items.length===1&&l.items[0].title==='pendente'&&!!AppState.listsDel['la1a'];})()`));
  ev(`archiveList('la1')`);
  check('arquivar marca archivedAt e sai do detalhe p/ a visão geral',
    ev(`!!AppState.lists.find(x=>x.id==='la1').archivedAt`) && ev(`_openListId===null`));
  ev(`_listsOpenMonths=new Set(['__arch__']);document.getElementById('listsBody').innerHTML='';renderListsView()`);
  check('lista arquivada NÃO aparece nos grupos por mês; aparece na seção Arquivadas',
    ev(`!document.querySelector('#listsGroups .lists-month:not(.lists-month-arch) [data-openlist="la1"]')`) &&
    ev(`!!document.querySelector('#listsGroups .lists-month-arch [data-openlist="la1"]')`));
  ev(`unarchiveList('la1')`);
  check('desarquivar remove archivedAt e volta às ativas',
    ev(`!AppState.lists.find(x=>x.id==='la1').archivedAt`));
  ev(`AppState.lists=AppState.lists.filter(l=>l.id!=='la1');delete AppState.listsDel['la1a'];_openListId=null;saveLists();document.getElementById('listsBody').innerHTML='';renderListsView()`);

  /* ── L2: ponte item → Hoje / evento ── */
  ev(`(function(){
    AppState.lists=AppState.lists.filter(l=>l.id!=='lp1');
    AppState.lists.push({id:'lp1',title:'Ponte Smoke',createdAt:Date.now(),updatedAt:Date.now(),items:[{id:'lp1a',title:'Comprar café',done:false,updatedAt:Date.now()}]});
    _openListId='lp1';document.getElementById('listsBody').innerHTML='';renderListsView();
  })()`);
  const qtBefore = ev(`AppState.quickTasks.length`);
  ev(`listItemToToday('lp1','lp1a')`);
  check('item → Hoje cria quickTask com o título (e não remove da lista)',
    ev(`AppState.quickTasks.some(t=>t.title==='Comprar café'&&t.date===todayDs())`) &&
    ev(`AppState.quickTasks.length`) === qtBefore + 1 &&
    ev(`AppState.lists.find(x=>x.id==='lp1').items.length`) === 1);
  ev(`listItemToEvent('lp1','lp1a')`);
  check('item → evento abre o modal com o título preenchido',
    ev(`document.getElementById('overlay').classList.contains('open')`) &&
    ev(`document.getElementById('evTitle').value`) === 'Comprar café');
  ev(`closeModal();AppState.quickTasks=AppState.quickTasks.filter(t=>t.title!=='Comprar café');AppState.lists=AppState.lists.filter(l=>l.id!=='lp1');_openListId=null;saveLists();saveQuickTasks();document.getElementById('listsBody').innerHTML='';renderListsView()`);

  /* ── L3: templates de lista ── */
  ev(`AppState.listTemplates=[];AppState.lists=AppState.lists.filter(l=>l.id!=='lt1')`);
  ev(`AppState.lists.push({id:'lt1',title:'Viagem',createdAt:Date.now(),updatedAt:Date.now(),items:[{id:'lt1a',title:'Passaporte',done:true,updatedAt:Date.now()},{id:'lt1b',title:'Carregador',done:false,updatedAt:Date.now()}]})`);
  const tplId = ev(`(saveListAsTemplate('lt1','Viagem')||{}).id`);
  check('salvar como modelo captura os itens (títulos, sem status done)',
    ev(`(function(){const t=AppState.listTemplates.find(x=>x.id==='${tplId}');return !!t&&t.items.length===2&&t.items[0].title==='Passaporte'&&!('done' in t.items[0]);})()`));
  const newLid = ev(`(createListFromTemplate('${tplId}')||{}).id`);
  check('criar lista a partir do modelo gera itens novos (todos desmarcados)',
    ev(`(function(){const l=AppState.lists.find(x=>x.id==='${newLid}');return !!l&&l.title==='Viagem'&&l.items.length===2&&l.items.every(i=>i.done===false)&&l.items[0].id!=='lt1a';})()`));
  check('payload de sync inclui list_templates (envelope v2 com tombstones — r66a)',
    ev(`(function(){const p=JSON.parse(getLocalPayload().list_templates);
      return p.v===2&&Array.isArray(p.templates)&&p.templates.length>=1&&typeof p.del==='object';})()`) === true);
  check('applyRemotePayload carrega list_templates',
    ev(`(function(){applyRemotePayload({events:'[]',list_templates:JSON.stringify([{id:'rt9',name:'Remoto',items:[{title:'x'}],createdAt:Date.now()}])});return AppState.listTemplates.some(t=>t.id==='rt9');})()`) === true);
  // painel de modelos na visão geral
  ev(`_openListId=null;AppState.listTemplates=[{id:'tp1',name:'Compras',items:[{title:'leite'}],createdAt:Date.now()}];document.getElementById('listsBody').innerHTML='';renderListsView();_renderListTemplates();document.getElementById('listTemplatesPanel').style.display='block'`);
  check('painel de modelos mostra o chip com nome e contagem',
    ev(`(function(){const c=document.querySelector('#listTemplatesPanel [data-usetpl="tp1"]');return !!c&&c.textContent.includes('Compras')&&c.textContent.includes('(1)');})()`));
  ev(`deleteListTemplate('tp1')`);
  check('excluir modelo remove do estado', ev(`!AppState.listTemplates.some(t=>t.id==='tp1')`));
  ev(`AppState.listTemplates=[];AppState.lists=AppState.lists.filter(l=>l.id!=='lt1'&&l.id!=='${newLid}');_openListId=null;saveLists();saveListTemplates();document.getElementById('listsBody').innerHTML='';renderListsView()`);

  /* ── L4: fixar lista na aba Hoje + concluir (colapsável, check bidirecional) ── */
  ev(`AppState.lists=AppState.lists.filter(l=>l.id!=='lf1');AppState.lists.push({id:'lf1',title:'Supermercado',createdAt:Date.now(),updatedAt:Date.now(),pinnedToday:true,items:[{id:'lf1a',title:'Leite',done:false,updatedAt:Date.now()},{id:'lf1b',title:'Pão',done:false,updatedAt:Date.now()}]});_todayListsExpanded=new Set();AppState.viewMode='today';renderToday()`);
  check('lista fixada aparece na aba Hoje (colapsada, com progresso 0/2)',
    ev(`!!document.querySelector('.tv-pinlists [data-tldone="lf1"]')`) &&
    ev(`document.querySelector('.tv-pinlists .tl-prog').textContent`) === '0/2' &&
    ev(`document.querySelectorAll('.tv-pinlists .tl-item').length`) === 0);
  ev(`document.querySelector('.tv-pinlists [data-tlexp="lf1"]').click()`);
  check('expandir a lista mostra os itens', ev(`document.querySelectorAll('.tv-pinlists .tl-item').length`) === 2);
  ev(`document.querySelector('.tv-pinlists [data-tlitem="lf1|lf1a"]').click()`);
  check('checar item na Hoje marca o item REAL da lista (bidirecional) e atualiza o progresso',
    ev(`AppState.lists.find(l=>l.id==='lf1').items[0].done`) === true &&
    ev(`document.querySelector('.tv-pinlists .tl-prog').textContent`) === '1/2');
  ev(`document.querySelector('.tv-pinlists [data-tldone="lf1"]').click()`);
  check('check da própria lista a marca como concluída (done)',
    ev(`AppState.lists.find(l=>l.id==='lf1').done`) === true);
  ev(`AppState.viewMode='lists';_openListId=null;_listsSearch='';_listsTagFilter='';_listsOpenMonths=new Set([listMonthKey(AppState.lists.find(l=>l.id==='lf1'))]);document.getElementById('listsBody').innerHTML='';renderListsView()`);
  check('na aba Listas o card mostra 📌 (fixada) e ✓ (concluída, riscada)',
    ev(`(function(){const c=document.querySelector('#listsGroups .list-card[data-openlist="lf1"]');return !!c&&c.classList.contains('list-card-done')&&c.textContent.includes('📌')&&c.textContent.includes('✓');})()`));
  ev(`toggleListPinToday('lf1')`);
  check('desafixar remove pinnedToday (e some da Hoje)', ev(`!AppState.lists.find(l=>l.id==='lf1').pinnedToday`));
  ev(`AppState.lists=AppState.lists.filter(l=>l.id!=='lf1');_openListId=null;_todayListsExpanded=new Set();AppState.viewMode='today';saveLists();renderToday()`);

  // merge não ressuscita excluído nem apaga criado
  const mg = ev(`(function(){
    const A=[{id:'l1',title:'A',updatedAt:100,items:[{id:'i1',title:'x',updatedAt:100}]}];
    const B=[{id:'l2',title:'B',updatedAt:200,items:[]}];
    const r=mergeListCollections(A,{},B,{l1:150});
    return JSON.stringify({n:r.lists.length,ids:r.lists.map(l=>l.id).sort()});
  })()`);
  check('mergeListCollections: tombstone remove l1, l2 sobrevive', mg === '{"n":1,"ids":["l2"]}', mg);

  /* ── Merge de eventos por id + tombstones (E1) ── */
  const em = ev(`(function(){
    const A=[{id:'e1',title:'A',localUpdatedAt:new Date(100).toISOString()},{id:'e2',title:'B-old',localUpdatedAt:new Date(100).toISOString()}];
    const B=[{id:'e2',title:'B-new',localUpdatedAt:new Date(200).toISOString()},{id:'e3',title:'C',localUpdatedAt:new Date(200).toISOString()}];
    const r=mergeEventCollections(A,{},B,{e1:150});
    return JSON.stringify({ids:r.events.map(e=>e.id).sort(),b:r.events.find(e=>e.id==='e2').title});
  })()`);
  check('mergeEventCollections: tombstone remove e1, conflito vence o mais novo, e3 entra',
    em === '{"ids":["e2","e3"],"b":"B-new"}', em);
  check('mergeEventCollections: ausência remota NÃO apaga local (sem tombstone)',
    ev(`mergeEventCollections([{id:'k1',title:'x',localUpdatedAt:new Date().toISOString()}],{},[],{}).events.length`) === 1);
  check('applyRemoteEventsMerge aceita formato antigo (array puro)',
    ev(`(function(){
      applyRemoteEventsMerge({events:JSON.stringify([{id:'zz9',title:'remoto',localUpdatedAt:new Date().toISOString()}])});
      const ok=!!AppState.events.find(e=>e.id==='zz9');
      AppState.events=AppState.events.filter(e=>e.id!=='zz9');delete AppState.eventsDel['zz9'];save();
      return ok;
    })()`) === true);
  check('payload de sync usa formato v2 {v,events,del}',
    ev(`(function(){const p=JSON.parse(getLocalPayload().events);return p.v===2&&Array.isArray(p.events)&&typeof p.del==='object';})()`) === true);

  /* excluir cria tombstone; undo o remove */
  ev(`openNew('2026-07-12')`);
  $('evTitle').value = 'Smoke Tumba';
  $('saveBtn').click();
  const tid = ev(`(AppState.events.find(e=>e.title==='Smoke Tumba')||{}).id||''`);
  ev(`deleteEventById('${tid}')`);
  check('excluir evento grava tombstone', ev(`!!AppState.eventsDel['${tid}']`));
  $('toastUndoBtn').click();
  check('undo apaga o tombstone e restaura', ev(`!AppState.eventsDel['${tid}'] && !!AppState.events.find(e=>e.id==='${tid}')`));
  ev(`AppState.events=AppState.events.filter(e=>e.id!=='${tid}');save()`);

  /* ── Merge de notas no sync (v2.6.1): união por id/chave + tombstones —
        cobre o vetor da perda de notas (device com blob velho vencia o push) ── */
  check('merge notas avulsas: device com blob velho NÃO apaga nota remota nova',
    ev(`(function(){const r=mergeStandaloneNoteCollections([],{},[{id:'sn1',title:'do outro device',updatedAt:100}],{});return r.notes.length===1&&r.notes[0].id==='sn1';})()`) === true);
  check('merge notas avulsas: conflito de id vence o updatedAt mais recente',
    ev(`(function(){const r=mergeStandaloneNoteCollections([{id:'a',title:'velha',updatedAt:1}],{},[{id:'a',title:'nova',updatedAt:2}],{});return r.notes[0].title==='nova';})()`) === true);
  check('merge notas avulsas: tombstone remoto remove, mas edição local mais nova sobrevive',
    ev(`(function(){const r=mergeStandaloneNoteCollections([{id:'x',updatedAt:5},{id:'y',updatedAt:20}],{},[],{x:10,y:10});return !r.notes.find(n=>n.id==='x')&&!!r.notes.find(n=>n.id==='y');})()`) === true);
  check('excluir nota avulsa grava tombstone (diff no save)',
    ev(`(function(){AppState.standaloneNotes.push({id:'snDel',title:'t',createdAt:1,updatedAt:1});saveStandaloneNotes();AppState.standaloneNotes=AppState.standaloneNotes.filter(n=>n.id!=='snDel');saveStandaloneNotes();return !!AppState.standaloneNotesDel['snDel'];})()`) === true);
  check('merge notas por data: nota remota nova entra sem apagar a local',
    ev(`(function(){notesStore={k1:'local'};notesMeta={k1:1};notesDel={};const ch=applyRemoteNotesMerge({notes:JSON.stringify({k2:'remota',__meta:{v:2,ts:{k2:2},del:{}}})},false);return ch===true&&notesStore.k1==='local'&&notesStore.k2==='remota';})()`) === true);
  check('merge notas por data: tombstone remoto apaga a local mais antiga',
    ev(`(function(){notesStore={k3:'antiga'};notesMeta={k3:1};notesDel={};applyRemoteNotesMerge({notes:JSON.stringify({__meta:{v:2,ts:{},del:{k3:9}}})},false);const ok=!('k3' in notesStore);notesStore={};notesMeta={};notesDel={};return ok;})()`) === true);
  check('payload de sync leva __meta nas notas e {v:2,notes,del} nas avulsas',
    ev(`(function(){const p=getLocalPayload();const n=JSON.parse(p.notes),s=JSON.parse(p.standalone_notes);return !!(n.__meta&&n.__meta.v===2&&s.v===2&&Array.isArray(s.notes));})()`) === true);

  /* ── Banner de update do SW: ✕ silencia por 24h (Safari re-exibia a cada load) ── */
  ev(`localStorage.removeItem('mgc_sw_banner_snooze');_showSwUpdateBanner()`);
  check('banner de update do SW aparece', !!$('swUpdateBanner'));
  ev(`document.getElementById('swUpdateDismiss').click()`);
  check('✕ remove o banner e grava snooze de 24h',
    !$('swUpdateBanner') && ev(`+(localStorage.getItem('mgc_sw_banner_snooze')||0)`) > Date.now());
  ev(`_showSwUpdateBanner()`);
  check('banner respeita o snooze (não re-aparece)', !$('swUpdateBanner'));
  ev(`localStorage.removeItem('mgc_sw_banner_snooze')`);
  check('_swCacheNum extrai o número do CACHE_NAME (handshake do banner)',
    ev(`_swCacheNum('cal-mgc-v209')`) === 209 && ev(`_swCacheNum('lixo')`) === null);
  check('_maybeShowSwUpdateBanner sem SW registrado não quebra nem exibe banner',
    ev(`(function(){try{_maybeShowSwUpdateBanner();return !document.getElementById('swUpdateBanner');}catch(e){return false;}})()`) === true);

  /* ── gcalToMgc (E3): all-day exclusivo, desc sem rodapé, hora no fuso local ── */
  check('gcalToMgc: all-day de 1 dia não vira 2 dias (end exclusivo)',
    ev(`(function(){const e=gcalToMgc({id:'g1',start:{date:'2026-07-10'},end:{date:'2026-07-11'}});return e.date==='2026-07-10'&&e.dateEnd==='2026-07-10';})()`) === true);
  check('gcalToMgc: remove rodapé Categoria:/Tags: da descrição (round-trip)',
    ev(`gcalToMgc({id:'g2',start:{date:'2026-07-10'},end:{date:'2026-07-11'},description:'minha nota\\nCategoria: Aula\\nTags: a, b'}).desc`) === 'minha nota');
  check('gcalToMgc: dateTime convertido ao fuso do aparelho',
    ev(`(function(){
      const iso='2026-07-06T14:00:00-03:00';const d=new Date(iso);
      const exp=String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0');
      return gcalToMgc({id:'g3',start:{dateTime:iso},end:{dateTime:'2026-07-06T15:00:00-03:00'}}).start===exp;
    })()`) === true);
  check('gcalMeet extrai hangoutLink e entryPoint de vídeo',
    ev(`gcalMeet({hangoutLink:'https://meet.google.com/abc'})==='https://meet.google.com/abc' && gcalMeet({conferenceData:{entryPoints:[{entryPointType:'video',uri:'https://meet.google.com/xyz'}]}})==='https://meet.google.com/xyz'`) === true);

  /* ── Participantes → attendees do Google (alerta em grupo, Fase 1) ── */
  check('mgcToGcal: participantes viram attendees com privacidade fechada',
    ev(`(function(){
      const o=mgcToGcal({title:'x',date:'2026-08-01',participants:['a@x.com','b@y.org']});
      return JSON.stringify(o.attendees)==='[{"email":"a@x.com"},{"email":"b@y.org"}]'
        && o.guestsCanSeeOtherGuests===false && o.guestsCanInviteOthers===false;
    })()`) === true);
  check('mgcToGcal: sem participantes não emite attendees (não vaza campo)',
    ev(`(function(){const o=mgcToGcal({title:'x',date:'2026-08-01'});
      return !('attendees' in o)&&!('guestsCanSeeOtherGuests' in o);})()`) === true);
  check('gcalToMgc: evento de convite → gcalIsGuest + organizador, SEM copiar a lista alheia',
    ev(`(function(){
      const e=gcalToMgc({id:'gp1',start:{date:'2026-08-01'},end:{date:'2026-08-02'},
        organizer:{email:'dono@x.com',self:false},
        attendees:[{email:'dono@x.com'},{email:'eu@y.com',self:true},{email:'outro@z.com'}]});
      return e.gcalIsGuest===true && e.gcalOrganizerEmail==='dono@x.com'
        && JSON.stringify(e.participants)==='[]';
    })()`) === true);
  check('gcalToMgc: evento PRÓPRIO com convidados guarda a lista (sem o self) p/ o PUT não apagar',
    ev(`(function(){
      const e=gcalToMgc({id:'gp1b',start:{date:'2026-08-01'},end:{date:'2026-08-02'},
        organizer:{email:'eu@y.com',self:true},
        attendees:[{email:'eu@y.com',self:true},{email:'conv@z.com'}]});
      return e.gcalIsGuest===false && JSON.stringify(e.participants)==='["conv@z.com"]';
    })()`) === true);
  check('convite institucional de 160 pessoas não polui o estado local (nem o blob de sync)',
    ev(`(function(){
      const many=Array.from({length:160},(_,i)=>({email:'p'+i+'@inst.edu'}));
      const e=gcalToMgc({id:'gp1c',start:{date:'2026-08-01'},end:{date:'2026-08-02'},
        organizer:{email:'reitoria@inst.edu',self:false},attendees:many});
      return e.participants.length===0 && e.gcalOrganizerEmail==='reitoria@inst.edu';
    })()`) === true);
  check('participantsSummary corta a lista longa e sinaliza o resto',
    ev(`participantsSummary({participants:['a@x.com','b@x.com','c@x.com','d@x.com','e@x.com']})`) === 'a@x.com, b@x.com, c@x.com +2' &&
    ev(`participantsSummary({participants:['a@x.com']})`) === 'a@x.com' &&
    ev(`participantsSummary({})`) === '');
  check('painel do dia mostra a linha 👥 (é onde o usuário clica, não só a busca)',
    ev(`(function(){
      const d='2026-08-14';
      AppState.events.push({id:'dpp1',title:'Evento com convidado',date:d,dateEnd:d,start:'09:00',end:'10:00',participants:['conv@x.com'],calendarId:'default'});
      renderDayPanel(d);
      const ok=/👥[^<]*conv@x\\.com/.test(document.getElementById('dpBody').innerHTML);
      AppState.events=AppState.events.filter(e=>e.id!=='dpp1');
      return ok;
    })()`) === true);
  check('painel do dia identifica quem convidou em evento de convite',
    ev(`(function(){
      const d='2026-08-15';
      AppState.events.push({id:'dpp2',title:'Convite alheio',date:d,dateEnd:d,start:'09:00',end:'10:00',participants:[],gcalIsGuest:true,gcalOrganizerEmail:'dono@x.com',calendarId:'default'});
      renderDayPanel(d);
      const ok=/👤 convite de dono@x\\.com/.test(document.getElementById('dpBody').innerHTML);
      AppState.events=AppState.events.filter(e=>e.id!=='dpp2');
      return ok;
    })()`) === true);
  /* ── v2.13.3: texto de evento nunca vira marcação (guia r68b: a regra vira teste) ──
     Seis pontos montavam texto no HTML sem esc(). O local e a categoria chegam de fora
     (.ics e Google Agenda) e o Top 3 copia o título do evento arrastado — e sincroniza.
     Carga INERTE (<img data-xss>): a prova é a marcação não existir no DOM; esperar o
     onerror seria teste cego, porque o jsdom não carrega imagem (r90c). Cada check também
     exige o texto ESCRITO na tela — sem isso passaria de graça com o evento fora dela (r113). */
  check('v2.13.3: folha do dia (celular) escreve local e categoria como texto, sem virar marcação',
    ev(`(function(){
      const P=n=>'<img data-xss="'+n+'">',d='2026-08-20';
      AppState.events.push({id:'xss1',title:'Evento xss',date:d,dateEnd:d,start:'09:00',end:'10:00',location:P(2),category:P(3),calendarId:'default'});
      invalidateEvMapCache();openMobileDaySheet(d);
      const b=document.getElementById('mdsBody');
      const ok=b.querySelectorAll('img[data-xss]').length===0&&b.textContent.includes(P(2))&&b.textContent.includes(P(3));
      AppState.events=AppState.events.filter(e=>e.id!=='xss1');invalidateEvMapCache();
      document.getElementById('mdsSheet').classList.remove('open');document.getElementById('mdsOverlay').classList.remove('open');
      return ok;
    })()`) === true);
  check('v2.13.3: Top 3 escreve o título arrastado como texto (ele sincroniza entre aparelhos)',
    ev(`(function(){
      const P=n=>'<img data-xss="'+n+'">',td=todayDs(),antes=AppState.top3Data[td];
      AppState.top3Data[td]=[{text:P(5),done:false,srcType:'event',srcId:'x'},{text:'',done:false},{text:'',done:false}];
      renderToday();
      const t=document.querySelector('.top3-text');
      const ok=!!t&&document.querySelectorAll('.top3-text img[data-xss]').length===0&&t.textContent.includes(P(5));
      if(antes===undefined)delete AppState.top3Data[td];else AppState.top3Data[td]=antes;
      renderToday();
      return ok;
    })()`) === true);
  check('v2.13.3: Estatísticas escrevem o nome da categoria como texto (vem do CATEGORIES do .ics)',
    ev(`(function(){
      const P=n=>'<img data-xss="'+n+'">',d=ds(AppState.cur.getFullYear(),AppState.cur.getMonth(),10);
      AppState.events.push({id:'xss3',title:'Evento xss',date:d,dateEnd:d,start:'09:00',end:'10:00',category:P(3),calendarId:'default'});
      invalidateEvMapCache();openStats('month');
      const c=document.getElementById('statsContent');
      const ok=c.querySelectorAll('img[data-xss]').length===0&&c.textContent.includes(P(3));
      AppState.events=AppState.events.filter(e=>e.id!=='xss3');invalidateEvMapCache();
      document.getElementById('statsOverlay').classList.remove('open');
      return ok;
    })()`) === true);
  check('v2.13.3: painel do dia escreve as tags como texto',
    ev(`(function(){
      const P=n=>'<img data-xss="'+n+'">',d='2026-08-21';
      AppState.events.push({id:'xss4',title:'Evento xss',date:d,dateEnd:d,start:'09:00',end:'10:00',tags:[P(4)],calendarId:'default'});
      invalidateEvMapCache();renderDayPanel(d);
      const b=document.getElementById('dpBody');
      const ok=b.querySelectorAll('img[data-xss]').length===0&&b.textContent.includes(P(4));
      AppState.events=AppState.events.filter(e=>e.id!=='xss4');invalidateEvMapCache();
      return ok;
    })()`) === true);
  check('v2.13.3: formulário de evento escreve as tags digitadas como texto',
    ev(`(function(){
      const P=n=>'<img data-xss="'+n+'">',antes=currentTags;
      currentTags=[P(6)];renderTagPills();
      const w=document.getElementById('tagsInputWrap');
      const ok=w.querySelectorAll('img[data-xss]').length===0&&w.textContent.includes(P(6));
      currentTags=antes;renderTagPills();
      return ok;
    })()`) === true);
  check('gcalToMgc: evento próprio (organizer.self) → gcalIsGuest false',
    ev(`gcalToMgc({id:'gp2',start:{date:'2026-08-01'},end:{date:'2026-08-02'},organizer:{email:'eu@y.com',self:true}}).gcalIsGuest`) === false);
  check('gcalToMgc: sem organizer → gcalIsGuest false (evento solo não vira convite)',
    ev(`gcalToMgc({id:'gp3',start:{date:'2026-08-01'},end:{date:'2026-08-02'}}).gcalIsGuest`) === false);
  check('shouldPushUpdate: bloqueia evento de convidado e libera o do dono',
    ev(`(function(){
      const base={gcalId:'g',title:'t',date:'2026-08-01',localUpdatedAt:'2026-08-02T10:00:00Z',gcalUpdated:'2026-08-01T10:00:00Z'};
      return shouldPushUpdate({...base,gcalIsGuest:true})===false
        && shouldPushUpdate({...base})===true
        && shouldPushUpdate({...base,localUpdatedAt:'2026-07-01T10:00:00Z'})===false
        && shouldPushUpdate({...base,gcalId:undefined})===false;
    })()`) === true);
  /* ── Escrita perdida do push: merge do Supabase caindo durante o await ──
     Reproduz o bug real de duplicação (v2.8.0 e anteriores): applyRemoteEventsMerge
     faz `AppState.events = mg.events` e a referência capturada antes do fetch vira
     órfã → o gcalId devolvido pelo Google era gravado no vazio. ── */
  const _mergeMidFlight = `(function(){
    // simula o efeito do merge remoto: MESMOS dados, objetos NOVOS
    AppState.events=AppState.events.map(e=>({...e}));
  })()`;
  check('BASELINE: gravar na referência capturada PERDE o gcalId após o merge (o bug)',
    ev(`(function(){
      AppState.events.push({id:'lw1',title:'Perdido',date:'2026-09-01',start:'08:00',localUpdatedAt:'2026-09-01T10:00:00Z'});
      const ref=AppState.events.find(e=>e.id==='lw1');   // referência capturada antes do await
      ${_mergeMidFlight};                                 // merge do Supabase no meio do voo
      ref.gcalId='G-PERDIDO';                             // como o código antigo fazia
      const naoPersistiu=!AppState.events.find(e=>e.id==='lw1').gcalId;
      AppState.events=AppState.events.filter(e=>e.id!=='lw1');
      return naoPersistiu;
    })()`) === true);
  check('gcalApplyPushResult relocaliza por id e o gcalId SOBREVIVE ao merge',
    ev(`(function(){
      AppState.events.push({id:'lw2',title:'Salvo',date:'2026-09-01',start:'08:00',localUpdatedAt:'2026-09-01T10:00:00Z'});
      const ref=AppState.events.find(e=>e.id==='lw2');
      ${_mergeMidFlight};
      gcalApplyPushResult(ref.id,{gcalId:'G-OK',gcalUpdated:'2026-09-01T11:00:00Z'});
      const vivo=AppState.events.find(e=>e.id==='lw2');
      const ok=vivo.gcalId==='G-OK'&&vivo.gcalUpdated==='2026-09-01T11:00:00Z'
        && shouldPushUpdate(vivo)===false;   // e sai da fila de pendentes
      AppState.events=AppState.events.filter(e=>e.id!=='lw2');
      return ok;
    })()`) === true);
  check('gcalApplyPushResult devolve false se o evento sumiu durante o sync (não recria)',
    ev(`gcalApplyPushResult('nao-existe-mais',{gcalId:'X'})`) === false);
  // código sem as linhas de comentário — o docblock do fix cita o padrão antigo de propósito
  const _srcCode = fs.readFileSync(HTML_PATH,'utf8').split('\n').filter(l=>!/^\s*\/\//.test(l)).join('\n');
  check('o push do gcalSync usa a relocalização (não grava na referência capturada)',
    !/\bev\.gcalId\s*=\s*created\.id/.test(_srcCode) &&
    !/\bev\.gcalUpdated\s*=\s*updated_res\.updated/.test(_srcCode) &&
    (_srcCode.match(/gcalApplyPushResult\(ev\.id,/g)||[]).length === 2);

  /* ── Duplicação com DOIS aparelhos: o vínculo com o Google não pode morrer no LWW ──
     Cenário real (PC cria e sincroniza; celular só puxou do Supabase e sincroniza depois):
     a cópia do celular não tem gcalId e tem localUpdatedAt igual ou mais novo → vencia o
     merge e apagava o vínculo → o sync seguinte reenviava o evento → duplicata no Google. */
  check('merge: cópia SEM vínculo não apaga o gcalId de quem já sincronizou (remoto vence)',
    ev(`(function(){
      const pc  ={id:'d1',title:'Reunião',date:'2026-09-10',start:'08:00',gcalId:'G1',gcalUpdated:'2026-09-09T10:00:00Z',localUpdatedAt:'2026-09-09T09:00:00Z'};
      const cel ={id:'d1',title:'Reunião',date:'2026-09-10',start:'14:00',localUpdatedAt:'2026-09-09T11:00:00Z'}; // editou depois, sem vínculo
      const m=mergeEventCollections([pc],{},[cel],{});
      const e=m.events[0];
      return e.start==='14:00' && e.gcalId==='G1' && e.gcalUpdated==='2026-09-09T10:00:00Z';
    })()`) === true, 'conteúdo do mais recente + vínculo preservado');
  check('merge: vínculo do remoto é absorvido quando o LOCAL vence o conteúdo',
    ev(`(function(){
      const local ={id:'d2',title:'X',date:'2026-09-10',start:'14:00',localUpdatedAt:'2026-09-09T11:00:00Z'};
      const remoto={id:'d2',title:'X',date:'2026-09-10',start:'08:00',gcalId:'G2',localUpdatedAt:'2026-09-09T09:00:00Z'};
      const e=mergeEventCollections([local],{},[remoto],{}).events[0];
      return e.start==='14:00' && e.gcalId==='G2';
    })()`) === true);
  check('merge: empate de carimbo não perde o vínculo (o sync não carimba localUpdatedAt)',
    ev(`(function(){
      const t='2026-09-09T09:00:00Z';
      const local ={id:'d3',title:'X',date:'2026-09-10',start:'08:00',gcalId:'G3',localUpdatedAt:t};
      const remoto={id:'d3',title:'X',date:'2026-09-10',start:'08:00',localUpdatedAt:t};
      return mergeEventCollections([local],{},[remoto],{}).events[0].gcalId==='G3';
    })()`) === true);
  check('merge: meetLink e propriedade também sobrevivem ao merge',
    ev(`(function(){
      const local ={id:'d4',title:'X',date:'2026-09-10',gcalId:'G4',meetLink:'https://meet.google.com/x',gcalIsGuest:true,gcalOrganizerEmail:'dono@x.com',localUpdatedAt:'2026-09-09T09:00:00Z'};
      const remoto={id:'d4',title:'X2',date:'2026-09-10',localUpdatedAt:'2026-09-09T11:00:00Z'};
      const e=mergeEventCollections([local],{},[remoto],{}).events[0];
      return e.title==='X2'&&e.meetLink==='https://meet.google.com/x'&&e.gcalIsGuest===true&&e.gcalOrganizerEmail==='dono@x.com';
    })()`) === true);
  check('BASELINE: sem a união do vínculo, o evento voltaria à fila de envio (duplicaria)',
    ev(`(function(){
      const cel={id:'d5',title:'X',date:'2026-09-10',start:'14:00',localUpdatedAt:'2026-09-09T11:00:00Z'};
      const semUniao=!cel.gcalId;                 // como o merge devolvia antes
      const comUniao=mergeEventCollections([{...cel,gcalId:'G5'}],{},[cel],{}).events[0];
      // sem vínculo o push trata como evento NOVO (POST) — com vínculo, vira PUT
      return semUniao===true && !!comUniao.gcalId;
    })()`) === true);
  check('merge: exclusão por tombstone continua valendo (a união não ressuscita evento)',
    ev(`(function(){
      const local={id:'d6',title:'X',date:'2026-09-10',gcalId:'G6',localUpdatedAt:'2026-09-09T09:00:00Z'};
      return mergeEventCollections([local],{},[],{d6:Date.parse('2026-09-09T12:00:00Z')}).events.length===0;
    })()`) === true);

  /* ── O Google não pode atropelar edição local pendente (v2.9.1) ──
     Caso real: evento arrastado no PC para outro dia; ao sincronizar, a sala do Meet
     havia bumpado o `updated` do Google → a versão velha do Google voltava e a
     edição do usuário sumia (e ainda era reenviada como se fosse dele). */
  check('🛡️ edição local pendente MAIS NOVA vence o Google (não perde o que o usuário fez)',
    ev(`gcalRemoteWins(
      {gcalUpdated:'2026-09-01T10:00:00Z',localUpdatedAt:'2026-09-01T12:00:00Z'},
      {updated:'2026-09-01T11:00:00Z'})`) === false);
  check('Google mais novo que a edição local vence (edição feita no Google chega ao app)',
    ev(`gcalRemoteWins(
      {gcalUpdated:'2026-09-01T10:00:00Z',localUpdatedAt:'2026-09-01T11:00:00Z'},
      {updated:'2026-09-01T12:00:00Z'})`) === true);
  check('Google inalterado desde a última sincronização não mexe em nada',
    ev(`gcalRemoteWins({gcalUpdated:'2026-09-01T10:00:00Z'},{updated:'2026-09-01T10:00:00Z'})`) === false);
  check('sem edição local pendente, o Google mais novo vence',
    ev(`gcalRemoteWins({gcalUpdated:'2026-09-01T10:00:00Z'},{updated:'2026-09-01T12:00:00Z'})`) === true);
  check('empate entre mudança do Google e edição local: vence o Google (evita pingue-pongue)',
    ev(`gcalRemoteWins(
      {gcalUpdated:'2026-09-01T10:00:00Z',localUpdatedAt:'2026-09-01T12:00:00Z'},
      {updated:'2026-09-01T12:00:00Z'})`) === true);
  check('o pull usa o predicado nomeado (não a comparação antiga)',
    /if\(gcalRemoteWins\(local,gcEv\)\)/.test(fs.readFileSync(HTML_PATH,'utf8')) &&
    !/gcUpdated>localUpdated/.test(fs.readFileSync(HTML_PATH,'utf8').split('\n').filter(l=>!/^\s*\/\//.test(l)).join('\n')));

  /* ── r66(a) aplicado aos modelos de lista (v2.10.3) ── */
  check('🛡️ modelos: aparelho SEM modelos não apaga os do outro (ausência ≠ exclusão)',
    ev(`(function(){
      AppState.listTemplates=[{id:'lt1',name:'Compras',items:[{title:'x'}],updatedAt:'2026-10-01T10:00:00Z'}];
      AppState.listTemplatesDel={};
      applyRemoteListTemplates({list_templates:JSON.stringify({v:2,templates:[],del:{}})});
      return AppState.listTemplates.length===1;
    })()`) === true);
  check('modelos: exclusão em outro aparelho propaga por tombstone',
    ev(`(function(){
      applyRemoteListTemplates({list_templates:JSON.stringify({v:2,templates:[],del:{lt1:Date.parse('2026-10-01T12:00:00Z')}})});
      return AppState.listTemplates.length===0;
    })()`) === true);
  check('modelos: conflito de mesmo id vence o carimbo mais recente',
    ev(`(function(){
      AppState.listTemplates=[{id:'lt2',name:'Velho',items:[],updatedAt:'2026-10-01T10:00:00Z'}];
      AppState.listTemplatesDel={};
      applyRemoteListTemplates({list_templates:JSON.stringify({v:2,templates:[{id:'lt2',name:'Novo',items:[],updatedAt:'2026-10-01T12:00:00Z'}],del:{}})});
      return AppState.listTemplates[0].name==='Novo';
    })()`) === true);
  check('modelos: lê o formato antigo (array cru) e usa createdAt como carimbo',
    ev(`(function(){
      AppState.listTemplates=[];AppState.listTemplatesDel={};
      applyRemoteListTemplates({list_templates:JSON.stringify([{id:'lt3',name:'Antigo',items:[],createdAt:1750000000000}])});
      return AppState.listTemplates.length===1&&_ltUt(AppState.listTemplates[0])===1750000000000;
    })()`) === true);
  check('modelos: novo modelo nasce carimbado e o payload vai no envelope v2',
    ev(`(function(){
      AppState.lists.unshift({id:'ltl1',title:'Base',createdAt:Date.now(),updatedAt:Date.now(),items:[{id:'i1',title:'a',done:false}]});
      const t=saveListAsTemplate('ltl1','Modelo Smoke');
      const p=JSON.parse(getLocalPayload().list_templates);
      const ok=!!t.updatedAt&&p.v===2&&Array.isArray(p.templates)&&typeof p.del==='object';
      AppState.lists=AppState.lists.filter(l=>l.id!=='ltl1');
      return ok;
    })()`) === true);
  check('modelos: excluir grava tombstone e o desfazer recarimba (não é reapagado)',
    ev(`(function(){
      const t=AppState.listTemplates.find(x=>x.name==='Modelo Smoke');if(!t)return false;
      deleteListTemplate(t.id);
      const temTomb=!!AppState.listTemplatesDel[t.id];
      const sumiu=!AppState.listTemplates.find(x=>x.id===t.id);
      document.getElementById('toastUndoBtn').onclick();
      const voltou=!!AppState.listTemplates.find(x=>x.id===t.id);
      const semTomb=!AppState.listTemplatesDel[t.id];
      AppState.listTemplates=AppState.listTemplates.filter(x=>x.name!=='Modelo Smoke');
      AppState.listTemplatesDel={};saveListTemplates();
      return temTomb&&sumiu&&voltou&&semTomb;
    })()`) === true);

  /* ── Cancelamento silencioso (v2.10.2): a preferência viaja NA FILA ── */
  check('fila de exclusão lê o formato antigo (string) e o novo ({id,notify})',
    ev(`_dqId('abc')==='abc' && _dqNotify('abc')===true
      && _dqId({id:'x',notify:false})==='x' && _dqNotify({id:'x',notify:false})===false
      && _dqNotify({id:'y',notify:true})===true && _dqNotify({id:'z'})===true`) === true);
  check('🔇 excluir evento com aviso DESMARCADO enfileira cancelamento silencioso',
    ev(`(function(){
      localStorage.removeItem('cal_gcal_delete_queue');
      gcalMarkDeleted('g-silencioso',false);
      const q=JSON.parse(localStorage.getItem('cal_gcal_delete_queue'));
      return q.length===1&&q[0].id==='g-silencioso'&&_dqNotify(q[0])===false;
    })()`) === true);
  check('excluir com aviso LIGADO mantém o cancelamento notificado (padrão)',
    ev(`(function(){
      localStorage.removeItem('cal_gcal_delete_queue');
      gcalMarkDeleted('g-avisa',true);
      return _dqNotify(JSON.parse(localStorage.getItem('cal_gcal_delete_queue'))[0])===true;
    })()`) === true);
  check('desfazer a exclusão tira o item da fila (nos dois formatos)',
    ev(`(function(){
      localStorage.setItem('cal_gcal_delete_queue',JSON.stringify(['antigo',{id:'novo',notify:false}]));
      gcalUnmarkDeleted('novo');
      const q=JSON.parse(localStorage.getItem('cal_gcal_delete_queue'));
      gcalUnmarkDeleted('antigo');
      const q2=JSON.parse(localStorage.getItem('cal_gcal_delete_queue'));
      return q.length===1&&_dqId(q[0])==='antigo'&&q2.length===0;
    })()`) === true);
  check('o DELETE monta sendUpdates a partir da fila (não fixo na URL)',
    /const _upd=_dqNotify\(item\)\?'\?sendUpdates=all':'';/.test(fs.readFileSync(HTML_PATH,'utf8')) &&
    !/events\/\$\{encodeURIComponent\(gcalId\)\}\?sendUpdates=all/.test(fs.readFileSync(HTML_PATH,'utf8')));
  ev(`localStorage.removeItem('cal_gcal_delete_queue')`);

  /* ── Grupos de participantes (v2.10.0): ATALHO, não vínculo ── */
  ev(`openNew('2026-10-01')`);
  check('alerta padrão de evento novo é 10 min', $('evAlert').value === '10');
  ev(`addParticipants('a@x.com, b@x.com')`);
  check('salva os participantes atuais como grupo nomeado',
    ev(`savePartGroupFromCurrent('Turma A')`) === true &&
    ev(`(function(){const g=AppState.participantGroups.find(x=>x.name==='Turma A');
      return !!g&&JSON.stringify(g.emails)==='["a@x.com","b@x.com"]';})()`) === true);
  check('grupo sem nome ou sem participantes não é salvo',
    ev(`savePartGroupFromCurrent('')`) === false &&
    ev(`(function(){const bk=currentParticipants;currentParticipants=[];
      const r=savePartGroupFromCurrent('Vazio');currentParticipants=bk;return r;})()`) === false);
  check('chip do grupo aparece com nome e contagem',
    ev(`!!document.querySelector('#pgChips [data-pg]')`) &&
    /Turma A · 2/.test(ev(`document.getElementById('pgChips').innerHTML`)));
  ev(`currentParticipants=[];renderPartPills()`);
  ev(`document.querySelector('#pgChips [data-pg]').click()`);
  check('clicar no grupo expande os e-mails em chips no evento',
    ev(`JSON.stringify(currentParticipants)`) === '["a@x.com","b@x.com"]');
  ev(`addParticipants('c@x.com')`);
  check('🔗 grupo é ATALHO: mudar os participantes do evento não altera o grupo',
    ev(`JSON.stringify(AppState.participantGroups.find(x=>x.name==='Turma A').emails)`) === '["a@x.com","b@x.com"]');
  check('salvar com o MESMO nome substitui a lista do grupo (não duplica)',
    ev(`(function(){savePartGroupFromCurrent('Turma A');
      const gs=AppState.participantGroups.filter(x=>x.name==='Turma A');
      return gs.length===1&&gs[0].emails.length===3;})()`) === true);
  check('grupo não vaza para o evento salvo (o evento leva só os e-mails)',
    ev(`(function(){const o=mgcToGcal({id:'g1',title:'x',date:'2026-10-01',participants:['a@x.com']});
      return !('participantGroups' in o)&&o.attendees.length===1;})()`) === true);
  check('grupos entram no payload do Supabase (coluna nova, fallback r9 cobre tabela antiga)',
    ev(`(function(){const p=getLocalPayload();
      return typeof p.participant_groups==='string'&&JSON.parse(p.participant_groups).groups.some(g=>g.name==='Turma A');})()`) === true);
  /* 🛡️ REGRESSÃO v2.10.1: coleção nunca em last-write-wins (r12/r42).
     Na v2.10.0 um aparelho sem grupos publicava [] e APAGAVA os do outro. */
  check('🛡️ aparelho SEM grupos não apaga os grupos do outro (ausência ≠ exclusão)',
    ev(`(function(){
      const antes=AppState.participantGroups.length;
      applyRemoteParticipantGroups({participant_groups:JSON.stringify({v:2,groups:[],del:{}})});
      return antes>0 && AppState.participantGroups.length===antes;
    })()`) === true);
  check('grupo excluído em outro aparelho some por TOMBSTONE (não por ausência)',
    ev(`(function(){
      AppState.participantGroups=[{id:'pg1',name:'X',emails:['a@x.com'],updatedAt:'2026-10-01T10:00:00Z'}];
      applyRemoteParticipantGroups({participant_groups:JSON.stringify({v:2,groups:[],del:{pg1:Date.parse('2026-10-01T12:00:00Z')}})});
      return AppState.participantGroups.length===0;
    })()`) === true);
  check('edição posterior ao tombstone sobrevive (undo em outro aparelho não é reapagado)',
    ev(`(function(){
      AppState.participantGroups=[{id:'pg2',name:'Y',emails:['a@x.com'],updatedAt:'2026-10-02T10:00:00Z'}];
      AppState.participantGroupsDel={};
      applyRemoteParticipantGroups({participant_groups:JSON.stringify({v:2,groups:[],del:{pg2:Date.parse('2026-10-01T10:00:00Z')}})});
      return AppState.participantGroups.length===1;
    })()`) === true);
  check('conflito de mesmo id: vence o carimbo mais recente',
    ev(`(function(){
      AppState.participantGroups=[{id:'pg3',name:'Velho',emails:['a@x.com'],updatedAt:'2026-10-01T10:00:00Z'}];
      AppState.participantGroupsDel={};
      applyRemoteParticipantGroups({participant_groups:JSON.stringify({v:2,groups:[{id:'pg3',name:'Novo',emails:['b@x.com'],updatedAt:'2026-10-01T12:00:00Z'}],del:{}})});
      return AppState.participantGroups[0].name==='Novo';
    })()`) === true);
  check('lê o formato antigo da v2.10.0 (array cru) sem quebrar',
    ev(`(function(){
      AppState.participantGroups=[];AppState.participantGroupsDel={};
      applyRemoteParticipantGroups({participant_groups:JSON.stringify([{id:'pg4',name:'Antigo',emails:['a@x.com']}])});
      return AppState.participantGroups.length===1&&AppState.participantGroups[0].name==='Antigo';
    })()`) === true);
  check('grupo novo é carimbado (senão o merge não sabe quem é mais recente)',
    ev(`(function(){
      AppState.participantGroups=[];currentParticipants=['a@x.com'];
      savePartGroupFromCurrent('Carimbo');
      return !!AppState.participantGroups[0].updatedAt;
    })()`) === true);
  check('payload dos grupos vai no envelope v2 com tombstones',
    ev(`(function(){const p=JSON.parse(getLocalPayload().participant_groups);
      return p.v===2&&Array.isArray(p.groups)&&typeof p.del==='object';})()`) === true);

  check('applyRemotePayload traz grupos de outro aparelho',
    ev(`(function(){
      applyRemotePayload({participant_groups:JSON.stringify([{id:'r1',name:'Remoto',emails:['z@x.com']}])});
      return AppState.participantGroups.some(g=>g.name==='Remoto');})()`) === true);
  ev(`AppState.participantGroups=[];saveParticipantGroups();renderPartGroups();currentParticipants=[];renderPartPills();closeModal()`);

  /* ── Densidade (v2.12.0): cobertura das superfícies + coerência JS×CSS ── */
  {
    const _css = fs.readFileSync(HTML_PATH,'utf8');
    // superfícies que a auditoria apontou como descobertas
    const _novas = ['mds-event','mds-event-title','mds-event-time','list-card','list-card-title',
                    'list-item','list-item-title','modal','modal-title','field'];
    const _semRegra = _novas.filter(c =>
      !new RegExp(`body\\.compact \\.?${c}[{,\\s]`).test(_css) ||
      !new RegExp(`body\\.large \\.?${c}[{,\\s]`).test(_css));
    check('densidade alcança sheet do dia, Listas e modais (compact E large)',
      _semRegra.length === 0, 'sem regra: ' + _semRegra.join(', '));
    // no mobile, regra sem !important perde para as ~189 declarações dos blocos responsivos
    const _mob = _css.slice(_css.indexOf('Sheet do dia no mobile'));
    check('regras de densidade do sheet mobile usam !important (senão perdem no mobile)',
      (_mob.slice(0,1200).match(/!important/g)||[]).length >= 8);
    check('input no mobile não desce de 16px (evita zoom automático do iOS — §24)',
      /body\.compact \.field input[^}]*font-size:16px!important/.test(_css));
  }
  check('getHourH espelha o CSS: sem preferência = base 48px (não o comfortable)',
    ev(`(function(){const bk=localStorage.getItem('cal_density');
      localStorage.removeItem('cal_density');const semPref=getHourH();
      localStorage.setItem('cal_density','comfortable');const conf=getHourH();
      localStorage.setItem('cal_density','compact');const comp=getHourH();
      localStorage.setItem('cal_density','large');const lg=getHourH();
      if(bk)localStorage.setItem('cal_density',bk);else localStorage.removeItem('cal_density');
      return semPref===48&&conf===56&&comp===36&&lg===64;})()`) === true);
  check('_applyDensity troca a classe sem corromper vizinhas (remoção por classe inteira)',
    ev(`(function(){
      document.body.classList.add('design-extra');
      _applyDensity('large');
      const a=document.body.classList.contains('large')&&document.body.classList.contains('design-extra');
      _applyDensity('compact');
      const b=document.body.classList.contains('compact')&&!document.body.classList.contains('large')
        &&document.body.classList.contains('design-extra');
      document.body.classList.remove('design-extra','compact');
      return a&&b;})()`) === true);

  /* ── O campo Alerta reflete a escolha ao reabrir (v2.11.1) ── */
  check('reabrir evento com "Sem alerta" mostra "Sem alerta" (não o padrão)',
    ev(`(function(){
      AppState.events.push({id:'al1',title:'Sem alerta smoke',date:'2026-11-05',dateEnd:'2026-11-05',start:'09:00',end:'10:00',alert:null,calendarId:'default'});
      openEdit('al1');
      const v=document.getElementById('evAlert').value;
      closeModal();AppState.events=AppState.events.filter(e=>e.id!=='al1');
      return v==='';
    })()`) === true);
  check('reabrir evento com alerta escolhido mostra o valor escolhido',
    ev(`(function(){
      AppState.events.push({id:'al2',title:'Alerta smoke',date:'2026-11-05',dateEnd:'2026-11-05',start:'09:00',end:'10:00',alert:30,calendarId:'default'});
      openEdit('al2');
      const v=document.getElementById('evAlert').value;
      closeModal();AppState.events=AppState.events.filter(e=>e.id!=='al2');
      return v==='30';
    })()`) === true);
  check('"Na hora" (0) reabre como "Na hora", não como padrão',
    ev(`(function(){
      AppState.events.push({id:'al3',title:'Na hora smoke',date:'2026-11-05',dateEnd:'2026-11-05',start:'09:00',end:'10:00',alert:0,calendarId:'default'});
      openEdit('al3');
      const v=document.getElementById('evAlert').value;
      closeModal();AppState.events=AppState.events.filter(e=>e.id!=='al3');
      return v==='0';
    })()`) === true);
  check('evento SEM o campo alerta (antigo/importado) assume o padrão de 10 min',
    ev(`(function(){
      AppState.events.push({id:'al4',title:'Legado smoke',date:'2026-11-05',dateEnd:'2026-11-05',start:'09:00',end:'10:00',calendarId:'default'});
      openEdit('al4');
      const v=document.getElementById('evAlert').value;
      closeModal();AppState.events=AppState.events.filter(e=>e.id!=='al4');
      return v==='10';
    })()`) === true);
  check('round-trip: salvar "Sem alerta" persiste null e não vira o padrão',
    ev(`(function(){
      openNew('2026-11-06');
      document.getElementById('evTitle').value='RT alerta';
      document.getElementById('evAlert').value='';
      document.getElementById('saveBtn').click();
      const e=AppState.events.find(x=>x.title==='RT alerta');
      const ok=!!e&&e.alert===null;
      AppState.events=AppState.events.filter(x=>x.title!=='RT alerta');save();
      return ok;
    })()`) === true);

  /* ── Lembrete por evento no Google (v2.11.0) ── */
  check('mgcToGcal: o alerta do app vira lembrete do evento no Google',
    ev(`(function(){const r=mgcToGcal({id:'a1',title:'x',date:'2026-11-01',alert:20}).reminders;
      return r.useDefault===false&&r.overrides.length===1&&r.overrides[0].minutes===20&&r.overrides[0].method==='popup';})()`) === true);
  check('mgcToGcal: "Na hora" (0 min) não é confundido com "sem alerta"',
    ev(`(function(){const r=mgcToGcal({id:'a2',title:'x',date:'2026-11-01',alert:0}).reminders;
      return r.overrides.length===1&&r.overrides[0].minutes===0;})()`) === true);
  check('mgcToGcal: "Sem alerta" no app = sem lembrete no Google (não o padrão do calendário)',
    ev(`(function(){const r=mgcToGcal({id:'a3',title:'x',date:'2026-11-01',alert:null}).reminders;
      return r.useDefault===false&&r.overrides.length===0;})()`) === true);
  check('gcalToMgc: importa o lembrete quando o evento do Google tem override',
    ev(`gcalToMgc({id:'a4',start:{date:'2026-11-01'},end:{date:'2026-11-02'},
      reminders:{useDefault:false,overrides:[{method:'popup',minutes:45}]}}).alert`) === 45);
  check('gcalToMgc: override vazio no Google = sem alerta no app',
    ev(`gcalToMgc({id:'a5',start:{date:'2026-11-01'},end:{date:'2026-11-02'},
      reminders:{useDefault:false,overrides:[]}}).alert`) === null);
  check('gcalToMgc: com useDefault=true NÃO mexe no alerta local (chave ausente)',
    ev(`(function(){const e=gcalToMgc({id:'a6',start:{date:'2026-11-01'},end:{date:'2026-11-02'},
      reminders:{useDefault:true}});return !('alert' in e);})()`) === true);
  check('gcalToMgc: evento sem campo reminders não zera o alerta local',
    ev(`(function(){const e=gcalToMgc({id:'a7',start:{date:'2026-11-01'},end:{date:'2026-11-02'}});
      return !('alert' in e);})()`) === true);
  check('gcalToMgc: prefere o override popup quando há e-mail junto',
    ev(`gcalToMgc({id:'a8',start:{date:'2026-11-01'},end:{date:'2026-11-02'},
      reminders:{useDefault:false,overrides:[{method:'email',minutes:1440},{method:'popup',minutes:15}]}}).alert`) === 15);
  check('o pull pede reminders ao Google (senão a volta nunca chega)',
    /fields:'[^']*reminders[^']*'/.test(fs.readFileSync(HTML_PATH,'utf8')));

  /* ── Reunião do Meet + controle de notificação (v2.9.0) ── */
  check('mgcToGcal: addMeet pede sala com requestId ESTÁVEL (reenvio não cria 2ª sala)',
    ev(`(function(){
      const o=mgcToGcal({id:'ev9',title:'x',date:'2026-09-01',addMeet:true});
      const c=o.conferenceData&&o.conferenceData.createRequest;
      return !!c && c.requestId==='mgc-ev9' && c.conferenceSolutionKey.type==='hangoutsMeet';
    })()`) === true);
  check('mgcToGcal: evento que JÁ tem sala não pede outra (intenção ≠ fato)',
    ev(`!mgcToGcal({id:'ev9',title:'x',date:'2026-09-01',addMeet:true,meetLink:'https://meet.google.com/abc'}).conferenceData`) === true);
  check('mgcToGcal: sem addMeet não emite conferenceData (não vaza campo)',
    ev(`!mgcToGcal({id:'ev9',title:'x',date:'2026-09-01'}).conferenceData`) === true);
  check('gcalPushParams: conferenceDataVersion só quando o CORPO traz a conferência',
    ev(`(function(){
      const evc={id:'a',participants:[]};
      return gcalPushParams(evc,{conferenceData:{createRequest:{}}})==='?conferenceDataVersion=1'
        && gcalPushParams(evc,{})==='';
    })()`) === true);
  check('🛡️ REGRESSÃO: corpo SEM conferência nunca leva conferenceDataVersion (PUT apagaria a sala)',
    ev(`(function(){
      const casos=[{},{summary:'x'},{attendees:[{email:'a@x.com'}]}];
      const evc={id:'a',participants:['a@x.com'],notifyGuests:true};
      return casos.every(b=>gcalPushParams(evc,b).indexOf('conferenceDataVersion')===-1);
    })()`) === true);
  check('gcalPushParams: notifyGuests=false não manda e-mail (mas mantém a sala)',
    ev(`(function(){
      const evc={id:'a',participants:['a@x.com'],notifyGuests:false};
      return gcalPushParams(evc,{})===''
        && gcalPushParams(evc,{conferenceData:{}})==='?conferenceDataVersion=1';
    })()`) === true);
  check('gcalPushParams: notifyGuests ausente (evento pré-v2.9.0) AVISA — silêncio não é acidental',
    ev(`gcalPushParams({id:'a',participants:['a@x.com']},{})`) === '?sendUpdates=all');
  check('gcalPushParams: os dois parâmetros convivem',
    ev(`gcalPushParams({id:'a',participants:['a@x.com'],notifyGuests:true},{conferenceData:{}})`) === '?sendUpdates=all&conferenceDataVersion=1');
  check('gcalPushParams: sem participantes não manda sendUpdates (ninguém a notificar)',
    ev(`gcalPushParams({id:'a',participants:[],notifyGuests:true},{})`) === '');
  /* UI: os dois checkboxes no formulário */
  ev(`openNew('2026-09-01')`);
  check('novo evento nasce sem Meet e COM aviso ligado',
    ev(`wantsMeet===false && notifyGuests===true`) &&
    ev(`document.getElementById('notifyRow').classList.contains('done-active')`) === true);
  ev(`document.getElementById('addMeetRow').click()`);
  $('evTitle').value = 'Smoke Meet';
  $('saveBtn').click();
  check('save persiste addMeet/notifyGuests no evento',
    ev(`(function(){const e=AppState.events.find(x=>x.title==='Smoke Meet');
      return !!e&&e.addMeet===true&&e.notifyGuests===true;})()`) === true);
  const meetId = ev(`(function(){const e=AppState.events.find(x=>x.title==='Smoke Meet');
    e.meetLink='https://meet.google.com/abc-defg-hij';save();return e.id;})()`);
  ev(`openEdit('${meetId}')`);
  check('evento com sala já criada: checkbox marcado e travado',
    ev(`wantsMeet===true && document.getElementById('addMeetRow').style.pointerEvents`) === 'none');
  ev(`closeModal();AppState.events=AppState.events.filter(e=>e.title!=='Smoke Meet');save()`);
  // cross-check estático: o parâmetro perigoso só pode existir dentro de gcalPushParams
  const _srcCdv = fs.readFileSync(HTML_PATH,'utf8').split('\n')
    .filter(l=>!/^\s*\/\//.test(l) && /conferenceDataVersion/.test(l));
  check('conferenceDataVersion aparece só na função que o deriva do corpo',
    _srcCdv.length === 1 && /p\.push\('conferenceDataVersion=1'\)/.test(_srcCdv[0]), _srcCdv.join(' | '));

  check('gcalNotifyParam: só manda sendUpdates=all quando há participantes',
    ev(`gcalNotifyParam({participants:['a@x.com']})==='?sendUpdates=all' && gcalNotifyParam({})==='' && gcalNotifyParam({participants:[]})===''`) === true);
  check('gcalOwnershipFields backfilla evento local já existente (guard não fica cego)',
    ev(`(function(){
      const conv={id:'L1',gcalId:'g9',title:'t',date:'2026-08-01'};
      Object.assign(conv,gcalOwnershipFields({organizer:{email:'dono@x.com',self:false},attendees:[{email:'c@x.com'}]}));
      const meu={id:'L2',gcalId:'g10',title:'t',date:'2026-08-01'};
      Object.assign(meu,gcalOwnershipFields({organizer:{email:'eu@y.com',self:true},attendees:[{email:'c@x.com'}]}));
      return conv.gcalIsGuest===true && conv.gcalOrganizerEmail==='dono@x.com' && conv.participants.length===0
        && meu.gcalIsGuest===false && JSON.stringify(meu.participants)==='["c@x.com"]';
    })()`) === true);
  check('isValidEmail rejeita texto solto/incompleto e aceita e-mail real',
    ev(`isValidEmail('foo')===false && isValidEmail('a@b')===false && isValidEmail('a b@c.com')===false && isValidEmail('a@b.com')===true`) === true);

  /* UI dos chips: Enter cria, e-mail inválido não cria, e o save persiste */
  ev(`openNew('2026-08-01')`);
  const typePart = (val) => {
    $('partInput').value = val;
    ev(`document.getElementById('partInput').dispatchEvent(new window.KeyboardEvent('keydown',{key:'Enter',bubbles:true,cancelable:true}))`);
  };
  typePart('convidado@exemplo.com');
  check('chip de participante criado ao pressionar Enter',
    ev(`JSON.stringify(currentParticipants)`) === '["convidado@exemplo.com"]' &&
    ev(`document.querySelectorAll('#partInputWrap .tag-pill').length`) === 1);
  typePart('nao-e-email');
  check('e-mail inválido não vira chip (evita 400 na API do Google)',
    ev(`currentParticipants.length`) === 1);
  check('e-mail inválido permanece no campo para o usuário corrigir',
    $('partInput').value === 'nao-e-email');
  $('partInput').value = '';
  typePart('turma1@x.com, turma2@x.com; lixo turma3@x.com');
  check('lista colada entra de uma vez e só o pedaço inválido sobra no campo',
    ev(`JSON.stringify(currentParticipants)`) === '["convidado@exemplo.com","turma1@x.com","turma2@x.com","turma3@x.com"]' &&
    $('partInput').value === 'lixo', $('partInput').value);
  $('partInput').value = '';
  ev(`currentParticipants=['convidado@exemplo.com'];renderPartPills()`);
  typePart('MAIUSCULA@Exemplo.COM');
  check('e-mail é normalizado em minúsculas',
    ev(`currentParticipants[1]`) === 'maiuscula@exemplo.com');
  ev(`document.querySelectorAll('#partInputWrap .tag-pill-remove')[1].click()`);
  check('✕ do chip remove só aquele participante',
    ev(`JSON.stringify(currentParticipants)`) === '["convidado@exemplo.com"]');
  $('evTitle').value = 'Smoke Convite';
  $('saveBtn').click();
  check('save persiste ev.participants no evento',
    ev(`JSON.stringify((AppState.events.find(e=>e.title==='Smoke Convite')||{}).participants)`) === '["convidado@exemplo.com"]');
  /* G1: editar evento de convite preserva a flag de propriedade (senão o push dá 403) */
  const guestId = ev(`(function(){
    const e=AppState.events.find(x=>x.title==='Smoke Convite');
    e.gcalId='gguest';e.gcalIsGuest=true;e.gcalOrganizerEmail='dono@x.com';save();return e.id;
  })()`);
  ev(`openEdit('${guestId}')`);
  check('aviso de convidado aparece ao editar evento de convite',
    ev(`document.getElementById('guestNoticeField').style.display`) !== 'none');
  $('evTitle').value = 'Smoke Convite editado';
  $('saveBtn').click();
  check('editar evento de convite preserva gcalIsGuest/organizador (guard segue valendo)',
    ev(`(function(){const e=AppState.events.find(x=>x.title==='Smoke Convite editado');
      return !!e&&e.gcalIsGuest===true&&e.gcalOrganizerEmail==='dono@x.com'&&shouldPushUpdate(e)===false;})()`) === true);
  ev(`AppState.events=AppState.events.filter(e=>!/^Smoke Convite/.test(e.title));save()`);

  /* ── Quick add (parser NL) ── */
  if (ev(`typeof window.quickAddParse==='function' || typeof quickAddParse==='function'`)) {
    check('quickAddParse é executável', true);
  }

  /* ── Escapes e validação de URL (E5) ── */
  check('safeMeetUrl bloqueia javascript: e aceita https://',
    ev(`safeMeetUrl('javascript:alert(1)')==='' && safeMeetUrl('https://meet.google.com/x')!=='' && safeMeetUrl('https://a"onmouseover="x')==='https://a&quot;onmouseover=&quot;x'`) === true);
  check('nome de calendário malicioso é escapado na sidebar',
    ev(`(function(){
      calendars.push({id:'xss1',name:'<img src=x onerror=window.__xss=1>',color:'#000',visible:true});
      renderCalendarList();
      const ok=!document.querySelector('#calendarItems img') && !window.__xss;
      calendars=calendars.filter(c=>c.id!=='xss1');renderCalendarList();
      return ok;
    })()`) === true);

  /* ── Backup v7 completo (E4) ── */
  $('exportJsonBtn').click();
  let backup = {};
  try { backup = JSON.parse(ev('window.__lastBlob') || '{}'); } catch (e) {}
  check('backup exporta v7 completo (standaloneNotes/calendars/categories/routineChecks/listTemplates)',
    backup.version === 7 && 'standaloneNotes' in backup && 'calendars' in backup &&
    'categories' in backup && 'routineChecks' in backup && 'listTemplates' in backup && Array.isArray(backup.events),
    'keys: ' + Object.keys(backup).join(','));

  /* ── ICS builder produz VCALENDAR ── */
  check('buildIcs gera VCALENDAR com eventos', /BEGIN:VEVENT/.test(ev('buildIcs()')));

  /* ── ICS: escaping RFC 5545 + DTEND multi-dia (E7) ── */
  const ics = ev(`(function(){
    const bak=AppState.events;
    AppState.events=[{id:'i1',title:'Prova, final; teste',date:'2026-08-01',dateEnd:'2026-08-03',start:'08:00',end:'10:00'}];
    const out=buildIcs();AppState.events=bak;return out;
  })()`);
  check('ICS escapa vírgula/ponto-e-vírgula no SUMMARY', ics.includes('SUMMARY:Prova\\, final\\; teste'), ics.match(/SUMMARY:[^\r]*/)?.[0]);
  check('ICS multi-dia usa dateEnd no DTEND', ics.includes('DTSTART:20260801T080000') && ics.includes('DTEND:20260803T100000'), ics.match(/DTEND:[^\r]*/)?.[0]);

  /* ── Clamp de datas no modal (E7) ── */
  ev(`openNew('2026-07-20')`);
  $('evTitle').value = 'Smoke Clamp';
  $('evDate').value = '2026-07-20'; $('evDateEnd').value = '2026-07-15';
  $('saveBtn').click();
  check('dateEnd < date é ajustado (evento não some das views)',
    ev(`(AppState.events.find(e=>e.title==='Smoke Clamp')||{}).dateEnd`) === '2026-07-20');
  ev(`AppState.events=AppState.events.filter(e=>e.title!=='Smoke Clamp');save()`);

  /* ── Navegação de views ── antes chamava switchView(), que nunca existiu: o erro era engolido
     e o teste passava sem trocar de vista nenhuma (r90c). Agora clica nos botões de verdade,
     confere a vista que abriu e devolve a vista em que estava. */
  const _vAntes = ev('AppState.viewMode');
  const _vistas = ['Month', 'Week', 'Lists', 'Routines', 'Notes', 'Today'];
  const _abriu = _vistas.filter(v => { const b = $('btn' + v); if (!b) return false; b.click(); return ev('AppState.viewMode') === v.toLowerCase(); });
  const _bVolta = $('btn' + String(_vAntes || 'today').replace(/^./, c => c.toUpperCase())); if (_bVolta) _bVolta.click();
  check('troca de views: cada botão abre a sua vista, sem erro', _abriu.length === _vistas.length && errors.length === 0,
    'abriu: ' + _abriu.join(',') + (errors.length ? ' · erro: ' + errors[errors.length - 1] : ''));
  /* A aba Revisão saiu na v2.14.0 (decisão do usuário): some da interface, mas os dados
     ficam — continuam no sync e no backup, e um aparelho em versão antiga segue gravando. */
  check('Revisão: saiu do topo, da barra inferior e da tela; os dados continuam gravando',
    !$('btnReview') && !$('bnReview') && !$('reviewCard') && ev('typeof renderReviewView') === 'undefined' &&
    ev(`(function(){
      const k='2026-01-02',antes=AppState.reviews[k];
      AppState.reviews[k]={rating:3,wentWell:'smoke'};saveReviews();
      const ok=(JSON.parse(localStorage.getItem('cal_reviews')||'{}')[k]||{}).wentWell==='smoke';
      if(antes===undefined)delete AppState.reviews[k];else AppState.reviews[k]=antes;saveReviews();
      return ok;
    })()`) === true,
    'btnReview=' + !!$('btnReview') + ' bnReview=' + !!$('bnReview') + ' reviewCard=' + !!$('reviewCard') + ' render=' + ev('typeof renderReviewView'));
  /* Aba Hoje: a coluna da grade pode encolher (minmax(0,1fr)). Com 1fr a largura mínima é o
     conteúdo, e um título de compromisso (uma linha só, com reticências) alargava o painel para
     além da tela — caixas cortadas na direita no celular, nos dois designs (relatado no teste do
     usuário, 2026-10-03). O jsdom não faz layout: a regra é conferida no CSS; a medida em 360–430 px
     fica com o harness de capturas. */
  check('aba Hoje: a grade encolhe com a tela (título longo não corta as caixas)',
    /\.tv-wrap\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/.test(SRC) && /\.tv-wrap\{grid-template-columns:minmax\(0,1fr\)/.test(SRC) &&
    !/\.tv-wrap\{[^}]*grid-template-columns:1fr/.test(SRC));
  /* As medidas da Revisão que valem sem ela foram para as Estatísticas, somadas no período.
     Rotina diária num período de 6 dias que termina 3 dias à frente: só os 3 dias até hoje
     contam (dia futuro não pode ter check-in), 1 marcado → 1 de 3; tarefas: 2 no período,
     1 feita (a de 1999 fica de fora) → 1 de 2. Também confere o que a janela escreve. */
  check('Estatísticas: rotinas e tarefas do período (vieram da Revisão), contadas só até hoje',
    ev(`(function(){
      const rAntes=AppState.routines,qAntes=AppState.quickTasks,td=todayDs();
      const dia=n=>{const d=new Date(td+'T12:00:00');d.setDate(d.getDate()+n);return ds(d.getFullYear(),d.getMonth(),d.getDate());};
      const k0=dia(-2),k1=dia(-1),k2=dia(3),ck0=localStorage.getItem('cal_rchecks_'+k0),ck1=localStorage.getItem('cal_rchecks_'+k1);
      try{
        AppState.routines=[{id:'srt1',title:'R',freq:'daily'}];
        localStorage.setItem('cal_rchecks_'+k0,JSON.stringify(['srt1']));localStorage.setItem('cal_rchecks_'+k1,'[]');
        AppState.quickTasks=[{id:'q1',title:'a',date:k1,done:true},{id:'q2',title:'b',date:k1,done:false},{id:'q3',title:'c',date:'1999-01-01',done:true}];
        const st=buildStatsData(k0,k2,'teste');renderStatsContent(st);
        const txt=document.getElementById('statsContent').textContent;
        return [st.rotDue,st.rotDone,st.taskTotal,st.taskDone].join(',')+'|'+(txt.includes('1 de 3 · 33%')&&txt.includes('1 de 2 · 50%'));
      }finally{
        AppState.routines=rAntes;AppState.quickTasks=qAntes;
        if(ck0===null)localStorage.removeItem('cal_rchecks_'+k0);else localStorage.setItem('cal_rchecks_'+k0,ck0);
        if(ck1===null)localStorage.removeItem('cal_rchecks_'+k1);else localStorage.setItem('cal_rchecks_'+k1,ck1);
      }
    })()`) === '3,1,2,1|true');

  /* ── Editor de notas (N0): utilitários e criação de nota ── */
  check('helpers do editor existem (_caretInsideWord/_selInList/updateNeToolbarState)',
    ev(`typeof _caretInsideWord==='function'&&typeof _selInList==='function'&&typeof updateNeToolbarState==='function'`));
  check('_caretInsideWord sem seleção retorna false', ev(`_caretInsideWord()`) === false);
  check('updateNeToolbarState roda sem erro', (() => { try { ev('updateNeToolbarState()'); return true; } catch (e) { return false; } })());
  /* ── Checklist e títulos (N1) ── */
  ev(`(function(){
    const ed=document.getElementById('neEditor');ed.innerHTML='';
    _neRange=null; // sem seleção salva → lista entra no fim do editor
    _insertListManual('neEditor','UL','ne-cklist');
  })()`);
  check('☑ cria ul.ne-cklist com li[data-ck="0"]',
    ev(`!!document.querySelector('#neEditor ul.ne-cklist>li[data-ck="0"]')`));
  ev(`(function(){
    const li=document.querySelector('#neEditor ul.ne-cklist>li');
    li.dispatchEvent(new window.MouseEvent('click',{bubbles:true,clientX:1}));
  })()`);
  check('clique na caixinha marca o item (data-ck=1)',
    ev(`document.querySelector('#neEditor ul.ne-cklist>li').getAttribute('data-ck')`) === '1');
  ev(`_insertListManual('neEditor','UL','ne-cklist')`); // dentro dela → toggle off
  check('☑ de novo desfaz a checklist (toggle)',
    ev(`!document.querySelector('#neEditor ul.ne-cklist')`));
  check('select de estilo de bloco existe (Texto/Título/Subtítulo)',
    $('neBlockStyle') && $('neBlockStyle').options.length === 3);

  /* ── Regressão: checklist com tabela acima (cenário do usuário) ──
     tabela + título + texto; cursor no TEXTO → só a linha do texto vira
     checklist; a tabela e o título ficam intactos */
  const ck1 = ev(`(function(){
    const ed=document.getElementById('neEditor');
    ed.innerHTML='<table class="ne-table"><tbody><tr><td>celula</td></tr></tbody></table><h2>Titulo</h2><div id="_ckTgt">texto alvo</div>';
    const t=document.getElementById('_ckTgt').firstChild;
    const r=document.createRange();r.setStart(t,3);r.collapse(true);
    const s=window.getSelection();s.removeAllRanges();s.addRange(r);
    _neRange=r.cloneRange();
    _insertListManual('neEditor','UL','ne-cklist');
    return JSON.stringify({
      tabelaIntacta: !!ed.querySelector(':scope>table.ne-table td') && !ed.querySelector('li table'),
      tituloIntacto: !!ed.querySelector('h2'),
      itemCerto: (ed.querySelector('ul.ne-cklist>li')||{}).textContent==='texto alvo',
      umaLista: ed.querySelectorAll('ul.ne-cklist').length===1
    });
  })()`);
  check('checklist converte SÓ a linha do cursor (tabela/título intactos)',
    ck1 === '{"tabelaIntacta":true,"tituloIntacto":true,"itemCerto":true,"umaLista":true}', ck1);
  const ck2 = ev(`(function(){
    const ed=document.getElementById('neEditor');
    ed.innerHTML='<table class="ne-table"><tbody><tr><td id="_ckTd">celula</td></tr></tbody></table>';
    const t=document.getElementById('_ckTd').firstChild;
    const r=document.createRange();r.setStart(t,2);r.collapse(true);
    const s=window.getSelection();s.removeAllRanges();s.addRange(r);
    _neRange=r.cloneRange();
    _insertListManual('neEditor','UL','ne-cklist');
    return JSON.stringify({
      tabelaIntacta: !!ed.querySelector(':scope>table.ne-table td') && !ed.querySelector('li table'),
      listaDepois: ed.querySelector('table.ne-table')?.nextElementSibling?.classList.contains('ne-cklist')===true
    });
  })()`);
  check('☑ com cursor DENTRO da tabela cria a lista abaixo dela (não converte)',
    ck2 === '{"tabelaIntacta":true,"listaDepois":true}', ck2);
  ev(`document.getElementById('neEditor').innerHTML='';_neRange=null`);

  /* ── URLs clicáveis + tabela (N4) ── */
  const lk = ev(`linkifyNoteHtml('veja <b>isto</b>: https://exemplo.com/x e https://outro.io')`);
  check('linkifyNoteHtml converte URLs soltas em <a rel=noopener>',
    (lk.match(/<a /g) || []).length === 2 && lk.includes('href="https://exemplo.com/x"') && lk.includes('rel="noopener"'), lk);
  check('linkifyNoteHtml não re-envolve URL que já é link',
    (ev(`linkifyNoteHtml('<a href="https://a.bc">https://a.bc</a>')`).match(/<a /g) || []).length === 1);
  ev(`(function(){
    const ed=document.getElementById('neEditor');ed.innerHTML='';_neRange=null;
    document.getElementById('neTableBtn').dispatchEvent(new window.MouseEvent('mousedown',{bubbles:true,cancelable:true}));
  })()`);
  // o insert roda num setTimeout(0) — verificado na fase assíncrona
  window.__tableCheckPending = true;

  // cria nota avulsa e digita — o auto-save (900ms) é verificado na fase assíncrona
  ev(`openNoteEdit(null)`);
  $('neTitleInput').value = 'Nota Smoke';
  $('neEditor').innerHTML = 'conteúdo de teste';
  ev(`document.getElementById('neEditor').dispatchEvent(new Event('input',{bubbles:true}))`);

  /* limpeza dos dados de teste no localStorage do jsdom (efêmero, mas por higiene) */
  ev(`AppState.events=AppState.events.filter(e=>!/^(Smoke|Dupla)/.test(e.title));save()`);
  ev(`deleteList('${lid}')`);
}

/* ── 4. Cross-check estático: ids e handlers órfãos ───────────── */
function crossCheck() {
  const src = fs.readFileSync(HTML_PATH, 'utf8');
  const out = [];
  const idRefs = new Set([...src.matchAll(/getElementById\(\s*['"]([\w-]+)['"]\s*\)/g)].map(m => m[1]));
  const idDefs = new Set([...src.matchAll(/id="([\w-]+)"/g)].map(m => m[1]));
  const dynamicIds = new Set(['srpOverlay','srpSheet','srpHead','srpBody','srpFooter','srpClose','srpBtnNotes','srpBtnEdit','srpBtnMore','updateBanner']);
  for (const id of idRefs) {
    if (!idDefs.has(id) && !dynamicIds.has(id) && !src.includes(`id='${id}'`) && !src.includes(`.id='${id}'`) && !src.includes(`id:'${id}'`) && !src.includes(`,'${id}'`) && !new RegExp(`id=.?["'\`]?\\$\\{`).test(id)) {
      out.push(`id referenciado sem definição estática: #${id}`);
    }
  }
  const onclickFns = new Set([...src.matchAll(/onclick="(?:event\.stopPropagation\(\);)?\s*(\w+)\(/g)].map(m => m[1]));
  for (const fn of onclickFns) {
    if (['event','document','location'].includes(fn)) continue;
    if (!new RegExp(`function\\s+${fn}\\s*\\(|(?:const|let|var|window\\.)\\s*${fn}\\s*=`).test(src)) {
      out.push(`onclick chama função inexistente: ${fn}()`);
    }
  }
  return out;
}

/* ══════════ Cenário multi-aparelho — 2 jsdom contra UM Supabase falso ══════════
   (guia §35 · r68 · r69 · r85a · r90b)

   É o único arranjo que reproduz bug de sync: com UM aparelho a perda de dado em
   blob compartilhado é invisível — ela precisa de um segundo gravando cego. Foi
   assim que se pegou o buraco do push, que nenhum teste de merge alcança porque o
   merge estava certo e a nuvem perdia dado mesmo assim.

   ⚠️ O falso SERIALIZA na escrita E na leitura (r85a). Guardar a linha por
   referência faria os dois aparelhos e a "nuvem" virarem UM objeto só, e toda
   escrita cega pareceria preservar o que deveria perder — verde por engano
   exatamente na suíte que existe para pegar perda de dado. `JSON.parse(JSON.
   stringify(x))` é a semântica do `jsonb`. O gate do r90(b) mede identidade de
   objeto para separar "asserção morta" de "condição ausente". */
const _clone = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));

function fakeSupabase(nuvem) {
  return {
    createClient: () => ({
      from: (tabela) => {
        const q = {};
        q.select = () => q; q.order = () => q; q.limit = () => q; q.eq = () => q;
        q.single = async () => {
          if (tabela === 'cal_sync' && nuvem.row) { nuvem.leituras++; return { data: _clone(nuvem.row), error: null }; }
          return { data: null, error: { code: 'PGRST116' } };
        };
        q.upsert = async (linha) => {
          if (tabela === 'cal_sync') { nuvem.row = _clone(linha); nuvem.escritas++; }
          return { error: null };
        };
        q.insert = async () => ({ error: null });
        q.delete = () => q;
        q.then = (res) => res({ data: null, error: null });
        return q;
      }
    })
  };
}

function bootAparelho(nuvem, seed) {
  return new Promise((resolve, reject) => {
    const vcA = new VirtualConsole();
    vcA.on('jsdomError', () => {}); vcA.on('error', () => {});
    const d = new JSDOM(html, {
      runScripts: 'dangerously', pretendToBeVisual: true,
      url: 'https://localhost/calendario-mgc.html', virtualConsole: vcA,
      beforeParse(w) {
        w.HTMLCanvasElement.prototype.getContext = () => ({ fillRect(){}, clearRect(){}, beginPath(){}, arc(){}, fill(){}, stroke(){}, moveTo(){}, lineTo(){}, save(){}, restore(){}, measureText: () => ({ width: 0 }), fillText(){}, translate(){}, scale(){}, setTransform(){}, drawImage(){} });
        w.matchMedia = w.matchMedia || ((q) => ({ matches: false, media: q, addListener(){}, removeListener(){}, addEventListener(){}, removeEventListener(){}, dispatchEvent(){ return false; } }));
        w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {};
        w.structuredClone = w.structuredClone || structuredClone;
        w.requestAnimationFrame = w.requestAnimationFrame || ((cb) => setTimeout(cb, 0));
        w.document.execCommand = () => false; w.document.queryCommandState = () => false; w.document.queryCommandValue = () => '';
        w.confirm = () => true; w.alert = () => {}; w.prompt = (_m, def) => def || 'X';
        w.URL.createObjectURL = w.URL.createObjectURL || (() => 'blob:mock');
        // Nuvem configurada ANTES do boot: initSupabase() precisa das chaves no storage
        w.localStorage.setItem('cal_sb_url', 'https://falso.supabase.co');
        w.localStorage.setItem('cal_sb_key', 'sb_publishable_falso');
        if (seed) for (const k in seed) w.localStorage.setItem(k, seed[k]);
        w.__fakeSb = fakeSupabase(nuvem);
        w.QRCode = function(){}; w.QRCode.CorrectLevel = { M: 0 };
        w.DOMPurify = { sanitize: (h) => String(h == null ? '' : h) };
      }
    });
    const w = d.window;
    const t = setTimeout(() => reject(new Error('boot do aparelho travado')), 8000);
    const pronto = () => { clearTimeout(t); setTimeout(() => resolve({ w, dom: d }), 250); };
    if (w.document.readyState === 'complete') pronto(); else w.addEventListener('load', pronto);
  });
}

/* Leitura/execução TOLERANTE (r74a): erro vira `undefined` e a asserção falha
   localizada, em vez de matar o harness e imitar um teste que passou. */
function ler(ap, expr) { try { return ap.w.eval(expr); } catch (e) { return undefined; } }

/* ── Design Meridiano (v2.14.0) ────────────────────────────────────────────
   O Meridiano é um 4º design que convive com Classic/Lumina/Crystal. As regras
   que ele promete viram teste (r68b): (1) a CSP aceita a fonte embutida; (2) todo
   ícone usado tem definição (r123: as duas metades amarradas); (3) NENHUMA regra
   do bloco do Meridiano vale fora dele — é o que mantém o Classic idêntico; e (4)
   um cenário que ANDA pelo caminho do usuário a partir do estado inicial (r113):
   abrir com o design gravado no aparelho, ligar o escuro, navegar pela barra lateral
   nova, voltar ao Classic. Desde a v2.15.0 o Meridiano é oferecido a todos (convite
   depois de atualizar + opção em Tema & Design). */
function bootMeridiano(query, ls, aparelhoEscuro) {
  return new Promise((resolve, reject) => {
    const vcM = new VirtualConsole();
    vcM.on('jsdomError', () => {}); vcM.on('error', () => {});
    const d = new JSDOM(html, {
      runScripts: 'dangerously', pretendToBeVisual: true,
      url: 'https://localhost/calendario-mgc.html' + (query || ''), virtualConsole: vcM,
      beforeParse(w) {
        if (ls) for (const k in ls) w.localStorage.setItem(k, ls[k]);   // estado do aparelho antes de abrir
        w.HTMLCanvasElement.prototype.getContext = () => ({ fillRect(){}, clearRect(){}, beginPath(){}, arc(){}, fill(){}, stroke(){}, moveTo(){}, lineTo(){}, save(){}, restore(){}, measureText: () => ({ width: 0 }), fillText(){}, translate(){}, scale(){}, setTransform(){}, drawImage(){} });
        w.matchMedia = (q) => ({ matches: !!aparelhoEscuro && String(q).includes('prefers-color-scheme: dark'), media: q, addListener(){}, removeListener(){}, addEventListener(){}, removeEventListener(){}, dispatchEvent(){ return false; } });
        w.scrollTo = () => {}; w.Element.prototype.scrollIntoView = () => {};
        w.structuredClone = w.structuredClone || structuredClone;
        w.requestAnimationFrame = w.requestAnimationFrame || ((cb) => setTimeout(cb, 0));
        w.document.execCommand = () => false; w.document.queryCommandState = () => false; w.document.queryCommandValue = () => '';
        w.confirm = () => true; w.alert = () => {}; w.prompt = (_m, def) => def || 'X';
        w.URL.createObjectURL = w.URL.createObjectURL || (() => 'blob:mock');
        w.QRCode = function(){}; w.QRCode.CorrectLevel = { M: 0 };
        w.DOMPurify = { sanitize: (h) => String(h == null ? '' : h) };
      }
    });
    const w = d.window;
    const t = setTimeout(() => reject(new Error('boot do Meridiano travado')), 8000);
    const pronto = () => { clearTimeout(t); setTimeout(() => resolve({ w, dom: d }), 250); };
    if (w.document.readyState === 'complete') pronto(); else w.addEventListener('load', pronto);
  });
}

/* Seletores de topo de um CSS (entra em @media/@supports), com a lista separada por
   vírgula de TOPO — a de dentro de :is()/:not() não conta. */
function seletoresCss(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [], pilha = []; let buf = '';
  for (const ch of css) {
    if (ch === '{') { const sel = buf.trim(); if (sel.startsWith('@')) pilha.push('@'); else { out.push(sel); pilha.push('r'); } buf = ''; }
    else if (ch === '}') { pilha.pop(); buf = ''; }
    else buf += ch;
  }
  const partes = [];
  out.forEach(sel => { let nivel = 0, cur = ''; for (const c of sel) { if (c === '(') nivel++; if (c === ')') nivel--; if (c === ',' && nivel === 0) { partes.push(cur.trim()); cur = ''; } else cur += c; } if (cur.trim()) partes.push(cur.trim()); });
  return partes;
}

async function cenarioMeridiano() {
  // (1) CSP — captura delimitada pelas aspas do próprio atributo (r98)
  const csp = (SRC.match(/http-equiv="Content-Security-Policy"\s+content="([^"]*)"/) || [])[1] || '';
  check('Meridiano: a CSP aceita a fonte embutida (font-src com data:)', /font-src[^;]*\sdata:/.test(csp), 'font-src: ' + ((csp.match(/font-src[^;]*/) || [''])[0]));

  // (2) r123 — todo ícone usado tem definição no bloco de assets. Formas de uso: data-i="…",
  // var(--i-…), icoOr('…'), a tabela do HTML estático (MRD_ICONES), a dos avisos (_MRD_TOAST)
  // e o ico:'…' das boas-vindas. Cada forma precisa achar ao menos um nome: se uma tabela mudar
  // de formato, a varredura acusa em vez de ficar cega (r90c)
  const assets = (SRC.match(/<style id="mrd-assets">([\s\S]*?)<\/style>/) || [])[1] || '';
  const definidos = new Set([...assets.matchAll(/--i-([a-z0-9-]+):url\(/g)].map(m => m[1]));
  // o próprio bloco de assets mapeia data-i → var(--i-*) para todos: fora da varredura de USO,
  // senão "usado" seria sempre igual a "definido" e a fonte seca passaria de graça (r90c)
  const fonteUso = SRC.replace(assets, '');
  const tabIcones = (fonteUso.match(/const MRD_ICONES=\[([\s\S]*?)\];/) || [])[1] || '';
  const tabAvisos = (fonteUso.match(/const _MRD_TOAST=\{([\s\S]*?)\};/) || [])[1] || '';
  const formas = {
    'data-i': [...fonteUso.matchAll(/data-i="([a-z0-9-]+)"/g)].map(m => m[1]),
    'var(--i-*)': [...fonteUso.matchAll(/var\(--i-([a-z0-9-]+)\)/g)].map(m => m[1]),
    'icoOr': [...fonteUso.matchAll(/icoOr\('([a-z0-9-]+)'/g)].map(m => m[1]),
    'MRD_ICONES': [...tabIcones.matchAll(/\['[^']*','([a-z0-9-]+)'\]/g)].map(m => m[1]),
    '_MRD_TOAST': [...tabAvisos.matchAll(/:'([a-z0-9-]+)'/g)].map(m => m[1]),
    'ico:': [...fonteUso.matchAll(/\bico:'([a-z0-9-]+)'/g)].map(m => m[1])
  };
  const formasVazias = Object.keys(formas).filter(k => !formas[k].length);
  const usados = new Set(Object.values(formas).flat());
  const semDef = [...usados].filter(n => !definidos.has(n));
  check('Meridiano: fonte embutida e todo ícone usado tem definição (r123)',
    /@font-face\{font-family:"Inter Meridiano";src:url\("data:font\/woff2;base64,/.test(assets) && definidos.size >= 20 && usados.size >= 20 && semDef.length === 0 && formasVazias.length === 0,
    'definidos=' + definidos.size + ' usados=' + usados.size + ' sem definição: ' + semDef.join(', ') + ' formas sem nenhum nome: ' + formasVazias.join(', '));

  // (3) Classic intocado por construção: toda regra do Meridiano é escopada no design
  const blocoCss = (SRC.match(/<style id="mrd-css">([\s\S]*?)<\/style>/) || [])[1] || '';
  const sels = seletoresCss(blocoCss);
  const fora = sels.filter(s => !/^body\.design-meridiano\b/.test(s) && !/^body:not\(\.design-meridiano\)/.test(s));
  check('Meridiano: nenhuma regra do design vale fora dele (Classic intocado)',
    sels.length >= 100 && fora.length === 0, 'seletores=' + sels.length + ' fora do escopo: ' + fora.slice(0, 4).join(' | '));

  // (4) v2.15.0: no Classic a opção aparece para todos em Tema & Design, e o design não liga sozinho
  check('Meridiano: no Classic a opção aparece em Tema & Design e o design não liga sozinho',
    $('btnDesignMeridiano') && $('btnDesignMeridiano').hidden === false && !window.document.body.classList.contains('design-meridiano'),
    'hidden=' + ($('btnDesignMeridiano') && $('btnDesignMeridiano').hidden));

  // (5) r113 — o caminho do usuário, a partir do estado inicial
  const M = await bootMeridiano('', { cal_design: 'meridiano' });
  const doc = M.w.document, body = doc.body, q = (s) => doc.querySelector(s);
  const clicar = (sel) => { const el = q(sel); if (el) el.click(); return !!el; };
  check('Meridiano: o design gravado no aparelho liga na abertura, com a opção marcada em Tema & Design',
    body.classList.contains('design-meridiano') && q('#btnDesignMeridiano') && q('#btnDesignMeridiano').hidden === false &&
    q('#btnDesignMeridiano').classList.contains('density-active'),
    'classes=' + body.className + ' cal_design=' + M.w.localStorage.getItem('cal_design'));
  clicar('#btnModeDark');
  check('Meridiano: o botão Escuro liga o modo escuro e grava a escolha',
    body.classList.contains('mrd-dark') && M.w.localStorage.getItem('cal_mode') === 'dark' &&
    q('meta[name="theme-color"]').getAttribute('content') === '#0e1014', 'classes=' + body.className);
  clicar('.mrd-nav [data-go="btnLists"]');
  await new Promise(r => setTimeout(r, 60));
  check('Meridiano: a barra lateral nova abre a aba Listas e marca o item',
    body.dataset.view === 'lists' && q('.mrd-nav [data-go="btnLists"]').classList.contains('on') &&
    ler(M, 'AppState.viewMode') === 'lists', 'view=' + body.dataset.view + ' viewMode=' + ler(M, 'AppState.viewMode'));
  clicar('.mrd-nav [data-go="agenda"]');
  await new Promise(r => setTimeout(r, 60));
  clicar('.mrd-seg [data-go="btnWeek"]');
  await new Promise(r => setTimeout(r, 60));
  check('Meridiano: Agenda abre o Mês e o seletor do topo troca para a Semana',
    body.dataset.view === 'week' && q('.mrd-seg [data-go="btnWeek"]').classList.contains('on') &&
    q('.mrd-nav [data-go="agenda"]').classList.contains('on'), 'view=' + body.dataset.view);
  // Celular (pedido de 2026-10-03): abas Hoje · Agenda · Listas · Notas · Mais e o "+" flutuante,
  // como no Classic. O jsdom não avalia @media, então a regra é conferida no CSS do bloco e o
  // caminho do usuário, no clique (o desenho fica com o harness de capturas).
  clicar('#bnNotes');
  await new Promise(r => setTimeout(r, 60));
  check('Meridiano celular: abas Hoje · Agenda · Listas · Notas · Mais, e o "+" flutua fora da barra',
    !q('#bnMrdAdd') && !!q('#bnToday') && !!q('#bnMrdAgenda') && !!q('#bnLists') && !!q('#bnNotes[data-bnview="notes"]') && !!q('#bnMrdMore') &&
    !!q('#mobileFab') && !q('.mms-grid [data-go="btnNotes"]') && body.dataset.view === 'notes' &&
    /:is\(#bnMonth,#bnWeek,#bnRoutines\)\{display:none!important\}/.test(blocoCss) && /#bnNotes\{order:4\}/.test(blocoCss) &&
    !/\.mobile-fab\{display:none/.test(blocoCss),
    'view=' + body.dataset.view + ' bnMrdAdd=' + !!q('#bnMrdAdd') + ' fab=' + !!q('#mobileFab'));
  // Pedido de 2026-10-04: no celular o usuário procurou "Tema & Design" e não achou — na folha "Mais"
  // o item se chamava "Aparência". Mesmo nome do botão do topo (Classic e computador) e do título da
  // janela; e o toque abre a janela (o data-go aciona o botão do topo, escondido no celular).
  {
    const nome = (el) => (el ? el.textContent : '').replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').replace(/\s+/g, ' ').trim();
    const item = q('.mms-grid [data-go="themeBtn"]');
    q('#themePopup').classList.remove('open');
    clicar('.mms-grid [data-go="themeBtn"]');
    await new Promise(r => setTimeout(r, 400));
    const aberta = q('#themePopup').classList.contains('open');
    check('Meridiano celular: na folha "Mais", Tema & Design tem o nome do botão do topo e da janela, abre a 2ª linha e abre a janela',
      !!item && nome(item) === 'Tema & Design' && nome(q('#themeBtn')) === 'Tema & Design' && nome(q('#themePopup h4')) === 'Tema & Design' &&
      /\[data-go="themeBtn"\]\{order:6\}/.test(blocoCss) && /\[data-go="statsBtn"\]\{order:5\}/.test(blocoCss) &&
      /\[data-go="notifBtn"\]\{order:7\}/.test(blocoCss) && aberta,
      'item=' + JSON.stringify(nome(item)) + ' topo=' + JSON.stringify(nome(q('#themeBtn'))) + ' aberta=' + aberta);
    q('#themePopup').classList.remove('open');
  }
  clicar('.theme-item[data-theme="aurora"]');
  check('Meridiano: o tema escolhido vira o acento (data-acc)', body.getAttribute('data-acc') === 'aurora', 'data-acc=' + body.getAttribute('data-acc'));
  // HTML estático: o emoji vira ícone (banner) ou só sai (nome do design); o texto fica
  const temEmoji = (el) => /\p{Extended_Pictographic}/u.test(el ? el.textContent : '');
  const lumina = () => JSON.stringify(q('#btnDesignExtra') && q('#btnDesignExtra').textContent);
  check('Meridiano: emoji do HTML estático vira ícone ou sai, e o texto fica',
    !temEmoji(q('#btnDesignExtra')) && /Lumina/.test(q('#btnDesignExtra').textContent) &&
    !!q('#syncConfigBanner > .ico[data-i="triangle-alert"]') && !temEmoji(q('#syncConfigBanner')) && /Supabase/.test(q('#syncConfigBanner').textContent),
    'Lumina=' + lumina() + ' banner=' + JSON.stringify(q('#syncConfigBanner').textContent.trim().slice(0, 30)));
  clicar('#btnDesignDefault');
  check('Meridiano: voltar ao Classic desliga o design e o modo escuro',
    !body.classList.contains('design-meridiano') && !body.classList.contains('mrd-dark') && M.w.localStorage.getItem('cal_design') === 'default',
    'classes=' + body.className);
  check('Meridiano: voltar ao Classic devolve o texto original do HTML estático',
    q('#btnDesignExtra').textContent === '✨ Lumina' && !q('#syncConfigBanner [data-mrd]') && temEmoji(q('#syncConfigBanner')),
    'Lumina=' + lumina() + ' marcadores=' + doc.querySelectorAll('[data-mrd]').length);
  M.dom.window.close();

  // (6) Mesmas funções nas janelas: nenhum controle que o Classic mostra numa janela pode
  // sumir no Meridiano. Pegou a regra que escondia o seletor Mês/Semana do cabeçalho e
  // levava junto o das Estatísticas (mesma classe). Os dois recém-abertos, mesmo estado.
  const C = await bootMeridiano(''), M2 = await bootMeridiano('', { cal_design: 'meridiano' });
  const ocultos = (w) => {
    const out = {}, cache = new Map();
    const esc = (el) => { if (!cache.has(el)) cache.set(el, el.hidden || w.getComputedStyle(el).display === 'none'); return cache.get(el); };
    // .overlay pega pela classe: o modal do evento é #overlay (minúsculo) e escapava de [id$="Overlay"]
    w.document.querySelectorAll('.overlay,.mds-sheet,.mms-panel,#ctxMenu,#themePopup').forEach(raiz =>
      raiz.querySelectorAll('button[id],input[id],select[id],textarea[id],a[id],label[id],.field[id]').forEach(el => {
        let e = el, oc = false; while (e && e !== raiz) { if (esc(e)) { oc = true; break; } e = e.parentElement; }
        out[el.id] = oc;
      }));
    return out;
  };
  const vc = ocultos(C.w), vm = ocultos(M2.w);
  const sumiram = Object.keys(vc).filter(k => vc[k] === false && vm[k] === true);
  check('Meridiano: nenhum controle de janela visível no Classic some no Meridiano',
    M2.w.document.body.classList.contains('design-meridiano') && Object.keys(vc).length >= 100 && 'saveBtn' in vc && sumiram.length === 0,
    'controles=' + Object.keys(vc).length + ' sumiram: ' + sumiram.join(', '));
  // (9) v2.15.0 — convite do Meridiano (pedido de 2026-10-05: para o usuário, clicar em Atualizar tem de
  // bastar; o gesto escondido da v2.14.1 saiu). Quem já passou das boas-vindas e não está no Meridiano
  // vê o convite UMA vez por aparelho. Experimentar liga o design; Agora não (ou Esc) fecha sem voltar.
  const esperaConvite = () => new Promise(r => setTimeout(r, 1500));
  const estadoConvite = (B) => {
    const d = B.w.document, ov = d.getElementById('mrdConviteOverlay'), dlg = ov && ov.querySelector('[role="dialog"]');
    const tit = dlg && d.getElementById(dlg.getAttribute('aria-labelledby'));
    return { existe: !!ov, aberto: !!ov && ov.classList.contains('open'), modal: !!dlg && dlg.getAttribute('aria-modal') === 'true',
      nome: tit ? tit.textContent.trim() : '', foco: d.activeElement ? d.activeElement.id : '',
      botoes: dlg ? [...dlg.querySelectorAll('button')].map(b => b.textContent.trim()).join('|') : '' };
  };
  const V1 = await bootMeridiano('', { cal_onboarding_done: '1' });
  await esperaConvite();
  const cv1 = estadoConvite(V1), gesto = (() => { for (let i = 0; i < 5; i++) V1.w.document.getElementById('appVersion').click(); return V1.w.localStorage.getItem('cal_mrd_beta'); })();
  check('Meridiano: depois de atualizar, o Classic recebe o convite (janela com nome, foco em Experimentar) — sem gesto',
    cv1.aberto && cv1.modal && cv1.nome === 'Novo design: Meridiano' && cv1.foco === 'mrdConviteSim' && cv1.botoes === 'Agora não|Experimentar' &&
    !V1.w.document.body.classList.contains('design-meridiano') && gesto === null,
    JSON.stringify(cv1) + ' gesto=' + gesto);
  V1.w.document.getElementById('mrdConviteSim').click();
  await new Promise(r => setTimeout(r, 80));
  const toast1 = (V1.w.document.getElementById('toast') || {}).textContent || '';
  check('Meridiano: Experimentar liga o design, grava a resposta, fecha o convite e diz como voltar',
    V1.w.document.body.classList.contains('design-meridiano') && V1.w.localStorage.getItem('cal_design') === 'meridiano' &&
    V1.w.localStorage.getItem('cal_mrd_convite') === 'sim' && !estadoConvite(V1).aberto && /Tema & Design/.test(toast1),
    'classes=' + V1.w.document.body.className + ' convite=' + V1.w.localStorage.getItem('cal_mrd_convite') + ' toast=' + JSON.stringify(toast1));
  V1.dom.window.close();
  // Agora não: quem usa Lumina continua nele, e o convite não volta na abertura seguinte
  const V2 = await bootMeridiano('', { cal_onboarding_done: '1', cal_design: 'extra' });
  await esperaConvite();
  const abriuV2 = estadoConvite(V2).aberto;
  V2.w.document.getElementById('mrdConviteNao').click();
  const respV2 = V2.w.localStorage.getItem('cal_mrd_convite'), ficouLumina = V2.w.document.body.classList.contains('design-extra') && !V2.w.document.body.classList.contains('design-meridiano');
  V2.dom.window.close();
  const V3 = await bootMeridiano('', { cal_onboarding_done: '1', cal_design: 'extra', cal_mrd_convite: 'nao' });
  await esperaConvite();
  const voltouV3 = estadoConvite(V3).aberto;
  V3.dom.window.close();
  check('Meridiano: Agora não fecha, mantém o design de quem recusou e o convite não volta',
    abriuV2 && respV2 === 'nao' && ficouLumina && voltouV3 === false, 'abriu=' + abriuV2 + ' resposta=' + respV2 + ' lumina=' + ficouLumina + ' voltou=' + voltouV3);
  // Teclado: Tab fica entre os dois botões (janela modal, o resto da tela está coberto) e Esc = Agora
  // não, registrado (o Esc geral fecharia sem registrar e o convite voltaria toda vez)
  const V4 = await bootMeridiano('', { cal_onboarding_done: '1' });
  await esperaConvite();
  const abriuV4 = estadoConvite(V4).aberto;
  const teclaV4 = (key) => V4.w.document.dispatchEvent(new V4.w.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  const focoV4 = () => (V4.w.document.activeElement || {}).id;
  teclaV4('Tab'); const tab1 = focoV4();
  teclaV4('Tab'); const tab2 = focoV4();
  teclaV4('Escape');
  const respV4 = V4.w.localStorage.getItem('cal_mrd_convite'), fechouV4 = !estadoConvite(V4).aberto;
  V4.dom.window.close();
  check('Meridiano: no convite, Tab alterna entre os dois botões e Esc vale como Agora não (fecha e registra)',
    abriuV4 && tab1 === 'mrdConviteNao' && tab2 === 'mrdConviteSim' && fechouV4 && respV4 === 'nao',
    'abriu=' + abriuV4 + ' tab=' + tab1 + '>' + tab2 + ' fechou=' + fechouV4 + ' resposta=' + respV4);
  // Sem convite: na primeira visita (as boas-vindas têm a vez) e para quem já está no Meridiano
  const V5 = await bootMeridiano('');
  await esperaConvite();
  const boasVindas = !!V5.w.document.querySelector('#onboardOverlay.open'), cv5 = estadoConvite(V5);
  V5.dom.window.close();
  const V6 = await bootMeridiano('', { cal_onboarding_done: '1', cal_design: 'meridiano' });
  await esperaConvite();
  const cv6 = estadoConvite(V6);
  V6.dom.window.close();
  check('Meridiano: sem convite na primeira visita (boas-vindas) nem para quem já está no Meridiano',
    boasVindas && !cv5.existe && !cv6.existe, 'boas-vindas=' + boasVindas + ' 1ª visita=' + JSON.stringify(cv5) + ' meridiano=' + JSON.stringify(cv6));

  // (10) v2.15.1 — o Meridiano tem só Claro e Escuro (pedido do usuário, 2026-10-06: sai o Automático,
  // que seguia o celular). Quem estava no Automático — ou nunca escolheu — fica no modo que o aparelho
  // mostra na hora, e a escolha é gravada: daí em diante o modo só muda quando a pessoa troca. Quem não
  // usa o Meridiano não ganha nada gravado; ao ligá-lo, o modo vem do aparelho naquele momento.
  const modoDe = (B) => { const d = B.w.document, row = d.getElementById('mrdModeRow');
    return { escuro: d.body.classList.contains('mrd-dark'), gravado: B.w.localStorage.getItem('cal_mode'),
      botoes: row ? [...row.querySelectorAll('button')].map(b => b.textContent.trim()).join('|') : '',
      ativo: row ? [...row.querySelectorAll('button.density-active')].map(b => b.id).join(',') : '' }; };
  const A1 = await bootMeridiano('', { cal_design: 'meridiano', cal_mode: 'auto' }, true), a1 = modoDe(A1); A1.dom.window.close();
  const A2 = await bootMeridiano('', { cal_design: 'meridiano' }, false), a2 = modoDe(A2); A2.dom.window.close();
  check('Meridiano: só Claro e Escuro — o Automático antigo e a falta de escolha viram o modo do aparelho, gravado',
    a1.botoes === 'Claro|Escuro' && a1.escuro && a1.gravado === 'dark' && a1.ativo === 'btnModeDark' &&
    !a2.escuro && a2.gravado === 'light' && a2.ativo === 'btnModeLight',
    'auto+aparelho escuro=' + JSON.stringify(a1) + ' · sem escolha+aparelho claro=' + JSON.stringify(a2));
  const A3 = await bootMeridiano('', { cal_mrd_convite: 'nao' }, true);
  const classicGravou = A3.w.localStorage.getItem('cal_mode');
  A3.w.document.getElementById('btnDesignMeridiano').click();
  const a3 = modoDe(A3); A3.dom.window.close();
  check('Meridiano: no Classic nada de modo é gravado; ao ligar o Meridiano, o modo vem do aparelho e fica gravado',
    classicGravou === null && a3.escuro && a3.gravado === 'dark' && a3.ativo === 'btnModeDark',
    'Classic gravou=' + classicGravou + ' · depois de ligar=' + JSON.stringify(a3));

  // (8) Acessibilidade (os dois designs): janela = role=dialog + aria-modal + nome; botão só com
  // ícone/símbolo precisa de nome (o title não vira nome quando há conteúdo: lia-se "✕", "bell")
  const dC = C.w.document, semNomeJanela = [];
  dC.querySelectorAll('.overlay').forEach(ov => {
    const dlg = ov.querySelector(':scope > .modal, :scope > .cal-modal, :scope > .ob-wrap');
    const rot = dlg && (dlg.getAttribute('aria-label') || (dlg.getAttribute('aria-labelledby') && dC.getElementById(dlg.getAttribute('aria-labelledby'))));
    if (!dlg || dlg.getAttribute('role') !== 'dialog' || dlg.getAttribute('aria-modal') !== 'true' || !rot) semNomeJanela.push(ov.id || '?');
  });
  ['mdsSheet', 'mmsPanel'].forEach(id => {
    const f = dC.getElementById(id);
    if (!f || f.getAttribute('role') !== 'dialog' || !dC.getElementById(f.getAttribute('aria-labelledby') || '-')) semNomeJanela.push(id);
  });
  const nJanelas = dC.querySelectorAll('.overlay').length;
  check('A11y: toda janela é role=dialog, aria-modal e tem nome',
    nJanelas >= 14 && semNomeJanela.length === 0 && /sh\.id='srpSheet';\s*sh\.setAttribute\('role','dialog'\)/.test(SRC),
    'janelas=' + nJanelas + ' sem: ' + semNomeJanela.join(', '));
  const semNomeBotao = new Set();
  const varrer = () => dC.querySelectorAll('button, input[type=color]').forEach(el => {
    if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.closest('label') || (el.id && dC.querySelector('label[for="' + el.id + '"]'))) return;
    if (el.tagName === 'INPUT' || !/[\p{L}\p{N}]/u.test(el.textContent || ''))
      semNomeBotao.add((el.id ? '#' + el.id : '') + '.' + String(el.className).split(' ')[0] + '«' + (el.textContent || '').trim().slice(0, 4) + '»');
  });
  varrer();
  for (const b of ['btnMonth', 'btnWeek', 'btnLists', 'btnRoutines', 'btnNotes', 'btnToday']) {
    const el = dC.getElementById(b); if (el) el.click(); await new Promise(r => setTimeout(r, 40)); varrer();
  }
  check('A11y: nenhum botão só com ícone/símbolo fica sem nome acessível', semNomeBotao.size === 0,
    semNomeBotao.size + ' sem nome: ' + [...semNomeBotao].slice(0, 6).join(' '));
  C.dom.window.close();

  // (7) PDF no Meridiano: o html2canvas 1.4.1 lança erro com color() (o color-mix calculado) e
  // desenha mal o inset. O jsdom não roda html2canvas, então: a conversão por unidade (documento
  // de mentira com os valores que o Chrome devolve) e a ligação no botão PDF (r123: as duas metades)
  const el = { style: { p: {}, setProperty(k, v) { this.p[k] = v; } } };
  const cs = { boxShadow: 'color(srgb 0 0 1) 3px 0px 0px 0px inset', fontVariantNumeric: 'tabular-nums',
    getPropertyValue: (k) => k === 'background-color' ? 'color(srgb 1 0.5 0)' : k === 'color' ? 'color(srgb 0 0 0 / 0.5)' : '' };
  let erroPdf = '';
  try { M2.w.mrdPdfCopia({ defaultView: { getComputedStyle: () => cs }, querySelectorAll: () => [el] }); } catch (e) { erroPdf = String(e && e.message || e); }
  const pp = el.style.p;
  check('Meridiano: PDF — na cópia, color() vira rgb, a faixa inset vira borda e os números ficam normais',
    !erroPdf && pp['background-color'] === 'rgb(255,128,0)' && pp['color'] === 'rgba(0,0,0,0.5)' && pp['box-shadow'] === 'none' &&
    pp['border-left'] === '3px solid rgb(0,0,255)' && pp['font-variant-numeric'] === 'normal',
    (erroPdf ? 'erro: ' + erroPdf : '') + ' ' + JSON.stringify(pp));
  check('Meridiano: o botão PDF passa a cópia pela conversão e tira o modo escuro dela',
    /html2canvas\(card,\{[^\n]*onclone:d=>\{if\(mrdEsc\)d\.body\.classList\.remove\('mrd-dark'\);if\(mrdOn\(\)\)mrdPdfCopia\(d\);\}/.test(SRC),
    'onclone do pdfBtn não chama mrdPdfCopia / não tira mrd-dark');
  M2.dom.window.close();
}
const rotinasDe = (ap) => ler(ap, 'JSON.stringify((AppState.routines||[]).map(r=>r.id).sort())') || '[]';

async function cenarioMultiAparelho() {
  const nuvem = { row: null, escritas: 0, leituras: 0 };
  const A = await bootAparelho(nuvem);
  const B = await bootAparelho(nuvem);
  const sincronizar = async (ap) => { await ler(ap, 'syncFromCloud(true)'); await new Promise(r => setTimeout(r, 80)); };

  /* ── 1. União no PUSH: o aparelho que grava sem ter puxado não pode apagar o
        que o outro criou (r68a). Com o merge só no pull, B republicava o próprio
        recorte por cima da nuvem e rA sumia de todos os aparelhos. ── */
  ler(A, `AppState.routines=[{id:'rA',title:'Rotina A'}];saveRoutines()`);
  await sincronizar(A);
  ler(B, `AppState.routines=[{id:'rB',title:'Rotina B'}];saveRoutines()`);
  await sincronizar(B);
  await sincronizar(A);

  const naNuvem = () => { try { const p = JSON.parse(nuvem.row.routines); return (p.itens || p).map(r => r.id).sort(); } catch (e) { return ['<ilegível>']; } };
  check('2 aparelhos: push de B não apaga a rotina que A criou (r68a)',
    JSON.stringify(naNuvem()) === '["rA","rB"]', 'nuvem: ' + JSON.stringify(naNuvem()));
  check('2 aparelhos: A recebe a rotina de B (união no pull)', rotinasDe(A) === '["rA","rB"]', 'A: ' + rotinasDe(A));
  check('2 aparelhos: B ficou com as duas rotinas', rotinasDe(B) === '["rA","rB"]', 'B: ' + rotinasDe(B));

  /* ── 2. Mapa sincronizado: cores de categoria de aparelhos diferentes convivem ── */
  ler(A, `categoryColors['CorA']='#ff0000';saveCatColors()`);
  await sincronizar(A);
  ler(B, `categoryColors['CorB']='#0000ff';saveCatColors()`);
  await sincronizar(B);
  await sincronizar(A);
  const coresDe = (ap) => ler(ap, `JSON.stringify(Object.keys(categoryColors).filter(k=>k.startsWith('Cor')).sort())`) || '[]';
  check('2 aparelhos: mapa (cores de categoria) une em vez de substituir (r66a)',
    coresDe(A) === '["CorA","CorB"]' && coresDe(B) === '["CorA","CorB"]',
    'A: ' + coresDe(A) + ' · B: ' + coresDe(B));

  /* ── 3. Tombstone: exclusão propaga, e a união NÃO ressuscita o item ── */
  ler(A, `AppState.routines=AppState.routines.filter(r=>r.id!=='rA');saveRoutines()`);
  await sincronizar(A);
  await sincronizar(B);
  await sincronizar(A);
  check('2 aparelhos: exclusão propaga por tombstone (a união não ressuscita)',
    rotinasDe(A) === '["rB"]' && rotinasDe(B) === '["rB"]',
    'A: ' + rotinasDe(A) + ' · B: ' + rotinasDe(B));

  /* ── 4. Gate do r85a, medido como manda o r90(b) ──
        Identidade de objeto entre a linha da nuvem e o estado dos aparelhos tem
        de ser toda `false`. Alguma `true` com a suíte verde ⇒ os dois jsdom e a
        linha do banco são UM objeto só, e nada acima mediu travessia de aparelho.
        Aqui todas dão `false` por um motivo que vale registrar: este app entrega
        ao falso um payload de STRINGS (`JSON.stringify` por coluna), como faz um
        cliente HTTP real — então a fronteira já é cruzada sem depender da cópia.
        A cópia do falso é defesa correta e NÃO-carregadora: fica, e não se
        reescreve asserção por causa deste verde ("condição ausente", não
        "asserção morta"). */
  const identidades = [
    nuvem.row === ler(A, 'getLocalPayload()'),
    nuvem.row.routines === ler(A, 'AppState.routines'),
    nuvem.row.routines === ler(B, 'AppState.routines'),
    ler(A, 'AppState.routines') === ler(B, 'AppState.routines'),
    ler(A, 'categoryColors') === ler(B, 'categoryColors')
  ];
  check('duplo falso serializa: nenhuma identidade de objeto entre nuvem e aparelhos (r85a/r90b)',
    identidades.every(x => x === false) && typeof nuvem.row.routines === 'string',
    'identidades=' + JSON.stringify(identidades) + ' · coluna é ' + typeof nuvem.row.routines);
  check('o cenário exercitou a nuvem de verdade (escritas e leituras > 0)',
    nuvem.escritas > 0 && nuvem.leituras > 0,
    nuvem.escritas + ' escritas · ' + nuvem.leituras + ' leituras');

  /* ── 5. A COLUNA MANTÉM A FORMA CRUA — o que o aparelho antigo espera ──
     Bug de produção (tela em branco na v2.13.0): a metadata de sync foi publicada
     DENTRO da coluna, como envelope `{v:2,itens,…}`. O build anterior copia a
     string remota **crua** para o armazenamento local sem olhar o formato — logo
     o boot seguinte achava um objeto onde esperava lista, o primeiro `.filter`
     estourava e a aba Hoje abria vazia. Atualizar não resolvia: o estrago já
     estava gravado. Regra: **coluna de coleção publica array como array e mapa
     como mapa**; carimbo e tombstone viajam numa coluna à parte, que o cliente
     antigo nunca lê. Complementa o r69(c) — não basta o build antigo *ler*, ele
     não pode ser **envenenado** pelo que grava depois de ler. */
  const forma = (col, esperado) => {
    let v; try { v = JSON.parse(nuvem.row[col]); } catch (e) { return 'ilegível'; }
    if (v && typeof v === 'object' && !Array.isArray(v) && v.v === 2 && 'itens' in v) return 'ENVELOPE';
    return Array.isArray(v) ? 'lista' : (v && typeof v === 'object' ? 'mapa' : typeof v);
  };
  const formas = { routines: 'lista', quick_tasks: 'lista', calendars: 'lista', categories: 'lista',
                   category_colors: 'mapa', top3: 'mapa', reviews: 'mapa' };
  const erradas = Object.keys(formas).filter(c => forma(c) !== formas[c]);
  check('coluna de coleção viaja CRUA (o build antigo copia a string sem olhar)',
    erradas.length === 0,
    'forma errada: ' + JSON.stringify(erradas.map(c => c + '=' + forma(c))));
  check('a metadata de sync viaja em coluna própria (sync_meta), fora das coleções',
    typeof nuvem.row.sync_meta === 'string' && /"v":\s*2/.test(nuvem.row.sync_meta),
    'sync_meta = ' + String(nuvem.row.sync_meta).slice(0, 60));

  /* ── 6. CURA: aparelho já envenenado tem de se recuperar sozinho ──
     Quem puxou antes de atualizar ficou com o envelope gravado. O boot precisa
     desfazê-lo e regravar limpo, senão a versão corrigida quebra igual. */
  const veneno = {
    cal_routines: JSON.stringify({ v: 2, itens: [{ id: 'rz', title: 'Envenenada' }], ts: {}, del: {} }),
    cal_qtasks:   JSON.stringify({ v: 2, itens: [], ts: {}, del: {} }),
    cal_catcolors:JSON.stringify({ v: 2, itens: { Trabalho: '#f00' }, ts: {}, del: {} })
  };
  const C = await bootAparelho({ row: null, escritas: 0, leituras: 0 }, veneno);
  check('aparelho com armazenamento envenenado dá boot sem estourar',
    ler(C, 'Array.isArray(AppState.routines)') === true,
    'AppState.routines é ' + ler(C, 'Object.prototype.toString.call(AppState.routines)'));
  check('a cura preserva o conteúdo que estava dentro do envelope',
    ler(C, `(AppState.routines[0]||{}).title`) === 'Envenenada' &&
    ler(C, `categoryColors && categoryColors.Trabalho`) === '#f00');
  check('a cura é gravada (não se repete a cada boot)',
    /^\[/.test(String(ler(C, `localStorage.getItem('cal_routines')`))),
    String(ler(C, `localStorage.getItem('cal_routines')`)).slice(0, 50));
  check('a aba Hoje renderiza no aparelho curado (era a tela em branco)',
    !!ler(C, `document.getElementById('todayContent').innerHTML.trim().length`));

  /* ── 7. A união NUNCA duplica por id — e a triagem que isso permite (r95) ──
     Adotar união num app com dados vivos torna visíveis as identidades duplicadas
     que o LWW escondia (item que "sumiu" e foi recriado ⇒ duas entidades, mesmo
     conteúdo, ids diferentes). O relato chega como "a correção duplicou meus
     dados", logo depois de uma correção de PERDA de dados. Estas asserções são o
     que permite responder com evidência em minutos: se dois itens com o MESMO id
     sobrevivessem, aí sim o bug seria do merge. */
  const idsFundidos = (remoto, local) => ler(A,
    `JSON.stringify(fundirColecao('routines',${JSON.stringify(JSON.stringify(remoto))},${JSON.stringify(local)}).map(r=>r.id).sort())`);
  check('união: mesmo id nos dois aparelhos → mantém UM (não duplica)',
    idsFundidos([{ id: 'x1', title: 'Academia', time: '07:00' }],
                [{ id: 'x1', title: 'Academia', time: '08:00' }]) === '["x1"]',
    idsFundidos([{ id: 'x1' }], [{ id: 'x1' }]));
  check('união: lista local com id repetido é DEDUPLICADA',
    idsFundidos([], [{ id: 'd1', title: 'A' }, { id: 'd1', title: 'A' }]) === '["d1"]');
  check('união: ids diferentes com o mesmo conteúdo ficam os DOIS (é identidade, não conteúdo)',
    idsFundidos([{ id: 'p1', title: 'Academia', time: '07:00' }],
                [{ id: 'c1', title: 'Academia', time: '07:00' }]) === '["c1","p1"]');

  /* ── 8. CHECK-IN DE ROTINA: merge por CÉLULA (data|rotina), não por lista ──
     Bug de produção da v2.13.1, e o mais enganoso da série porque o sintoma é
     LOCAL, imediato e num aparelho só: marca-se a rotina e o check se desmarca
     sozinho ~1,5 s depois. `applyRemoteRoutineChecks` dizia "união" no comentário
     e fazia `setItem(chave, lista remota)` — substituição pura. O ramo de PUSH
     funde o remoto ANTES de subir (ler-fundir-gravar, r68a) e ali o remoto é mais
     VELHO por definição: a lista antiga apagava o check recém-marcado e o push
     devolvia a antiga à nuvem. A lista da nuvem CONGELAVA no primeiro check do
     dia — só ele ficava marcado (e nem desmarcava) e todos os outros reverteriam
     para sempre. Sequência, %, heatmap e o card de rotinas leem
     `getRoutineChecks`: o painel inteiro subcontava, em silêncio.
     Por que a suíte não pegou, e é a lição do r98 noutra forma: a asserção "toda
     coleção do blob está inscrita num merge" tratava `routine_checks` por uma
     ALLOWLIST escrita à mão — ela atestava que existe uma função de merge, não
     que ela funde. Allowlist é exceção, e exceção não verifica nada. Só
     comportamento pega isto, e é o que vai abaixo. */
  const hojeDs = ler(A, 'todayDs()');
  const chk = (ap) => ler(ap, `JSON.stringify(getRoutineChecks(todayDs()).slice().sort())`) || '<erro>';
  ler(A, `AppState.routines=[{id:'k1',title:'K1',freq:'daily',days:[]},{id:'k2',title:'K2',freq:'daily',days:[]},
          {id:'k3',title:'K3',freq:'daily',days:[]},{id:'k4',title:'K4',freq:'daily',days:[]}];saveRoutines()`);
  await sincronizar(A);
  for (const id of ['k1', 'k2', 'k3', 'k4']) {
    ler(A, `setRoutineCheck(todayDs(),'${id}',true)`);
    await sincronizar(A);
  }
  check('check-in: as 4 rotinas marcadas em sequência PERMANECEM (não só a 1ª)',
    chk(A) === '["k1","k2","k3","k4"]', 'A: ' + chk(A));

  ler(A, `setRoutineCheck(todayDs(),'k1',false)`);
  await sincronizar(A);
  check('check-in: DESMARCAR persiste (união sozinha ressuscitaria o check)',
    chk(A) === '["k2","k3","k4"]', 'A: ' + chk(A));

  await sincronizar(B);
  ler(B, `setRoutineCheck(todayDs(),'k1',true)`);
  await sincronizar(B);
  await sincronizar(A);
  check('check-in: 2 aparelhos marcam rotinas diferentes no mesmo dia e as duas ficam',
    chk(A) === '["k1","k2","k3","k4"]' && chk(B) === '["k1","k2","k3","k4"]',
    'A: ' + chk(A) + ' · B: ' + chk(B));

  /* r94 aplicado a esta coluna: o build antigo copia `routine_checks[data]` CRU
     para o localStorage (sem `Array.isArray`), e `checks.includes` sobre um
     objeto estoura na aba Hoje. A metadata tem de ficar fora da coluna. */
  const rcNuvem = (f) => { try { return f(JSON.parse(nuvem.row.routine_checks)); } catch (e) { return undefined; } };
  check('check-in: a coluna routine_checks viaja como mapa data→ARRAY cru (r94)',
    rcNuvem(m => m && typeof m === 'object' && !Array.isArray(m) && Array.isArray(m[hojeDs])) === true,
    'routine_checks[' + hojeDs + '] = ' + JSON.stringify(rcNuvem(m => m[hojeDs])));
  check('check-in: o carimbo por célula viaja no sync_meta, fora da coluna',
    (() => { try { const m = JSON.parse(nuvem.row.sync_meta);
      return !!(m && m.routine_checks && m.routine_checks.ts && m.routine_checks.ts[hojeDs + '|k2']); }
      catch (e) { return false; } })() === true,
    'sync_meta.routine_checks.ts[' + hojeDs + '|k2]');

  /* Interop com aparelho AINDA na v2.13.1: ele não manda carimbo nenhum e ainda
     substitui a lista no próprio merge. Do NOSSO lado, célula sem carimbo dos
     DOIS lados decide por UNIÃO — enquanto a frota não terminou de atualizar,
     nunca perder um check é o padrão seguro. Sem este caso a mutação
     "if(!tl&&!tr) return la" fica verde por CONDIÇÃO AUSENTE (r90b), não por
     asserção morta: o cenário acima carimba tudo e nunca entra neste ramo. */
  ler(B, `localStorage.removeItem('cal_rchecks_ts');localStorage.setItem('cal_rchecks_'+todayDs(),JSON.stringify(['k9']))`);
  try { const _m = JSON.parse(nuvem.row.sync_meta); delete _m.routine_checks; nuvem.row.sync_meta = JSON.stringify(_m); }
  catch (e) { harnessFail = 'não consegui simular o aparelho sem carimbo: ' + e.message; }
  await sincronizar(B);
  check('check-in: sem carimbo dos dois lados (par na v2.13.1) a decisão é UNIÃO',
    chk(B) === '["k1","k2","k3","k4","k9"]', 'B: ' + chk(B));

  /* ── r135b: a ORDEM também é dado ──
     Antes a fusão era "ordem local + extras do remoto": arrastar itens de uma lista
     (ou cards da aba Notas) num aparelho nunca chegava ao outro. Carimbo de ordem
     gravado só quando a ordem RELATIVA muda; acrescentar não carimba — senão o item
     novo do celular desfaria o arraste do PC (é o caso 3). */
  ler(A, `AppState.lists.push({id:'lo1',title:'Ordem',createdAt:Date.now(),updatedAt:Date.now(),items:[{id:'o1',title:'1',done:false},{id:'o2',title:'2',done:false},{id:'o3',title:'3',done:false}]});saveLists()`);
  await sincronizar(A); await sincronizar(B);
  const itensDe = (ap) => ler(ap, `JSON.stringify(((AppState.lists||[]).find(l=>l.id==='lo1')||{items:[]}).items.map(i=>i.id))`);
  check('ordem (r135b): a lista chegou a B na ordem de A (pré-condição)', itensDe(B) === '["o1","o2","o3"]', 'B: ' + itensDe(B));
  ler(A, `_openListId='lo1';reorderListItems('o3','o1')`); // arrasta o3 para o topo, pelo caminho da UI
  await sincronizar(A); await sincronizar(B);
  check('ordem (r135b): itens arrastados em A chegam a B na ordem nova',
    itensDe(A) === '["o3","o1","o2"]' && itensDe(B) === '["o3","o1","o2"]', 'A: ' + itensDe(A) + ' · B: ' + itensDe(B));
  ler(B, `_openListId='lo1';reorderListItems('o2','o3')`);
  await sincronizar(B); await sincronizar(A);
  check('ordem (r135b): e o arraste de B volta para A',
    itensDe(A) === '["o2","o3","o1"]' && itensDe(B) === '["o2","o3","o1"]', 'A: ' + itensDe(A) + ' · B: ' + itensDe(B));
  ler(A, `_openListId='lo1';reorderListItems('o1','o2')`); // A: o1 para o topo
  await sincronizar(A);
  ler(B, `(function(){const l=AppState.lists.find(x=>x.id==='lo1');l.items.push({id:'o4',title:'4',done:false});l.updatedAt=Date.now();saveLists();})()`);
  await sincronizar(B); await sincronizar(A);
  check('ordem (r135b): item acrescentado em B (sem ter puxado) não desfaz o arraste de A — entra no fim',
    itensDe(A) === '["o1","o2","o3","o4"]' && itensDe(B) === '["o1","o2","o3","o4"]', 'A: ' + itensDe(A) + ' · B: ' + itensDe(B));
  check('ordem (r135b): empate sem carimbo decide igual nos dois sentidos (os aparelhos convergem)',
    ler(A, `(function(){const a=[{id:'L',updatedAt:1,items:[{id:'x'},{id:'y'}]}],b=[{id:'L',updatedAt:1,items:[{id:'y'},{id:'x'}]}];
      const f=(p,q)=>mergeListCollections(p,{},q,{}).lists[0].items.map(i=>i.id).join();return f(a,b)+'|'+f(b,a);})()`) === 'x,y|x,y',
    ler(A, `(function(){const a=[{id:'L',updatedAt:1,items:[{id:'x'},{id:'y'}]}],b=[{id:'L',updatedAt:1,items:[{id:'y'},{id:'x'}]}];
      const f=(p,q)=>mergeListCollections(p,{},q,{}).lists[0].items.map(i=>i.id).join();return f(a,b)+'|'+f(b,a);})()`));

  /* O carimbo que vale viaja com a lista mesmo quando o OBJETO vencedor é o outro:
     A arrastou em t9; B editou o título depois (updatedAt maior, carimbo velho t1);
     C arrastou offline em t5. Sem levar o máximo, a lista fundida sai com o t1 de B
     e o arraste ANTIGO de C desfaz o de A. (Gate r90b: a mutação que tira o máximo
     ficava verde — nenhum caso tinha um 3º aparelho com arraste mais velho.) */
  check('ordem (r135b): o carimbo mais novo viaja mesmo quando o objeto vencedor é o outro (3º aparelho com arraste antigo não vence)',
    ler(A, `(function(){const it=ids=>ids.map(id=>({id}));
      const doA=[{id:'L',title:'t',updatedAt:2,ordTs:9,items:it(['b','a','c'])}],
            doB=[{id:'L',title:'T novo',updatedAt:8,ordTs:1,items:it(['a','b','c'])}],
            doC=[{id:'L',title:'t',updatedAt:2,ordTs:5,items:it(['c','a','b'])}];
      const AB=mergeListCollections(doB,{},doA,{}).lists,ABC=mergeListCollections(doC,{},AB,{}).lists[0];
      return ABC.title+'|'+ABC.items.map(i=>i.id).join()+'|'+ABC.ordTs;})()`) === 'T novo|b,a,c|9',
    ler(A, `(function(){const it=ids=>ids.map(id=>({id}));
      const doA=[{id:'L',title:'t',updatedAt:2,ordTs:9,items:it(['b','a','c'])}],
            doB=[{id:'L',title:'T novo',updatedAt:8,ordTs:1,items:it(['a','b','c'])}],
            doC=[{id:'L',title:'t',updatedAt:2,ordTs:5,items:it(['c','a','b'])}];
      const AB=mergeListCollections(doB,{},doA,{}).lists,ABC=mergeListCollections(doC,{},AB,{}).lists[0];
      return ABC.title+'|'+ABC.items.map(i=>i.id).join()+'|'+ABC.ordTs;})()`));

  // Notas avulsas: carimbo da COLEÇÃO; notas novas do outro lado entram no topo (unshift)
  ler(A, `['n3','n2','n1'].forEach(id=>AppState.standaloneNotes.unshift({id,title:id,content:'',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()}));saveStandaloneNotes()`);
  await sincronizar(A); await sincronizar(B);
  const notasDe = (ap) => ler(ap, `JSON.stringify(AppState.standaloneNotes.map(n=>n.id).filter(id=>/^n[0-9B]$/.test(id)))`);
  check('ordem (r135b): as notas chegaram a B na ordem de A (pré-condição)', notasDe(B) === '["n1","n2","n3"]', 'B: ' + notasDe(B));
  // o mesmo splice do drop da aba Notas: n3 para o lugar de n1
  ler(A, `(function(){const S=AppState.standaloneNotes,f=S.findIndex(n=>n.id==='n3'),t=S.findIndex(n=>n.id==='n1');const[d]=S.splice(f,1);S.splice(t,0,d);saveStandaloneNotes();})()`);
  await sincronizar(A); await sincronizar(B);
  check('ordem (r135b): cards arrastados na aba Notas de A chegam a B na ordem nova',
    notasDe(A) === '["n3","n1","n2"]' && notasDe(B) === '["n3","n1","n2"]', 'A: ' + notasDe(A) + ' · B: ' + notasDe(B));
  ler(A, `(function(){const S=AppState.standaloneNotes,f=S.findIndex(n=>n.id==='n2'),t=S.findIndex(n=>n.id==='n3');const[d]=S.splice(f,1);S.splice(t,0,d);saveStandaloneNotes();})()`);
  await sincronizar(A);
  ler(B, `AppState.standaloneNotes.unshift({id:'nB',title:'nB',content:'',createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});saveStandaloneNotes()`);
  await sincronizar(B); await sincronizar(A);
  check('ordem (r135b): nota nova de B (sem ter puxado) entra no topo sem desfazer o arraste de A',
    notasDe(A) === '["nB","n2","n3","n1"]' && notasDe(B) === '["nB","n2","n3","n1"]', 'A: ' + notasDe(A) + ' · B: ' + notasDe(B));
  check('ordem (r135b): a coluna das notas segue {v:2,notes,del} — o carimbo vai num campo que o cliente antigo ignora',
    (() => { try { const p = JSON.parse(nuvem.row.standalone_notes); return Array.isArray(p.notes) && p.v === 2 && typeof p.del === 'object' && p.ord > 0; }
      catch (e) { return false; } })() === true, String(nuvem.row && nuvem.row.standalone_notes).slice(0, 120));

  A.dom.window.close(); B.dom.window.close(); C.dom.window.close();
}

/* ── sw.js de VERDADE num vm do Node (guia §8/r147) ──
   `caches` e `fetch` falsos; o `fetch` do SW é disparado à mão. Duas regras:
   (1) só resposta OK entra no cache — um 404/5xx passageiro depois de um bump
       ficava gravado no lugar do app e era servido até o próximo bump;
   (2) ignoreSearch — os atalhos do manifest abrem `?action=new`/`?view=today` e,
       offline, davam "Offline" porque a busca no cache exigia a query igual.
   O cache falso imita o Cache API: chave = URL completa; ignoreSearch tira a
   query dos DOIS lados. Contra o sw.js da v2.15.1 este bloco fica vermelho. */
async function cenarioSwFetch() {
  const vm = require('vm');
  const ORIGEM = 'https://magoc25.github.io';
  const BASE = ORIGEM + '/calendario/';
  const src = fs.readFileSync(arqRepo('sw.js'), 'utf8');
  const semQuery = (u) => u.split('#')[0].split('?')[0];
  const chaveDe = (r) => typeof r === 'string' ? new URL(r, BASE).href : r.url;
  const lojas = new Map();
  const achar = (m, req, o) => {
    const k = chaveDe(req);
    if (m.has(k)) return m.get(k).clone();
    if (o && o.ignoreSearch) for (const [kk, v] of m) if (semQuery(kk) === semQuery(k)) return v.clone();
    return undefined;
  };
  const caches = {
    open: async (n) => { if (!lojas.has(n)) lojas.set(n, new Map()); const m = lojas.get(n);
      return { put: async (req, resp) => { m.set(chaveDe(req), resp); }, match: async (req, o) => achar(m, req, o) }; },
    match: async (req, o) => { for (const m of lojas.values()) { const r = achar(m, req, o); if (r) return r; } return undefined; },
    keys: async () => [...lojas.keys()], delete: async (n) => lojas.delete(n)
  };
  let servidor = () => new Response('APP', { status: 200 });
  let pedidosRede = 0;
  const handlers = {};
  const ctx = {
    self: { addEventListener: (t, f) => { handlers[t] = f; }, location: { origin: ORIGEM }, skipWaiting() {} },
    caches, clients: { claim: async () => {} },
    fetch: async (req) => { pedidosRede++; return servidor(req); },
    // console mudo: o checkAndFireAlerts do fetch tenta o IndexedDB (ausente no vm),
    // falha e registra — ruído que não é veredito. Erro do handler vira harnessFail/✗.
    Request, Response, URL, console: { log() {}, info() {}, warn() {}, error() {} },
    setTimeout, clearTimeout, setInterval, clearInterval
  };
  vm.createContext(ctx);
  try { vm.runInContext(src, ctx, { filename: 'sw.js' }); }
  catch (e) { harnessFail = 'sw.js não carregou no vm: ' + e.message; return; }
  if (typeof handlers.fetch !== 'function') { harnessFail = 'sw.js não registrou o handler de fetch'; return; }

  const pedir = async (caminho) => {
    const esperas = []; let resp;
    const evt = { request: new Request(new URL(caminho, BASE).href),
      respondWith: (p) => { resp = p; }, waitUntil: (p) => { esperas.push(p); } };
    handlers.fetch(evt);
    const r = resp ? await resp : null;
    await Promise.all(esperas.map(p => Promise.resolve(p).catch(() => {})));
    return r ? { status: r.status, corpo: await r.text() } : null;
  };
  const chavesHtml = () => [...lojas.values()].flatMap(m => [...m.keys()]).filter(k => k.includes('calendario-mgc.html'));

  // (1) cache vazio (logo depois de um bump) e o servidor devolve 500
  servidor = () => new Response('ERRO', { status: 500 });
  const r500 = await pedir('calendario-mgc.html');
  check('sw.js (r147): resposta 500 passa ao app, mas NÃO entra no cache',
    r500 && r500.status === 500 && chavesHtml().length === 0,
    JSON.stringify({ r500, chaves: chavesHtml() }));
  // a próxima abertura com o servidor bom pega o app (o 500 não ficou preso)
  servidor = () => new Response('APP', { status: 200 });
  const rOk = await pedir('calendario-mgc.html?action=new');
  check('sw.js (r147): depois do 500, a resposta boa chega e é gravada UMA vez, sem a query',
    rOk && rOk.corpo === 'APP' && JSON.stringify(chavesHtml()) === JSON.stringify([BASE + 'calendario-mgc.html']),
    JSON.stringify({ rOk, chaves: chavesHtml() }));

  // (2) offline: os dois atalhos do manifest e a abertura normal saem do cache
  servidor = () => { throw new TypeError('Failed to fetch'); };
  const atalhos = ['calendario-mgc.html?action=new', 'calendario-mgc.html?view=today', 'calendario-mgc.html'];
  const off = [];
  for (const a of atalhos) off.push(await pedir(a));
  check('sw.js (r147): offline, os atalhos ?action=new e ?view=today abrem o app do cache',
    off.every(r => r && r.status === 200 && r.corpo === 'APP'), JSON.stringify(off));

  // (3) o que não é do app não entra no cache, e outra origem nem passa pelo SW
  servidor = () => new Response('{"n":1}', { status: 200 });
  await pedir('stats.json');
  const antes = pedidosRede;
  const cruzado = await pedir('https://exemplo.supabase.co/rest/v1/cal_sync?id=eq.mgc');
  check('sw.js: stats.json não é gravado e pedido a outra origem não passa pelo SW',
    ![...lojas.values()].some(m => [...m.keys()].some(k => k.includes('stats.json'))) && cruzado === null && pedidosRede === antes,
    JSON.stringify({ cruzado, lojas: [...lojas.values()].map(m => [...m.keys()]) }));
}

function finish() {
  const xc = crossCheck();
  console.log('── Smoke §35 — Calendário MGC ──');
  console.log(results.join('\n'));
  if (xc.length) { console.log('  cross-check:'); xc.forEach(l => { console.log('  ⚠ ' + l); }); }
  if (errors.length) { console.log('  erros de runtime:'); errors.slice(0,8).forEach(e => console.log('  ✗ ' + e)); }
  const failed = fail + errors.length;
  /* r74a: falha do HARNESS é veredito PRÓPRIO — INCONCLUSIVA, nunca verde. Sem
     isso, uma mutação que derruba o harness antes da asserção-alvo é
     indistinguível de "passou", e o preço do engano é apagar um teste bom. */
  if (harnessFail) {
    console.log('  ✗ FALHA DO HARNESS: ' + harnessFail);
    console.log(`Resultado: INCONCLUSIVA — ${pass} ✓ · ${failed} ✗ (o harness não chegou ao fim)`);
    process.exit(2);
  }
  console.log(`Resultado: ${pass} ✓ · ${failed} ✗${xc.length ? ' · ' + xc.length + ' avisos' : ''}`);
  process.exit(failed ? 1 : 0);
}
