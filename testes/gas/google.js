// Simulação do Google (planilha, cache, propriedades, trava) para testar servidor/Codigo.gs em Node, sem internet.
// "Google" é o lado compartilhado (o que fica nos servidores do Google); cada execução do script só conversa com ele
// por chamadas, como no Apps Script de verdade. Assim o mesmo script roda num processo só (testes do motor e da chave)
// ou em várias execuções ao mesmo tempo, em threads separadas (teste de concorrência).
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path'), crypto = require('crypto');

const ARQUIVO_SCRIPT = path.join(__dirname, '..', '..', 'servidor', 'Codigo.gs');
const MAX_CELULAS = 10000000;          // limite de células de uma planilha Google
const MAX_ITENS_CACHE = 1000;          // limite de itens do CacheService
const MAX_VALOR_CACHE = 100 * 1024;    // 100 KB por valor no cache
const MAX_CELULA = 50000;              // caracteres por célula

// ------------------------------------------------------------------ lado do Google (compartilhado)
class Aba {
  constructor(nome) { this.nome = nome; this.v = new Map(); this.fmt = new Map(); this.linhas = 1000; this.colunas = 26; this.oculta = false; this.congeladas = 0; this.larguras = {}; }
  conferir(r, c, nr, nc) {
    if (r < 1 || c < 1 || nr < 1 || nc < 1 || r + nr - 1 > this.linhas || c + nc - 1 > this.colunas) {
      throw new Error(`As coordenadas do intervalo estão fora das dimensões da página (${this.nome} ${r},${c},${nr},${nc}; máx ${this.linhas}x${this.colunas})`);
    }
  }
  ultimaLinha() { let m = 0; for (const [k, v] of this.v) if (v !== '' && v != null) m = Math.max(m, +k.split(':')[0]); return m; }
  ler(r, c, nr, nc) {
    this.conferir(r, c, nr, nc);
    const out = [];
    for (let i = 0; i < nr; i++) { const l = []; for (let j = 0; j < nc; j++) { const v = this.v.get((r + i) + ':' + (c + j)); l.push(v == null ? '' : v); } out.push(l); }
    return out;
  }
  gravar(r, c, vals) {
    const nr = vals.length, nc = nr ? vals[0].length : 0;
    this.conferir(r, c, nr, nc);
    if (vals.some(l => l.length !== nc)) throw new Error('Os dados não correspondem ao tamanho do intervalo');
    vals.forEach((l, i) => l.forEach((v, j) => {
      const col = c + j, lin = r + i;
      if (typeof v === 'string') {
        const f = this.fmt.get(lin + ':' + col) || this.fmt.get('c' + col);
        if (v.length > MAX_CELULA) throw new Error('Uma célula aceita no máximo 50.000 caracteres');
        if (v.startsWith("'")) v = v.slice(1);                            // apóstrofo: força texto
        else if (/^[=+]/.test(v)) v = '#FÓRMULA(' + v + ')';               // a planilha leria como fórmula
        else if (f !== '@' && /^-?\d+(\.\d+)?$/.test(v)) v = Number(v);    // e viraria número
      }
      this.v.set(lin + ':' + col, v);
    }));
  }
  limpar(r, c, nr, nc) { this.conferir(r, c, nr, nc); for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) this.v.delete((r + i) + ':' + (c + j)); }
}

/** Cria o lado do Google. opcoes.semTrava: a trava não trava (controle do teste de concorrência).
 *  opcoes.despejo: chance (0 a 1) de o cache perder um item a cada leitura, como o CacheService pode fazer. */
