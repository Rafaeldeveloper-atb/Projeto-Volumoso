// O site tem duas cópias pequenas do que o script decide: a lista dos 41 stage zones (js/dados.js) e a leitura
// da etiqueta (js/etiqueta.js). Este teste garante que leem exatamente igual ao script (servidor/Codigo.gs).
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..');

let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, JSON.stringify(got).slice(0, 300)); } };

const servidor = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(RAIZ, 'servidor', 'Codigo.gs'), 'utf8'), servidor);
const site = vm.createContext({});
site.window = site;
for (const f of ['js/dados.js', 'js/etiqueta.js']) vm.runInContext(fs.readFileSync(path.join(RAIZ, f), 'utf8'), site, {filename: f});
const js = v => JSON.stringify(v);

// ---------- os 41 stage zones ----------
chk('41 stage zones nas duas listas', servidor.ZONAS.length === 41 && site.ZONAS.length === 41, [servidor.ZONAS.length, site.ZONAS.length]);
chk('listas idênticas (id, nome, tipo, lado, rua, rótulo)', js(servidor.ZONAS) === js(site.ZONAS), null);
chk('nenhum id ou nome repetido', new Set(site.ZONAS.map(z => z.id)).size === 41 && new Set(site.ZONAS.map(z => z.name)).size === 41, null);

const qrs = [];
for (const z of servidor.ZONAS) {
  qrs.push(`{"id":${z.id},"name":"${z.name}"}`, `Ç"id":${z.id},"name":"${z.name}"Ç`, z.name, String(z.id), ` ${z.name.toLowerCase()} `, `{"id":"${z.id}"}`);
}
qrs.push('', 'abc', '{"id":1,"name":"SR1-3-1-99"}', '779999', 'SR1-3-1-48', '{"name":"VC5"}', 'VC5', '7787440');
let iguais = 0;
for (const q of qrs) {
  const a = servidor.zonaDe(q), b = site.zonaDe(q);
  if ((a && a.id) === (b && b.id)) iguais++; else console.log('   zona diferente:', q, a && a.name, b && b.name);
}
chk(`zonaDe igual nos ${qrs.length} QR de teste`, iguais === qrs.length, iguais);
chk('QR exato de cada placa é reconhecido', servidor.ZONAS.every(z => site.zonaDe(`{"id":${z.id},"name":"${z.name}"}`) === site.ZONAS.find(x => x.id === z.id)), null);
chk('qrDaRua devolve o QR exato', site.qrDaRua('B', 3) === '{"id":778754,"name":"SR1-3-1-5"}' && site.qrDaRua('A', 7) === '{"id":778776,"name":"SR1-3-1-27"}' && site.qrDaRua('A', 8) === null, null);

// ---------- etiqueta da gaiola ----------
const etiquetas = [
  'VC5', 'vc5', ' VC5 ', 'VS13', 'XPT30', 'A1', 'ABCD1234', 'ABCDE1', 'VC12345', '12345', '',
  'VX6 VX7', 'VX6,VX7,VX8', 'VX6;VX7;VX8;VX9', 'VX6 VX7 VX8 VX9 VX10', 'VC5 VC5', 'VC5·VC6', 'VC5|VC6', 'vx6 vx7',
  '{"rota":"VC10","x":1}', '{"x":1,"rota":"VC10"}', '{"id":123,"name":"VS13"}', '{"name":"VS13","id":"VC2"}', '{"route":{"code":"VC5"}}',
  '[{"x":"VC5"}]', '{"a":{"b":{"c":"vd9"}}}', '{"rota":" vc7 "}', '{"Rota":"VC8"}', '{"codigo":"123","label":"VE4"}', '{"x":"abc"}', '[]', '{}', 'null', '5',
  'ROTA VC11 12/12', 'Rota: VC11 - Gaiola 3/7', '=HYPERLINK("x")', '+VC5', '-VC5', "'VC5", 'GAIOLA-VC5-03', 'VC5-03', 'VC5/03',
  'https://rafaeldeveloper-atb.github.io/Projeto-Volumoso/coletor/?k=abcdef0123456789abcd', '{"id":778754,"name":"SR1-3-1-5"}',
  'Ç"rota":"VC5"Ç', 'ROTAVC5', 'texto sem rota nenhuma', 'çãõ VC5 ü', 'x'.repeat(100), '  VC5  VC6  ',
];
let mesmas = 0;
for (const e of etiquetas) {
  const a = js(servidor.lerEtiqueta(e)), b = js(site.lerEtiqueta(e));
  if (a === b) mesmas++; else console.log('   etiqueta diferente:', e, a, b);
}
chk(`lerEtiqueta igual nas ${etiquetas.length} etiquetas de teste`, mesmas === etiquetas.length, mesmas);
chk('etiqueta comum', js(site.lerEtiqueta('VC5')) === '["VC5"]', null);
chk('gaiola mista', js(site.lerEtiqueta('VX6 VX7 VX8')) === '["VX6","VX7","VX8"]', null);
chk('rota dentro do JSON', js(site.lerEtiqueta('{"rota":"VC10","x":1}')) === '["VC10"]', null);
chk('etiqueta sem rota fica crua', js(site.lerEtiqueta('texto sem rota nenhuma')) === '["texto sem rota nenhuma"]', null);

const grupos = [['VX6', 'VX7', 'VX8'], ['VC5'], ['VC5', 'XPT3'], [], null, ['texto']];
chk('rotulo igual', grupos.every(g => servidor.rotulo(g) === site.rotulo(g)), grupos.map(g => [servidor.rotulo(g), site.rotulo(g)]));
chk('letraDe igual', ['VC5', 'XPT30', 'A1', '12', '', null, 'VC'].every(x => servidor.letraDe(x) === site.letraDe(x)), null);

console.log(falhas ? `etiqueta: FALHAS: ${falhas}` : 'etiqueta: tudo certo', '· verificações ok:', ok);
process.exit(falhas ? 1 : 0);
