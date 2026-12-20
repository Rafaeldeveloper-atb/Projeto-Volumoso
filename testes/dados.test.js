// Camada de dados: reenvio do mesmo bip (uid), estado ilegível, colunas da planilha, aparelhos conectados (no máximo 10).
'use strict';
const {criarGoogle, scriptLocal, clienteDe, abaDe} = require('./gas/google');

let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, JSON.stringify(got).slice(0, 300)); } };
const Z = (i, n) => `{"id":${i},"name":"${n}"}`;
const RUA3B = Z(778754, 'SR1-3-1-5'), RUA4B = Z(778756, 'SR1-3-1-7'), RUA7B = Z(778762, 'SR1-3-1-13');

function novo() {
  const google = criarGoogle(), ctx = scriptLocal(google);
  ctx.doGet({parameter: {}});
  return {google, ctx, api: clienteDe(ctx, google.props.get('CHAVE'))};
}

// ---------- reenvio do mesmo bip: devolve o que já foi feito, sem gravar de novo ----------
let {google, ctx, api} = novo();
const D = {dev: 'C1', nome: 'Coletor 1'};
const a = api('stage', Object.assign({raw: 'VC5', zona: RUA3B, uid: 'b1'}, D));
const b = api('stage', Object.assign({raw: 'VC5', zona: RUA3B, uid: 'b1'}, D));
chk('reenvio de stage: mesma mensagem e mesmo evento', b.status === 'ok' && b.repetido === true && b.msg === a.msg && b.evento === a.evento && b.cage.id === a.cage.id, b);
chk('reenvio de stage: uma gaiola só', api('estado').cages.length === 1, null);
const s1 = api('saida', Object.assign({raw: 'VC5', uid: 'b2'}, D)), s2 = api('saida', Object.assign({raw: 'VC5', uid: 'b2'}, D));
chk('reenvio de saída', s2.repetido && s2.msg === s1.msg && s2.resumo && s2.resumo.caminho === 1 && s2.rota === 'VC5', s2);
const c1 = api('chegada', Object.assign({raw: 'VC5', uid: 'b3'}, D)), c2 = api('chegada', Object.assign({raw: 'VC5', uid: 'b3'}, D));
chk('reenvio de chegada', c2.repetido && c2.msg === c1.msg && c2.resumo.chegou === 1, c2);
const st2 = api('stage', Object.assign({raw: 'VC6', zona: RUA3B, uid: 'b4'}, D));
const d1 = api('desfazer', Object.assign({evento: st2.evento, uid: 'b5'}, D)), d2 = api('desfazer', Object.assign({evento: st2.evento, uid: 'b5'}, D));
chk('reenvio de desfazer', d1.status === 'ok' && d2.status === 'ok' && d2.repetido && d2.msg === d1.msg, d2);
const eventos = abaDe(google, 'Eventos').getLastRow() - 1;
chk('reenvios não entram na aba Eventos', eventos === 5, eventos);
chk('pedir de novo sem uid é outro bip', api('stage', Object.assign({raw: 'VC7', zona: RUA4B}, D)).status === 'ok' && api('stage', Object.assign({raw: 'VC7', zona: RUA4B}, D)).regra === 'R3', null);

// o coletor pode ficar horas sem rede: o reenvio continua reconhecido depois de 400 bips de outros
api('stage', Object.assign({raw: 'VE1', zona: RUA7B, uid: 'antigo'}, D));
for (let i = 1; i <= 400; i++) api('stage', {raw: 'W' + i, zona: RUA7B, origem: 'painel', confirmar: true, uid: 'x' + i});
const ant = api('stage', Object.assign({raw: 'VE1', zona: RUA7B, uid: 'antigo'}, D));
chk('reenvio reconhecido depois de 400 bips', ant.repetido === true && ant.status === 'ok', ant);
chk('reenvio antigo não duplica', api('estado').cages.filter(c => c.r[0] === 'VE1').length === 1, null);
api('novoDia', {dev: 'P1', origem: 'painel'});
const pos = api('stage', Object.assign({raw: 'VE1', zona: RUA7B, uid: 'antigo'}, D));
chk('reenvio de ontem não vira bip de hoje', pos.repetido === true && api('estado').cages.length === 0, pos);

