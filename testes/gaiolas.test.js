// QR das gaiolas e da expedição. Confere:
//  - os 600 códigos e a leitura deles (no script e no espelho do site);
//  - os arquivos de qr/ (cada SVG e cada etiqueta do PDF de impressão são desenhados em pixels e lidos de volta);
//  - o fluxo pelo QR no motor: stage com a rota digitada, saída com o QR da expedição, chegada com a vaga,
//    QR errado bloqueado, stage zone que não é do volumoso, Desfazer e novo dia.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), zlib = require('zlib');
const {criarGoogle, scriptLocal, clienteDe, abaDe} = require('./gas/google');
const jsQR = require('../lib/jsQR.js');
const {gerar, A4, MEIO} = require('../qr/gerar.js');

const RAIZ = path.join(__dirname, '..');
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, JSON.stringify(got).slice(0, 400)); } };

const servidor = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(RAIZ, 'servidor', 'Codigo.gs'), 'utf8'), servidor);
const site = vm.createContext({});
site.window = site;
for (const f of ['js/dados.js', 'js/etiqueta.js']) vm.runInContext(fs.readFileSync(path.join(RAIZ, f), 'utf8'), site, {filename: f});
const js = v => JSON.stringify(v);

// ---------- os 600 códigos ----------
const QR = [];
for (let n = 1; n <= servidor.GAIOLAS; n++) QR.push(servidor.gaiolaDoNumero(n));
chk('600 QR de gaiola', QR.length === 600, QR.length);
chk('códigos e ids sem repetir', new Set(QR.map(g => g.name)).size === 600 && new Set(QR.map(g => g.id)).size === 600, null);
chk('código no formato G- e 5 símbolos sem 0, 1, I e O', QR.every(g => /^G-[2-9][2-9A-HJ-NP-Z]{4}$/.test(g.name)), QR.find(g => !/^G-[2-9][2-9A-HJ-NP-Z]{4}$/.test(g.name)));
const conteudo = g => js({id: g.id, name: g.name});
chk('cada QR é lido como a sua gaiola', QR.every(g => js(servidor.gaiolaDe(conteudo(g))) === js({codigo: g.name, id: g.id})), null);
chk('nenhum QR de gaiola parece rota ou stage zone', QR.every(g => !servidor.zonaDe(conteudo(g)) && !servidor.lerEtiqueta(conteudo(g)).some(r => servidor.ROTA_RE.test(r))
  && !servidor.ROTA_RE.test(g.name.slice(2))), null);

// variações que o leitor ou a pessoa podem mandar
const g1 = QR[0], corpo = g1.name.slice(2);
const variantes = [conteudo(g1), g1.name, g1.name.toLowerCase(), 'G' + corpo, 'g ' + corpo.toLowerCase(), ' ' + g1.name + ' ',
  `Ç"id":${g1.id},"name":"${g1.name}"Ç`, `{"name":"${g1.name}"}`, `{"name":"${g1.name}","id":${g1.id},"x":1}`];
chk('variações do mesmo QR são lidas', variantes.every(v => (servidor.gaiolaDe(v) || {}).codigo === g1.name), variantes.filter(v => !servidor.gaiolaDe(v)));