function criarGoogle(opcoes = {}) {
  const abas = new Map([['Página1', new Aba('Página1')]]), ordem = ['Página1'];
  const cache = new Map(), props = new Map();
  const cont = {leiturasProps: 0, gravacoesProps: 0, flush: 0, despejos: 0, esperasTrava: 0};
  const trava = {dono: null, fila: []};
  const sorte = opcoes.sorte || Math.random;
  const aba = nome => { const a = abas.get(nome); if (!a) throw new Error('Aba inexistente: ' + nome); return a; };
  const celulas = () => [...abas.values()].reduce((s, a) => s + a.linhas * a.colunas, 0);
  const despejar = () => {
    if (!opcoes.despejo || !cache.size || sorte() >= opcoes.despejo) return;
    const ks = [...cache.keys()]; cache.delete(ks[Math.floor(sorte() * ks.length)]); cont.despejos++;
  };
  const guardar = (k, v) => {
    v = String(v);
    if (Buffer.byteLength(v) > MAX_VALOR_CACHE) throw new Error('Argumento grande demais: valor');
    cache.delete(k); cache.set(k, v);
    while (cache.size > MAX_ITENS_CACHE) cache.delete(cache.keys().next().value);
  };

  // Cada pedido: [grupo, metodo, ...argumentos]. Devolve um valor simples (dá para mandar entre threads).
  const operacoes = {
    ss: {
      existe: nome => abas.has(nome),
      inserir: (nome, pos) => {
        if (abas.has(nome)) throw new Error('Já existe uma aba com o nome ' + nome);
        const a = new Aba(nome);
        if (celulas() + a.linhas * a.colunas > MAX_CELULAS) throw new Error('A planilha passou do limite de 10 milhões de células');
        abas.set(nome, a);
        if (pos === undefined) ordem.push(nome); else ordem.splice(pos, 0, nome);
        return true;
      },
      fuso: () => 'America/Sao_Paulo',
      flush: () => { cont.flush++; return true; },
    },
    aba: {
      ultimaLinha: nome => aba(nome).ultimaLinha(),
      linhas: nome => aba(nome).linhas,
      colunas: nome => aba(nome).colunas,
      inserirLinhas: (nome, depois, n) => {
        const a = aba(nome);
        if (celulas() + n * a.colunas > MAX_CELULAS) throw new Error('A planilha passou do limite de 10 milhões de células');
        a.linhas += n; return true;
      },
      inserirColunas: (nome, depois, n) => {
        const a = aba(nome);
        if (depois < 1 || depois > a.colunas || n < 1) throw new Error('Colunas fora da aba');
        if (celulas() + n * a.linhas > MAX_CELULAS) throw new Error('A planilha passou do limite de 10 milhões de células');
        const mover = [...a.v].filter(([k]) => +k.split(':')[1] > depois);       // as colunas depois do ponto andam n para a direita
        for (const [k] of mover) a.v.delete(k);
        for (const [k, v] of mover) { const [l, c] = k.split(':'); a.v.set(l + ':' + (+c + n), v); }
        a.colunas += n; return true;
      },
      apagarColunas: (nome, ini, n) => {
        const a = aba(nome);
        if (ini < 1 || ini + n - 1 > a.colunas || n >= a.colunas) throw new Error('Colunas fora da aba');
        for (const k of [...a.v.keys()]) if (+k.split(':')[1] >= ini) a.v.delete(k);
        a.colunas -= n; return true;
      },
      acrescentar: (nome, vals) => { const a = aba(nome), r = a.ultimaLinha() + 1; if (r > a.linhas) a.linhas = r; a.gravar(r, 1, [vals]); return true; },
      congelar: (nome, n) => { aba(nome).congeladas = n; return true; },
      ocultar: nome => { aba(nome).oculta = true; return true; },
      oculta: nome => aba(nome).oculta,
      largura: (nome, col, px) => { aba(nome).larguras[col] = px; return true; },
      conferir: (nome, r, c, nr, nc) => { aba(nome).conferir(r, c, nr, nc); return true; },
    },
    faixa: {
      ler: (nome, r, c, nr, nc) => aba(nome).ler(r, c, nr, nc),
      gravar: (nome, r, c, nr, nc, vals) => {
        if (vals.length !== nr || vals.some(l => l.length !== nc)) throw new Error('Os dados não correspondem ao tamanho do intervalo');
        aba(nome).gravar(r, c, vals); return true;
      },
      limpar: (nome, r, c, nr, nc) => { aba(nome).limpar(r, c, nr, nc); return true; },
      formato: (nome, r, c, nr, nc, f) => { const a = aba(nome); a.conferir(r, c, nr, nc); if (nr > 1) a.fmt.set('c' + c, f); else a.fmt.set(r + ':' + c, f); return true; },
    },
    cache: {
      get: k => { despejar(); return cache.has(k) ? cache.get(k) : null; },
      getAll: ks => { despejar(); const r = {}; for (const k of ks) if (cache.has(k)) r[k] = cache.get(k); return r; },
      put: (k, v) => { guardar(k, v); return true; },
      putAll: o => { for (const k of Object.keys(o)) guardar(k, o[k]); return true; },
      remove: k => { cache.delete(k); return true; },
    },
    props: {
      getProperty: k => { cont.leiturasProps++; return props.has(k) ? props.get(k) : null; },
      setProperty: (k, v) => { cont.gravacoesProps++; props.set(k, String(v)); return true; },
    },
  };

  /** Executa um pedido. A trava é à parte porque pode ter de esperar a vez (responder é chamado depois). */
  function executar(pedido, quem, responder) {
    const [grupo, metodo, ...args] = pedido;
    if (grupo === 'trava') {
      if (metodo === 'soltar') {
        if (trava.dono === quem) { trava.dono = null; const prox = trava.fila.shift(); if (prox) { clearTimeout(prox.timer); trava.dono = prox.quem; prox.responder({r: true}); } }
        return responder({r: true});
      }
      if (opcoes.semTrava) return responder({r: true});
      if (trava.dono === null || trava.dono === quem) { trava.dono = quem; return responder({r: true}); }
      if (!args[0]) return responder({r: false});
      cont.esperasTrava++;
      const item = {quem, responder};
      item.timer = setTimeout(() => { trava.fila.splice(trava.fila.indexOf(item), 1); responder({r: false}); }, args[0]);
      trava.fila.push(item);
      return;
    }
    try { responder({r: operacoes[grupo][metodo](...args)}); } catch (e) { responder({erro: e.message}); }
  }

  /** Versão síncrona, para o modo de um processo só (a trava nunca está com outra execução ao mesmo tempo). */
  function executarJa(pedido, quem) {
    let res = null;
    executar(pedido, quem, x => { res = x; });
    if (!res) throw new Error('A trava ficou presa: execução simultânea no modo de um processo só');
    if (res.erro) throw new Error(res.erro);
    return res.r;
  }

  return {opcoes, abas, ordem, cache, props, cont, executar, executarJa, celulas, trava,
          valores: nome => { const a = abas.get(nome); return a ? a.ler(1, 1, Math.max(1, a.ultimaLinha()), a.colunas) : null; }};
}