// ---------- estado grande atravessa os pedaços do cache e da planilha ----------
({google, ctx, api} = novo());
for (let i = 1; i <= 400; i++) api('stage', {raw: 'W' + i, zona: RUA7B, origem: 'painel', confirmar: true, nome: 'Coletor com nome comprido ' + i, uid: 'g' + i});
const pedacos = Number(google.cache.get('n')), linhasSis = abaDe(google, 'Sistema').getLastRow();
chk('estado grande usa vários pedaços', pedacos >= 3 && linhasSis >= 3, [pedacos, linhasSis]);
google.cache.clear();
const grande = api('estado');
chk('estado grande volta inteiro da planilha', grande.cages.length === 400 && grande.seq === 400, grande.cages && grande.cages.length);

// ---------- aba Sistema ilegível: nunca recomeça o dia por cima ----------
const sis = google.abas.get('Sistema'), guardado = sis.v.get('2:1');
sis.v.set('2:1', 'J:{"isto foi apagado');
google.cache.clear();
let r = api('estado');
chk('estado ilegível avisa', r.status === 'erro' && r.msg === 'Erro no Google: a aba Sistema está ilegível; nada foi gravado', r);
r = api('stage', Object.assign({raw: 'VC1', zona: RUA3B, uid: 'z1'}, D));
chk('bip com estado ilegível não grava', r.status === 'erro' && sis.v.get('2:1') === 'J:{"isto foi apagado', r);
chk('novo dia com estado ilegível não apaga', api('novoDia', {origem: 'painel'}).status === 'erro' && abaDe(google, 'Gaiolas').getLastRow() === 401, null);
sis.v.set('2:1', guardado);
chk('consertada a aba, tudo volta', api('estado').cages.length === 400, null);

// ---------- planilha: só as colunas usadas (limite de 10 milhões de células) ----------
api('novoDia', {origem: 'painel'});
const cols = ['Gaiolas', 'Eventos', 'Sistema', 'Painel', 'Arquivo gaiolas', 'Arquivo eventos'].map(n => [n, google.abas.get(n) && google.abas.get(n).colunas]);
chk('abas com as colunas certas', cols.map(c => c[1]).join() === '17,10,1,1,17,10', cols);
chk('grava tudo antes de soltar a trava', google.cont.flush >= 400, google.cont.flush);

// ---------- planilha de antes do QR da gaiola: ganha as colunas novas no fim, sem tirar nada do lugar ----------
({google, ctx, api} = novo());
api('stage', Object.assign({raw: 'VC5', zona: RUA3B, uid: 'v1'}, D));
for (const [n, k] of [['Gaiolas', 2], ['Eventos', 1]]) {                 // como a planilha ficou na versão anterior
  const x = google.abas.get(n);
  for (const key of [...x.v.keys()]) if (+key.split(':')[1] > x.colunas - k) x.v.delete(key);
  x.colunas -= k;
}
api('stage', Object.assign({raw: 'VC6', zona: RUA3B, uid: 'v2'}, D));
const gv = abaDe(google, 'Gaiolas'), ev = abaDe(google, 'Eventos');
chk('aba antiga ganha as colunas novas', gv.colunas === 17 && ev.colunas === 10 && gv.getRange(1, 16, 1, 2).getValues()[0].join() === 'QR da gaiola,Vaga'
  && ev.getRange(1, 10).getValues()[0][0] === 'QR da gaiola', [gv.colunas, ev.colunas, gv.getRange(1, 1, 1, gv.colunas).getValues()[0]]);
