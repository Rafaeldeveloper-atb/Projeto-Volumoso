// As 67 verificações do motor de regras, agora pela API JSON (GET para consultar, POST para gravar, com a chave).
'use strict';
const {criarGoogle, scriptLocal, clienteDe, abaDe} = require('./gas/google');

let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, JSON.stringify(got).slice(0, 400)); } };
const Z = (i, n) => `{"id":${i},"name":"${n}"}`;
const RUA3B = Z(778754, 'SR1-3-1-5'), SOM3B = Z(778755, 'SR1-3-1-6'), RUA4B = Z(778756, 'SR1-3-1-7'), SOM4B = Z(778757, 'SR1-3-1-8');
const RUA5B = Z(778758, 'SR1-3-1-9'), RUA6B = Z(778760, 'SR1-3-1-11'), RUA2A = Z(778766, 'SR1-3-1-17'), SOMA = Z(778765, 'SR1-3-1-16'), TVB1 = Z(778778, 'SR1-3-1-29');

const google = criarGoogle();
const ctx = scriptLocal(google);
ctx.doGet({parameter: {}});                                   // primeiro acesso: o script cria a chave
const api = clienteDe(ctx, google.props.get('CHAVE')), D = {dev: 'T1', nome: 'Coletor T1'};
const G = {ctx, cache: google.cache};
const st = (raw, zona, x = {}) => api('stage', Object.assign({raw, zona}, D, x));
const sai = (raw, x = {}) => api('saida', Object.assign({raw}, D, x));
const che = (raw, x = {}) => api('chegada', Object.assign({raw}, D, x));

// ---------- stage ----------
let r = st('VC5', RUA3B); chk('R2', r.status === 'ok' && r.regra === 'R2' && r.cage.pos === 8 && r.cage.area === 'r', r);
r = st('VC5', RUA3B); chk('R3', r.regra === 'R3' && r.cage.area === 's' && r.cage.pos === 0, r);
r = st('VC6', SOM3B); chk('sombra com vaga confirma', r.status === 'confirmar' && r.motivo === 'sombra-com-vaga' && r.prefer === 'nao', r);
r = st('VC6', SOM3B, {confirmar: true}); chk('S2', r.status === 'ok' && r.regra === 'S2', r);
r = st('VF1', SOM4B); chk('sombra sem a letra bloqueia', r.status === 'bloqueado' && r.msg.includes('não tem nenhuma VF'), r);
r = st('VC5', SOM4B); chk('sombra de outra rua bloqueia', r.status === 'bloqueado' && r.msg.includes('Rua 3'), r);
r = st('VC5', RUA4B); chk('rota em outra rua: alerta no coletor, "não" leva para a rua certa', r.status === 'confirmar' && r.motivo === 'outra-rua' && r.prefer === 'nao' && r.msg.startsWith('VC5 já está na Rua 3 · Lado B') && r.nao === 'Não, levar para a Rua 3', r);
r = st('VC5', RUA4B, {origem: 'painel'}); chk('rota em outra rua confirma no painel', r.status === 'confirmar' && r.motivo === 'outra-rua', r);
r = st('VC20', RUA4B); chk('letra em outra rua confirma', r.status === 'confirmar' && r.motivo === 'letra-outra-rua', r);
r = st('VC20', RUA4B, {confirmar: true}); chk('letra confirmada', r.status === 'ok' && r.cage.rua === 4, r);
r = st('VC21', RUA4B); chk('letra já na rua', r.status === 'ok', r);
r = st('VC7', TVB1); chk('TV bloqueia', r.status === 'bloqueado' && r.msg.includes('TVs'), r);
r = st(RUA3B, RUA3B); chk('zona como gaiola', r.status === 'bloqueado' && r.msg.includes('Primeiro bipe a gaiola'), r);
r = st('VC7', 'abc'); chk('zona desconhecida', r.status === 'bloqueado', r);
r = st('VC9', 'Ç"id":778754,"name":"SR1-3-1-5"Ç'); chk('teclado trocado', r.status === 'ok' && r.cage.rua === 3, r);
r = st('{"rota":"VC10","x":1}', RUA3B); chk('rota em JSON', r.status === 'ok' && r.cage.r[0] === 'VC10', r);
r = st('ROTA VC11 12/12', RUA3B); chk('rota no texto', r.cage.r[0] === 'VC11', r);
r = st('=HYPERLINK("x")', RUA6B); chk('etiqueta estranha guardada', r.status === 'ok', r);
for (let i = 1; i <= 18; i++) st('VD' + i, RUA5B);
r = st('VD19', RUA5B); chk('R4', r.regra === 'R4' && r.cage.area === 'i' && r.cage.pos === 4, r);
for (let i = 20; i <= 23; i++) st('VD' + i, RUA5B);
r = st('VD24', RUA5B); chk('R5', r.regra === 'R5' && r.cage.area === 's', r);
r = st('VK1', RUA2A); chk('A R2', r.regra === 'R2' && r.cage.side === 'A', r);
r = st('VK1', RUA2A); chk('A R3', r.regra === 'R3' && r.cage.area === 's', r);
r = st('VK1', SOMA); chk('A área de sombras', r.status === 'ok' && r.regra === 'S1' && r.cage.rua === 2, r);
r = st('VZ1', SOMA); chk('A sombra sem letra', r.status === 'bloqueado' && r.msg.includes('Nenhuma rua do lado A tem VZ'), r);
r = st('VX6 VX7 VX8', RUA6B, {origem: 'painel'}); chk('mista', r.cage.r.join() === 'VX6,VX7,VX8', r);
r = st('VC30', RUA3B, {uid: 'u1'}); const r2 = st('VC30', RUA3B, {uid: 'u1'}); chk('reenvio não duplica', r2.repetido === true, r2);