// ------------------------------------------------------------------ lado do script (uma execução)
function formatarData(d, padrao) {
  const x = new Date(d.getTime() - 3 * 3600e3), p = n => String(n).padStart(2, '0');
  return padrao.replace('yyyy', x.getUTCFullYear()).replace('MM', p(x.getUTCMonth() + 1)).replace('dd', p(x.getUTCDate()))
    .replace('HH', p(x.getUTCHours())).replace('mm', p(x.getUTCMinutes())).replace('ss', p(x.getUTCSeconds()));
}

/** Os serviços do Apps Script para uma execução. chamar(pedido) leva o pedido ao lado do Google. */
function servicos(chamar) {
  class Faixa {
    constructor(nome, r, c, nr, nc) { Object.assign(this, {nome, r, c, nr, nc}); }
    getValues() { return chamar(['faixa', 'ler', this.nome, this.r, this.c, this.nr, this.nc]); }
    getValue() { return this.getValues()[0][0]; }
    setValues(v) { chamar(['faixa', 'gravar', this.nome, this.r, this.c, this.nr, this.nc, v]); return this; }
    setValue(v) { return this.setValues([[v]]); }
    clearContent() { chamar(['faixa', 'limpar', this.nome, this.r, this.c, this.nr, this.nc]); return this; }
    setNumberFormat(f) { chamar(['faixa', 'formato', this.nome, this.r, this.c, this.nr, this.nc, f]); return this; }
    setFontWeight() { return this; }
  }
  class Folha {
    constructor(nome) { this.nome = nome; }
    getName() { return this.nome; }
    getRange(r, c, nr = 1, nc = 1) { chamar(['aba', 'conferir', this.nome, r, c, nr, nc]); return new Faixa(this.nome, r, c, nr, nc); }
    getLastRow() { return chamar(['aba', 'ultimaLinha', this.nome]); }
    getMaxRows() { return chamar(['aba', 'linhas', this.nome]); }
    getMaxColumns() { return chamar(['aba', 'colunas', this.nome]); }
    insertRowsAfter(depois, n) { chamar(['aba', 'inserirLinhas', this.nome, depois, n]); return this; }
    deleteColumns(ini, n) { chamar(['aba', 'apagarColunas', this.nome, ini, n]); return this; }
    insertColumnsAfter(depois, n) { chamar(['aba', 'inserirColunas', this.nome, depois, n]); return this; }
    appendRow(v) { chamar(['aba', 'acrescentar', this.nome, v]); return this; }
    setFrozenRows(n) { chamar(['aba', 'congelar', this.nome, n]); return this; }
    setColumnWidth(col, px) { chamar(['aba', 'largura', this.nome, col, px]); return this; }
    hideSheet() { chamar(['aba', 'ocultar', this.nome]); return this; }
    isSheetHidden() { return chamar(['aba', 'oculta', this.nome]); }
  }
  const planilha = {
    getSheetByName: n => (chamar(['ss', 'existe', n]) ? new Folha(n) : null),
    insertSheet: (n, pos) => { chamar(['ss', 'inserir', n, pos]); return new Folha(n); },
    getSpreadsheetTimeZone: () => chamar(['ss', 'fuso']),
  };
  const cache = {
    get: k => chamar(['cache', 'get', k]),
    getAll: ks => chamar(['cache', 'getAll', ks]),
    put: (k, v) => { chamar(['cache', 'put', k, String(v)]); },
    putAll: o => { const s = {}; for (const k of Object.keys(o)) s[k] = String(o[k]); chamar(['cache', 'putAll', s]); },
    remove: k => { chamar(['cache', 'remove', k]); },
  };
  const propriedades = {
    getProperty: k => chamar(['props', 'getProperty', k]),
    setProperty: (k, v) => { chamar(['props', 'setProperty', k, String(v)]); return propriedades; },
  };
  let temTrava = false;
  const trava = {
    tryLock: ms => { const ok = chamar(['trava', 'pegar', ms]); if (ok) temTrava = true; return ok; },
    releaseLock: () => { temTrava = false; chamar(['trava', 'soltar']); },
    hasLock: () => temTrava,
  };
  return {
    console,
    SpreadsheetApp: {getActiveSpreadsheet: () => planilha, flush: () => { chamar(['ss', 'flush']); }},
    CacheService: {getScriptCache: () => cache},
    PropertiesService: {getScriptProperties: () => propriedades},
    LockService: {getScriptLock: () => trava},
    Utilities: {formatDate: (d, tz, p) => formatarData(d, p), getUuid: () => crypto.randomUUID()},
    ContentService: {
      MimeType: {JSON: 'application/json', TEXT: 'text/plain'},
      createTextOutput: t => { const o = {texto: String(t), tipo: 'text/plain', getContent: () => o.texto, setMimeType(m) { o.tipo = m; return o; }}; return o; },
    },
  };
}