// erros de digitação e QR que não são de gaiola
let trocas = 0, pegas = 0;
for (const g of QR) {
  const c = g.name.slice(2);
  for (let i = 0; i < 5; i++) for (const ch of servidor.G_ALF) {
    if (ch === c[i] || (i === 0 && !/[2-9]/.test(ch))) continue;
    trocas++; if (!servidor.gaiolaDe('G-' + c.slice(0, i) + ch + c.slice(i + 1))) pegas++;
  }
}
chk(`símbolo trocado nunca vira outra gaiola (${pegas} de ${trocas})`, pegas === trocas, trocas - pegas);
let inv = 0, invPegas = 0;
for (const g of QR) {
  const c = g.name.slice(2);
  for (let i = 0; i < 4; i++) { if (c[i] === c[i + 1]) continue; inv++; if (!servidor.gaiolaDe('G-' + c.slice(0, i) + c[i + 1] + c[i] + c.slice(i + 2))) invPegas++; }
}
chk(`dois símbolos invertidos quase nunca passam (${invPegas} de ${inv})`, invPegas >= inv * 0.999, inv - invPegas);
const foraDaFaixa = [0, 601, 602, 650, 1000].map(n => servidor.gaiolaDoNumero(n).name);
const naoGaiola = ['VC1', 'VS13', '{"id":123456,"name":"VC1"}', '{"id":1031908,"name":"VC1"}', '{"rota":"VC5"}', 'SR1-3-1-5', '{"id":778754,"name":"SR1-3-1-5"}',
  '{"id":3000000,"name":"G-EXPEDICAO"}', 'G-EXPEDICAO', '', 'abc', 'G-', 'G-2Z76', 'G-2Z76XX', 'XG-2Z76X', `{"id":${g1.id + 1},"name":"${g1.name}"}`, ...foraDaFaixa];
chk('QR que não é de gaiola não passa (placa da rota, stage zone, expedição, fora dos 600, id trocado)', naoGaiola.every(v => servidor.gaiolaDe(v) === null), naoGaiola.filter(v => servidor.gaiolaDe(v)));

// o QR da expedição
const EXP = js(servidor.EXPEDICAO);
const expSim = [EXP, `Ç"id":3000000,"name":"G-EXPEDICAO"Ç`, 'G-EXPEDICAO', 'g-expedicao', 'EXPEDICAO', 'expedição', ' Expedição '];
const expNao = [conteudo(g1), g1.name, 'VC1', '{"id":778754,"name":"SR1-3-1-5"}', 'EXPEDICAO 2', 'XEXPEDICAO', '{"name":"EXPEDICAO-2"}', ''];
chk('QR da expedição é lido', expSim.every(v => servidor.expedicaoDe(v)), expSim.filter(v => !servidor.expedicaoDe(v)));
chk('outros QR não são o da expedição', expNao.every(v => !servidor.expedicaoDe(v)), expNao.filter(v => servidor.expedicaoDe(v)));

// o site lê exatamente como o script
const todos = [...QR.map(conteudo), ...variantes, ...naoGaiola, ...expSim, ...expNao];
chk(`gaiolaDe igual no site e no script (${todos.length} textos)`, todos.every(v => js(site.gaiolaDe(v)) === js(servidor.gaiolaDe(v))), todos.filter(v => js(site.gaiolaDe(v)) !== js(servidor.gaiolaDe(v))));
const zonas = ['{"id":778775,"name":"SR1-3-1-26"}', 'SR1-3-1-26', 'Ç"id":778752,"name":"SR1-3-1-3"Ç', '778754', 'sr2-1-1-1', ...todos.slice(0, 50)];
chk('pareceZona igual no site e no script', zonas.every(v => site.pareceZona(v) === servidor.pareceZona(v)) && zonas.slice(0, 5).every(v => site.pareceZona(v)) && !site.pareceZona(conteudo(g1)) && !site.pareceZona('VC1'),
  zonas.filter(v => site.pareceZona(v) !== servidor.pareceZona(v)));
chk('expedicaoDe igual no site e no script', todos.every(v => site.expedicaoDe(v) === servidor.expedicaoDe(v)), todos.filter(v => site.expedicaoDe(v) !== servidor.expedicaoDe(v)));

// os corredores da chegada (js/dados.js) cobrem as vagas que o script aceita, sem buraco nem repetição
const vagas = [].concat(...site.CORREDORES.map(c => Array.from({length: c.ate - c.de + 1}, (_, i) => c.de + i)));
chk(`corredores cobrem as vagas 1 a ${servidor.VAGAS}`, vagas.join() === Array.from({length: servidor.VAGAS}, (_, i) => i + 1).join() && site.CORREDORES.length === 4, site.CORREDORES);

