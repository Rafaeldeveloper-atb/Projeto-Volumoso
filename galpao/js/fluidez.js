// Galpão 4D do volumoso · FLUIDEZ: quanto capricho cabe neste computador, sem ninguém escolher nada.
//   Primeira vez    a placa de vídeo faz uma prova curta e já começa no nível certo. O aparelho fica lembrado: da outra vez abre direto nele.
//   Mexendo         a câmera andando, uma cena ou um bip: 60 quadros por segundo. Se a placa não acompanha, a imagem fica um pouco menos nítida.
//   Parado          a câmera parou: a nitidez volta inteira, com 30 quadros por segundo. Ninguém tocando há 5 minutos: 20. Num aparelho simples ela continua
//                   inteira mesmo com menos quadros: de longe, é a nitidez que deixa ler o mapa. Só cede um pouco se a imagem fica mesmo para trás.
//   Coberto         uma janela do painel por cima do mapa: 5 por segundo, só para não parar.
//   Sem fôlego      nem na imagem mais simples o galpão anda, por meio minuto: no painel, a planta de reserva entra.
//   Prever          tudo sobe para a placa de vídeo atrás da tela de carregamento, até o que ninguém vê ainda: nada mais sobe com a câmera andando.
//   Prevenir        na primeira volta do passeio, cada pedaço diz quanto pesa; nas outras, a nitidez já chega ajustada ao pedaço pesado.
//   Sombra          a do que está parado fica guardada pronta; só a de quem anda se refaz, por cima. Um resumo do mapa de sombras diz, com uma leitura,
//                   onde é tudo claro ou tudo escuro: só a beirada das sombras dá trabalho.
//   Placa de vídeo  se ela soltar a página (outro aplicativo na frente, computador que dormiu), tudo se refaz no lugar, do ponto onde estava.
//   Medidor         Shift + M, ou medidor no fim do endereço: como o galpão está correndo aqui, numa caixa para fotografar.
// Trocar de nível não refaz nenhum programa da placa de vídeo nem nenhum quadro: não dá tranco.
'use strict';
{
const V3 = window.V3, CHAVE = 'galpao4d.aparelho', PROVA = 2;                      // PROVA: muda quando a prova ou os níveis mudam, e aí cada aparelho é medido de novo
const NIVEIS = [                                                       // busca: o lado do quadrado do resumo em que se procura quem faz a sombra; filtro: as leituras da beirada macia; fino: o sombreado dos cantos; longe: até onde vai a peça detalhada; cada: de quantos em quantos ms a sombra de quem anda se refaz
  {nome: 'mínimo', busca: 2, filtro: 5, fino: false, longe: 0.6, cada: 90},
  {nome: 'leve', busca: 3, filtro: 8, fino: false, longe: 0.8, cada: 60},
  {nome: 'bom', busca: 4, filtro: 14, fino: true, longe: 1, cada: 30},
  {nome: 'cheio', busca: 5, filtro: 20, fino: true, longe: 1, cada: 0}];
const PISO = [0.5, 0.6, 0.66, 0.75], FORTE = [1.6, 4.5, 12], ARRASTO = 200;      // PISO: a menor nitidez de cada nível, com a câmera andando; ARRASTO: mais ms que isto em cada quadro (menos de 5 por segundo) ninguém consegue usar; FORTE: quantos bilhões de leituras por segundo pedem os níveis 1, 2 e 3, numa tela de 1920 x 1080
const q = new URLSearchParams(location.search), ler = f => { try { return f(); } catch (e) { return null; } };
// nos ensaios e nas fotos, sempre o mesmo nível. Para ver um deles: nivel=0 a 3 e nitidez=0.5 a 1 no endereço
const fixo = q.has('nivel') ? Math.max(0, Math.min(3, Number(q.get('nivel')) || 0)) : V3.cfg.passo || V3.cfg.rapido ? 3 : -1, fixa = Math.max(0.4, Math.min(1, Number(q.get('nitidez')) || 1));
const nada = () => {}, F = V3.fluidez = {NIVEIS, nivel: 3, nitidez: 1, placa: '', forca: 0, gpu: 0, cpu: 0, ritmo: 'mexendo', coberto: false, refez: {fixa: 0, viva: 0}};

// ===================== que aparelho é este =====================
const guardado = fixo < 0 ? ler(() => JSON.parse(localStorage.getItem(CHAVE))) : null, toque = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 560;
let lembrado = guardado && guardado.prova === PROVA && guardado.nivel >= 0 && guardado.nivel <= 3 ? guardado : null;
const nomeDaPlaca = gl => { const e = gl.getExtension('WEBGL_debug_renderer_info'); return String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || ''); };
const comum = placa => /intel|swiftshader|llvmpipe|basic render|mesa|radeon\(tm\) (r\d|vega \d |graphics)/i.test(placa) && !/arc/i.test(placa);      // sem placa de vídeo dedicada
// fraco: peças mais simples e texturas menores, decidido antes de montar. Celular, e computador sem placa de vídeo dedicada; já medido, vale a medida
F.gl2 = true; V3.fraco = toque;
if (!V3.cfg.passo) {
  if (lembrado) V3.fraco = toque || lembrado.nivel < (comum(lembrado.placa) ? 3 : 2);
  else try { const g = document.createElement('canvas').getContext('webgl2'), placa = g ? nomeDaPlaca(g) : ''; F.gl2 = !!g; V3.fraco = toque || !g || comum(placa); if (g && g.getExtension('WEBGL_lose_context')) g.getExtension('WEBGL_lose_context').loseContext(); } catch (e) { V3.fraco = true; }
}