const SCRIPT = new vm.Script(fs.readFileSync(ARQUIVO_SCRIPT, 'utf8'), {filename: 'Codigo.gs'});

/** Uma execução nova do script: contexto limpo, como o Apps Script faz a cada pedido. */
function novaExecucao(chamar) {
  const ctx = vm.createContext(servicos(chamar));
  SCRIPT.runInContext(ctx);
  return ctx;
}

/** Lê a resposta do ContentService como o navegador leria. */
function resposta(saida) {
  if (!saida || saida.tipo !== 'application/json') throw new Error('A resposta não é JSON: ' + (saida && saida.tipo));
  return JSON.parse(saida.getContent());
}

/** Monta o pedido do jeito que js/api.js manda: GET com parâmetros ou POST com corpo em texto. */
function pedidoGet(params) {
  const p = {};
  for (const k of Object.keys(params)) if (params[k] !== undefined && params[k] !== null) p[k] = String(params[k]);
  return {parameter: p, parameters: Object.fromEntries(Object.entries(p).map(([k, v]) => [k, [v]])), queryString: new URLSearchParams(p).toString()};
}
function pedidoPost(corpo) {
  const texto = typeof corpo === 'string' ? corpo : JSON.stringify(corpo);
  return {parameter: {}, postData: {contents: texto, length: texto.length, type: 'text/plain', name: 'postData'}};
}

module.exports = {criarGoogle, novaExecucao, resposta, pedidoGet, pedidoPost, ARQUIVO_SCRIPT};

/** Para os testes de um processo só: uma execução que fica viva entre os pedidos (dá para trocar o relógio dela). */
function scriptLocal(google) { return novaExecucao(p => google.executarJa(p, 'local')); }

/** O que o site faz: consultas por GET, gravações por POST (corpo em texto), sempre com a chave. */
function clienteDe(ctx, chave) {
  const LEITURAS = ['estado', 'rota', 'ping'];
  return (acao, d = {}) => {
    if (LEITURAS.includes(acao)) return resposta(ctx.doGet(pedidoGet(Object.assign({a: acao, k: chave}, d))));
    const {uid, ...dados} = d;
    return resposta(ctx.doPost(pedidoPost({a: acao, k: chave, uid, dados})));
  };
}

/** Olha uma aba do Google como os testes antigos olhavam. */
function abaDe(google, nome) {
  const a = google.abas.get(nome);
  if (!a) return null;
  return {getRange: (r, c, nr = 1, nc = 1) => ({getValues: () => a.ler(r, c, nr, nc)}), getLastRow: () => a.ultimaLinha(),
          v: a.v, hidden: a.oculta, colunas: a.colunas, linhas: a.linhas};
}

Object.assign(module.exports, {scriptLocal, clienteDe, abaDe});