// ---------- os arquivos de qr/ ----------
const arquivos = gerar();
const iguais = Object.entries(arquivos).filter(([rel, c]) => fs.existsSync(path.join(RAIZ, 'qr', rel)) && fs.readFileSync(path.join(RAIZ, 'qr', rel)).equals(Buffer.from(c))).length;
chk('qr/ está igual ao que o gerador faz (rode node qr/gerar.js se mudar o script)', iguais === Object.keys(arquivos).length, Object.keys(arquivos).length - iguais);
chk('nenhum QR sobrando em qr/gaiolas', fs.readdirSync(path.join(RAIZ, 'qr', 'gaiolas')).length === 600, fs.readdirSync(path.join(RAIZ, 'qr', 'gaiolas')).length);
const csv = arquivos['gaiolas.csv'].split('\r\n');
chk('gaiolas.csv: cabeçalho e uma linha por gaiola', csv[0] === '\uFEFFCódigo;ID;Conteúdo do QR' && csv.length === 602 && csv[1] === `${g1.name};${g1.id};"${conteudo(g1).replace(/"/g, '""')}"`, csv.slice(0, 2));

/** Desenha o SVG em pixels (como a impressora faria) e lê com o mesmo leitor do coletor (jsQR). */
function lerSVG(txt) {
  const t = +/viewBox="0 0 (\d+)/.exec(txt)[1], k = 6, w = t * k, px = new Uint8ClampedArray(w * w * 4).fill(255);
  for (const [, x, y, h] of txt.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) {
    for (let yy = +y * k; yy < (+y + 1) * k; yy++) for (let xx = +x * k; xx < (+x + +h) * k; xx++) px.fill(0, (yy * w + xx) * 4, (yy * w + xx) * 4 + 3);
  }
  const r = jsQR(px, w, w);
  return r ? r.data : null;
}
const lidos = QR.filter(g => lerSVG(arquivos[`gaiolas/${g.name}.svg`]) === conteudo(g)).length;
chk(`os 600 SVG são lidos de volta com o conteúdo certo (${lidos})`, lidos === 600, 600 - lidos);
chk('o SVG da expedição é lido de volta', lerSVG(arquivos['expedicao.svg']) === EXP, lerSVG(arquivos['expedicao.svg']));

/** As etiquetas de um PDF de impressão: [texto grande, conteúdo do QR lido de volta] por metade de folha. */
function lerPDF(buf) {
  const s = buf.toString('latin1'), out = [], re = /\/Length (\d+) \/Filter \/FlateDecode >>\nstream\n/g;
  let m;
  while ((m = re.exec(s))) {
    const ini = m.index + m[0].length, cont = zlib.inflateSync(buf.subarray(ini, ini + +m[1])).toString('latin1');
    const textos = [...cont.matchAll(/\/F1 56 Tf [\d.]+ [\d.]+ Td \((.*?)\) Tj/g)].map(x => x[1]);
    const rets = [...cont.matchAll(/^([\d.]+) ([\d.]+) ([\d.]+) ([\d.]+) re$/gm)].map(x => x.slice(1).map(Number));
    [A4[1], MEIO].forEach((topo, k) => {                                  // metade de cima e metade de baixo, 1 ponto = 1 pixel
      const W = Math.ceil(A4[0]), H = Math.ceil(MEIO), px = new Uint8ClampedArray(W * H * 4).fill(255);
      for (const [x, y, w, h] of rets.filter(r => r[1] < topo && r[1] >= topo - MEIO)) {
        for (let yy = Math.floor(topo - y - h); yy < Math.ceil(topo - y); yy++) for (let xx = Math.floor(x); xx < Math.ceil(x + w); xx++) px.fill(0, (yy * W + xx) * 4, (yy * W + xx) * 4 + 3);
      }
      const r = jsQR(px, W, H);
      out.push([textos[k], r ? r.data : null]);
    });
  }
  return out;
}
const pdfG = lerPDF(arquivos['gaiolas.pdf']);
chk('gaiolas.pdf: 300 folhas com 2 etiquetas cada', /\/Type \/Pages \/Count 300 /.test(arquivos['gaiolas.pdf'].toString('latin1')) && pdfG.length === 600, pdfG.length);
const etiquetasCertas = pdfG.filter(([t, q], i) => t === QR[i].name && q === conteudo(QR[i])).length;
chk(`gaiolas.pdf: as 600 etiquetas têm o código certo e o QR lido de volta (${etiquetasCertas})`, etiquetasCertas === 600, pdfG.find(([t, q], i) => !(t === QR[i].name && q === conteudo(QR[i]))));
const pdfE = lerPDF(arquivos['expedicao.pdf']);
chk('expedicao.pdf: 2 etiquetas da expedição', pdfE.length === 2 && pdfE.every(([t, q]) => t === 'EXPEDI\\307\\303O' && q === EXP), pdfE);