/** A prova: quantos bilhões de leituras por segundo a placa faz num desenho parecido com o da sombra. Leva uns dois décimos de segundo, só na primeira vez. */
function provar(ren) {
  const L = 384, N = 40, dados = new Uint8Array(256 * 256 * 4); for (let i = 0, s = 7; i < dados.length; i++) { s = s * 16807 % 2147483647; dados[i] = s & 255; }
  const tx = new THREE.DataTexture(dados, 256, 256); tx.needsUpdate = true; const alvo = new THREE.WebGLRenderTarget(L, L, {depthBuffer: false}), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const mat = new THREE.ShaderMaterial({uniforms: {t: {value: tx}}, depthTest: false, depthWrite: false, vertexShader: 'void main() { gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: `uniform sampler2D t;
    void main() { vec2 u = gl_FragCoord.xy / ${L}.0; float s = 0.0, giro = 6.28 * fract( 52.98 * fract( dot( gl_FragCoord.xy, vec2( 0.0671, 0.00584 ) ) ) ); for ( int i = 0; i < ${N}; i ++ ) { float q = sqrt( ( float( i ) + 0.5 ) / ${N}.0 ), g = float( i ) * 2.4 + giro; s += step( dot( texture2D( t, u + vec2( cos( g ), sin( g ) ) * q * 0.04 ), vec4( 0.25 ) ), 0.5 ); } gl_FragColor = vec4( s / ${N}.0 ); }`});
  const cena = new THREE.Scene(), olho = new THREE.Camera(), px = new Uint8Array(4), m = new THREE.Mesh(g, mat); m.frustumCulled = false; cena.add(m);
  const roda = n => { const t = performance.now(); ren.setRenderTarget(alvo); for (let i = 0; i < n; i++) ren.render(cena, olho); ren.readRenderTargetPixels(alvo, 0, 0, 1, 1, px); return performance.now() - t; };
  try { roda(1); let n = 1, ms = roda(1); const ate = performance.now() + 90; while (ms < 16 && n < 512 && performance.now() < ate) { n = Math.min(512, Math.max(n * 2, Math.round(n * 18 / Math.max(ms, 0.3)))); ms = roda(n); } return n * L * L * N / Math.max(ms, 0.05) / 1e6; }
  catch (e) { return 0; } finally { ren.setRenderTarget(null); for (const o of [tx, alvo, g, mat]) o.dispose(); }
}
const pedido = () => innerWidth * innerHeight * Math.pow(Math.min(devicePixelRatio || 1, V3.fraco ? 1.75 : 2), 2) / 2073600;      // o tamanho desta tela, em telas de 1920 x 1080

// ===================== a sombra guardada =====================
// Duas camadas: 1 = o que está parado, desenhado uma vez e guardado; 2 = quem anda. A cada passo de quem anda, os pedaços do mapa de sombras
// por onde ele passou voltam a ser os guardados, e ele é desenhado por cima. Quem anda diz onde está: V3.vivo(marca => marca(x, y, z, raio)).
const GRADE = 32, vivos = [], usados = new Uint8Array(GRADE * GRADE), luz = new THREE.Vector3(); let fixaSuja = true, vivaSuja = true, fezFixa = -1e9, fezViva = -1e9, limpou = 0, fatia = 0, refazer = true, guarda = null;
V3.sombra = () => { fixaSuja = vivaSuja = true; };                               // algo parado, que faz sombra, mudou de lugar
V3.sombraViva = () => { vivaSuja = true; };                                      // só quem está em V3.vivo ou V3.viva andou
V3.vivo = f => { vivos.push(f); };
/** Um objeto que anda e faz sombra: a dele se refaz sozinha, sem mexer na das outras. raio: a maior distância do meio dele até a ponta. */
V3.viva = (o, raio) => { o.traverse(m => m.layers.set(1)); vivos.push(marca => { let v = o; while (v && v !== V3.cena && v.visible) v = v.parent; if (v === V3.cena) { luz.setFromMatrixPosition(o.matrixWorld); marca(luz.x, luz.y, luz.z, raio); } }); return o; };

let silhuetasDe = [], subindo = false;                                             // subindo: F.subir está mandando tudo para a placa, sem mostrar nada
// O que a sombra macia lê (o programa dela está em js/nucleo.js, sombraMacia). São os mesmos para todos os materiais: o three.js copia os de cada um, e estes não se copiam.
const PONTOS = 4, unico = t => { t.clone = () => t; return t; }, comparada = unico(new THREE.DepthTexture(1, 1, THREE.UnsignedIntType, undefined, undefined, undefined, THREE.LinearFilter, THREE.LinearFilter));      // PONTOS: cada ponto do resumo vale 4 x 4 do mapa de sombras
const daSombra = F.daSombra = {sombraFunda: {value: comparada}, sombraPerto: {value: null}, sombraVolta: {value: null}, sombraAltura: {value: unico(new THREE.Vector4(0, 0, 1, 0))}}; let mapa = null, resumo = null;
/** A própria placa compara a altura de quatro pontos vizinhos e mistura as respostas: a beirada sai lisa, sem pontinhos. */
function comparar(ren) { const t = ren.properties.get(comparada).__webglTexture, g = ren.getContext(); if (!t) return; ren.state.activeTexture(g.TEXTURE0); ren.state.bindTexture(g.TEXTURE_2D, t); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_MODE, g.COMPARE_REF_TO_TEXTURE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_COMPARE_FUNC, g.LEQUAL); }
/** O mapa de sombras, de lado x lado, e o resumo dele: a maior e a menor altura de cada quadradinho (sombraPerto) e, com três vizinhos para cada lado, a maior e a menor em volta (sombraVolta). */
F.mapaDeSombra = (ren, lado) => {
  const o = {minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter}; mapa = new THREE.WebGLRenderTarget(lado, lado, Object.assign({depthTexture: comparada}, o)); resumo = [0, 1, 2].map(() => new THREE.WebGLRenderTarget(lado / PONTOS, lado / PONTOS, Object.assign({depthBuffer: false}, o)));
  daSombra.sombraPerto.value = unico(resumo[0].texture); daSombra.sombraVolta.value = unico(resumo[2].texture); nascer(ren); return mapa;
};
/** Os dois precisam existir na placa antes do primeiro desenho que recebe sombra, na partida e quando ela volta vazia. */
const nascer = ren => { const antes = ren.getRenderTarget(); ren.setRenderTarget(mapa); comparar(ren); for (const r of resumo) ren.setRenderTarget(r); ren.setRenderTarget(antes); };
F.resumoDaSombra = () => resumo;                                                 // para os testes
F.sombra = (ren, silhuetas) => {
  const sm = ren.shadowMap, fazer = sm.render, p = new THREE.Vector4(); silhuetasDe = silhuetas; if (mapa) nascer(ren);
  // O remendo: retângulos que devolvem ao mapa a cor e a profundidade guardadas. É um desenho só, que qualquer placa de vídeo faz depressa.
  const pos = new THREE.BufferAttribute(new Float32Array(GRADE * GRADE * 9), 3), geo = new THREE.BufferGeometry(), cola = new THREE.Scene(), olho = new THREE.Camera(); pos.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('position', pos);
  const mat = new THREE.ShaderMaterial({uniforms: {t: {value: null}}, blending: THREE.NoBlending, depthFunc: THREE.AlwaysDepth, toneMapped: false, vertexShader: 'varying vec2 u; void main() { u = position.xy; gl_Position = vec4( position.xy * 2.0 - 1.0, 0.0, 1.0 ); }',
    fragmentShader: '#include <packing>\nuniform sampler2D t; varying vec2 u; void main() { gl_FragColor = texture2D( t, u ); gl_FragDepthEXT = unpackRGBAToDepth( gl_FragColor ); }'}), folha = new THREE.Mesh(geo, mat); folha.frustumCulled = false; cola.add(folha);
  // O resumo: a altura do que a luz encontra primeiro, na conta do chão para cima. Assim um piso ou um tampo inteiro tem um número só, mesmo com a luz inclinada.
  const ALTURAS = `vec2 cabe( float n ) { return vec2( floor( n / 255.0 ), mod( n, 255.0 ) ) / 255.0; } float le( vec2 g ) { return ( g.x + g.y / 255.0 ) * 65025.0; }`, resumir = (fs, u) => new THREE.ShaderMaterial({uniforms: Object.assign({t: {value: null}}, u), blending: THREE.NoBlending, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'void main() { gl_Position = vec4( position.xy * 2.0 - 1.0, 0.0, 1.0 ); }', fragmentShader: `#include <packing>\nuniform highp sampler2D t; ${ALTURAS} ${fs}`});
  const mPerto = resumir(`uniform highp vec4 altura; void main() { ivec2 o = ivec2( gl_FragCoord.xy ) * ${PONTOS}; float lado = float( textureSize( t, 0 ).x ), mi = 65025.0, ma = 0.0;
      for ( int j = 0; j < ${PONTOS}; j ++ ) for ( int i = 0; i < ${PONTOS}; i ++ ) { ivec2 p = o + ivec2( i, j ); float z = unpackRGBAToDepth( texelFetch( t, p, 0 ) ), y = z > 0.9999 ? 0.0 : clamp( ( dot( altura, vec4( ( vec2( p ) + 0.5 ) / lado, z, 1.0 ) ) + 2.0 ) / 28.0, 0.0, 1.0 ) * 65025.0; mi = min( mi, y ); ma = max( ma, y ); }
      gl_FragColor = vec4( cabe( ceil( ma ) ), cabe( floor( mi ) ) ); }`, {altura: daSombra.sombraAltura});
  const mVolta = resumir(`uniform vec2 rumo; void main() { ivec2 o = ivec2( gl_FragCoord.xy ), r = ivec2( rumo ), fim = textureSize( t, 0 ) - 1; float mi = 65025.0, ma = 0.0; for ( int i = -3; i < 4; i ++ ) { vec4 v = texelFetch( t, clamp( o + r * i, ivec2( 0 ), fim ), 0 ); ma = max( ma, le( v.xy ) ); mi = min( mi, le( v.zw ) ); } gl_FragColor = vec4( cabe( ma ), cabe( mi ) ); }`, {rumo: {value: new THREE.Vector2()}});
  /** Pinta retângulos de para com o material m, que lê de. blocos: [x0, y0, x1, y1], de 0 a 1; mx e my: quanto cada um cresce para os lados e para cima e para baixo. */
  const pintar = (m, de, para, blocos, mx = 0, my = 0) => {
    const v = pos.array, antes = ren.getRenderTarget(), limpa = ren.autoClear; let n = 0; for (const [a, b, c, d] of blocos) for (const [x, y] of [[a - mx, b - my], [c + mx, b - my], [c + mx, d + my], [a - mx, b - my], [c + mx, d + my], [a - mx, d + my]]) { v[n++] = x; v[n++] = y; v[n++] = 0; }
    pos.updateRange.count = n; pos.needsUpdate = true; geo.setDrawRange(0, n / 3); folha.material = m; m.uniforms.t.value = de.texture; ren.autoClear = false; ren.setRenderTarget(para); ren.render(cola, olho); ren.setRenderTarget(antes); ren.autoClear = limpa;
  }, copiar = (de, para, blocos) => pintar(mat, de, para, blocos);
  /** Refaz o resumo só onde o mapa de sombras mudou. */
  const resumirDe = (mapa, blocos) => { const p = 3 / resumo[0].width; pintar(mPerto, mapa, resumo[0], blocos); mVolta.uniforms.rumo.value.set(1, 0); pintar(mVolta, resumo[0], resumo[1], blocos, p); mVolta.uniforms.rumo.value.set(0, 1); pintar(mVolta, resumo[1], resumo[2], blocos, p, p); };
  const deUsados = u => { const l = [], b = 1 / GRADE; for (let k = 0; k < GRADE; k++) for (let i = 0; i < GRADE; i++) if (u[k * GRADE + i]) { const a = i; while (i < GRADE && u[k * GRADE + i]) i++; l.push([a * b, k * b, i * b, (k + 1) * b]); } return l; }, mudaram = new Uint8Array(GRADE * GRADE), tudo = [[0, 0, 1, 1]], volta = new THREE.Matrix4();
  const marcar = (s, x, y, z, r) => {
    p.set(x, y, z, 1).applyMatrix4(s.matrix); const c = s.camera, a = r / (c.right - c.left), b = r / (c.top - c.bottom), i1 = Math.min(GRADE - 1, Math.floor((p.x + a) * GRADE)), k1 = Math.min(GRADE - 1, Math.floor((p.y + b) * GRADE));
    for (let k = Math.max(0, Math.floor((p.y - b) * GRADE)); k <= k1; k++) for (let i = Math.max(0, Math.floor((p.x - a) * GRADE)); i <= i1; i++) usados[k * GRADE + i] = 1;
  };
  sm.render = (luzes, cena, cam) => {
    if (subindo) { const pedida = sm.needsUpdate, limpar = ren.clear; ren.clear = nada; sm.needsUpdate = true; try { fazer.call(sm, luzes, cena, cam); } finally { ren.clear = limpar; sm.needsUpdate = pedida; } return; }
    if (!sm.needsUpdate || !luzes.length) return;
    const camadas = cam.layers.mask, limpar = ren.clear, s = luzes[0].shadow, faixas = V3.regioes.map(r => r.o.geometry.drawRange.count), desenha = () => { sm.needsUpdate = true; fazer.call(sm, luzes, cena, cam); }; for (const o of silhuetas) o.visible = true;
    try { if (!ren.capabilities.isWebGL2) { cam.layers.mask = 3; desenha(); }
    else {
      const T = s.mapSize.x; let inteiro = false;
      if (refazer || !guarda) {
        for (const r of V3.regioes) r.o.geometry.setDrawRange(0, Infinity);      // a sombra guardada tem tudo, até o que de longe não se desenha
        cam.layers.mask = 1; desenha(); guarda = guarda || new THREE.WebGLRenderTarget(T, T, {minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false}); copiar(s.map, guarda, tudo); refazer = false; inteiro = true; F.refez.fixa++; comparar(ren); const e = volta.copy(s.matrix).invert().elements; daSombra.sombraAltura.value.set(e[1], e[5], e[9], e[13]);      // a altura no galpão de um ponto do mapa de sombras
      } else {
        if (performance.now() - limpou > 280) { limpou = performance.now(); fatia = (fatia + 1) % GRADE; usados.fill(1, fatia * GRADE, (fatia + 1) * GRADE); }      // a cada pouco, uma fatia inteira de novo: nenhum risco de sombra esquecida, e nenhum quadro com o mapa inteiro para refazer
        const l = deUsados(usados); if (l.length) copiar(guarda, s.map, l);
      }
      mudaram.set(usados); usados.fill(0); for (const f of vivos) f((x, y, z, r) => marcar(s, x, y, z, r)); for (let i = 0; i < usados.length; i++) mudaram[i] |= usados[i];
      ren.clear = nada; cam.layers.mask = 2; desenha(); F.refez.viva++; const l = inteiro ? tudo : deUsados(mudaram); if (l.length) resumirDe(s.map, l);
    } } finally { ren.clear = limpar; cam.layers.mask = camadas; V3.regioes.forEach((r, i) => r.o.geometry.setDrawRange(0, faixas[i])); for (const o of silhuetas) o.visible = false; }      // aconteça o que acontecer, a câmera volta a ver tudo
  };
};
/** Está na hora de refazer a sombra? No ensaio, sempre que algo mudou; no ar, no ritmo do nível. */
const horaDaSombra = agora => {
  const fixa = fixaSuja && (V3.cfg.passo || agora - fezFixa > (V3.cenas && V3.cenas.tocando && V3.cenas.tocando('abertura') ? 700 : F.nivel > 1 ? 45 : 120)), viva = vivaSuja && (V3.cfg.passo || agora - fezViva >= NIVEIS[F.nivel].cada - 3); if (!fixa && !viva) return;
  if (fixa) { refazer = true; fixaSuja = false; fezFixa = agora; } vivaSuja = false; fezViva = agora; V3.ren.shadowMap.needsUpdate = true;
};

// ===================== o ritmo: quando desenhar, e com que nitidez =====================
let acordado = 0, agindo = 0, encenando = 0, tocado = 0, ultimo = 0, mexeuCamera = -1e9, menorTique = 16.7, tiqueAntes = 0, conta = [], soma = 0, ms = 0, bons = 0, espera = 0, arrasto = 0, apertado = 0, folgado = 0, longos = 0, teto = 3, tetoAte = 0, desde = 0, salvo = '', subida = null;      // menorTique: de quantos em quantos ms a tela se renova; arrasto: há quantos segundos o galpão quase não anda; subida: como estava antes da última tentativa de subir
const escala = {mexendo: 1, agindo: 1, parado: 1};                               // a nitidez de cada momento: a câmera andando; parada, com uma saída que o gestor acompanha; parada
/** Alguma coisa vai se mexer: o galpão corre a 60 quadros por segundo pelos próximos segundos. */
F.acordar = (seg = 1.2) => { acordado = Math.max(acordado, performance.now() + seg * 1000); };
/** Só um detalhe se mexe (quem bipou faz o gesto, a seta do mouse passa) e a câmera está parada. Se a placa dá conta de 60 quadros com a mesma nitidez, corre a 60; se não,
 *  fica nos 30: baixar a nitidez da imagem inteira por causa de um detalhe aparece mais do que o próprio detalhe. */
F.agir = (seg = 1.2) => { agindo = Math.max(agindo, performance.now() + seg * 1000); };
const cabeInteiro = () => escala.mexendo > escala.parado - 0.06;
/** Uma animação que o gestor acompanha, com a câmera parada: a gaiola que sai. Um aparelho que dá conta corre a 60; num simples, a imagem cede um tiquinho enquanto ela dura, para ela andar lisa. */
F.encenar = (seg = 1.2) => { encenando = Math.max(encenando, performance.now() + seg * 1000); F.acordar(seg); };
let ratoX = null, ratoY = 0;
/** O mouse só conta quando anda de verdade: a mesa que treme, ou a tela que muda debaixo dele, não acorda ninguém. */
const mexeuMesmo = e => { if (!e || e.type !== 'pointermove' || e.pointerType !== 'mouse') return true; if (ratoX !== null && Math.hypot(e.screenX - ratoX, e.screenY - ratoY) < 4) return false; ratoX = e.screenX; ratoY = e.screenY; return true; };
const tocou = e => { if (!mexeuMesmo(e)) return; tocado = performance.now(); if (e && e.type === 'pointermove' && !e.buttons) F.agir(1.5); else F.acordar(1.5); }, tocouFora = e => { if (mexeuMesmo(e)) tocado = performance.now(); };
/** Há quantos milissegundos ninguém toca em nada, nem aqui nem no painel. Com um número, faz de conta que é esse (para os testes). */
F.semToque = ms => { if (ms !== undefined) tocado = performance.now() - ms; return performance.now() - tocado; };
const emCena = () => !!(V3.cenas && V3.cenas.ocupado && V3.cenas.ocupado()) || !!(V3.voando && V3.voando());
/** Com a câmera parada, o que se anima só corre a 60 num aparelho que faça isso quase sem perder a nitidez da imagem inteira. Num simples, vai a 30, nítido. */
const DA_CONTA = 0.8;
function qualRitmo(agora) { return F.coberto ? 'coberto' : agora - mexeuCamera < 220 || emCena() || (agora < acordado && escala.mexendo > DA_CONTA) || (agora < agindo && cabeInteiro()) ? 'mexendo' : agora < acordado || agora < agindo || agora - tocado < 300000 ? 'parado' : 'descanso'; }
const TOQUES = ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart'], QUADROS = F.QUADROS = {mexendo: 60, parado: 30, descanso: 20, coberto: 5};
/** Desenha agora ou deixa este tique passar? */
F.vez = agora => {
  const tique = agora - tiqueAntes; tiqueAntes = agora; if (tique > 3 && tique < 40) menorTique += (Math.min(tique, menorTique * 1.02) - menorTique) * 0.05;
  if (V3.cfg.passo || V3.cfg.rapido) return true; const r = qualRitmo(agora); if (r !== F.ritmo) { F.ritmo = r; conta = []; soma = 0; F.gpu = 0; } if (agora - ultimo < 1000 / QUADROS[r] - Math.max(3, menorTique * 0.52)) return false; ultimo = agora; return true;
};
/** A tela mudou de tamanho e ficou em branco: o próximo tique já desenha. */
F.redesenhar = () => { ultimo = -1e9; };
/** De quantos em quantos milissegundos esta tela se renova, medido com nada na frente. Leva menos de um quarto de segundo, no fim da carga. */
const medirTela = () => new Promise(ok => { const l = []; let antes = 0, foi = false; const fim = () => { if (foi) return; foi = true; if (l.length > 7) { const m = l.sort((a, b) => a - b)[l.length >> 1]; if (m > 5 && m < 45) menorTique = m; } ok(); }, um = t => { if (foi) return; if (antes) l.push(t - antes); antes = t; if (l.length < 13) requestAnimationFrame(um); else fim(); }; requestAnimationFrame(um); setTimeout(fim, 480); });

// Quanto a placa de vídeo leva em cada quadro, medido por ela mesma quando o navegador deixa.
let gl = null, relogio = null, livres = [], indo = [], aberta = null;
const medir = {
  abre() { if (!relogio || aberta || indo.length > 3 || (F.quadro % 3 && ms < 50)) return; aberta = livres.pop() || gl.createQuery(); aberta.pedaco = pedaco; aberta.nitidez = F.nitidez; gl.beginQuery(relogio.TIME_ELAPSED_EXT, aberta); },
  fecha() { if (!aberta) return; gl.endQuery(relogio.TIME_ELAPSED_EXT); indo.push(aberta); aberta = null; },
  colhe() {
    if (!indo.length) return; const torto = gl.getParameter(relogio.GPU_DISJOINT_EXT); while (indo.length && gl.getQueryParameter(indo[0], gl.QUERY_RESULT_AVAILABLE)) { const x = indo.shift(), v = gl.getQueryParameter(x, gl.QUERY_RESULT) / 1e6; livres.push(x); if (torto || v <= 0.05 || v >= 4000) continue; if (afinando) afinando.push(v / (FIXO + (1 - FIXO) * x.nitidez * x.nitidez)); if (Math.abs(x.nitidez - F.nitidez) < 0.08) F.gpu = F.gpu ? F.gpu + (v - F.gpu) * 0.25 : v; if (x.pedaco >= 0 && pedaco >= 0) pesou(x.pedaco, v / (FIXO + (1 - FIXO) * x.nitidez * x.nitidez)); }
  },
};
const umPonto = new Uint8Array(4), mudarNivel = F.mudar = n => { n = Math.max(0, Math.min(3, n)); if (n === F.nivel) return; F.nivel = n; F.gpu = 0; apertado = folgado = bons = 0; aplicar(); };
function aplicar() {
  const n = NIVEIS[F.nivel]; V3.detalhe = n.longe; if (V3.sol) V3.sol.shadow.radius = (V3.fraco ? 0.17 : 0.34) + F.nivel * 10; if (V3.imagem) V3.imagem.fino = n.fino; if (V3.imagem && fixo >= 0) V3.imagem.esc = fixa;      // a sombra lê o nível nas dezenas do raio: nenhum programa se refaz
}
function guardar(agora) {                                                        // firme há 10 segundos no mesmo nível: fica lembrado
  const q = folga || {nivel: F.nivel, mexendo: escala.mexendo}, k = JSON.stringify({prova: PROVA, placa: F.placa, nivel: q.nivel, forca: Math.round(F.forca * 10) / 10, mexendo: +q.mexendo.toFixed(2), parado: +escala.parado.toFixed(2)}); if (k !== salvo) { salvo = k; desde = agora; return; }
  if (desde && agora - desde > 10000) { desde = 0; ler(() => localStorage.setItem(CHAVE, k)); }
}
/** A câmera parada: a imagem é inteira, porque é a nitidez que deixa ler o mapa de longe. Ela só cede um pouco, até o piso, se o aparelho fica para trás por mais de um segundo e
 *  meio, e tenta de novo daí a pouco. Se a tentativa também não dá, a espera dobra, até dois minutos: a imagem não fica indo e voltando. lenta: mais ms que isto por quadro é
 *  ficar para trás; piso: o de cada nível. Se nem no piso dá, desce um nível; dez minutos depois, com a imagem em dia, volta ao de antes (folga): pode ter sido outro programa. */
const PARADAS = {parado: {lenta: 55, piso: [0.8, 0.84, 0.9, 0.95], atrasada: 0, mudou: -1e9, paciencia: 6000}, agindo: {lenta: 40, piso: [0.7, 0.76, 0.85, 0.9], atrasada: 0, mudou: -1e9, paciencia: 6000}}, TARDE = 120000; let folga = null, voltou = -1e9;      // folga: {nivel, mexendo} de antes da descida; voltou: quando se tentou de novo. Desceu outra vez logo depois: é o aparelho, e fica
function ajustarParada(q, agora, durou) {
  const p = PARADAS[q], lenta = F.ritmo === 'descanso' ? 64 : p.lenta, e = escala[q], piso = p.piso[F.nivel]; if (folga && agora > tetoAte + 60000) folga = null;      // passou da hora e nem no nível de baixo a imagem ficou em dia: não era passageiro
  if (ms <= lenta) {
    p.atrasada = apertado = 0; if (q === 'parado' && folga && e >= 1 && agora > tetoAte) { const v = folga; folga = null; voltou = agora; teto = 3; mudarNivel(v.nivel); escala.mexendo = v.mexendo; espera = agora; return; }
    if (e < 1 && agora - p.mudou > p.paciencia) { p.mudou = agora; escala[q] = Math.min(1, e + 0.1); } return;
  }
  if (F.cpu > lenta * 0.7 || (p.atrasada += durou) < 1.5) return; p.atrasada = 0;      // quem atrasa é a conta, e não a placa de vídeo: menos nitidez não resolve
  if (e > piso + 0.01) { if (agora - p.mudou < 8000) p.paciencia = Math.min(TARDE, p.paciencia * 2); p.mudou = agora; escala[q] = Math.max(piso, e * Math.max(0.8, Math.sqrt(lenta * 0.84 / ms))); }
  else if (q === 'parado' && ++apertado > 2 && F.nivel > 0) { folga = agora - voltou < 900000 ? null : folga || {nivel: F.nivel, mexendo: escala.mexendo}; teto = F.nivel - 1; tetoAte = agora + 600000; mudarNivel(teto); }
}
/** Qual das nitidezes vale agora. */
const momento = agora => (F.ritmo === 'mexendo' ? 'mexendo' : agora < encenando ? 'agindo' : 'parado');
/** Ajusta a nitidez ao que a placa aguenta. Se nem no piso dá, desce um nível; se sobra muito, sobe. Uma tentativa de subir que não deu só se repete em 10 minutos. */
function ajustar(agora, dt) {
  if (F.carregando || afinando || (V3.cenas && V3.cenas.tocando && V3.cenas.tocando('abertura'))) { conta = []; soma = 0; return; }      // atrás da tela de carregamento os atrasos são da carga, e não da placa. O voo da abertura já sai ajustado (F.afinar), e a imagem não muda no meio dele
  const r = momento(agora), alvo = Math.max(menorTique, 1000 / QUADROS[F.ritmo]), piso = PISO[F.nivel], por = v => { escala.mexendo = Math.max(piso, Math.min(1, v)); F.gpu = 0; espera = agora; }, tentar = () => { subida = {agora, nivel: F.nivel, mexendo: escala.mexendo}; };
  if (F.ritmo === 'coberto' || dt > 3 || document.hidden) {                       // um quadro de mais de 3 segundos é o computador que dormiu; quatro seguidos, com o mapa na tela, é o aparelho que não dá conta
    longos = dt > 3 && F.ritmo !== 'coberto' && !document.hidden ? longos + 1 : 0; if (longos > 3 && V3.cfg.painel) { longos = 0; V3.ponte.caiu('pesado'); } conta = []; soma = 0; return;
  } longos = 0;
  conta.push(dt * 1000); soma += dt; if (conta.length < 18 && (soma < 1 || conta.length < 3)) return; if (relogio && !F.gpu && agora - espera < 4000) return;      // mudou há pouco: espera a placa medir de novo
  const l = conta.sort((a, b) => a - b), n = l.length, meio = n > 8 ? l.slice(2, -3) : n > 3 ? l.slice(0, -1) : l, durou = soma; conta = []; soma = 0; ms = meio.reduce((a, b) => a + b, 0) / meio.length;      // sem os extremos: um engasgo só não conta
  arrasto = ms > ARRASTO ? arrasto + durou : 0; if (arrasto > 30 && V3.cfg.painel) { arrasto = 0; V3.ponte.caiu('pesado'); return; }      // meio minuto seguido assim, mesmo com a imagem mais simples: no painel, melhor a planta do que a tela presa
  if (r !== 'mexendo' && pedaco < 0) { ajustarParada(r, agora, durou); guardar(agora); return; }
  const cabe = alvo * 0.74, sabe = relogio && F.gpu > 0, lento = ms > Math.max(alvo * 1.22 + 1, menorTique < 14 ? menorTique * 2.1 : 0), peso = sabe ? F.gpu : lento ? ms : 0, e = escala.mexendo, jsPesa = lento && (sabe ? F.gpu < cabe * 0.7 : F.cpu > alvo * 0.6);      // jsPesa: quem atrasa não é a placa de vídeo, e menos nitidez não resolve
  if (pedaco >= 0) { if (lento && !jsPesa && F.nitidez < piso + 0.02 && (presos += durou) > (sabe && peso > alvo * 1.6 ? 0.9 : 2.5) && F.nivel > 0 && !V3.devagar) { presos = 0; teto = F.nivel - 1; tetoAte = agora + 600000; mudarNivel(teto); } return; }      // no passeio quem manda na nitidez é cada pedaço (F.passeio). Travou no piso por mais de 2,5 s numa volta: desce um nível
  if (!jsPesa && (sabe ? peso > alvo * 0.9 || (lento && peso > cabe) : lento)) {
    bons = folgado = 0;
    if (subida && agora - subida.agora < 9000) { const v = subida; subida = null; teto = v.nivel; tetoAte = agora + 600000; mudarNivel(v.nivel); escala.mexendo = v.mexendo; F.gpu = 0; espera = agora; return; }      // subiu e engasgou: fica exatamente como estava
    if (e > piso + 0.01) por(e * Math.min(0.95, Math.sqrt(cabe / peso)));
    else if ((apertado += peso > alvo * 2 ? 2 : 1) > 3 && F.nivel > 0) { teto = F.nivel - 1; tetoAte = agora + 600000; mudarNivel(teto); por(Math.max(e, 0.7)); }
  } else {
    apertado = 0; if (sabe && peso < cabe * 0.72 && e < 1) por(e * Math.min(1.14, Math.sqrt(cabe / peso))); else if (!sabe && !lento && e < 1 && ++bons > 16 && agora > tetoAte) { bons = 0; tentar(); por(e + 0.1); }
    folgado = e > 0.99 && !lento && (!sabe || peso < cabe * 0.42) ? folgado + 1 : 0; if (folgado > (sabe ? 24 : 90) && F.nivel < 3 && (F.nivel < teto || agora > tetoAte)) { teto = 3; tentar(); mudarNivel(F.nivel + 1); }
  }
  guardar(agora);
}

// ===================== prevenir: a volta do passeio, já conhecida =====================
// O passeio é sempre o mesmo. Cada meio segundo dele aprende que nitidez a placa aguenta ali. Na volta seguinte ela já chega ajustada ao pedaço pesado,
// em vez de baixar depois que a imagem travou, e volta a ser inteira assim que ele passa. Fica lembrado para a próxima vez, neste aparelho e nesta tela.
// A nitidez só muda nas corridas de um setor para o outro, quando ninguém nota: nas partes calmas ela fica parada, para a imagem não tremer.
const DA_VOLTA = 'galpao4d.volta', PEDACO = 0.5, ADIANTE = 2, FIXO = 0.3;        // PEDACO: segundos; ADIANTE: quantos pedaços à frente ela olha; FIXO: a parte do peso que não muda com a nitidez
let trechos = null, trecho = -1, tarde = 0, pedaco = -1, aguenta = [], pesos = [], travou = [], deNivel = -1, vistos = 0, lentos = 0, atrasou = false, presos = 0, previsto = 1;      // trechos: as partes da volta, [início, fim, calma]; tarde: quantos quadros atrasaram nesta parte; travou: a nitidez em que cada pedaço já engasgou
const daqui = () => `${F.placa}|${F.nivel}|${innerWidth}x${innerHeight}`, quantoCabe = () => Math.max(menorTique, 1000 / QUADROS.mexendo);
/** Com o relógio da placa: um quadro deste pedaço levaria c milissegundos com a imagem inteira. */
function pesou(n, c) { pesos[n] = pesos[n] ? pesos[n] + (c - pesos[n]) * 0.15 : c; aguenta[n] = Math.max(PISO[F.nivel], Math.min(1, Math.sqrt(Math.max(0, (quantoCabe() * 0.78 / pesos[n] - FIXO) / (1 - FIXO))))); }
/** Sem o relógio, quem conta é o atraso: três quadros atrasados e a nitidez do pedaço cai um pouco, e a dos dois seguintes com ela, que costumam pesar igual. */
function atraso(dt) {
  vistos++; if (dt * 1000 < quantoCabe() * 1.3 || ++lentos < 3) return; lentos = 0; atrasou = true; travou[pedaco] = Math.min(aguenta[pedaco], F.nitidez); const v = aguenta[pedaco] = Math.max(PISO[F.nivel], travou[pedaco] * 0.86);
  for (let k = 1; k <= ADIANTE; k++) { const i = (pedaco + k) % aguenta.length; if (!travou[i]) aguenta[i] = Math.min(aguenta[i], v); }
}
/** Nenhum quadro atrasado: na volta seguinte a nitidez dele sobe, até perto de onde já engasgou. Tentar de novo ali, só muitas voltas depois. */
const semAtraso = n => { if (!travou[n]) { aguenta[n] = Math.min(1, aguenta[n] + 0.07); return; } travou[n] = Math.min(1.1, travou[n] + 0.0008); aguenta[n] = Math.max(aguenta[n], Math.min(1, aguenta[n] + 0.02, travou[n] * 0.93)); };
/** A câmera está no passeio, no segundo t de uma volta de dura segundos. partes: [início, fim, calma, por onde a câmera vai passar] de cada parte da volta. Sem t: saiu dele. */
F.passeio = (t, dura, partes) => {
  trechos = t === undefined ? null : partes || null; const q = trechos ? trechos.findIndex(v => t % dura < v[1]) : -1; if (q !== trecho) { trecho = q; tarde = 0; V3.devagar = q >= 0 && !!trechos[q][2]; V3.passaPor = q >= 0 ? trechos[q][3] : null; V3.antecipa = 0.5; }
  V3.solta = V3.devagar ? 0 : 1; if (q >= 0 && !V3.devagar) { const [a, b] = trechos[q], u = (t % dura - a) / (b - a), vizinha = k => trechos[(q + k + trechos.length) % trechos.length][2]; V3.solta = u > 0.85 && vizinha(1) ? 0 : vizinha(-1) ? Math.min(1, Math.max(0, (u - 0.25) / 0.4)) : 1; }
  const n = t === undefined ? -1 : Math.floor(t % dura / PEDACO), l = Math.ceil(dura / PEDACO);
  if (n >= 0 && (deNivel !== F.nivel || aguenta.length !== l)) { const v = fixo < 0 && ler(() => JSON.parse(localStorage.getItem(DA_VOLTA))); deNivel = F.nivel; pesos = Array(l).fill(0); travou = []; aguenta = v && v.onde === daqui() && Array.isArray(v.aguenta) && v.aguenta.length === l && v.aguenta.every(x => x >= PISO[F.nivel] && x <= 1) ? v.aguenta : Array(l).fill(escala.mexendo); }
  if (n === pedaco) return; if (pedaco >= 0 && !relogio && vistos > 5 && !atrasou) semAtraso(pedaco); vistos = lentos = 0; atrasou = false;
  if (pedaco < 0) previsto = F.nitidez; if (n < pedaco) { presos = 0; if (n >= 0 && fixo < 0) ler(() => localStorage.setItem(DA_VOLTA, JSON.stringify({onde: daqui(), aguenta: aguenta.map(v => Math.round(v * 100) / 100)}))); } pedaco = n;
};
/** A nitidez que cabe daqui até um segundo à frente e, numa corrida, até o fim da parte calma em que ela vai dar. Cai depressa, antes do pedaço pesado; sobe
 *  devagar, depois dele. Numa parte calma ela não muda; só cai, se a imagem está mesmo travando. */
const prevista = dt => {
  let ate = pedaco + ADIANTE, sobe = 0.9; if (V3.devagar) { if (tarde < 6) return previsto; sobe = 0; }
  if (trecho >= 0) { let k = trecho; while (!trechos[k % trechos.length][2] && k < trecho + trechos.length) k++; ate = Math.ceil((trechos[k % trechos.length][1] + (k >= trechos.length ? trechos[trechos.length - 1][1] : 0)) / PEDACO) - 1; }
  let quer = 1; for (let k = pedaco; k <= ate; k++) quer = Math.min(quer, aguenta[k % aguenta.length]); return previsto += Math.max(-2.5 * dt, Math.min(sobe * dt, quer - previsto));
};

/** O ensaio da abertura, atrás da tela de carregamento: a câmera passa pelo voo inteiro e a placa mede quanto cada ponto dele pesa. No fim, a nitidez e o nível já ficam no
 *  que ela aguenta no pedaço mais pesado, e não mudam mais até a câmera chegar. true: começa a medir; false: acabou. */
let afinando = null;
F.afinar = on => {
  if (on) { afinando = []; return; } const l = (afinando || []).sort((a, b) => b - a); afinando = null; if (fixo >= 0 || l.length < 3) return;
  const pesa = l[1], cabe = quantoCabe() * 0.78, vai = k => Math.sqrt(Math.max(0, (cabe / (pesa * k) - FIXO) / (1 - FIXO))), CUSTO = [0.35, 0.5, 0.8, 1]; let n = F.nivel, e = vai(1); while (n > 0 && e < PISO[n]) { n--; e = vai(CUSTO[n] / CUSTO[F.nivel]); }
  if (n < F.nivel) { teto = n; tetoAte = performance.now() + 600000; mudarNivel(n); } escala.mexendo = Math.max(PISO[n], Math.min(1, e)); F.nitidez = escala.mexendo;
};

F.quadro = 0;
/** Quantos pontos a imagem andou na tela desde o quadro anterior, mais ou menos. O restinho do embalo, que ninguém vê, não segura a nitidez. */
let eraA = [0, 0, 0, 0, 0, 0, 1, 40];
function andouNaTela(c) {
  const p = c.position, q = c.quaternion, k = [p.x, p.y, p.z, q.x, q.y, q.z, q.w, c.fov], a = eraA, m = V3.ctl && V3.ctl.target, longe = m ? Math.max(4, Math.hypot(p.x - m.x, p.y - m.y, p.z - m.z)) : 40; eraA = k;
  const gira = 2 * Math.min(Math.hypot(k[3] - a[3], k[4] - a[4], k[5] - a[5], k[6] - a[6]), Math.hypot(k[3] + a[3], k[4] + a[4], k[5] + a[5], k[6] + a[6]));      // q e -q são o mesmo rumo
  return innerHeight * ((Math.hypot(k[0] - a[0], k[1] - a[1], k[2] - a[2]) / longe + gira) / (c.fov * Math.PI / 180) + Math.abs(c.fov - a[7]) / c.fov / 2);
}
/** Um quadro inteiro: anda, ajusta e desenha. O núcleo chama a cada tique em que é a vez. */
F.passar = (agora, dt, andar, desenhar) => {
  F.quadro++; const t0 = performance.now(), c = V3.cam; andar();
  if (andouNaTela(c) > 0.12) mexeuCamera = agora;
  if (fixo < 0) ajustar(agora, dt);
  if (pedaco >= 0 && dt < 1) { if (dt * 1000 > quantoCabe() * 1.3) tarde++; if (!relogio) atraso(dt); }
  const quer = fixo >= 0 ? fixa : pedaco >= 0 ? prevista(dt) : escala[momento(agora)]; F.nitidez = fixo >= 0 || pedaco >= 0 ? quer : F.nitidez + Math.max(-6 * dt, Math.min(2.4 * dt, quer - F.nitidez)); if (V3.imagem) V3.imagem.esc = F.nitidez;      // de uma nitidez para a outra ela desliza: num pulo só, a imagem inteira piscava quando a câmera parava
  medir.abre(); desenhar(); medir.fecha(); medir.colhe(); if (afinando && !relogio && F.quadro % 4 === 0) { const a = performance.now(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, umPonto); afinando.push((performance.now() - a) / (FIXO + (1 - FIXO) * F.nitidez * F.nitidez)); }      // sem o relógio da placa: espera ela acabar o quadro
  const js = performance.now() - t0; F.cpu += (js - F.cpu) * 0.06; if (medidor) medidor.conta(agora, dt);
};
F.horaDaSombra = horaDaSombra;

// ===================== a placa de vídeo soltou a página =====================
// Acontece ao trocar de aplicativo, quando o computador dorme ou quando o driver reinicia. Ela volta logo, mas vazia. O three.js devolve sozinho as
// peças e as pinturas; o resto (reflexos, sombras, programas) quem refaz é refaz(). Enquanto isso o tempo do galpão para. No fim, uma conferência: a
// própria placa lê um pedacinho do chão, das caixas e dos reflexos, e tem de dar o mesmo que na partida. Se não der, a página começa de novo.
F.perdida = false; F.aoPerder = null;                                            // aoPerder(true | false): a página mostra e tira a tela de espera
let provas = null, prova = null;
function amostras(ren) {
  if (!prova) {
    const g = new THREE.BufferGeometry(), alvo = new THREE.WebGLRenderTarget(8, 8, {depthBuffer: false}), mat = new THREE.ShaderMaterial({uniforms: {t: {value: null}}, depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }', fragmentShader: 'uniform sampler2D t; varying vec2 u; void main() { gl_FragColor = vec4( texture2D( t, u ).rgb, 1.0 ); }'});
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); const m = new THREE.Mesh(g, mat), cena = new THREE.Scene(); m.frustumCulled = false; cena.add(m); prova = {alvo, mat, cena, olho: new THREE.Camera()};
  }
  let chao = null; V3.cena.traverse(o => { if (o.name === 'chao') chao = o.material.map; }); const antes = ren.getRenderTarget(), l = [];
  for (const t of [chao, V3.M.caixa && V3.M.caixa.map, V3.cena.environment]) { const px = new Uint8Array(256); if (t) { prova.mat.uniforms.t.value = t; ren.setRenderTarget(prova.alvo); ren.render(prova.cena, prova.olho); ren.readRenderTargetPixels(prova.alvo, 0, 0, 8, 8, px); } l.push(px); } ren.setRenderTarget(antes); return l;
}
/** As pinturas e os reflexos estão como na partida? */
F.conferir = () => { if (!provas || F.perdida) return true; const agora = amostras(V3.ren); return provas.every((p, i) => { let d = 0; for (let k = 0; k < 256; k++) d += Math.abs(p[k] - agora[i][k]); return d / 192 < 8; }); };
/** Sem conserto no lugar. No painel, a planta entra. Na página, ela se abre de novo onde estava; se isso se repete, avisa em vez de insistir. */
function desistir() {
  if (V3.cfg.painel) { V3.ponte.caiu('placa'); return; } const v = ler(() => JSON.parse(sessionStorage.getItem('galpao4d.volta'))) || {}, vezes = Date.now() - (v.quando || 0) < 120000 ? (v.vezes || 0) + 1 : 1, c = V3.cam, t = V3.ctl.target;
  ler(() => sessionStorage.setItem('galpao4d.volta', JSON.stringify({quando: Date.now(), vezes, p: c.position.toArray(), a: t.toArray(), hora: V3.tempo ? V3.tempo.t : null}))); if (vezes > 2) ler(() => localStorage.setItem(CHAVE, JSON.stringify({prova: PROVA, placa: F.placa, nivel: 0, forca: F.forca, mexendo: 0.7, parado: 0.8}))); if (F.aoPerder) F.aoPerder(true, vezes > 3); if (vezes <= 3) location.reload();
}
F.cuidar = (ren, refaz) => {
  const cv = ren.domElement; let espera = 0, voltando = false; const vigiar = ms => { clearTimeout(espera); espera = setTimeout(() => { if (!F.perdida) return; if (document.hidden) vigiar(ms); else desistir(); }, ms); };
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); F.perdida = true; relogio = null; livres = []; indo = []; aberta = null; subiu = new WeakSet(); F.gpu = 0; if (F.aoPerder) F.aoPerder(true); vigiar(2000); });
  cv.addEventListener('webglcontextrestored', async () => {
    if (voltando) return; voltando = true; vigiar(12000);
    try { prova = null; await refaz(); gl = ren.getContext(); relogio = V3.cfg.passo || !ren.capabilities.isWebGL2 ? null : gl.getExtension('EXT_disjoint_timer_query_webgl2'); aplicar(); if (V3.imagem && V3.imagem.ligada) V3.imagem.preparar(); } catch (x) { console.error(x); voltando = false; desistir(); return; }
    voltando = false; if (gl.isContextLost()) return; clearTimeout(espera); F.perdida = false; F.voltas = (F.voltas || 0) + 1; if (!F.conferir()) { desistir(); return; } tocou(); if (F.aoPerder) F.aoPerder(false);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (F.perdida) vigiar(2000); else setTimeout(() => { if (!document.hidden && !F.perdida && !gl.isContextLost() && !F.conferir()) desistir(); }, 400); });      // voltou para a página: confere, mesmo que ninguém tenha avisado nada
};
F.aprender = () => { provas = amostras(V3.ren); };                              // na partida, com tudo certo na tela