// ---------- saída para a vaga ----------
r = sai('VC5'); chk('saída pede o lugar quando há dois', r.status === 'escolher' && r.opcoes.length === 2 && r.opcoes[0].onde.includes('Rua 3'), r);
r = sai('VC5', {id: r.opcoes[1].id}); chk('saída da sombra', r.status === 'ok' && r.cage.st === 'cam' && r.detalhe.includes('Sombra da rua 3'), r);
const evSaida = r.evento;
r = sai('VC5'); chk('segunda saída direta', r.status === 'ok' && r.detalhe.includes('Rua 3'), r);
r = sai('VC5'); chk('sem mais no stage pergunta', r.status === 'confirmar' && r.msg.includes('2 já a caminho'), r);
r = sai(RUA3B); chk('zona na saída', r.status === 'bloqueado', r);
r = sai('VX7'); chk('mista sai inteira', r.status === 'ok' && r.cage.r.length === 3, r);
const vx = r.cage;

// ---------- chegada na vaga (baixa) ----------
r = che('VC5'); chk('chegada 1 de 2', r.status === 'ok' && r.msg === 'VC5 chegou · 1 de 2' && r.detalhe.includes('1 a caminho'), r);
r = che('VC5'); chk('chegada 2 de 2: as gaiolas do volumoso da rota chegaram', r.msg === 'VC5 chegou · 2 de 2' && r.detalhe === 'as gaiolas VC5 do volumoso chegaram', r);
r = che('VC6'); chk('chegada sem saída', r.status === 'ok' && r.semSaida && r.detalhe === 'sem bip de saída', r);
r = che('ZZ9'); chk('chegada desconhecida pergunta', r.status === 'confirmar' && r.motivo === 'sem-stage', r);
r = che('ZZ9', {confirmar: true}); chk('chegada desconhecida registrada', r.status === 'ok' && r.detalhe === 'não estava no sistema', r);
const evChegZZ = r.evento;
r = che('VX7', {id: vx.id, vaga: 99}); chk('painel: vaga fora de 1 a 64 bloqueia', r.status === 'bloqueado' && r.motivo === 'sem-vaga', r);
r = che('VX7', {id: vx.id, vaga: 12}); chk('painel: a chegada grava a vaga escolhida', r.status === 'ok' && r.cage.vg === 12 && r.msg.includes(' chegou na vaga 12 · '), r);
r = api('desfazer', Object.assign({evento: r.evento}, D));
chk('desfazer a chegada: a caminho de novo e sem vaga', r.status === 'ok' && api('estado', {}).cages.some(c => c.id === vx.id && c.st === 'cam' && !c.vg), r);
r = api('desfazer', Object.assign({evento: evChegZZ}, D)); chk('desfazer chegada desconhecida', r.status === 'ok', r);

// ---------- desfazer ----------
r = api('desfazer', Object.assign({evento: evSaida}, D)); chk('desfazer saída que já chegou bloqueia', r.status === 'bloqueado', r);
r = sai('VD3'); const evD3 = r.evento;
r = api('desfazer', Object.assign({evento: evD3}, D)); chk('desfazer saída', r.status === 'ok', r);
let est = api('estado', {});
chk('VD3 voltou para o stage', est.cages.find(c => c.r[0] === 'VD3').st === 'arm', est.cages.find(c => c.r[0] === 'VD3'));
r = st('VC40', RUA3B); r = api('desfazer', Object.assign({evento: r.evento}, D)); chk('desfazer stage', r.status === 'ok', r);
est = api('estado', {}); chk('stage desfeito some', !est.cages.some(c => c.r[0] === 'VC40'), est.cages.length);
const velho = G.ctx.agora; const ev2 = st('VC41', RUA3B).evento; G.ctx.agora = () => velho() + 11 * 60000;
r = api('desfazer', {evento: ev2}); chk('desfazer depois de 10 min', r.msg.includes('10 minutos'), r); G.ctx.agora = velho;