// ---------- o fluxo pelo QR, no motor ----------
const Z = (i, n) => `{"id":${i},"name":"${n}"}`;
const RUA2B = Z(778752, 'SR1-3-1-3'), SOM2B = Z(778753, 'SR1-3-1-4'), RUA3B = Z(778754, 'SR1-3-1-5');
const google = criarGoogle(), ctx = scriptLocal(google);
ctx.doGet({parameter: {}});
const api = clienteDe(ctx, google.props.get('CHAVE')), D = {dev: 'T1', nome: 'Coletor T1'};
const Q = i => conteudo(QR[i]), C = i => QR[i].name;
const stg = (i, rota, zona, x = {}) => api('stage', Object.assign({raw: rota, gaiola: Q(i), zona}, D, x));
const sai = (i, x = {}) => api('saida', Object.assign({gaiola: Q(i), expedicao: EXP}, D, x));
const che = (i, vaga, x = {}) => api('chegada', Object.assign({gaiola: Q(i), vaga}, D, x));

let r = stg(0, 'VC1', RUA2B);
chk('stage pelo QR: a gaiola fica com a rota digitada', r.status === 'ok' && r.cage.g === C(0) && r.cage.r[0] === 'VC1' && r.regra === 'R2' && r.msg === 'VC1 → Rua 2 · Lado B', r);
r = stg(0, 'VC2', RUA3B);
chk('a mesma gaiola não entra duas vezes', r.status === 'bloqueado' && r.motivo === 'gaiola-ocupada' && r.msg === 'Essa gaiola já está com VC1 na Rua 2 · Lado B.', r);
// a regra de antes continua: 5 gaiolas da mesma rota na rua 2 → 1 na rua e 4 na sombra, mesmo passando do desenho
const sombra = [1, 2, 3, 4].map(i => stg(i, 'VC1', RUA2B));
chk('5 da mesma rota na rua 2: 1 na rua e 4 na sombra, sozinho', sombra.every((x, k) => x.status === 'ok' && x.regra === 'R3' && x.cage.area === 's' && x.cage.pos === k && x.cage.rua === 2),
  sombra.map(x => [x.regra, x.cage && x.cage.area, x.cage && x.cage.pos]));
