// Compatibilidade com os coletores antigos (Chrome/WebView 55) e limpeza do código.
//  - es-check: sintaxe ES2017 e recursos que o Chrome 55 não tem (padStart, finally, fromEntries...);
//  - acorn: o que o es-check deixa passar (vírgula sobrando em chamada, recursos novos de regex, APIs novas);
//  - stylelint: CSS sem recurso que o Chrome 55 não tem; o que é enfeite fica dentro de @supports;
//  - páginas: todo arquivo citado existe, nada vem de fora (CDN), campo do leitor sem teclado na tela;
//  - nomes: dois scripts da mesma página não usam o mesmo nome no topo;
//  - código limpo: sem console.log, debugger, TODO ou "a implementar".
// As páginas dos aparelhos (coletor e teste) são lidas do HTML: arquivo novo citado nelas entra na verificação sozinho.
'use strict';
const fs = require('fs'), path = require('path'), {spawnSync} = require('child_process');
const acorn = require('acorn');
const postcss = require('postcss');

const RAIZ = path.join(__dirname, '..');
const rel = f => path.relative(RAIZ, f).split(path.sep).join('/');
const ler = f => fs.readFileSync(path.join(RAIZ, f), 'utf8');
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, typeof got === 'string' ? got : JSON.stringify(got).slice(0, 800)); } };

// ---------- páginas e o que elas carregam ----------
const PAGINAS = ['index.html', 'coletor/index.html', 'teste/index.html', 'galpao/index.html', 'galpao/replica/index.html'];
const DE_APARELHO = ['coletor/index.html', 'teste/index.html'];          // abrem em coletor Zebra/Honeywell (Chrome 55)
const CAMPO_LEITOR = {'coletor/index.html': 'wedge', 'teste/index.html': 'leitor'};   // onde o leitor "digita" o bipe
function citados(pagina) {
  const html = ler(pagina), base = path.posix.dirname(pagina);
  const tags = html.match(/<(script|link|img|a|source|iframe)\b[^>]*>/gi) || [];
  return tags.map(t => {
    const m = t.match(/\s(?:src|href)\s*=\s*"([^"]*)"/i);
    return m && {tag: t, url: m[1], arquivo: /^[a-z]+:|^#|^\/\//i.test(m[1]) ? null : path.posix.normalize(path.posix.join(base, m[1].split(/[?#]/)[0]))};
  }).filter(Boolean);
}
const scriptsDe = p => citados(p).filter(c => /^<script/i.test(c.tag) && c.arquivo).map(c => c.arquivo);
const estilosDe = p => citados(p).filter(c => /^<link/i.test(c.tag) && /stylesheet/i.test(c.tag) && c.arquivo).map(c => c.arquivo);