// ---------- rota (o que o coletor mostra depois do bip) ----------
r = api('rota', {raw: 'VD7'}); chk('rota onde', r.gaiolas.length === 1 && r.resumo.total === 1, r);
r = api('rota', {raw: 'VC99'}); chk('rota nova com letra', r.gaiolas.length === 0 && r.letra_em && /Rua [34]/.test(r.letra_em.onde), r);

// ---------- estado e consulta rápida ----------
est = api('estado', {});
const seq = est.seq;
r = api('estado', {desde: seq}); chk('consulta rápida sem mudança', r.igual === true && r.seq === seq, r);
chk('estado tem eventos', est.ev.length > 5 && est.ev.at(-1).seq === seq, est.ev.length);
chk('aparelhos conectados', est.devs === 1, est.devs);
api('estado', {dev: 'P1', origem: 'painel'}); chk('painel não conta', api('estado', {}).devs === 1);

// ---------- planilha ----------
const sh = n => abaDe(google, n);
chk('aba Gaiolas', sh('Gaiolas') && sh('Gaiolas').getRange(1, 1, 1, 3).getValues()[0].join() === 'ID,Rotas,Etiqueta lida', null);
chk('aba Eventos', sh('Eventos').getLastRow() === seq + 1, [sh('Eventos').getLastRow(), seq]);
const linhas = sh('Gaiolas').getRange(2, 1, sh('Gaiolas').getLastRow() - 1, 15).getValues();
chk('etiqueta estranha vira texto', linhas.some(l => l[2] === '=HYPERLINK("x")'), linhas.map(l => l[2]).filter(x => String(x).includes('HYPER')));
chk('nenhuma fórmula na planilha', ![...sh('Gaiolas').v.values(), ...sh('Eventos').v.values()].some(v => String(v).startsWith('#FÓRMULA')), null);
chk('situação legível', linhas.some(l => l[7] === 'Chegou na vaga') && linhas.some(l => l[7] === 'A caminho da vaga') && linhas.some(l => l[7] === 'No stage'), linhas.map(l => l[7]));
chk('Sistema oculta', sh('Sistema').hidden === true, null);

// ---------- cache perdido: o estado volta da planilha ----------
G.cache.clear();
const est2 = api('estado', {});
chk('reconstrói da planilha', est2.seq === seq && est2.cages.length === est.cages.length, [est2.seq, seq, est2.cages.length, est.cages.length]);
for (let i = 1; i <= 120; i++) st('W' + i, Z(778762, 'SR1-3-1-13'), {origem: 'painel', confirmar: true, nome: 'Coletor com nome bem comprido ' + i});
G.cache.clear();
const est3 = api('estado', {}); chk('estado grande volta inteiro', est3.cages.length === est2.cages.length + 120, est3.cages.length);

// ---------- desfazer nunca põe uma gaiola em cima de outra; gaiola mista diz a rota que já está lá ----------
const RUA5A = Z(778772, 'SR1-3-1-23');                       // rua vazia: a VW1 cai no lugar que a VY1 deixou
const k1 = st('VY1', RUA5A), sk = sai('VY1', {id: k1.cage.id}), k2 = st('VW1', RUA5A);
r = api('desfazer', Object.assign({evento: sk.evento}, D));
chk('desfazer a saída com o lugar ocupado bloqueia', k2.cage.pos === k1.cage.pos && r.status === 'bloqueado' && r.msg.includes('ocupou esse lugar'), [k1.cage.pos, k2.cage.pos, r]);
st('VX7', RUA3B); r = st('VX6 VX7', RUA4B);
chk('mista: a mensagem diz a rota que já está na outra rua', r.status === 'confirmar' && r.msg.startsWith('VX7 já está na Rua 3'), r);

// ---------- novo dia ----------
r = api('novoDia', {dev: 'P1', origem: 'painel'});
chk('novo dia', r.status === 'ok' && r.estado.cages.length === 0 && r.estado.seq > seq, r.estado && r.estado.cages.length);
chk('arquivo', sh('Arquivo eventos').getLastRow() > 10 && sh('Gaiolas').getLastRow() === 1, [sh('Arquivo eventos').getLastRow(), sh('Gaiolas').getLastRow()]);
r = st('VC1', RUA3B); chk('id recomeça', r.cage.id === 1, r);
G.cache.clear(); chk('depois do novo dia, planilha certa', api('estado', {}).cages.length === 1, null);

console.log(falhas ? `motor: FALHAS: ${falhas}` : 'motor: tudo certo', '· verificações ok:', ok);
process.exit(falhas ? 1 : 0);