r = stg(5, 'VC1', RUA2B);
chk('a 6ª também vai para a sombra, mesmo sem vaga no desenho', r.regra === 'R3' && r.cage.area === 's' && r.cage.pos === 4, r);
r = api('stage', Object.assign({raw: 'VC9', gaiola: 'G-2Z76Y', zona: RUA2B}, D));
chk('QR de gaiola inválido bloqueia', r.status === 'bloqueado' && r.motivo === 'nao-gaiola', r);
r = stg(6, 'xyz!', RUA2B);
chk('rota digitada errada bloqueia', r.status === 'bloqueado' && r.motivo === 'rota' && r.msg === 'Digite a rota (ex.: VC4).', r);
r = stg(6, 'SR1-3-1-26', RUA3B);
chk('stage zone que não é do volumoso nunca vira a rota "SR1"', r.status === 'bloqueado' && r.motivo === 'rota' && r.msg === 'Isso é um Stage Zone. Digite a rota da gaiola.', r);
r = api('stage', {raw: '{"id":778775,"name":"SR1-3-1-26"}', zona: RUA3B, origem: 'painel', dev: 'P1', nome: 'Painel'});
chk('nem pela etiqueta (painel)', r.status === 'bloqueado' && r.msg === 'Isso é um QR de stage zone. Primeiro bipe a gaiola.', r);
r = stg(6, '{"id":555,"name":"VS3"}', RUA3B);
chk('rota pela placa bipada no campo da rota', r.status === 'ok' && r.cage.r[0] === 'VS3' && r.cage.g === C(6), r);
r = stg(7, 'VX6 VX7', RUA3B);
chk('gaiola mista pelo QR', r.status === 'ok' && r.cage.r.join() === 'VX6,VX7', r);
r = stg(8, 'VC1', SOM2B);
chk('sombra pelo QR segue a regra da sombra', r.status === 'ok' && r.regra === 'S1' && r.cage.area === 's', r);

// consulta do QR (o coletor mostra antes do segundo bip)
r = api('gaiola', {raw: Q(0)});
chk('consulta: a gaiola, a rota e onde está', r.gaiola === C(0) && r.cage.r[0] === 'VC1' && r.onde === 'Rua 2 · Lado B' && r.rotulo === 'VC1' && r.resumo.total === 7 && r.ocupada === 'Essa gaiola já está com VC1 na Rua 2 · Lado B.', r);
r = api('gaiola', {raw: Q(9)});
chk('consulta: gaiola livre', r.gaiola === C(9) && r.cage === null && r.fora === 'Essa gaiola ainda não foi stageada.', r);
r = api('gaiola', {raw: 'VC1'});
chk('consulta: placa da rota não é gaiola', r.gaiola === null, r);

// saída: QR da gaiola + QR da expedição
r = api('saida', Object.assign({gaiola: Q(0), expedicao: 'VC1'}, D));
chk('saída sem o QR da expedição bloqueia', r.status === 'bloqueado' && r.motivo === 'sem-expedicao', r);
r = sai(0);
chk('saída pelo QR: a caminho da vaga', r.status === 'ok' && r.cage.st === 'cam' && r.msg === 'VC1 a caminho da vaga' && r.detalhe === 'saiu da Rua 2 · Lado B' && r.resumo.caminho === 1 && r.resumo.stage === 6, r);
r = sai(0);
chk('a mesma gaiola não sai duas vezes', r.status === 'bloqueado' && r.motivo === 'ja-saiu' && r.msg === 'Essa gaiola (VC1) já saiu para a vaga.', r);
r = sai(9);
chk('gaiola sem rota não sai', r.status === 'bloqueado' && r.motivo === 'gaiola-livre', r);
r = sai(2);
chk('a da sombra sai pelo QR, sem perguntar de onde', r.status === 'ok' && r.detalhe === 'saiu da Sombra da rua 2 · Lado B', r);