for (const p of PAGINAS) {
  chk(`${p} existe`, fs.existsSync(path.join(RAIZ, p)), p);
  if (!fs.existsSync(path.join(RAIZ, p))) continue;
  const html = ler(p), cs = citados(p);
  const faltando = cs.filter(c => c.arquivo && !fs.existsSync(path.join(RAIZ, c.arquivo))).map(c => c.url);
  chk(`${p}: todo arquivo citado existe`, faltando.length === 0, faltando);
  const externos = cs.filter(c => /^(https?:)?\/\//i.test(c.url)).map(c => c.url);
  chk(`${p}: nada carregado de fora (sem CDN)`, externos.length === 0, externos);
  chk(`${p}: sem estilo escrito no HTML`, !/<style\b/i.test(html) && !/\sstyle\s*=/i.test(html), (html.match(/.{0,40}(<style|\sstyle\s*=).{0,40}/i) || [''])[0]);
  chk(`${p}: sem código escrito no HTML`, !/<script\b(?![^>]*\bsrc=)[^>]*>/i.test(html) && !/\son[a-z]+\s*=/i.test(html), (html.match(/.{0,40}(<script(?![^>]*src=)|\son[a-z]+\s*=).{0,40}/i) || [''])[0]);
  chk(`${p}: idioma e acentos`, /<html lang="pt-BR">/.test(html) && /<meta charset="utf-8">/i.test(html), p);
}
for (const p of DE_APARELHO) {
  if (!fs.existsSync(path.join(RAIZ, p))) continue;
  const html = ler(p);
  const campos = (html.match(/<input\b[^>]*>/gi) || []).filter(t => t.includes(`id="${CAMPO_LEITOR[p]}"`));
  chk(`${p}: campo do leitor existe e não abre teclado na tela`, campos.length === 1 && /inputmode="none"/.test(campos[0]), campos);
}

// ---------- JavaScript dos aparelhos ----------
const JS_APARELHO = [...new Set([].concat(...DE_APARELHO.filter(p => fs.existsSync(path.join(RAIZ, p))).map(scriptsDe), 'lib/jsQR.js'))];
const JS_ES5 = [...new Set(['js/aparelho.js', 'js/config.js', 'js/api.js', 'js/dados.js', 'js/etiqueta.js', 'js/previsao.js'].concat(fs.existsSync(path.join(RAIZ, 'teste/index.html')) ? scriptsDe('teste/index.html') : []))];
const BIN = path.join(__dirname, 'node_modules', '.bin', 'es-check');
function esCheck(args) {
  const r = spawnSync(BIN, args, {cwd: RAIZ, encoding: 'utf8'});
  return {ok: r.status === 0, saida: (r.stdout + r.stderr).trim()};
}
let r = esCheck(['es2017', ...JS_APARELHO, '--checkFeatures']);
chk('es-check: sintaxe ES2017 nos aparelhos', r.ok, r.saida);
r = esCheck(['checkBrowser', ...JS_APARELHO, '--checkFeatures', '--browserslistQuery=Chrome >= 55']);
chk('es-check: recursos do Chrome 55 nos aparelhos', r.ok, r.saida);
r = esCheck(['es5', ...JS_ES5]);
chk('es-check: arquivos comuns e página de teste em ES5 (abrem até em navegador velho e mostram o aviso)', r.ok, r.saida);

// O que o es-check não pega.
const PROIBIDOS = new Set(['AbortController', 'AbortSignal', 'structuredClone', 'globalThis', 'ResizeObserver', 'queueMicrotask',
  'matchAll', 'trimStart', 'trimEnd', 'allSettled', 'findLast', 'findLastIndex', 'hasOwn', 'toSorted', 'toReversed', 'toSpliced',
  'padStart', 'padEnd', 'flatMap', 'fromEntries', 'replaceAll', 'finally', 'toggleAttribute', 'replaceChildren', 'getAttributeNames',
  'formatToParts', 'requestSubmit', 'showPicker']);
const METODOS_NOVOS = new Set(['at', 'flat', 'any', 'decode']);                 // nomes comuns: só barrados quando chamados como método
const COM_OPCOES = new Set(['scrollTo', 'scrollBy']);                          // com objeto de opções só no Chrome 61+
function percorrer(no, f) {
  if (!no || typeof no.type !== 'string') return;
  f(no);
  for (const k of Object.keys(no)) {
    const v = no[k];
    if (Array.isArray(v)) v.forEach(x => percorrer(x, f));
    else if (v && typeof v.type === 'string' && k !== 'loc') percorrer(v, f);
  }
}
for (const arq of JS_APARELHO) {
  const fonte = ler(arq), achados = [];
  let ast = null, tokens = [];
  try { ast = acorn.parse(fonte, {ecmaVersion: 2017, sourceType: 'script', locations: true}); }
  catch (e) { achados.push(`não lê como ES2017: ${e.message}`); }
  try { tokens = [...acorn.tokenizer(fonte, {ecmaVersion: 'latest', locations: true})]; }
  catch (e) { achados.push(`ilegível: ${e.message}`); }
  for (let i = 0; i + 1 < tokens.length; i++)
    if (tokens[i].type.label === ',' && tokens[i + 1].type.label === ')') achados.push(`linha ${tokens[i].loc.start.line}: vírgula sobrando antes de ")" (Chrome 58+)`);
  for (const t of tokens) if (t.type.label === 'regexp') {
    const {pattern, flags} = t.value;
    if (/[sdv]/.test(flags) || /\(\?<|\\[pP]\{/.test(pattern)) achados.push(`linha ${t.loc.start.line}: regex /${pattern}/${flags} usa recurso novo`);
  }
  if (ast && !arq.startsWith('lib/')) percorrer(ast, no => {
    const nome = no.type === 'Identifier' ? no.name : no.type === 'MemberExpression' && !no.computed ? no.property.name : null;
    if (nome && PROIBIDOS.has(nome)) achados.push(`linha ${no.loc.start.line}: ${nome} não existe no Chrome 55`);
    if (no.type === 'CallExpression' && no.callee.type === 'MemberExpression' && !no.callee.computed) {
      const m = no.callee.property.name;
      if (METODOS_NOVOS.has(m)) achados.push(`linha ${no.loc.start.line}: .${m}() não existe no Chrome 55`);
      if (COM_OPCOES.has(m) && no.arguments.some(a => a.type === 'ObjectExpression')) achados.push(`linha ${no.loc.start.line}: .${m}({...}) só no Chrome 61+`);
    }
  });
  chk(`${arq}: nada que o Chrome 55 não tenha`, achados.length === 0, achados.join('\n  '));
}

// ---------- nomes de cima: os scripts de uma página dividem os mesmos nomes ----------
// Dois scripts com o mesmo nome no topo (let/const) param a página inteira ("já foi declarado"); com var/function, um apaga o outro.
function nomesDoTopo(arq) {
  const ast = acorn.parse(ler(arq), {ecmaVersion: 'latest', sourceType: 'script'}), nomes = [];
  const doPadrao = pd => { if (!pd) return; if (pd.type === 'Identifier') nomes.push(pd.name); else if (pd.type === 'ObjectPattern') pd.properties.forEach(x => doPadrao(x.value || x.argument));
    else if (pd.type === 'ArrayPattern') pd.elements.forEach(doPadrao); else if (pd.type === 'AssignmentPattern') doPadrao(pd.left); else if (pd.type === 'RestElement') doPadrao(pd.argument); };
  for (const no of ast.body) {
    if (no.type === 'VariableDeclaration') no.declarations.forEach(d => doPadrao(d.id));
    else if ((no.type === 'FunctionDeclaration' || no.type === 'ClassDeclaration') && no.id) nomes.push(no.id.name);
  }
  return nomes;
}
for (const p of PAGINAS.filter(x => fs.existsSync(path.join(RAIZ, x)))) {
  const onde = new Map(), repetidos = [];
  for (const arq of scriptsDe(p)) for (const n of nomesDoTopo(arq)) {
    if (onde.has(n)) repetidos.push(`${n}: ${onde.get(n)} e ${arq}`); else onde.set(n, arq);
  }
  chk(`${p}: nenhum nome repetido no topo dos scripts`, repetidos.length === 0, repetidos.join('\n  '));
}

// ---------- CSS dos aparelhos ----------
const CSS_APARELHO = [...new Set([].concat(...DE_APARELHO.filter(p => fs.existsSync(path.join(RAIZ, p))).map(estilosDe)))];
// Ignorados no stylelint, cada um com motivo (e conferidos logo abaixo):
const IGNORADOS = [
  'css-env-function',            // env(): só dentro de @supports (borda do celular com recorte)
  'css-overscroll-behavior',     // só dentro de @supports (evita "puxar para atualizar" no celular)
  'css-focus-visible',           // só dentro de @supports selector(...) (contorno de foco no teclado)
  'prefers-reduced-motion',      // @media que o navegador velho ignora inteiro: só desliga animação em quem pediu
  'css-font-rendering-controls', // font-display: o Chrome 55 ignora e usa o padrão dele
  'css-overflow',                // a parte nova é "overflow" com dois valores; aqui é sempre um valor só (conferido abaixo)
];
async function stylelintar() {
  const stylelint = (await import('stylelint')).default;
  const res = await stylelint.lint({
    configBasedir: __dirname,
    files: CSS_APARELHO.map(f => path.join(RAIZ, f)),
    config: {plugins: ['stylelint-no-unsupported-browser-features'],
             rules: {'plugin/no-unsupported-browser-features': [true, {browsers: ['Chrome >= 55'], ignore: IGNORADOS, severity: 'error'}]}},
  });
  const avisos = [];
  for (const x of res.results) for (const w of x.warnings) avisos.push(`${rel(x.source)}:${w.line} ${w.text}`);
  return avisos;
}
function cssManual() {
  const achados = [];
  const dentroDeSupports = n => { for (let p = n.parent; p; p = p.parent) if (p.type === 'atrule' && p.name === 'supports') return true; return false; };
  for (const arq of CSS_APARELHO) {
    const raiz = postcss.parse(ler(arq), {from: arq});
    const onde = n => `${arq}:${n.source.start.line}`;
    raiz.walkDecls(d => {
      const prop = d.prop.toLowerCase(), val = d.value.toLowerCase();
      if (/^(gap|row-gap|column-gap|aspect-ratio|inset|inset-.*|place-.*|translate|rotate|scale)$/.test(prop)) achados.push(`${onde(d)} ${prop} não existe no Chrome 55`);
      if (prop === 'display' && /\b(grid|inline-grid|flow-root|contents)\b/.test(val)) achados.push(`${onde(d)} display:${val} não existe no Chrome 55`);
      if (prop === 'position' && /sticky/.test(val)) achados.push(`${onde(d)} position:sticky só no Chrome 56+`);
      if (/\b(clamp|min|max)\(/.test(val)) achados.push(`${onde(d)} ${val} usa função nova`);
      if (prop === 'overflow' && val.trim().split(/\s+/).length > 1) achados.push(`${onde(d)} overflow com dois valores`);
      if ((/env\(/.test(val) || /^(overscroll-behavior.*|accent-color)$/.test(prop)) && !dentroDeSupports(d)) achados.push(`${onde(d)} ${prop} fora de @supports`);
    });
    raiz.walkRules(rg => {
      if (/:(has|is|where)\(/.test(rg.selector)) achados.push(`${onde(rg)} seletor novo: ${rg.selector}`);
      if (/:focus-visible/.test(rg.selector) && !dentroDeSupports(rg)) achados.push(`${onde(rg)} :focus-visible fora de @supports`);
    });
  }
  return achados;
}

// ---------- código limpo ----------
function arquivosDe(pasta, ext) {
  const dir = path.join(RAIZ, pasta);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, {withFileTypes: true}).flatMap(e => e.isDirectory() ? arquivosDe(path.join(pasta, e.name), ext)
    : ext.includes(path.extname(e.name)) ? [path.join(pasta, e.name).split(path.sep).join('/')] : []);
}
const NOSSOS = [...arquivosDe('js', ['.js']), ...arquivosDe('css', ['.css']), ...arquivosDe('servidor', ['.gs']), ...arquivosDe('planta', ['.js']), ...['js', 'cenas', 'css', 'replica'].flatMap(p => arquivosDe('galpao/' + p, ['.js', '.css'])), ...PAGINAS.filter(p => fs.existsSync(path.join(RAIZ, p)))];
const sujeira = [];
for (const arq of NOSSOS) ler(arq).split('\n').forEach((linha, i) => {
  if (/\bconsole\.(log|debug|info|trace|dir)\b|\bdebugger\b|\bTODO\b|\bFIXME\b|\bXXX\b|a implementar/i.test(linha)) sujeira.push(`${arq}:${i + 1} ${linha.trim().slice(0, 80)}`);
});
chk('sem console.log, debugger, TODO ou "a implementar"', sujeira.length === 0, sujeira.join('\n  '));

(async () => {
  chk('há CSS de aparelho para conferir', CSS_APARELHO.length >= 2, CSS_APARELHO);
  const avisos = await stylelintar();
  chk('stylelint: CSS dos aparelhos sem recurso que o Chrome 55 não tem', avisos.length === 0, avisos.join('\n  '));
  const manual = cssManual();
  chk('CSS: sem grid, gap, inset, clamp/min/max, :has; enfeites só dentro de @supports', manual.length === 0, manual.join('\n  '));
  console.log(`  conferidos: ${JS_APARELHO.length} JS e ${CSS_APARELHO.length} CSS dos aparelhos, ${JS_ES5.length} em ES5, ${NOSSOS.length} arquivos do projeto`);
  console.log(falhas ? `compat: FALHAS: ${falhas}` : 'compat: tudo certo', '· verificações ok:', ok);
  process.exit(falhas ? 1 : 0);
})();