// ===================== a partida =====================
F.iniciar = ren => {
  gl = ren.getContext(); F.placa = nomeDaPlaca(gl); relogio = V3.cfg.passo || !ren.capabilities.isWebGL2 ? null : gl.getExtension('EXT_disjoint_timer_query_webgl2');
  if (lembrado && lembrado.placa !== F.placa) lembrado = null;                   // outra placa de vídeo: mede de novo
  if (fixo >= 0) F.nivel = fixo;
  else if (lembrado) { F.nivel = lembrado.nivel; F.forca = lembrado.forca; escala.mexendo = Math.min(1, Math.max(PISO[F.nivel], lembrado.mexendo || 1)); escala.parado = Math.min(1, Math.max(PARADAS.parado.piso[F.nivel], lembrado.parado || 1)); }
  else if (ren.capabilities.isWebGL2) { F.forca = provar(ren); const f = F.forca / pedido(); F.nivel = FORTE.filter(v => f >= v).length; if (V3.fraco) F.nivel = Math.min(2, F.nivel); if (toque) F.nivel = Math.min(1, F.nivel); if (F.nivel < 2) { V3.fraco = true; escala.mexendo = Math.max(PISO[F.nivel], Math.min(1, Math.sqrt(f / FORTE[0]) * (F.nivel ? 0.6 : 0.9))); } }
  else F.nivel = 1;
  for (const e of TOQUES) { addEventListener(e, tocou, {passive: true, capture: true}); if (V3.cfg.painel) ler(() => parent.addEventListener(e, tocouFora, {passive: true, capture: true})); } tocou();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tocou(); }); if (V3.cfg.painel) addEventListener('pagehide', () => ler(() => { for (const e of TOQUES) parent.removeEventListener(e, tocouFora, {capture: true}); }));
  if (q.has('medidor') || (V3.cfg.painel && ler(() => new URLSearchParams(parent.location.search).has('medidor')))) F.medidor(true);
  const tecla = e => { if (e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && e.code === 'KeyM' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName || '')) F.medidor(); }; addEventListener('keydown', tecla);
  if (V3.cfg.painel) ler(() => { parent.addEventListener('keydown', tecla); addEventListener('pagehide', () => ler(() => parent.removeEventListener('keydown', tecla))); });      // no painel, quem está com o teclado é a página de fora
};
F.montado = () => { aplicar(); if (V3.imagem && V3.imagem.ligada) V3.imagem.preparar(); V3.cena.traverse(o => { if (o.name === 'chao') o.renderOrder = 4; });      // o chão por último: o que está debaixo das gaiolas nem chega a ser pintado
  if (V3.dia && V3.dia.cobrir) { const cobrir = V3.dia.cobrir; V3.dia.cobrir = on => { F.coberto = !!on; if (!on) tocou(); cobrir.call(V3.dia, on); }; } };