// chegada: QR da gaiola + vaga
r = che(0, 0);
chk('chegada sem vaga bloqueia', r.status === 'bloqueado' && r.motivo === 'sem-vaga' && r.msg === 'Escolha a vaga (1 a 64).', r);
r = che(0, 65);
chk('vaga fora de 1 a 64 bloqueia', r.status === 'bloqueado' && r.motivo === 'sem-vaga', r);
r = che(0, 58, {id: 999999});                                   // o painel aponta a gaiola exata: outra gaiola com o mesmo QR não serve
chk('chegada pelo QR com o id de outra gaiola bloqueia', r.status === 'bloqueado' && r.msg === 'Essa gaiola já chegou.', r);
r = che(0, 58);
chk('chegada pelo QR com a vaga', r.status === 'ok' && r.cage.st === 'ok' && r.cage.vg === 58 && r.msg === 'VC1 chegou na vaga 58 · 1 de 7' && r.detalhe.startsWith('falta 6: '), r);
const evChegada = r.evento;
r = che(0, 58);
chk('a mesma gaiola não chega duas vezes', r.status === 'bloqueado' && r.motivo === 'gaiola-livre' && r.msg === 'Essa gaiola (VC1) já chegou na vaga 58.', r);
r = che(3, 12);
chk('chegada sem bip de saída', r.status === 'ok' && r.semSaida === true && r.detalhe === 'sem bip de saída' && r.cage.vg === 12, r);
r = api('desfazer', Object.assign({evento: evChegada}, D));
chk('desfazer a chegada', r.status === 'ok' && r.msg === 'Desfeito: VC1 chegou na vaga 58 · 1 de 7', r);
let est = api('estado');
let c0 = est.cages.find(c => c.g === C(0));
chk('desfeita, a gaiola volta a caminho e sem vaga', c0.st === 'cam' && c0.vg === 0, c0);
r = che(0, 60);
chk('chega de novo, em outra vaga', r.status === 'ok' && r.cage.vg === 60, r);
r = stg(0, 'VS4', RUA3B);
chk('depois que chegou, a gaiola pode ser usada de novo', r.status === 'ok' && r.cage.g === C(0) && r.cage.r[0] === 'VS4', r);
r = api('stage', Object.assign({raw: 'VS5', gaiola: Q(10), zona: RUA3B, uid: 'u-qr'}, D));
const rep = api('stage', Object.assign({raw: 'VS5', gaiola: Q(10), zona: RUA3B, uid: 'u-qr'}, D));
chk('reenvio do mesmo bip pelo QR não duplica', rep.repetido === true && api('estado').cages.filter(c => c.g === C(10)).length === 1, rep);

// planilha: QR da gaiola e vaga nas colunas novas
const gv = abaDe(google, 'Gaiolas'), ev = abaDe(google, 'Eventos');
const linha0 = gv.getRange(1 + est.cages.find(c => c.g === C(0) && c.r[0] === 'VC1').id, 1, 1, 17).getValues()[0];
chk('planilha: QR da gaiola e vaga na linha da gaiola', linha0[15] === C(0) && linha0[16] === 60 && linha0[7] === 'Chegou na vaga', linha0);
chk('planilha: QR da gaiola nos eventos', ev.getRange(2, 10).getValues()[0][0] === C(0), ev.getRange(1, 1, 3, 10).getValues());

// QR nosso no lugar da etiqueta, e o novo dia libera as gaiolas
r = api('stage', Object.assign({raw: Q(12), zona: RUA3B}, D));
chk('QR da gaiola no lugar da etiqueta (coletor desatualizado) bloqueia', r.status === 'bloqueado' && r.motivo === 'coletor-antigo' && r.msg === 'Recarregue a página do coletor.', r);
r = api('saida', Object.assign({raw: EXP}, D));
chk('QR da expedição no lugar da gaiola bloqueia', r.status === 'bloqueado' && r.motivo === 'expedicao', r);
r = api('stage', {raw: 'VS8', zona: RUA3B, origem: 'painel', dev: 'P1', nome: 'Painel'});
chk('o painel ainda stageia digitando a rota', r.status === 'ok' && r.cage.g === '', r);
r = api('novoDia', {dev: 'P1', origem: 'painel'});
chk('novo dia limpa', r.status === 'ok' && r.estado.cages.length === 0 && !('qr' in r.estado), r.estado && r.estado.cages.length);
chk('novo dia libera as gaiolas', stg(0, 'VC1', RUA2B).status === 'ok', null);

console.log(falhas ? `gaiolas: FALHAS: ${falhas}` : 'gaiolas: tudo certo', '· verificações ok:', ok);
process.exit(falhas ? 1 : 0);