chk('as colunas antigas ficam no lugar', gv.getRange(2, 2).getValues()[0][0] === 'VC5' && gv.getRange(3, 2).getValues()[0][0] === 'VC6' && ev.getRange(3, 4).getValues()[0][0] === 'VC6', null);
const arq = api('novoDia', {origem: 'painel'});
chk('novo dia arquiva a aba antiga', arq.status === 'ok' && abaDe(google, 'Arquivo gaiolas').getLastRow() === 3 && abaDe(google, 'Arquivo gaiolas').colunas === 17, arq);

// ---------- aparelhos conectados ----------
({google, ctx, api} = novo());
api('estado', {dev: 'C1', origem: 'coletor', nome: 'Coletor 1'});
api('estado', {dev: 'C2', origem: 'coletor', nome: 'Coletor 2'});
api('estado', {dev: 'P1', origem: 'painel'});
chk('conta coletores, não o painel', api('estado').devs === 2, api('estado').devs);
chk('consulta rápida também conta', api('estado', {desde: 0}).devs === 2, null);
r = api('estado', {desde: ''}); chk('desde vazio traz o estado inteiro', Array.isArray(r.cages) && !r.igual, r);
const velho = ctx.agora; ctx.agora = () => velho() + 91000;
api('estado', {dev: 'C3', origem: 'coletor'});
chk('quem sumiu há 90 s sai da conta', api('estado').devs === 1, api('estado').devs);
ctx.agora = velho;
chk('cada aparelho tem a sua entrada no cache', google.cache.has('dv:C1') && google.cache.has('dv:C2') && !google.cache.has('dv:P1'), [...google.cache.keys()]);

// ---------- no máximo 10 aparelhos conectados (coletores e celulares; o painel não conta) ----------
({google, ctx, api} = novo());
for (let i = 1; i <= 10; i++) api('estado', {dev: 'L' + i, origem: 'coletor', nome: 'Aparelho ' + String(i).padStart(2, '0'), tipo: i <= 7 ? 'coletor' : 'celular', modo: i % 2 ? 'stage' : 'chegada'});
let est10 = api('estado');
chk('dez conectados: o painel recebe nome, tipo e modo de cada um', est10.devs === 10 && est10.aps.length === 10 && est10.aps.filter(x => x.ti === 'celular').length === 3
  && est10.aps[0].n === 'Aparelho 01' && est10.aps[0].ti === 'coletor' && est10.aps[0].m === 'stage' && est10.aps[1].m === 'chegada', est10.aps);
r = api('estado', {dev: 'L11', origem: 'coletor', nome: 'Aparelho 11'});
chk('o 11º espera a vez', r.status === 'erro' && r.motivo === 'limite' && r.msg.startsWith('Já tem 10 aparelhos conectados, o máximo.'), r);
r = api('stage', {raw: 'VC1', zona: RUA3B, dev: 'L11', origem: 'coletor', uid: 'l11'});
chk('e não grava até entrar', r.status === 'erro' && r.motivo === 'limite' && !api('estado').cages.length, r);
chk('o painel não conta e continua entrando', Array.isArray(api('estado', {dev: 'P1', origem: 'painel'}).cages), null);
chk('quem já está conectado continua bipando', api('stage', {raw: 'VC1', zona: RUA3B, dev: 'L1', origem: 'coletor', uid: 'l1'}).status === 'ok', null);
chk('a resposta rápida também traz a lista', api('estado', {desde: api('estado').seq}).aps.length === 10, null);
const antes91 = ctx.agora; ctx.agora = () => antes91() + 91000;
r = api('estado', {dev: 'L11', origem: 'coletor', nome: 'Aparelho 11'});
chk('quem ficou 90 s parado libera a vaga: o 11º entra', Array.isArray(r.cages) && r.aps.length === 1 && r.aps[0].n === 'Aparelho 11', r.aps);
ctx.agora = antes91;

console.log(falhas ? `dados: FALHAS: ${falhas}` : 'dados: tudo certo', '· verificações ok:', ok);
process.exit(falhas ? 1 : 0);