let subiu = new WeakSet(); const depois = [];
/** f() devolve peças que ainda não estão no galpão e vão aparecer no meio de uma cena (a prancheta, o coletor): elas sobem junto com o resto. */
V3.prever = f => { depois.push(f); };
/**
 * Prever: tudo o que existe no galpão sobe para a placa de vídeo agora (pontos, cores, pinturas e programas), até o que está escondido ou fora da tela.
 * É um desenho de verdade, com um triângulo só de cada peça e a tela reduzida a um ponto: a placa deixa tudo pronto, e nada aparece. O que já subiu não
 * sobe de novo.
 */
F.subir = () => {
  const ren = V3.ren, cena = V3.cena, cam = V3.cam; if (!ren || !gl || gl.isContextLost()) return 0; const luzes = [], l = [], faixas = new Map();
  const mais = o => { if (o.isLight) { if (o.visible) luzes.push(o); } else if (o.geometry && o.material && o.material.visible !== false && !silhuetasDe.includes(o) && !subiu.has(o)) { const g = o.geometry; l.push([o, o.visible, o.frustumCulled, o.count]); if (!faixas.has(g)) faixas.set(g, [g.drawRange.start, g.drawRange.count, g.instanceCount]); } };
  cena.traverse(mais); for (const f of depois) f().forEach(mais); if (!l.length) return 0;
  const filhos = cena.children, antes = ren.getRenderTarget(), limpa = ren.autoClear, camadas = cam.layers.mask, st = ren.state, tela = st.viewport, umPonto = new THREE.Vector4(0, 0, 1, 1);
  try {
    for (const g of faixas.keys()) { g.setDrawRange(0, 3); if (g.isInstancedBufferGeometry) g.instanceCount = 1; } for (const [o] of l) { o.visible = true; o.frustumCulled = false; if (o.isInstancedMesh) o.count = Math.min(1, o.instanceMatrix.count); }
    cam.layers.enableAll(); ren.autoClear = false; subindo = true; st.viewport = () => tela.call(st, umPonto); ren.setRenderTarget(V3.imagem && V3.imagem.ligada ? V3.imagem.alvo() : null);
    cena.children = luzes; ren.render(cena, cam); cena.children = luzes.concat(l.map(([o]) => o)); ren.render(cena, cam); for (const [o] of l) subiu.add(o);      // primeiro só as luzes: o programa da sombra depende de quantas o desenho anterior tinha
  } catch (e) { /* sobe quando aparecer, como sempre foi */ } finally {
    subindo = false; cena.children = filhos; cam.layers.mask = camadas; for (const [o, v, f, n] of l) { o.visible = v; o.frustumCulled = f; if (o.isInstancedMesh) o.count = n; } for (const [g, [de, n, k]] of faixas) { g.setDrawRange(de, n); if (g.isInstancedBufferGeometry) g.instanceCount = k; }
    st.viewport = tela; ren.setRenderTarget(antes); ren.autoClear = limpa;
  }
  return l.length;
};
/** Prepara todos os programas da placa de vídeo de uma vez, em paralelo, antes do primeiro quadro. Sem isto, eles se preparam um por um, com a tela parada. */
F.aquecer = async (ren, cena, cam, alvo) => {
  const g = ren.getContext(), e = g.getExtension('KHR_parallel_shader_compile'); if (V3.cfg.passo) { if (!V3.cfg.rapido) F.subir(); return; } if (!e) { F.subir(); return F.perdida || V3.cfg.rapido ? undefined : medirTela(); } const antes = ren.getRenderTarget(), DEPOIS = {}, ver = g.getProgramParameter;
  // o three.js pergunta pelas variáveis de cada programa assim que manda fazer, e a resposta só vem com ele pronto: aqui a pergunta fica para depois
  g.getProgramParameter = (p, n) => { if (n === g.ACTIVE_UNIFORMS) throw DEPOIS; return ver.call(g, p, n); }; cena.traverse = f => THREE.Object3D.prototype.traverse.call(cena, o => {
    const m = o.material, dois = !!m && m.transparent === true && m.side === THREE.DoubleSide;      // transparente dos dois lados: são dois programas, o do avesso e o do direito
    try { for (const lado of dois ? [THREE.BackSide, THREE.FrontSide] : [0]) { if (dois) m.side = lado; try { f(o); } catch (x) { if (x !== DEPOIS) throw x; } } } finally { if (dois) m.side = THREE.DoubleSide; }
  });
  try { ren.setRenderTarget(alvo || null); ren.compile(cena, cam); } catch (x) { /* fica para o primeiro quadro, como sempre foi */ } finally { delete g.getProgramParameter; delete cena.traverse; ren.setRenderTarget(antes); }
  const ate = performance.now() + 9000; for (;;) { if (ren.info.programs.every(p => !p.program || g.getProgramParameter(p.program, e.COMPLETION_STATUS_KHR)) || performance.now() > ate) break; await new Promise(ok => setTimeout(ok, 16)); } F.subir(); if (!F.perdida && !V3.cfg.rapido) await medirTela();
};

