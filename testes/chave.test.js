// Chave do aparelho e protocolo da API: sem chave não entra, trocar a chave desconecta os aparelhos antigos,
// a chave nunca aparece numa resposta (só para quem pediu a troca) e gravação só por POST.
'use strict';
const {criarGoogle, scriptLocal, clienteDe, resposta, pedidoGet, pedidoPost} = require('./gas/google');

let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, JSON.stringify(got).slice(0, 300)); } };
const RUA3B = '{"id":778754,"name":"SR1-3-1-5"}';

const google = criarGoogle();
const ctx = scriptLocal(google);
const get = p => resposta(ctx.doGet(pedidoGet(p)));
const post = c => resposta(ctx.doPost(pedidoPost(c)));
const respostas = [];
const guarda = r => { respostas.push(JSON.stringify(r)); return r; };

// ---------- primeiro acesso ----------
let r = guarda(get({}));
chk('ping sem chave responde', r.status === 'ok' && r.sistema === 'Volumoso' && r.chave === false && typeof r.agora === 'number', r);
const k1 = google.props.get('CHAVE');
chk('chave criada nas Propriedades do script', /^[0-9a-f]{20}$/.test(k1 || ''), k1);
chk('aba Painel é a primeira', google.ordem[0] === 'Painel', google.ordem);
const painel = google.valores('Painel');
chk('aba Painel tem o link com a chave', painel[1][0] === 'https://rafaeldeveloper-atb.github.io/Projeto-Volumoso/?k=' + k1, painel);
chk('aba Painel só usa uma coluna', google.abas.get('Painel').colunas === 1, google.abas.get('Painel').colunas);
r = guarda(get({a: 'ping', k: k1})); chk('ping diz que a chave vale', r.chave === true, r);

// ---------- sem chave ou com chave errada ----------
const NEGADO = 'Chave inválida. Conecte este aparelho pelo QR do painel.';
r = guarda(get({a: 'estado'})); chk('estado sem chave recusa', r.status === 'erro' && r.motivo === 'chave' && r.msg === NEGADO, r);
r = guarda(get({a: 'estado', k: 'x' + k1})); chk('estado com chave errada recusa', r.motivo === 'chave' && !r.cages, r);
r = guarda(get({a: 'rota', raw: 'VC5', k: ''})); chk('rota sem chave recusa', r.motivo === 'chave', r);
r = guarda(post({a: 'stage', k: 'errada', uid: 'a1', dados: {raw: 'VC5', zona: RUA3B}})); chk('stage com chave errada recusa', r.motivo === 'chave', r);
chk('nada gravado sem chave', !google.abas.has('Eventos'), [...google.abas.keys()]);

// ---------- protocolo ----------
r = guarda(get({a: 'stage', k: k1, raw: 'VC5'})); chk('gravar por GET recusa', r.status === 'erro' && r.msg === 'Para gravar, use POST.', r);
r = guarda(resposta(ctx.doPost(pedidoPost('isto não é json')))); chk('corpo ilegível', r.status === 'erro' && r.msg === 'Pedido ilegível.', r);
r = guarda(resposta(ctx.doPost({parameter: {}}))); chk('POST sem corpo', r.status === 'erro' && r.msg === 'Pedido ilegível.', r);
r = guarda(get({a: 'apagarTudo', k: k1})); chk('ação desconhecida', r.status === 'erro' && r.msg === 'Ação desconhecida: apagarTudo', r);
r = guarda(get({a: 'apagarTudo'})); chk('ação desconhecida não depende da chave', r.msg === 'Ação desconhecida: apagarTudo', r);
r = guarda(post({a: 'stage', k: k1, uid: 'p1', dados: {raw: 'VC5', zona: RUA3B, dev: 'C1', nome: 'Coletor 1'}}));
chk('stage com a chave grava', r.status === 'ok' && r.evento === 1 && r.cage.rua === 3, r);
chk('saída do script é JSON', ctx.doGet(pedidoGet({a: 'ping'})).tipo === 'application/json', null);

// ---------- trocar a chave ----------
r = post({a: 'trocarChave', k: 'errada'}); guarda(r); chk('trocar chave exige a chave atual', r.motivo === 'chave', r);
r = post({a: 'trocarChave', k: k1});
const k2 = r.chave;
chk('trocar chave devolve a nova', r.status === 'ok' && /^[0-9a-f]{20}$/.test(k2 || '') && k2 !== k1, r);
chk('nova chave guardada', google.props.get('CHAVE') === k2, null);
chk('aba Painel com o link novo', google.valores('Painel')[1][0].endsWith('?k=' + k2), google.valores('Painel'));
r = guarda(get({a: 'estado', k: k1})); chk('chave antiga desconectada', r.motivo === 'chave', r);
r = guarda(get({a: 'estado', k: k2})); chk('chave nova entra', r.seq === 1 && r.cages.length === 1, r);
google.cache.clear();
r = guarda(get({a: 'estado', k: k1})); chk('chave antiga continua fora sem o cache', r.motivo === 'chave', r);
r = guarda(get({a: 'estado', k: k2})); chk('chave nova continua valendo sem o cache', r.seq === 1, r);

// ---------- a chave nunca vaza ----------
chk('nenhuma resposta mostra a chave', !respostas.some(t => t.includes(k1) || t.includes(k2)), null);

// ---------- cota das Propriedades (50 mil leituras por dia): a chave vem do cache ----------
const antes = google.props.size, leit = google.cont.leiturasProps;
const api = clienteDe(ctx, k2);
for (let i = 0; i < 300; i++) api('estado', {desde: 1, dev: 'C' + (i % 5), origem: 'coletor'});
chk('300 consultas quase não leem as Propriedades', google.cont.leiturasProps - leit <= 1, google.cont.leiturasProps - leit);
chk('nenhuma propriedade nova', google.props.size === antes, [...google.props.keys()]);

console.log(falhas ? `chave: FALHAS: ${falhas}` : 'chave: tudo certo', '· verificações ok:', ok);
process.exit(falhas ? 1 : 0);
