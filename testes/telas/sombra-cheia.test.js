// A sombra com mais gaiolas do que a planta tem de lugares, e a saída dada no próprio painel, no Galpão 4D. As figuras são poucas e as gaiolas, muitas: a
// da rota aberta e a que acabou de chegar têm de aparecer e acender; nenhuma fica em cima da outra; quem saiu dá o lugar a quem ficou. A saída dada no
// painel anda na hora, com quem bipa e quem empurra, e a câmera fica com ela até a gaiola ir embora da rua.
//   node telas/sombra-cheia.test.js
'use strict';
const {abrirGalpao} = require('./galpao');
const DIA = require('./dia-exemplo');
let ok = 0, falhas = 0;
const chk = (nome, cond, got) => { if (cond) ok++; else { falhas++; console.log('FALHA', nome, (JSON.stringify(got) || '').slice(0, 700)); } };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

(async () => {
  const G = await abrirGalpao();
  /** Uma página com a rua 3 do Lado A aberta: VX1 a VX4 na fileira e a sombra (dois lugares na planta) com VX1 a VX7. */
  const nova = async () => {
    const pg = await G.pagina({passo: true, tam: {width: 900, height: 600}, busca: {painel: 1, rapido: 1}}); chk('tudo montou', (await G.naoMontou(pg)).length === 0, await G.naoMontou(pg));
    const d = DIA.comeco(); for (let k = 0; k < 4; k++) DIA.stagear(d, 'A', 3, 'r', k, 'VX' + (k + 1)); for (let k = 0; k < 7; k++) DIA.stagear(d, 'A', 3, 's', k, 'VX' + (k + 1)); for (const e of d.ev) e.t = d.agora - 60000;
    await pg.evaluate(() => {
      V3.cena.visible = false;                                         // ninguém olha a imagem aqui: sem pintar o galpão, o teste corre dez vezes mais
      Math.random = () => 0.99; window.fim = []; V3.ponte.acabouSaida = l => { fim.push(l); }; const saiuCamera = V3.ponte.saiu; window.pegou = 0; V3.ponte.saiu = (...a) => { pegou++; saiuCamera(...a); };
      window.sombra = () => V3.gaiolas.lista.filter(g => g && g.rua && g.rua.lado === 'A' && g.rua.n === 3 && g.area === 's' && !g.solta && g.s > 0).sort((a, b) => a.k - b.k).map(g => g.rota || '');
      window.luz = () => { const l = new Map(V3.rotulos.luzes()); return V3.gaiolas.lista.filter(g => g && l.has(g.id)).map(g => [g.rota, g.area, l.get(g.id)]); };
      /** Duas gaiolas com rota no mesmo ponto do chão, parada ou andando. */
      window.juntas = () => { const l = V3.gaiolas.lista.filter(g => g && g.rota && g.s > 0), r = []; for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) if (Math.hypot(l[i].x - l[k].x, l[i].z - l[k].z) < 0.5) r.push([l[i].rota, l[k].rota]); return r; };
      window.anda = async (s, p = 0.05) => { const n = Math.max(1, Math.round(s / 0.5)); for (let i = 0; i < n; i++) { await V3.adiantar(s / n, p); const j = juntas(); if (j.length) (window.bateram = window.bateram || []).push(j); } };
      window.mais = () => V3.rotulos.caixas().filter(c => c.tipo === 'mais').map(c => c.txt);
    });
    const manda = async (s = 0.3) => { d.agora += 2000; await pg.evaluate(async ([d, s]) => { V3.ponte.estado(d); await anda(s); }, [d, s]); }, de = (rota, area) => d.cages.find(c => c.st === 'arm' && c.r[0] === rota && c.area === area);
    const abre = (rota, o) => pg.evaluate(async ([m, v]) => { V3.ponte.mostrar(m); V3.ponte.ver(v, {ja: true}); await anda(0.8); }, rota ? (l => [Object.assign({lado: 'A', rua: 3, rota, ids: l, escolhida: 0, sobras: [{lado: 'A', rua: 3, n: 5}]}, o), {tipo: 'gaiolas', ids: l}])(d.cages.filter(c => c.st === 'arm' && c.r[0] === rota).map(c => c.id)) : [Object.assign({lado: 'A', rua: 3, sobras: [{lado: 'A', rua: 3, n: 5}]}, o), {tipo: 'rua', lado: 'A', rua: 3}]);
    const le = f => pg.evaluate(f => window[f](), f); await manda(7); return {pg, d, manda, de, abre, le, retrato: () => pg.evaluate(() => V3.ponte.retrato().filter(c => c.area === 's')), anda: s => pg.evaluate(s => anda(s), s)};
  };

  // ---------- a gaiola da rota aberta aparece, acende e tem número ----------
  {
    const p = await nova(); await p.abre(''); chk('rua aberta: as duas primeiras da sombra', igual(await p.le('sombra'), ['VX1', 'VX2']), await p.le('sombra')); chk('e a plaquinha diz quantas mais há', igual(await p.le('mais'), ['+5']), await p.le('mais'));
    await p.abre('VX6'); chk('rota que só tem gaiola além do desenho: ela aparece', (await p.le('sombra')).includes('VX6'), await p.le('sombra')); chk('acesa, com o contorno forte', igual((await p.le('luz')), [['VX6', 's', 'forte']]), await p.le('luz'));
    const r = (await p.retrato()).find(c => c.r[0] === 'VX6'); chk('o retrato diz onde ela está, e que passou do desenho', r.desenhada && r.alem && r.pos === 5 && r.x > 0, r); chk('a conta continua a mesma', (await p.retrato()).length === 7, null);
    await p.abre('VX4', {ids: undefined}); await p.abre('VX4'); chk('rota com uma na rua e outra além do desenho: as duas acendem', igual((await p.le('luz')).map(l => l.slice(0, 2)).sort(), [['VX4', 'r'], ['VX4', 's']]), await p.le('luz')); chk('com o número de cada uma', igual((await p.pg.evaluate(() => V3.rotulos.caixas().filter(c => c.tipo === 'gaiola').map(c => c.txt))).sort(), ['1 de 2', '2 de 2']), null);
    await p.abre('VX2'); chk('rota da dona do lugar: ninguém a esconde', (await p.le('sombra'))[1] === 'VX2', await p.le('sombra')); await p.abre(''); chk('rota fechada: a sombra volta ao que era', igual(await p.le('sombra'), ['VX1', 'VX2']), await p.le('sombra')); await p.pg.close();
  }
  // ---------- a que chega numa sombra cheia ----------
  {
    const p = await nova(); await p.abre(''); DIA.stagear(p.d, 'A', 3, 's', 7, 'VX9'); const nova1 = p.d.cages[p.d.cages.length - 1], certo = nova1.id; nova1.id = -555; p.d.ev.pop(); await p.manda(0.05); await p.pg.evaluate(() => { V3.ponte.entrou({side: 'A', rua: 3, area: 's', pos: 7}, null); return anda(0.6); });
    chk('stage feito no painel, numa sombra cheia: ela aparece e acende', (await p.le('sombra')).includes('VX9') && (await p.le('luz')).some(l => l[0] === 'VX9' && l[2] === 'amarela'), [await p.le('sombra'), await p.le('luz')]);
    nova1.id = certo; await p.manda(1.5); chk('a planilha respondeu, e o número dela mudou: a luz continua nela', igual((await p.le('luz')).map(l => l[0]), ['VX9']), await p.le('luz'));
    await p.abre('VX2'); chk('abriram a rota da dona do lugar nesse meio tempo: ela aparece', (await p.le('sombra')).includes('VX2') && (await p.le('luz')).some(l => l[0] === 'VX2' && l[1] === 's'), [await p.le('sombra'), await p.le('luz')]);
    await p.abre(''); await p.anda(8); chk('depois de uns segundos, a sombra volta ao que era', igual(await p.le('sombra'), ['VX1', 'VX2']) && !(await p.le('luz')).length, [await p.le('sombra'), await p.le('luz')]); await p.pg.close();
  }
  // ---------- quem sai da sombra cheia ----------
  {
    const p = await nova(); await p.abre(''); DIA.sair(p.d, p.de('VX5', 's')); await p.manda(4); chk('o coletor bipou a saída de uma que nenhuma figura mostrava: ela sai andando', await p.pg.evaluate(() => V3.diretor.andando()) === 1 && !(await p.pg.evaluate(() => window.bateram)), await p.pg.evaluate(() => window.bateram));
    await p.anda(14); chk('e a dona do lugar volta', igual(await p.le('sombra'), ['VX1', 'VX2']), await p.le('sombra'));
    DIA.sair(p.d, p.de('VX1', 's')); await p.manda(20); chk('saiu uma das desenhadas: a próxima da fila toma o lugar dela', igual((await p.le('sombra')).sort(), ['VX2', 'VX3']), await p.le('sombra')); chk('e a plaquinha conta uma a menos', igual(await p.le('mais'), ['+4']), await p.le('mais'));
    for (const r of ['VX2', 'VX3', 'VX4', 'VX6', 'VX7']) { DIA.sair(p.d, p.de(r, 's')); await p.manda(6); } await p.anda(30); chk('saíram todas: a sombra fica vazia', igual(await p.le('sombra'), []), await p.le('sombra')); chk('em nenhum momento duas gaiolas no mesmo lugar', !(await p.pg.evaluate(() => window.bateram)), await p.pg.evaluate(() => window.bateram)); chk('nenhum erro anotado', !(await p.pg.evaluate(() => V3.erros)).length, await p.pg.evaluate(() => V3.erros)); await p.pg.close();
  }
  // ---------- a saída dada no painel ----------
  {
    const p = await nova(), sai = async (rota, area, depois) => { const c = p.de(rota, area), foi = await p.pg.evaluate(id => V3.ponte.darSaida([id]), c.id); if (depois) await depois(c); return foi; }, dir = () => p.pg.evaluate(() => ({andando: V3.diretor.andando(), naRua: V3.diretor.naRua().length, gente: V3.pessoas.filter(q => !q.some && Math.hypot(q.x - V3.frenteDaRua(V3.RUAS.find(r => r.lado === 'A' && r.n === 3)).x, q.z - V3.frenteDaRua(V3.RUAS.find(r => r.lado === 'A' && r.n === 3)).z) < 0.8).length, vista: V3.vistas.atual().tipo}));
    await p.abre('VX4'); const na = p.de('VX4', 'r'); chk('a saída dada no painel se anima', await sai('VX4', 'r') === true, null);
    // o painel redesenha a ficha antes de a planilha saber: a rota já só tem a da sombra
    na.st = 'cam'; await p.pg.evaluate(async m => { V3.ponte.mostrar(m); await anda(0.8); }, {lado: 'A', rua: 3, rota: 'VX4', ids: [p.de('VX4', 's').id], expede: true, sobras: [{lado: 'A', rua: 3, n: 5}]}); let v = await dir();
    chk('em menos de um segundo, quem bipa está ao lado da placa da rua', v.gente === 1 && v.naRua === 1, v); chk('e a câmera mostra o lugar da saída', v.vista === 'pontos', v); chk('a que ficou na sombra pisca, com o contorno grosso', igual(await p.le('luz'), [['VX4', 's', 'forte, piscando']]), await p.le('luz'));
    DIA.sair(p.d, na); na.st = 'cam'; p.d.ev[p.d.ev.length - 1].origem = 'painel'; await p.manda(2.6); chk('a planilha respondeu: nada se repete', (await dir()).andando === 1 && igual(await p.pg.evaluate(() => fim), []), await dir());
    await p.anda(9); chk('a gaiola foi embora da rua: o painel leva a câmera, uma vez só', igual(await p.pg.evaluate(() => fim), [true]), await p.pg.evaluate(() => fim)); await p.anda(45); chk('e ela some do galpão', (await dir()).andando === 0, await dir());
    // com a câmera na mão de quem está olhando, ela não é puxada de volta
    await p.pg.evaluate(() => { fim.length = 0; pegou = 0; }); const s = p.de('VX4', 's'); await sai('VX4', 's', c => { c.st = 'cam'; }); await p.pg.evaluate(async () => { await anda(1.5); V3.vistas.aproximar(1); await anda(12); }); chk('aproximou no meio: o galpão avisa que mexeram, e a câmera fica com quem pegou', igual(await p.pg.evaluate(() => [fim, pegou]), [[false], 1]), await p.pg.evaluate(() => [fim, pegou]));
    // desfizeram
    await p.pg.evaluate(() => { fim.length = 0; }); s.st = 'arm'; await p.manda(25); await p.abre('VX3'); const u = p.de('VX3', 'r'); await sai('VX3', 'r', c => { c.st = 'cam'; }); await p.manda(2); u.st = 'arm'; await p.manda(1.5); v = await dir(); chk('desfizeram: a gaiola volta para o lugar, e a câmera é liberada', v.andando === 0 && (await p.pg.evaluate(() => V3.gaiolas.lista.filter(g => g && g.rota === 'VX3' && g.area === 'r' && !g.solta).length)) === 1 && igual(await p.pg.evaluate(() => fim), [true]), [v, await p.pg.evaluate(() => fim)]);
    chk('saída em outra rua: não se anima', await p.pg.evaluate(async id => { V3.ponte.mostrar({lado: 'B', rua: 5}); await anda(0.3); return V3.ponte.darSaida([id]); }, u.id) === false, null); chk('nenhum erro anotado', !(await p.pg.evaluate(() => V3.erros)).length, await p.pg.evaluate(() => V3.erros)); await p.pg.close();
  }
  // ---------- a única além do desenho sai, com a rota aberta, e o painel redesenha antes de a planilha responder ----------
  {
    const G2 = await G.pagina({passo: true, tam: {width: 600, height: 400}, busca: {painel: 1, rapido: 1}}), d = DIA.comeco(); for (let k = 0; k < 3; k++) DIA.stagear(d, 'A', 3, 's', k, ['VX1', 'VX4', 'VX1'][k]); for (const e of d.ev) e.t = d.agora - 60000;
    const ids = d.cages.map(c => c.id), r = await G2.evaluate(async ([d, ids]) => {
      V3.cena.visible = false; Math.random = () => 0.99; V3.ponte.acabouSaida = () => {}; V3.ponte.estado(d); await V3.adiantar(7, 0.1); V3.ponte.mostrar({lado: 'A', rua: 3, rota: 'VX1', ids: [ids[0], ids[2]]}); V3.ponte.ver({tipo: 'gaiolas', ids: [ids[0]]}, {ja: true}); await V3.adiantar(0.5, 0.1); const antes = V3.ponte.retrato().filter(c => c.desenhada).map(c => c.id);
      const foi = V3.ponte.darSaida([ids[2]]); V3.ponte.mostrar({lado: 'A', rua: 3, rota: 'VX1', ids: [ids[0]]}); await V3.adiantar(1, 0.1); const andando = V3.diretor.andando(); d.agora += 2000; d.cages[2].st = 'cam'; V3.ponte.estado(d); await V3.adiantar(20, 0.1); return {antes, foi, andando, depois: V3.ponte.retrato().filter(c => c.desenhada).map(c => c.id), erros: V3.erros};
    }, [d, ids]);
    chk('a única além do desenho, com a rota aberta: aparece', igual(r.antes.slice().sort(), [ids[0], ids[2]].sort()), r); chk('sai andando', r.foi && r.andando === 1, r); chk('e a dona do lugar volta, sem esperar outro bip', igual(r.depois.slice().sort(), [ids[0], ids[1]].sort()), r); chk('sem erro', !r.erros.length, r.erros); await G2.close();
  }
  // ---------- uma rota com cinco gaiolas na sombra, que só tem dois lugares ----------
  {
    const pg = await G.pagina({passo: true, tam: {width: 900, height: 600}, busca: {painel: 1, rapido: 1}}), d = DIA.comeco(); for (let k = 0; k < 6; k++) DIA.stagear(d, 'A', 3, k ? 's' : 'r', k ? k - 1 : 0, 'VX1'); for (const e of d.ev) e.t = d.agora - 60000; const ids = d.cages.map(c => c.id);
    const r = await pg.evaluate(async ([d, ids]) => {
      V3.cena.visible = false; Math.random = () => 0.99; const r = {fim: [], juntas: 0}; V3.ponte.acabouSaida = l => { r.fim.push([l, V3.saida.indo().length, V3.gaiolas.lista.filter(g => g && g.solta && (g.rua || Math.abs(g.z - g.z0) < 6)).length]); };
      const junta = () => { const l = V3.gaiolas.lista.filter(g => g && g.rota && g.s > 0); for (let i = 0; i < l.length; i++) for (let k = i + 1; k < l.length; k++) if (Math.hypot(l[i].x - l[k].x, l[i].z - l[k].z) < 0.5) return 1; return 0; }, anda = async s => { for (let i = 0; i < s * 4; i++) { await V3.adiantar(0.25, 0.05); r.juntas += junta(); } };
      const mostra = (l, qual) => V3.ponte.mostrar({lado: 'A', rua: 3, rota: 'VX1', ids: l, escolhida: qual || l[0], expede: l.length < ids.length, sobras: [{lado: 'A', rua: 3, n: 3}]}), sombra = () => V3.ponte.retrato().filter(c => c.area === 's' && c.desenhada).map(c => c.id), luz = id => (V3.rotulos.luzes().find(l => l[0] === id) || [])[1];
      V3.ponte.estado(d); await anda(7); mostra(ids); V3.ponte.ver({tipo: 'gaiolas', ids}, {ja: true}); await anda(1); r.antes = sombra(); mostra(ids, ids[4]); await anda(1); r.escolhida = [sombra().includes(ids[4]), luz(ids[4]), sombra().length];
      V3.ponte.darSaida([ids[4]]); d.cages[4].st = 'cam'; let l = ids.filter(i => i !== ids[4]); mostra(l); await anda(1); r.andando = V3.diretor.andando(); d.agora += 2000; V3.ponte.estado(d); await anda(30); r.depois = sombra().length;      // só a quarta da sombra
      for (const c of d.cages) c.st = 'cam'; V3.ponte.darSaida(l); V3.ponte.mostrar({lado: 'A', rua: 3, expede: true}); await anda(1.5); r.varias = V3.diretor.andando(); d.agora += 2000; V3.ponte.estado(d); await anda(90); r.resta = V3.ponte.retrato().length; r.parou = V3.diretor.andando(); r.erros = V3.erros; return r;      // "Saíram as 5 gaiolas"
    }, [d, ids]);
    chk('a gaiola escolhida na ficha aparece, mesmo sendo a quarta de uma sombra de dois lugares, e acende forte', r.escolhida[0] && /^forte/.test(r.escolhida[1] || '') && r.escolhida[2] === 2, r); chk('dada a saída dela, ela sai andando', r.andando === 1 && r.depois === 2, r);
    chk('"Saíram as 5 gaiolas": saem as que têm figura, e nenhuma fica no galpão', r.varias >= 2 && r.resta === 0 && r.parou === 0, r); chk('em nenhum momento duas gaiolas no mesmo lugar', r.juntas === 0, r); chk('a câmera só é liberada com todas elas fora da rua, uma vez por leva', r.fim.length === 2 && r.fim.every(f => f[0] === true && f[2] === 0), r); chk('sem erro', !r.erros.length, r.erros); await pg.close();
  }
  // ---------- o dia pode chegar em qualquer ponto da montagem ----------
  {
    const d = DIA.comeco(); for (let k = 0; k < 5; k++) DIA.stagear(d, 'B', 2, 's', k, 'VS' + (k + 1));
    const pg = await G.pagina({passo: true, tam: {width: 320, height: 200}, busca: {painel: 1, rapido: 1}, antes: `window.dia = ${JSON.stringify(d)}; window.falhou = []; let v; Object.defineProperty(window, 'V3', {configurable: true, get: () => v, set(x) { v = x; for (const ordem of [58.5, 60.5, 70.5, 80.5, 90.5, 95]) x.modulo('cedo ' + ordem, V3 => { try { V3.ponte.estado(dia); } catch (e) { falhou.push(ordem + ': ' + e.message); } }, ordem); }});`});
    const r = await pg.evaluate(() => [window.falhou, V3.ponte.retrato ? V3.ponte.retrato().length : -1, V3.erros]); chk('o dia que chega com o galpão ainda montando entra sem erro', igual(r, [[], 5, []]), r); await pg.close();
    // e um bip de stage do coletor que chega bem nessa hora
    const antes = JSON.parse(JSON.stringify(d)); DIA.stagear(d, 'B', 2, 's', 5, 'VS6'); const p2 = await G.pagina({passo: true, tam: {width: 320, height: 200}, busca: {painel: 1, rapido: 1}, antes: `window.dias = [${JSON.stringify(antes)}, ${JSON.stringify(d)}]; window.falhou = []; let v; Object.defineProperty(window, 'V3', {configurable: true, get: () => v, set(x) { v = x; [58.5, 60.5].forEach((ordem, i) => x.modulo('cedo ' + ordem, V3 => { try { V3.ponte.estado(dias[i]); } catch (e) { falhou.push(ordem + ': ' + e.message); } }, ordem)); }});`});
    const q = await p2.evaluate(async () => { await V3.adiantar(1, 0.1); return [window.falhou, V3.ponte.retrato().length, V3.erros]; }); chk('um bip de stage com o galpão ainda montando também entra sem erro', igual(q, [[], 6, []]), q); await p2.close();
  }

  await G.fechar(); console.log(`${ok} ok, ${falhas} falhas`); process.exit(falhas ? 1 : 0);
})().catch(e => { console.log('ERRO', e.stack); process.exit(1); });