// ===================== o medidor =====================
const desenhou = F.desenhou = {pecas: 0, tri: 0};
F.contar = () => { const r = V3.ren.info.render; desenhou.pecas = r.calls; desenhou.tri = r.triangles; };      // logo depois de desenhar o galpão
let medidor = null;
F.medidor = on => {
  if (medidor ? on === true : on === false) return; if (medidor) { medidor.caixa.remove(); medidor = null; return; }
  const caixa = document.createElement('aside'); caixa.className = 'medidor'; caixa.setAttribute('aria-label', 'Medidor'); document.body.append(caixa); let l = [], vez = 0; const nasceu = performance.now();
  medidor = {caixa, conta(agora, dt) {
    if (dt < 1) l.push([agora, dt * 1000]); while (l.length && agora - l[0][0] > 10000) l.shift(); if (agora - vez < 500 || l.length < 5) return; vez = agora; const {x0, y0} = V3.areaLivre(); caixa.style.left = x0 + 14 + 'px'; caixa.style.top = y0 + 14 + 'px';
    const d = l.map(x => x[1]).sort((a, b) => a - b), meio = d[d.length >> 1], fps = Math.round(1000 / (d.reduce((a, b) => a + b, 0) / d.length)), pior = d[Math.floor(d.length * 0.99)], tranco = d.filter(v => v > Math.max(50, meio * 2.2)).length, alvo = Math.min(QUADROS[F.ritmo], 1000 / menorTique);
    const nota = F.ritmo === 'coberto' ? ['', 'COBERTO'] : fps > alvo * 0.9 && tranco < 3 ? ['bom', 'LISO'] : fps > alvo * 0.7 ? ['meio', 'QUASE LISO'] : ['ruim', 'PESADO'], n = v => (v < 10 ? v.toFixed(1) : Math.round(v)).toString().replace('.', ','), min = Math.floor((agora - nasceu) / 60000), pct = v => Math.round(v * 100) + '%';
    caixa.innerHTML = `<b class="${nota[0]}">${nota[1]}</b><strong>${fps} quadros por segundo</strong><p>${{mexendo: 'Mexendo', parado: 'Parado (30 bastam)', descanso: 'Descanso (20 bastam)', coberto: 'Com uma janela por cima'}[F.ritmo]} · pior ${n(pior)} ms · ${tranco} ${tranco === 1 ? 'tranco' : 'trancos'} em 10 s</p>
      <dl><dt>Nível</dt><dd>${F.nivel + 1} de 4 (${NIVEIS[F.nivel].nome})</dd><dt>Nitidez</dt><dd>${pct(escala.mexendo)} mexendo · ${pct(escala.parado)} parado · ${pct(F.nitidez)} agora</dd><dt>Por quadro</dt><dd>${relogio && F.gpu ? 'vídeo ' + n(F.gpu) + ' ms · ' : ''}conta ${n(F.cpu)} ms</dd><dt>Desenho</dt><dd>${desenhou.pecas} peças · ${Math.round(desenhou.tri / 1000)} mil triângulos</dd><dt>Tela</dt><dd>${innerWidth} × ${innerHeight} · ${n(devicePixelRatio || 1)}×</dd><dt>Abriu em</dt><dd>${n((F.abriu || 0) / 1000)} s · ligado há ${min} min</dd><dt>Prova</dt><dd>${n(F.forca)}</dd><dt>Placa</dt><dd>${V3.esc(F.placa.replace(/^ANGLE \((.*)\)$/, '$1').slice(0, 90))}</dd></dl><i>Tire uma foto desta caixa.</i>`;
  }};
};
}
