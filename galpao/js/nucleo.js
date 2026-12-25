// Galpão 3D do volumoso · NÚCLEO. Motor (three.js), luz, câmera, materiais, montador de peças e registro dos módulos.
// Cada parte do galpão mora num arquivo próprio e se registra assim:
//   V3.modulo('nome', V3 => { ...cria os objetos na cena... }, ordem)
// Escala: 1 unidade ≈ 40 cm (V3.m(metros) converte). A planta (planta.js) dá tudo de 0 a 1 sobre o desenho aprovado:
//   V3.X(x) e V3.Z(y) levam para a cena (x para a direita, z para baixo do desenho, y para cima);
//   V3.px(x) e V3.pz(y) fazem o mesmo com as medidas tiradas do desenho em 2324 x 1584.
// O desenho é uma vista inclinada, que achata a profundidade: FUNDURA devolve a proporção real do chão.
'use strict';
window.V3 = (() => {
  const V3 = {};
  const G = V3.G = window.GEO;
  const FUNDURA = 1.36;
  V3.W = 100;
  V3.D = V3.W / G.aspect * FUNDURA;
  V3.X = v => (v - 0.5) * V3.W;
  V3.Z = v => (v - 0.5) * V3.D;
  V3.px = x => V3.X(x / 2324);
  V3.pz = y => V3.Z(y / 1584);
  V3.m = metros => metros / 0.4;                                     // metros reais → unidades da cena
  V3.meio = r => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
  V3.CASA = {X0: V3.px(33), X1: V3.px(2291), Z0: V3.pz(103.5), Z1: V3.pz(1577)};     // a face de dentro das paredes (a frente é aberta)
  // As quatro passagens abertas nas paredes dos lados, uma junto de cada portão vermelho, onde há seta ou nome pintado no chão.
  // y0 e y1 no desenho; lado: -1 = parede da esquerda, 1 = da direita; pe: a linha de quem passa a pé (na da expedição, ao lado das
  // gaiolas); fora: onde quem saiu já sumiu de vez.
  V3.PASSAGENS = {}; for (const [nome, lado, y0, y1] of [['veiculos', -1, 122, 250], ['expedicao', -1, 1466, 1527], ['recebimento', 1, 192, 278], ['corredor', 1, 1467, 1527]]) {
    const x = lado < 0 ? V3.CASA.X0 : V3.CASA.X1; V3.PASSAGENS[nome] = {nome, lado, y0, y1, x, z: V3.pz((y0 + y1) / 2), larg: V3.pz(y1) - V3.pz(y0), pe: V3.pz((y0 + y1) / 2) + (nome === 'veiculos' ? 0 : 0.65), fora: x + lado * 5};
  }
  V3.semente = s => () => (s = s * 16807 % 2147483647) / 2147483647;  // números "aleatórios" que se repetem a cada carga
  V3.esc = t => String(t).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  // Só para testar uma parte de cada vez, na barra de endereço (quem abre a página normal não usa nada disso):
  //   ?modulos=chao,predio  ?regiao=x0,y0,x1,y1  ?angulo=cima|baixo|planta  ?rapido  ?semui  ?vista=geral  ?hora=22.5  ?cena=stage (ensaio)  ?passo (o tempo só anda com V3.adiantar)
  // ?painel: quem abriu foi o painel do sistema, num quadro. As gaiolas vêm da planilha (ver js/ponte.js), sem turno de exemplo e sem os botões daqui.
  // ?abertura: começa com o voo do drone (cenas/abertura.js). O painel pede quando o sistema carrega.
  const q = new URLSearchParams(location.search);
  V3.cfg = {
    modulos: q.get('modulos') ? q.get('modulos').split(',') : null,
    regiao: q.get('regiao') ? q.get('regiao').split(',').map(Number) : null,
    angulo: q.get('angulo') || '',
    rapido: q.has('rapido'),
    semAO: q.has('semao'),
    semUI: q.has('semui') || q.has('painel'),
    vista: q.get('vista') || '',
    hora: q.get('hora') ? Number(q.get('hora')) : null,
    cena: q.get('cena') || '',
    passo: q.has('passo'),
    painel: q.has('painel'),
    abertura: q.has('abertura'),
  };
  V3.fraco = false;                                                 // peças mais simples: quem decide é js/fluidez.js, que conhece o aparelho
  V3.calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  V3.erros = [];
  V3.andamento = V3.quadros = 0;                                     // quanto já montou (0 a 1) e quantos quadros já foram desenhados: por aqui o painel sabe se o galpão está vivo

  // ===================== a planta: ruas, vagas, ilhotas, sombra (vale para todos os módulos) =====================
  // Tamanho da gaiola (medido no desenho): 86 cm de largura, 69 cm de fundo, 1,16 m de altura.
  V3.GAIOLA = {w: 2.12, d: 1.72, h: 2.9, base: 0.42};
  V3.FILL_R = [8, 7, 6, 5, 4, 3, 2, 1, 0, 17, 16, 15, 14, 13, 12, 11, 10, 9];   // a partir da esteira: fileira de cima, depois a de baixo
  V3.FILL_I = [4, 3, 2, 1, 0];
  V3.ESTEIRA_X = 1496.5 / 2324;                                                  // eixo da esteira central (0 a 1)
  // O retângulo da vaga no desenho vai do topo da figura até a frente da base: o chão da gaiola é a parte de baixo dele.
  V3.chaoDaVaga = r => ({x: V3.X((r[0] + r[2]) / 2), z: V3.Z(r[3]) - V3.GAIOLA.d / 2});
  V3.RUAS = [];
  for (const lado of ['B', 'A']) G[lado].forEach((u, i) => {
    const y = 339 + 129.15 * i;                                                   // alto da placa da rua no desenho
    V3.RUAS.push({lado, n: i + 1, u, y, zc: V3.pz(y + 31), zPlaca: V3.pz(y + 50.5), ocup: new Set(), gaiolas: []});
  });

  // ===================== registro dos módulos e do quadro a quadro =====================
  const modulos = [], animacoes = [], finais = [], noQuadro = [], entre = [];
  V3.modulo = (nome, fn, ordem = 50) => modulos.push({nome, fn, ordem});
  // fn(dt, t, agora) a cada quadro. fim: depois de tudo já ter andado; vital: sem ela o mapa mostraria coisa errada
  V3.animar = (fn, fim, vital) => (fim ? finais : animacoes).push({fn, vital, falhas: 0});
  /** Roda na hora de desenhar, com a câmera já no lugar: é onde se escolhe o que vai para a placa de vídeo (V3.naVista já vale para este quadro). */
  V3.aoDesenhar = fn => noQuadro.push({fn, vital: true, falhas: 0});
  /** Roda a cada vez que a tela se renova e o galpão não desenha (parado, ele desenha metade das vezes): é para o que anda por cima da imagem, fora dela, e precisa correr liso (js/rotulos.js). */
  V3.entreQuadros = fn => entre.push({fn, falhas: 0});
  V3.picaveis = [];                                                              // {objetos: [mesh], resolver(hit) → coisa clicada}

  // ===================== texturas e materiais =====================
  let aniso = 1;
  // O pincel de toda pintura que vira textura. willReadFrequently guarda a pintura na memória do computador, e não na da placa de vídeo: se a placa
  // solta a página (outro aplicativo na frente, computador que dormiu), o chão, as caixas e as placas continuam pintados quando ela volta.
  V3.pincel = c => c.getContext('2d', {willReadFrequently: true});
  V3.tela = (w, h, f, o = {}) => {                                                // textura desenhada num canvas
    const c = document.createElement('canvas'); c.width = w; c.height = h; f(V3.pincel(c), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = o.dado ? THREE.LinearEncoding : THREE.sRGBEncoding; t.anisotropy = aniso;
    if (o.repete) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  V3.caixaR = (g, x, y, w, h, r) => {                                            // retângulo de cantos redondos no canvas
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  };
  V3.fonte = (peso, px, familia = '"Barlow Condensed"') => `${peso} ${px}px ${familia}`;
  V3.placaFonte = px => `900 ${px}px Archivo, "Barlow Condensed", sans-serif`;     // a letra grossa das placas e do chão
  V3.mat = (cor, o) => new THREE.MeshStandardMaterial(Object.assign({color: cor, roughness: 0.7, metalness: 0, envMapIntensity: 0.6}, o));

  function paleta() {
    const m = V3.mat;
    V3.M = {
      // materiais "pintados": a cor vem de cada peça do montador (V3.obra)
      tinta: m('#ffffff', {vertexColors: true, roughness: 0.62}),
      fosco: m('#ffffff', {vertexColors: true, roughness: 0.92, envMapIntensity: 0.35}),
      lustro: m('#ffffff', {vertexColors: true, roughness: 0.28, envMapIntensity: 0.9}),
      metal: m('#ffffff', {vertexColors: true, roughness: 0.38, metalness: 0.72, envMapIntensity: 1}),
      vidro: m('#0a1020', {roughness: 0.06, metalness: 0.4, envMapIntensity: 1.6}),
      filme: m('#ffffff', {roughness: 0.12, metalness: 0, transparent: true, opacity: 0.16, envMapIntensity: 1.5, depthWrite: false}),
    };
    V3.tex = {
      faixa: V3.tela(256, 64, (g, w, h) => {                                      // zebrado amarelo e preto (repete na horizontal)
        g.fillStyle = '#f5c71a'; g.fillRect(0, 0, w, h); g.fillStyle = '#15171c';
        for (let x = -h; x < w + h; x += 64) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 32 + h, 0); g.lineTo(x + h, 0); g.closePath(); g.fill(); }
      }, {repete: true}),
    };
    V3.M.faixa = m('#ffffff', {map: V3.tex.faixa, roughness: 0.55});
  }

  // Material de quem atravessa uma passagem: do lado de fora da parede cada ponto vai se desfazendo, até sumir de vez a 3,7 dela.
  // frente: e o que está para trás desta linha (z) vai ficando da cor do escuro lá de fora, até sumir nele 8 depois. É de lá que vêm os veículos.
  V3.queSome = (m, frente) => {
    const antes = m.onBeforeCompile, {X0, X1} = V3.CASA; m.customProgramCacheKey = () => 'some ' + frente + antes.toString();
    m.onBeforeCompile = (s, r) => {
      antes.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q = vec4( transformed, 1.0 );
        #ifdef USE_INSTANCING
          q = instanceMatrix * q;
        #endif
        vMundo = ( modelMatrix * q ).xyz; }`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <clipping_planes_fragment>', `float fora = ( max( ${X0.toFixed(2)} - vMundo.x, vMundo.x - ${X1.toFixed(2)} ) - 0.3 ) / 3.4;
        if ( fora > 0.0 && fora > fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) ) discard;`);
      if (frente !== undefined) { s.uniforms.noite = {value: V3.fora.color}; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 noite;').replace('#include <encodings_fragment>', `gl_FragColor.rgb = mix( gl_FragColor.rgb, noite, smoothstep( 0.0, 8.0, ${frente.toFixed(2)} - vMundo.z ) );\n#include <encodings_fragment>`); }
    }; return m;
  };

  // ===================== formas: nada tem quina viva (o arredondado é em medida de verdade, não estica com a peça) =====================
  const E = new THREE.Euler(), Q = new THREE.Quaternion(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3();
  V3.mtx = (x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => {        // posição, giro (y, depois x e z) e tamanho
    E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E);
    return new THREE.Matrix4().compose(P3.set(x, y, z), Q, S3.set(sx, sy, sz));
  };
  V3.ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const malha = (pos, nor, ind, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (nor) g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ind); if (!nor) g.computeVertexNormals(); return g; };
  V3.malha = malha;
  // Molde do bloco: 6 faces, 12 quinas e 8 cantos (cada canto é um oitavo de esfera dividido em n)
  const moldes = new Map();
  function molde(n) {
    if (moldes.has(n)) return moldes.get(n);
    const dir = [], canto = [], ind = [], onde = {}, V = (c, i, j) => onde[c * 100 + i * 10 + j];
    for (let c = 0; c < 8; c++) { const s = [c & 1 ? 1 : -1, c & 2 ? 1 : -1, c & 4 ? 1 : -1]; for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const k = n - i - j, l = Math.hypot(i, j, k); onde[c * 100 + i * 10 + j] = dir.length / 3; dir.push(s[0] * i / l, s[1] * j / l, s[2] * k / l); canto.push(...s); } }
    const p = v => [0, 1, 2].map(k => canto[v * 3 + k] * 0.3 + dir[v * 3 + k] * 0.2);
    const tri = (a, b, c) => { const A = p(a), B = p(b), C = p(c), u = B.map((v, k) => v - A[k]), w = C.map((v, k) => v - A[k]), x = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; let d = 0; for (const v of [a, b, c]) for (let k = 0; k < 3; k++) d += x[k] * dir[v * 3 + k]; if (d >= 0) ind.push(a, b, c); else ind.push(a, c, b); };
    const quad = (a, b, c, d) => { tri(a, b, c); tri(b, d, c); };                  // a b / c d
    for (let c = 0; c < 8; c++) for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { tri(V(c, i, j), V(c, i + 1, j), V(c, i, j + 1)); if (i + j + 2 <= n) tri(V(c, i + 1, j), V(c, i + 1, j + 1), V(c, i, j + 1)); }
    const borda = [t => [0, t], t => [t, 0], t => [t, n - t]], ponta = [[n, 0], [0, n], [0, 0]];
    for (let a = 0; a < 3; a++) for (let c = 0; c < 8; c++) { if (c & (1 << a)) continue; const e = c | (1 << a); for (let t = 0; t < n; t++) quad(V(c, ...borda[a](t)), V(e, ...borda[a](t)), V(c, ...borda[a](t + 1)), V(e, ...borda[a](t + 1))); }
    for (let a = 0; a < 3; a++) for (const s of [0, 1 << a]) { const [b, d] = [0, 1, 2].filter(k => k !== a).map(k => 1 << k); quad(V(s, ...ponta[a]), V(s | b, ...ponta[a]), V(s | d, ...ponta[a]), V(s | b | d, ...ponta[a])); }
    const m = {dir, canto, ind, n: dir.length / 3}; moldes.set(n, m); return m;
  }
  const raioDe = (w, h, d, b) => Math.min(b === undefined ? 0.05 : b, Math.min(w, h, d) * 0.46);
  V3.bloco3 = (w, h, d, b, n) => {                                               // geometria avulsa de um bloco arredondado
    const r = raioDe(w, h, d, b), m = molde(n || (r > 0.2 ? 4 : r > 0.09 ? 3 : r > 0.055 ? 2 : 1)), pos = [], mx = [w / 2 - r, h / 2 - r, d / 2 - r];
    for (let i = 0; i < m.n * 3; i++) pos.push(m.canto[i] * mx[i % 3] + m.dir[i] * r); return malha(pos, m.dir.slice(), m.ind.slice());
  };
  // Contorno de um retângulo de cantos redondos: [x, z, nx, nz] em volta
  V3.contorno = (w, d, r, n = 5) => { r = Math.min(r, w / 2 - 1e-4, d / 2 - 1e-4); const l = []; for (let q = 0; q < 4; q++) { const cx = (q === 0 || q === 3 ? 1 : -1) * (w / 2 - r), cz = (q < 2 ? 1 : -1) * (d / 2 - r); for (let i = 0; i <= n; i++) { const a = (q + i / n) * Math.PI / 2, c = Math.cos(a), s = Math.sin(a); l.push([cx + c * r, cz + s * r, c, s]); } } return l; };
  // Laje: um contorno com altura e a borda de cima (e a de baixo) arredondada. Placas, tampos, bases, plaquinhas.
  V3.laje = (cont, h, b = 0.04, o = {}) => {
    const N = cont.length, pos = [], nor = [], ind = [], nb = b > 0.07 ? 3 : 2, cam = [], bi = o.baixo === false ? 0 : b;
    if (bi) for (let i = 0; i <= nb; i++) { const a = (1 - i / nb) * Math.PI / 2; cam.push([bi * (1 - Math.sin(a)), bi * (1 - Math.cos(a)), -Math.sin(a), Math.cos(a)]); } else cam.push([0, 0, 0, 1]);
    for (let i = 0; i <= nb; i++) { const a = i / nb * Math.PI / 2; cam.push([h - b * (1 - Math.sin(a)), b * (1 - Math.cos(a)), Math.sin(a), Math.cos(a)]); }
    for (const [y, inset, ny, nl] of cam) for (const [x, z, nx, nz] of cont) { pos.push(x - nx * inset, y, z - nz * inset); nor.push(nx * nl, ny, nz * nl); }
    for (let k = 0; k < cam.length - 1; k++) for (let i = 0; i < N; i++) { const a = k * N + i, c = k * N + (i + 1) % N; ind.push(a, a + N, c, c, a + N, c + N); }
    const tampa = (k, s) => { const c = pos.length / 3; pos.push(0, cam[k][0], 0); nor.push(0, s, 0); for (let i = 0; i < N; i++) { const a = k * N + i, e = k * N + (i + 1) % N; if (s > 0) ind.push(c, e, a); else ind.push(c, a, e); } };
    tampa(cam.length - 1, 1); if (o.baixo !== false) tampa(0, -1); return malha(pos, nor, ind);
  };
  // Tubo dobrado: segue os pontos e faz a curva de verdade em cada dobra
  V3.dobrado = (pts, r, seg = 8, raio = 0.2, passos = 4, tampas = true) => {
    const v = pts.map(p => new THREE.Vector3(...p)), c = [v[0].clone()];
    for (let i = 1; i < v.length - 1; i++) {
      const a = v[i - 1].clone().sub(v[i]), b = v[i + 1].clone().sub(v[i]), la = a.length(), lb = b.length(); a.normalize(); b.normalize(); const ang = Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1)); if (ang > 3.1) continue;
      const t = Math.min(raio / Math.tan(ang / 2), la * 0.49, lb * 0.49), R = t * Math.tan(ang / 2), meio = a.clone().add(b).normalize(), cen = v[i].clone().addScaledVector(meio, R / Math.sin(ang / 2)), p0 = v[i].clone().addScaledVector(a, t).sub(cen), p1 = v[i].clone().addScaledVector(b, t).sub(cen), eixo = p0.clone().cross(p1).normalize(), arco = Math.PI - ang;
      for (let k = 0; k <= passos; k++) c.push(p0.clone().applyAxisAngle(eixo, arco * k / passos).add(cen));
    }
    c.push(v[v.length - 1].clone());
    const pos = [], nor = [], ind = [], T = c.map((p, i) => (i === 0 ? c[1].clone().sub(p) : i === c.length - 1 ? p.clone().sub(c[i - 1]) : c[i + 1].clone().sub(p).normalize().add(p.clone().sub(c[i - 1]).normalize())).normalize());
    let n = Math.abs(T[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0); n.sub(T[0].clone().multiplyScalar(n.dot(T[0]))).normalize();
    c.forEach((p, i) => { if (i) { const q = new THREE.Quaternion().setFromUnitVectors(T[i - 1], T[i]); n.applyQuaternion(q); } const b = T[i].clone().cross(n); for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI * 2, co = Math.cos(a), si = Math.sin(a), x = n.x * co + b.x * si, y = n.y * co + b.y * si, z = n.z * co + b.z * si; pos.push(p.x + x * r, p.y + y * r, p.z + z * r); nor.push(x, y, z); } });
    for (let i = 0; i < c.length - 1; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg; ind.push(a, b, a + seg, b, b + seg, a + seg); }
    if (tampas) for (const [i, s] of [[0, -1], [c.length - 1, 1]]) { const m = pos.length / 3; pos.push(c[i].x + T[i].x * s * r * 0.5, c[i].y + T[i].y * s * r * 0.5, c[i].z + T[i].z * s * r * 0.5); nor.push(T[i].x * s, T[i].y * s, T[i].z * s); for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg; if (s > 0) ind.push(m, a, b); else ind.push(m, b, a); } }
    return malha(pos, nor, ind);
  };
  // Peça torneada: perfil [raio, altura]; onde o perfil dobra muito, a quina fica marcada
  V3.torno = (pts, seg = 20) => {
    const pos = [], nor = [], ind = [], tr = []; for (let i = 1; i < pts.length; i++) { const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], l = Math.hypot(dx, dy) || 1; tr.push([dy / l, -dx / l]); }
    for (let i = 0; i < tr.length; i++) { const na = i && tr[i][0] * tr[i - 1][0] + tr[i][1] * tr[i - 1][1] > 0.35 ? [tr[i][0] + tr[i - 1][0], tr[i][1] + tr[i - 1][1]] : tr[i], nb = i < tr.length - 1 && tr[i][0] * tr[i + 1][0] + tr[i][1] * tr[i + 1][1] > 0.35 ? [tr[i][0] + tr[i + 1][0], tr[i][1] + tr[i + 1][1]] : tr[i], b = pos.length / 3;
      for (const [p, n] of [[pts[i], na], [pts[i + 1], nb]]) { const l = Math.hypot(...n) || 1; for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pos.push(p[0] * c, p[1], p[0] * s); nor.push(n[0] / l * c, n[1] / l, n[0] / l * s); } }
      for (let k = 0; k < seg; k++) { const a = b + k, c = a + seg + 1; if (pts[i][0] > 1e-5) ind.push(a, c, a + 1); if (pts[i + 1][0] > 1e-5) ind.push(a + 1, c, c + 1); } }
    return malha(pos, nor, ind);
  };
  // Perfil puxado ao longo de um caminho: telha, lâmina de portão, defensa. pts = [a, b] (o lado de fora fica à esquerda
  // de quem anda por eles); quadros = [origem, eixo de a, eixo de b] em cada parada do caminho
  V3.varrer = (pts, quadros) => {
    const pos = [], nor = [], ind = [], tr = [], soma = (o, u, v, a, b) => [0, 1, 2].map(k => o[k] + u[k] * a + v[k] * b); for (let i = 1; i < pts.length; i++) { const da = pts[i][0] - pts[i - 1][0], db = pts[i][1] - pts[i - 1][1], l = Math.hypot(da, db) || 1; tr.push([-db / l, da / l]); }
    const mole = (i, j) => { const a = tr[i], b = tr[j]; if (!b || a[0] * b[0] + a[1] * b[1] < 0.55) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
    for (let i = 0; i < tr.length; i++) {
      const na = mole(i, i - 1), nb = mole(i, i + 1), b0 = pos.length / 3; for (const [o, u, v] of quadros) { pos.push(...soma(o, u, v, ...pts[i]), ...soma(o, u, v, ...pts[i + 1])); nor.push(...soma([0, 0, 0], u, v, ...na), ...soma([0, 0, 0], u, v, ...nb)); }
      const P = k => pos.slice((b0 + k) * 3, (b0 + k) * 3 + 3), A = P(0), B = P(1), C = P(2), p = B.map((q, k) => q - A[k]), q = C.map((w, k) => w - A[k]), N = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], vira = N[0] * nor[b0 * 3] + N[1] * nor[b0 * 3 + 1] + N[2] * nor[b0 * 3 + 2] < 0;
      for (let k = 0; k < quadros.length - 1; k++) { const a = b0 + k * 2; if (vira) ind.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else ind.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    return malha(pos, nor, ind);
  };
  V3.junta = geos => {                                                           // várias geometrias numa só
    const pos = [], nor = [], cor = [], uv = [], ind = []; let b = 0; const tc = geos.some(g => g.attributes.color), tu = geos.every(g => g.attributes.uv);
    for (const g of geos) { const n = g.attributes.position.count; for (const v of g.attributes.position.array) pos.push(v); for (const v of g.attributes.normal.array) nor.push(v); if (tc) { if (g.attributes.color) for (const v of g.attributes.color.array) cor.push(v); else for (let i = 0; i < n * 3; i++) cor.push(1); } if (tu) for (const v of g.attributes.uv.array) uv.push(v); if (g.index) for (const v of g.index.array) ind.push(b + v); else for (let i = 0; i < n; i++) ind.push(b + i); b += n; }
    const g = malha(pos, nor, ind, tu ? uv : null); if (tc) g.setAttribute('color', new THREE.Float32BufferAttribute(cor, 3)); return g;
  };
  // Malha pronta de modelos.js (pessoa, sacos, caminhão…): vem compacta, em texto
  const abrir = (t, Tipo) => { const b = atob(t), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Tipo(u.buffer); };
  const prontos = {};
  V3.modelo = nome => {
    if (prontos[nome]) return prontos[nome];
    const m = window.MODELOS[nome], g = new THREE.BufferGeometry(), q = abrir(m.pos, Uint16Array), pos = new Float32Array(m.n * 3); for (let i = 0; i < pos.length; i++) pos[i] = m.min[i % 3] + (m.max[i % 3] - m.min[i % 3]) * q[i] / 65535;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(abrir(m.nor, Int8Array), v => v / 127), 3)); g.setAttribute('ao', new THREE.BufferAttribute(Float32Array.from(abrir(m.ao, Uint8Array), v => v / 255), 1)); g.setAttribute('peca', new THREE.BufferAttribute(Float32Array.from(abrir(m.id, Uint8Array)), 1));
    if (m.si) { g.setAttribute('skinIndex', new THREE.BufferAttribute(Uint16Array.from(abrir(m.si, Uint8Array)), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(Float32Array.from(abrir(m.sw, Uint8Array), v => v / 255), 4)); }
    g.setIndex(new THREE.BufferAttribute(m.n > 65535 ? abrir(m.ind, Uint32Array) : abrir(m.ind, Uint16Array), 1)); g.juntas = m.juntas; prontos[nome] = g; return g;
  };
  V3.pintar = (g, cores, forte = 0.75) => {                                      // cor de cada peça do modelo, já com as dobras escurecidas
    g = g.clone(); const n = g.attributes.position.count, a = g.attributes.ao, p = g.attributes.peca, c = new Float32Array(n * 3), cs = cores.map(x => new THREE.Color(x));
    for (let i = 0; i < n; i++) { const q = cs[p.getX(i)] || cs[0], k = 1 - forte * (1 - a.getX(i)); c[i * 3] = q.r * k; c[i * 3 + 1] = q.g * k; c[i * 3 + 2] = q.b * k; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
  };

  V3.so = (g, quais) => {                                                        // só algumas peças de um modelo (o vidro, por exemplo, leva outro material)
    const q = new Set(quais), p = g.attributes.peca, ind = []; for (let i = 0; i < g.index.count; i += 3) if (q.has(Math.round(p.getX(g.index.getX(i))))) ind.push(g.index.getX(i), g.index.getX(i + 1), g.index.getX(i + 2)); const n = g.clone(); n.setIndex(ind); return n;
  };

  // ===================== montador: milhares de peças viram um desenho só por material =====================
  // const o = V3.obra('nome'); o.cubo('#cor', x, y, z, w, h, d, {ry, b: raio da quina}); o.em(x, y, z, ry, () => {...peças no lugar novo...})
  // As peças entram num mesmo objeto, com a cor em cada vértice. Fechado depois de todos os módulos.
  V3.geo = {cub: new THREE.BoxGeometry(1, 1, 1), esf: new THREE.SphereGeometry(1, 20, 14), esfLeve: new THREE.SphereGeometry(1, 10, 7)};
  const obras = new Map(), regioes = [], poucos = n => V3.fraco ? Math.max(6, Math.round(n * 0.7)) : n;       // no celular, peças redondas com menos lados
  class Obra {
    constructor(nome, material, o) { this.nome = nome; this.material = material; this.sombra = o.sombra !== false; this.pai = o.pai || null; this.pos = []; this.nor = []; this.cor = []; this.ind = []; this.partes = []; this.pilha = [new THREE.Matrix4()]; }
    get m() { return this.pilha[this.pilha.length - 1]; }
    em(x, y, z, ry, f, s = 1, rx = 0, rz = 0) { this.pilha.push(new THREE.Matrix4().multiplyMatrices(this.m, V3.mtx(x, y, z, ry, s, s, s, rx, rz))); f(); this.pilha.pop(); return this; }
    vert(e, x, y, z, nx, ny, nz, c) {                                            // um ponto já levado para o lugar dele (e = elementos da matriz)
      this.pos.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
      const a = e[0] * nx + e[4] * ny + e[8] * nz, b = e[1] * nx + e[5] * ny + e[9] * nz, d = e[2] * nx + e[6] * ny + e[10] * nz, l = Math.sqrt(a * a + b * b + d * d) || 1; this.nor.push(a / l, b / l, d / l); this.cor.push(c.r, c.g, c.b);
    }
    parte(i0, p0) {                                                              // anota a peça que acabou de entrar: de onde a onde vai, onde fica e de que tamanho é
      const P = this.pos, a = [1e9, 1e9, 1e9], z = [-1e9, -1e9, -1e9]; for (let i = p0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { const v = P[i + k]; if (v < a[k]) a[k] = v; if (v > z[k]) z[k] = v; }
      this.partes.push({i0, n: this.ind.length - i0, x: (a[0] + z[0]) / 2, y: (a[1] + z[1]) / 2, z: (a[2] + z[2]) / 2, r: Math.hypot(z[0] - a[0], z[1] - a[1], z[2] - a[2]) / 2}); return this;
    }
    geo(g, cor, local) {
      const i0 = this.ind.length, p0 = this.pos.length;
      const M = new THREE.Matrix4().multiplyMatrices(this.m, local), N = new THREE.Matrix3().getNormalMatrix(M), p = g.attributes.position, n = g.attributes.normal, b = this.pos.length / 3;
      const c = cor && cor.isColor ? cor : new THREE.Color(cor || '#ffffff'), vc = g.attributes.color;
      for (let i = 0; i < p.count; i++) {
        P3.fromBufferAttribute(p, i).applyMatrix4(M); this.pos.push(P3.x, P3.y, P3.z);
        P3.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); this.nor.push(P3.x, P3.y, P3.z);
        if (vc) this.cor.push(vc.getX(i) * c.r, vc.getY(i) * c.g, vc.getZ(i) * c.b); else this.cor.push(c.r, c.g, c.b);
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) this.ind.push(b + g.index.getX(i)); else for (let i = 0; i < p.count; i++) this.ind.push(b + i);
      return this.parte(i0, p0);
    }
    cubo(cor, x, y, z, w, h, d, o = {}) {                                        // bloco de quinas redondas (b: raio da quina)
      const i0 = this.ind.length, p0 = this.pos.length;
      const r = raioDe(w, h, d, o.b), n = o.n || (r > 0.2 ? 4 : r > 0.09 ? 3 : r > 0.055 ? 2 : 1), t = molde(V3.fraco ? Math.max(1, n - 1) : n), e = new THREE.Matrix4().multiplyMatrices(this.m, V3.mtx(x, y, z, o.ry || 0, 1, 1, 1, o.rx || 0, o.rz || 0)).elements, c = cor && cor.isColor ? cor : new THREE.Color(cor), b = this.pos.length / 3, X = w / 2 - r, Y = h / 2 - r, Z = d / 2 - r, D = t.dir, C = t.canto;
      for (let i = 0; i < t.n * 3; i += 3) this.vert(e, C[i] * X + D[i] * r, C[i + 1] * Y + D[i + 1] * r, C[i + 2] * Z + D[i + 2] * r, D[i], D[i + 1], D[i + 2], c);
      for (const i of t.ind) this.ind.push(b + i); return this.parte(i0, p0);
    }
    laje(cor, x, y, z, w, h, d, o = {}) { return this.geo(V3.laje(V3.contorno(w, d, o.rc === undefined ? 0.16 : o.rc, V3.fraco ? Math.min(3, o.nc || 3) : o.nc || 5), h, o.b === undefined ? Math.min(0.045, h * 0.45) : o.b, o), cor, V3.mtx(x, y - h / 2, z, o.ry || 0, 1, 1, 1, o.rx || 0, o.rz || 0)); }   // chapa de cantos redondos, centrada
    // cilindro em pé: r é o raio de baixo e r2 a proporção do raio de cima; eixo 'x' ou 'z' deita a peça; a borda das tampas é boleada
    cil(cor, x, y, z, r, h, o = {}) {
      const i0 = this.ind.length, p0 = this.pos.length;
      const seg = poucos(o.seg || 16), R2 = r * (o.r2 === undefined ? 1 : o.r2), k = (o.rz2 || r) / r, bo = Math.min(o.b === undefined ? 0.035 : o.b, h * 0.4, r * 0.4, R2 * 0.4), c = cor && cor.isColor ? cor : new THREE.Color(cor), b = this.pos.length / 3, H = h / 2;
      const e = new THREE.Matrix4().multiplyMatrices(this.m, V3.mtx(x, y, z, o.ry || 0, 1, 1, 1, o.eixo === 'z' ? Math.PI / 2 : o.rx || 0, o.eixo === 'x' ? Math.PI / 2 : o.rz || 0)).elements;
      for (const [ra, yy, nr, ny] of [[r - bo, -H, 0, -1], [r, -H + bo, 1, 0], [R2, H - bo, 1, 0], [R2 - bo, H, 0, 1]]) for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, co = Math.cos(a), si = Math.sin(a); this.vert(e, co * ra, yy, si * ra * k, co * nr, ny, si * nr, c); }
      this.vert(e, 0, -H, 0, 0, -1, 0, c); this.vert(e, 0, H, 0, 0, 1, 0, c); const m0 = b + seg * 4;
      for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; for (let q = 0; q < 3; q++) { const a = b + q * seg; this.ind.push(a + i, a + seg + i, a + j, a + j, a + seg + i, a + seg + j); } this.ind.push(m0, b + i, b + j, m0 + 1, b + seg * 3 + j, b + seg * 3 + i); }
      return this.parte(i0, p0);
    }
    esf(cor, x, y, z, r, o = {}) { return this.geo(o.leve ? V3.geo.esfLeve : V3.geo.esf, cor, V3.mtx(x, y, z, o.ry || 0, r, o.h || r, o.d || r)); }
    tubo(cor, a, b, r, seg = 10) {                                               // tubo reto entre dois pontos [x, y, z], com a ponta boleada
      const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(); if (l < 1e-4) return this;
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      this.pilha.push(new THREE.Matrix4().multiplyMatrices(this.m, new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)))); this.cil(cor, 0, 0, 0, r, l, {seg, b: r * 0.35}); this.pilha.pop(); return this;
    }
    dobrado(cor, pts, r, o = {}) { return this.geo(V3.dobrado(pts, r, poucos(o.seg || 10), o.raio === undefined ? 0.2 : o.raio, V3.fraco ? Math.min(3, o.passos || 3) : o.passos || 4), cor, V3.ZERO0); }
    /** O mesmo que malha(), dividido por região: o que está fora da tela não se desenha e, de longe, as miudezas (parafuso, pé, tubinho) também não. */
    malhas() {
      const tudo = this.malha(), at = tudo.geometry.attributes, I = this.ind; if (I.length < 9000 || !this.partes.length) return [tudo];
      const L = 34, celas = new Map(), soltas = I.length - this.partes.reduce((a, p) => a + p.n, 0); if (soltas) return [tudo];
      for (const p of this.partes) { const k = p.r > L * 0.7 ? 'grandes' : Math.floor(p.x / L) + ',' + Math.floor(p.z / L); if (!celas.has(k)) celas.set(k, []); celas.get(k).push(p); }
      return [...celas.values()].map(l => {
        l.sort((a, b) => b.r - a.r); const ind = [], raios = [], ate = [], c = new THREE.Vector3(); let peso = 0, raio = 0;
        for (const p of l) { for (let i = 0; i < p.n; i++) ind.push(I[p.i0 + i]); raios.push(p.r); ate.push(ind.length); c.x += p.x * p.n; c.y += p.y * p.n; c.z += p.z * p.n; peso += p.n; } c.multiplyScalar(1 / peso); for (const p of l) raio = Math.max(raio, Math.hypot(p.x - c.x, p.y - c.y, p.z - c.z) + p.r);
        const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(at.position.count > 65535 ? new THREE.Uint32BufferAttribute(ind, 1) : new THREE.Uint16BufferAttribute(ind, 1)); g.boundingSphere = new THREE.Sphere(c, raio);
        const o = new THREE.Mesh(g, this.material); o.name = tudo.name; o.castShadow = this.sombra; o.receiveShadow = true; regioes.push({o, raios, ate, c, raio, n: ate.length}); return o;
      });
    }
    malha() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.cor, 3));
      g.setIndex(this.pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.ind, 1) : new THREE.Uint16BufferAttribute(this.ind, 1));
      const o = new THREE.Mesh(g, this.material); o.name = 'obra:' + this.nome; o.castShadow = this.sombra; o.receiveShadow = true; return o;
    }
  }
  V3.ZERO0 = new THREE.Matrix4();                                                // no lugar, sem mexer
  V3.obra = (nome, material, o = {}) => { material = material || V3.M.tinta; const k = nome + '|' + material.uuid; if (!obras.has(k)) obras.set(k, new Obra(nome, material, o)); return obras.get(k); };
  V3.avulsa = (material, f, o = {}) => { const b = new Obra('avulsa', material || V3.M.tinta, o); f(b); return b.malha(); };   // um objeto só, que pode se mexer
  V3.geoDe = f => { const b = new Obra('geo', V3.M.tinta, {}); f(b); return b.malha().geometry; };   // geometria com cor nos vértices, para lotes

  // Lotes: a mesma peça repetida muitas vezes (InstancedMesh). V3.lote(nome, geo, material).add(matriz, cor, {pele})
  // o.longe = a mesma peça com menos pontos: até o.lim da câmera entra a completa; mais longe, e na sombra, entra a leve (o.matLonge: com outro
  // material). o.ermo = a mais simples de todas, para quando o lote inteiro está tão longe que cada peça tem poucos pontos na tela (a visão geral).
  const lotes = new Map(), niveis = []; let olho = '';
  V3.lote = (nome, geo, material, o = {}) => {
    if (lotes.has(nome)) return lotes.get(nome);
    const l = {nome, geo, material, longe: o.longe, matLonge: o.matLonge, ermo: o.ermo, lim: o.lim || (V3.fraco ? 18 : 30), sombra: o.sombra !== false, ms: [], cores: [], peles: [], im: null,
      add(m, cor, pele) { this.ms.push(m); this.cores.push(cor ? new THREE.Color(cor) : null); this.peles.push(pele); return this; }};
    lotes.set(nome, l); return l;
  };
  V3.sorte = i => { const x = Math.sin(i * 12.9898 + 4.137) * 43758.5453; return x - Math.floor(x); };
  V3.instanciar = (geo, material, n, comPele) => {                               // InstancedMesh; comPele: cada peça escolhe um quadro da textura
    if (comPele) { geo = geo.clone(); const p = new Float32Array(n * 4); for (let i = 0; i < n; i++) { p[i * 4 + 2] = V3.sorte(i * 2 + 1); p[i * 4 + 3] = V3.sorte(i * 2 + 2); } geo.setAttribute('pele', new THREE.InstancedBufferAttribute(p, 4)); }   // quadro (x, y), sorte da forma e do tom
    const im = new THREE.InstancedMesh(geo, material, n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; return im;
  };
  function fecharTudo() {
    for (const l of lotes.values()) {
      const n = l.ms.length, comPele = l.peles.some(p => p), comCor = l.cores.some(Boolean), branca = new THREE.Color('#ffffff'), tom = comPele && Float32Array.from({length: n * 2}, (_, k) => V3.sorte(k + 1)); if (!n) continue;      // tom: a forma e o tom são da peça, e vão com ela para qualquer lugar da lista
      const por = (im, k, i) => { im.setMatrixAt(k, l.ms[i]); if (comCor) im.setColorAt(k, l.cores[i] || branca); if (comPele) { const q = l.peles[i] || [0, 0]; im.geometry.attributes.pele.setXYZW(k, q[0], q[1], tom[i * 2], tom[i * 2 + 1]); } };
      const novo = (geo, mat) => { const im = V3.instanciar(geo, mat || l.material, n, comPele); for (let i = 0; i < n; i++) por(im, i, i); im.castShadow = l.sombra && !l.longe; im.name = 'lote:' + l.nome; V3.cena.add(im); return im; };
      const escalas = Math.max(...l.ms.map(m => m.getMaxScaleOnAxis())); l.geo.computeBoundingSphere(); const raio = (l.geo.boundingSphere.radius + l.geo.boundingSphere.center.length()) * escalas;
      l.im = novo(l.geo); if (l.sombra && !l.longe && n > 5) { l.im.castShadow = false; const s = new THREE.InstancedMesh(l.geo, new THREE.MeshBasicMaterial(), n); l.ms.forEach((m, i) => s.setMatrixAt(i, m)); s.frustumCulled = false; s.name = 'sombra:' + l.nome; V3.silhueta(s); }      // a sombra tem a lista dela, sempre inteira
      if (l.longe) l.leve = novo(l.longe, l.matLonge); if (l.ermo) { const xs = l.ms.map(m => m.elements[12]), zs = l.ms.map(m => m.elements[14]); V3.porLonge(l.leve, l.longe, l.ermo, [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]); } if (n > 5 || l.longe) niveis.push({l, por, raio, perto: new Uint8Array(n).fill(2)}); if (!l.longe) continue;
      if (l.sombra) { const s = new THREE.InstancedMesh(l.longe, new THREE.MeshBasicMaterial(), n); l.ms.forEach((m, i) => s.setMatrixAt(i, m)); s.frustumCulled = false; s.name = 'sombra:' + l.nome; V3.silhueta(s); }
    }
    for (const b of obras.values()) if (b.ind.length) (b.pai || V3.cena).add(...b.malhas());
    obras.clear();
  }

  // O que a câmera vê, com folga dos lados. naVista(x, y, z, raio): dá para ver alguma coisa ali, ou quase? justo: true, para quem escolhe o que vai
  // para a placa de vídeo a cada quadro: a folga é só o que a câmera anda sem que nivelar() refaça a escolha.
  const vista = new THREE.Frustum(), justa = new THREE.Frustum(), _p = new THREE.Matrix4(), _b = new THREE.Sphere(), _v = new THREE.Vector3(); V3.naVista = (x, y, z, r = 1, justo) => { _b.center.set(x, y, z); _b.radius = r + (justo ? 0.6 : 3.5); return (justo ? justa : vista).intersectsSphere(_b); };
  V3.olhou = 0;                                                                  // muda a cada vez que a câmera saiu do lugar e a escolha foi refeita
  V3.ermo = 1e9;                                                                 // a partir desta distância (V3.longeDaCamera), 40 cm têm 16 pontos da tela ou menos: basta a peça mais simples
  /** Uma malha que troca de geometria quando a área dela inteira, [x0, z0, x1, z1], está além de V3.ermo. */
  const trocas = []; V3.porLonge = (im, perto, longe, area) => { trocas.push({im, perto, longe, area}); };
  V3.regioes = regioes; V3.nivelar = () => { olho = ''; nivelar(); };             // de novo, mesmo com a câmera parada
  function nivelar() {                                                           // quem está perto da câmera passa para a peça completa, quem está longe para a leve, e quem está fora da tela não se desenha
    const c = V3.cam, e = c.quaternion, w = c.view && c.view.enabled ? c.view : {offsetX: 0, offsetY: 0}, k = [c.position.x, c.position.y, c.position.z, c.fov, e.x * 30, e.y * 30, e.z * 30, e.w * 30, c.aspect * 5, c.near, w.offsetX / 30, w.offsetY / 30].map(v => v.toFixed(1)).join() + (V3.detalhe || 1); if (k === olho) return; olho = k; V3.olhou++;
    c.updateMatrixWorld(); for (const [f, k] of [[vista, 0.8], [justa, 0.94]]) { _p.copy(c.projectionMatrix); for (const q of [0, 4, 8, 12]) { _p.elements[q] *= k; _p.elements[q + 1] *= k; } f.setFromProjectionMatrix(_p.multiply(c.matrixWorldInverse)); }
    const ermo = V3.ermo = innerHeight * V3.nitidez * 0.09 * (V3.detalhe || 1); for (const {im, perto, longe, area: [x0, z0, x1, z1]} of trocas) { const g = V3.longeDaCamera(Math.min(x1, Math.max(x0, c.position.x)), 1, Math.min(z1, Math.max(z0, c.position.z))) > ermo ? longe : perto; if (im.geometry !== g) im.geometry = g; }
    const menor = 1.5 * Math.tan(c.fov * Math.PI / 360) / innerHeight / (V3.detalhe || 1);      // de que tamanho é, a um passo de distância, uma peça de um ponto e meio na tela
    for (const {o, raios, ate, c: m, raio, n} of regioes) {
      const d = Math.max(0.1, _v.copy(m).applyMatrix4(o.matrixWorld).distanceTo(c.position) - raio) * menor; let a = 0, b = n; while (a < b) { const q = (a + b) >> 1; if (raios[q] >= d) a = q + 1; else b = q; } o.geometry.setDrawRange(0, a ? ate[a - 1] : 0);
    }
    for (const {l, por, perto, raio} of niveis) {
      let a = 0, b = 0, mudou = false; for (let i = 0; i < perto.length; i++) { const e = l.ms[i].elements, p = !V3.naVista(e[12], e[13], e[14], raio, true) ? 3 : perto[i] < 2 && !V3.podeTrocar(i) ? perto[i] : !l.leve || V3.longeDaCamera(e[12], e[13], e[14]) < l.lim * (perto[i] === 1 ? 1.1 : 1) * (V3.detalhe || 1) ? 1 : 0; if (p !== perto[i]) { perto[i] = p; mudou = true; } }
      if (!mudou) continue; for (let i = 0; i < perto.length; i++) if (perto[i] !== 3) por(perto[i] ? l.im : l.leve, perto[i] ? a++ : b++, i);
      for (const [im, n] of l.leve ? [[l.im, a], [l.leve, b]] : [[l.im, a]]) { im.count = n; im.visible = n > 0; const M = im.instanceMatrix; M.updateRange.count = n * 16; M.needsUpdate = n > 0; if (im.instanceColor) { im.instanceColor.updateRange.count = n * 3; im.instanceColor.needsUpdate = n > 0; } if (im.geometry.attributes.pele) im.geometry.attributes.pele.needsUpdate = n > 0; }
    }
  }

  // Geometria de cubo arredondado (saco, gaveta, cabeça de equipamento), com a textura inteira na frente e no topo
  V3.redondo = (r = 0.2, n = 4) => {
    const g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, v = new THREE.Vector3(), c = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); c.set(...['x', 'y', 'z'].map(a => THREE.MathUtils.clamp(v[a], -0.5 + r, 0.5 - r))); v.sub(c).normalize().multiplyScalar(r).add(c); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return g;
  };

  // Etiqueta que sempre olha para a câmera (rota da gaiola, avisos). estilo: normal | cam (a caminho) | fora (alerta)
  const medir = document.createElement('canvas').getContext('2d');
  V3.etiqueta = (txt, estilo = 'normal') => {
    medir.font = V3.fonte(800, 84);
    const H = 124, w = Math.ceil(medir.measureText(txt).width) + 44;
    const t = V3.tela(w, H, g => {
      const fundo = estilo === 'cam' ? '#FFE600' : estilo === 'fora' ? '#FF7A00' : '#2D3277';
      g.fillStyle = 'rgba(0,0,0,.28)'; V3.caixaR(g, 4, 8, w - 8, H - 12, 20); g.fill();
      V3.caixaR(g, 2, 2, w - 4, H - 14, 20); g.fillStyle = fundo; g.fill();
      g.save(); V3.caixaR(g, 2, 2, w - 4, H - 14, 20); g.clip(); g.fillStyle = estilo === 'normal' ? '#FFE600' : 'rgba(0,0,0,.2)'; g.fillRect(0, H - 26, w, 14); g.restore();
      g.font = V3.fonte(800, 84); g.fillStyle = estilo === 'cam' ? '#17191E' : '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, (H - 14) / 2 + 2);
    });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map: t, transparent: true, depthWrite: false, toneMapped: false}));
    s.userData.r = w / H; s.renderOrder = 6;
    return s;
  };

  // ===================== montar: motor, luz, câmera, módulos e o quadro a quadro =====================
  // Reflexos de galpão: teto escuro com fileiras de luminárias de LED e claraboias, paredes claras. Dá o brilho do
  // concreto polido e dos metais.
  function reflexos(ren) {
    const s = new THREE.Scene(), luz = (cor, k, x, y, z, w, h, d) => { const m = new THREE.MeshBasicMaterial({color: cor}); m.color.multiplyScalar(k); const o = new THREE.Mesh(V3.geo.cub, m); o.position.set(x, y, z); o.scale.set(w, h, d); s.add(o); };
    const sala = new THREE.Mesh(V3.geo.cub, [0.4, 0.4, 0.16, 0.5, 0.38, 0.44].map(k => { const m = new THREE.MeshBasicMaterial({side: THREE.BackSide}); m.color.setRGB(k * 0.97, k, k * 1.05); return m; }));
    sala.scale.set(60, 22, 50); sala.position.y = 9; s.add(sala);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) luz('#fffaf2', 8.6, i * 11, 18.6, j * 9.5, 4.6, 0.3, 1.3);
    for (const x of [-19, 19]) luz('#dfe9ff', 3, x, 19.4, 0, 3, 0.2, 42);
    luz('#eaf1ff', 1.4, 0, 9, 24.4, 50, 9, 0.2);
    const pm = new THREE.PMREMGenerator(ren), t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
  }

  // Silhueta: uma peça simples que só existe na hora de fazer a sombra (a peça detalhada fica com castShadow desligado).
  const silhuetas = [];
  V3.silhueta = o => { o.castShadow = true; o.receiveShadow = false; o.visible = false; silhuetas.push(o); V3.cena.add(o); return o; };
  // De perto, a peça detalhada; de longe, a leve. Distância já descontada a lente (a da planta de cima é bem fechada).
  // No passeio já se sabe por onde ela vai passar: V3.passaPor são os pontos da parte calma que vem, ou da que está acontecendo (V3.devagar), e vale o mais
  // perto deles. As peças se trocam no meio da corrida de um setor para o outro, no pico da velocidade e umas de cada vez (V3.solta vai de 0 a 1). Na parte
  // calma, com a câmera girando devagar ali dentro, quem já está na tela não troca: nada pisca na frente de quem olha.
  V3.devagar = false; V3.passaPor = null; V3.antecipa = 0.5; V3.solta = 1; V3.podeTrocar = i => V3.solta >= 1 || V3.sorte(i) < V3.solta;
  V3.longeDaCamera = (x, y, z) => {
    const c = V3.cam, p = c.position; let d = Math.hypot(p.x - x, p.y - y, p.z - z);
    if (V3.passaPor) { let v = 1e9; for (const q of V3.passaPor) v = Math.min(v, Math.hypot(q[0] - x, q[1] - y, q[2] - z)); v = Math.max(v, d * V3.antecipa); d = V3.devagar ? v : Math.min(d, v); }      // antecipa: de longe ainda não é hora
    return d * Math.tan(c.fov * Math.PI / 360) * 2.904;
  };

  // Sombra de verdade: nítida onde o objeto encosta e cada vez mais macia conforme ele se afasta (luz grande de galpão). Nenhuma conta depende do ponto
  // da tela: com a câmera andando, a sombra fica parada no lugar dela, sem cintilar. Primeiro, uma leitura do resumo (js/fluidez.js) responde quase
  // tudo: em volta é tudo claro, ou tudo escuro. Na beirada, o resumo diz a que altura está quem faz a sombra, e daí sai a largura da maciez.
  function sombraMacia() {
    const K = THREE.ShaderChunk, a = K.shadowmap_pars_fragment.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), b = K.shadowmap_pars_fragment.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )'), vies = 'shadowCoord.z += shadowBias;'; if (a < 0 || b < 0 || !K.shadowmap_pars_fragment.includes(vies) || !V3.ren.capabilities.isWebGL2) return;      // navegador antigo: a sombra comum do three.js
    Object.assign(THREE.ShaderLib.physical.uniforms, V3.fluidez.daSombra);
    // As dezenas do raio dizem o nível (js/fluidez.js) e o resto, quanto ela se espalha: trocar de nível não refaz nenhum programa.
    const por = k => { const v = V3.fluidez.NIVEIS.map(n => n[k]); return `nv > 2.5 ? ${v[3]} : nv > 1.5 ? ${v[2]} : nv > 0.5 ? ${v[1]} : ${v[0]}`; }, mais = k => Math.max(...V3.fluidez.NIVEIS.map(n => n[k]));
    K.shadowmap_pars_fragment = ('#ifdef USE_SHADOWMAP\n uniform highp sampler2DShadow sombraFunda; uniform highp sampler2D sombraPerto, sombraVolta; uniform highp vec4 sombraAltura; float sombraLe( vec2 g ) { return ( g.x + g.y / 255.0 ) * 28.0 - 2.0; }\n#endif\n' + K.shadowmap_pars_fragment.slice(0, a)).replace(vies, `${vies}
      // P: o lugar no resumo; sobe: quanto a própria superfície sobe a cada ponto dele (zero num piso, muito numa parede). É o que impede uma face de se fazer sombra sozinha
      vec2 P = shadowCoord.xy * vec2( textureSize( sombraPerto, 0 ) ), Px = dFdx( P ), Py = dFdy( P ), sobe; float alt = dot( sombraAltura, vec4( shadowCoord.xyz, 1.0 ) ), ax = dFdx( alt ), ay = dFdy( alt ), det = Px.x * Py.y - Px.y * Py.x;
      sobe = vec2( ax * Py.y - ay * Px.y, ay * Px.x - ax * Py.x ) / ( abs( det ) < 1e-9 ? 1e-9 : det ); sobe *= min( 1.0, 2.0 / max( length( sobe ), 1e-5 ) );`) + `#if defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_PCF )
      float nv = floor( shadowRadius * 0.1 ), macio = shadowRadius - nv * 10.0, rampa = abs( sobe.x ) + abs( sobe.y ); vec4 volta = texelFetch( sombraVolta, ivec2( P ), 0 ); float topo = sombraLe( volta.xy ), base = sombraLe( volta.zw );
      if ( base > alt + 0.02 + 3.5 * rampa ) shadow = 0.0;
      else if ( topo > alt + 0.02 - 3.5 * rampa ) {
      #ifdef SOMBRA_CURTA
        vec2 o = vec2( 0.8, 0.3 ) / shadowMapSize.x; shadow = 0.25 * ( textureLod( sombraFunda, shadowCoord.xyz + vec3( o, 0.0 ), 0.0 ) + textureLod( sombraFunda, shadowCoord.xyz - vec3( o, 0.0 ), 0.0 ) + textureLod( sombraFunda, shadowCoord.xyz + vec3( -o.y, o.x, 0.0 ), 0.0 ) + textureLod( sombraFunda, shadowCoord.xyz + vec3( o.y, -o.x, 0.0 ), 0.0 ) );
      #else
        int lado = ${por('busca')}, filtro = ${por('filtro')}; float raio = float( lado ) * 0.5, soma = 0.0, peso = 0.0, coberto = 1e3; ivec2 canto = ivec2( floor( P - raio + 0.5 ) );
        for ( int j = 0; j < lado; j ++ ) for ( int i = 0; i < lado; i ++ ) {
          ivec2 k = canto + ivec2( i, j ); vec4 v = texelFetch( sombraPerto, k, 0 ); vec2 d = vec2( k ) + 0.5 - P; float plano = alt + dot( sobe, d ), h = sombraLe( v.xy ) - plano - 0.5 * rampa - 0.02, w = max( 0.0, 1.0 - dot( d, d ) / ( raio * raio ) );
          coberto = min( coberto, sombraLe( v.zw ) - plano - 0.5 * rampa ); if ( h > 0.0 ) { w *= w; soma += h * w; peso += w; }
        }
        if ( coberto > 0.02 ) shadow = 0.0;
        else if ( peso > 1e-4 ) {                                                // a beirada: a placa compara quatro pontos em cada leitura e mistura
          vec2 desce = ( sobe * vec2( textureSize( sombraPerto, 0 ) ) - sombraAltura.xy ) / sombraAltura.z, r = vec2( 0.8253, 0.5646 ); const mat2 volta2 = mat2( -0.7373667, 0.6754927, -0.6754927, -0.7373667 );      // um passo do ângulo áureo: as leituras se espalham por igual
          float pen = clamp( soma / peso / abs( sombraAltura.z ) * macio * 1000.0, 1.0, float( lado - 1 ) * 2.0 ), k = pen / ( sqrt( float( filtro ) ) * shadowMapSize.x ); shadow = 0.0;
          for ( int i = 0; i < ${mais('filtro')}; i ++ ) { if ( i >= filtro ) break; vec2 o = r * sqrt( float( i ) + 0.5 ) * k; shadow += textureLod( sombraFunda, vec3( shadowCoord.xy + o, shadowCoord.z + dot( desce, o ) ), 0.0 ); r = volta2 * r; }
          shadow /= float( filtro );
        }
      #endif
      }
    ` + K.shadowmap_pars_fragment.slice(b);
  }

  V3.montar = async (aoMontar, aoAndar = () => {}) => {
    if (THREE.ColorManagement) THREE.ColorManagement.legacyMode = false;          // cores em hex saem como foram escolhidas
    await Promise.race([Promise.all(['800 60px "Barlow Condensed"', '700 60px "Barlow Condensed"', '600 30px Barlow', '900 60px Archivo', '800 60px Archivo'].map(f => document.fonts.load(f))).catch(() => {}),
      new Promise(r => setTimeout(r, 2500))]);
    const cv = document.getElementById('cena');
    const F = V3.fluidez, direto = V3.cfg.semAO || !V3.imagem || !F.gl2, ren = V3.ren = new THREE.WebGLRenderer({canvas: cv, antialias: direto, stencil: false, powerPreference: 'high-performance'});      // desenhando num quadro à parte, é lá que as bordas são alisadas
    F.iniciar(ren);
    const DPR = devicePixelRatio || 1, TETO = V3.fraco ? 1.75 : 2, PR = Math.min(DPR < TETO * 1.06 ? DPR : TETO, F.nivel < 3 ? Math.sqrt(4.2e6 / (innerWidth * innerHeight)) : 9);      // tela gigante (4K) em placa comum: até uns 4 milhões de pontos. Um tiquinho acima do teto, fica a conta exata da tela: um ponto do galpão em cada ponto dela, sem ampliar nada
    V3.nitidez = PR; ren.setPixelRatio(PR);
    ren.debug.checkShaderErrors = V3.cfg.passo;                                   // no ar não para para conferir cada programa da placa de vídeo: abre bem mais rápido
    ren.outputEncoding = THREE.sRGBEncoding;
    // Curva de cor neutra: as cores saem como foram pintadas; só os brilhos fortes são suavizados (sem estourar).
    THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
      vec3 CustomToneMapping( vec3 color ) {
        const float ini = 0.76; const float desat = 0.15;
        color *= toneMappingExposure;
        float x = min( color.r, min( color.g, color.b ) );
        color -= x < 0.08 ? x - 6.25 * x * x : 0.04;
        float pico = max( color.r, max( color.g, color.b ) );
        if ( pico < ini ) return color;
        float d = 1.0 - ini, novo = 1.0 - d * d / ( pico + d - ini );
        color *= novo / pico;
        return mix( color, vec3( novo ), 1.0 - 1.0 / ( desat * ( pico - novo ) + 1.0 ) );
      }`);
    ren.toneMapping = THREE.CustomToneMapping;
    ren.toneMappingExposure = 1;
    ren.shadowMap.enabled = true;
    ren.shadowMap.type = THREE.PCFSoftShadowMap;
    sombraMacia();
    F.sombra(ren, silhuetas);                                                     // a do que está parado fica guardada; só a de quem anda se refaz
    F.cuidar(ren, async () => {                                                   // a placa de vídeo soltou a página e voltou vazia: refaz o que só existia nela
      F.sombra(ren, silhuetas); if (cena.environment) { cena.environment.dispose(); cena.environment = reflexos(ren); } await preparar(); V3.sombra();
    });
    ren.shadowMap.autoUpdate = false;                                             // a sombra só é refeita quando algo muda de lugar
    aniso = Math.min(V3.fraco ? 4 : 8, ren.capabilities.getMaxAnisotropy());
    const cena = V3.cena = new THREE.Scene(), FUNDO = V3.FUNDO = new THREE.Color('#0e1132');
    cena.background = FUNDO;
    cena.fog = new THREE.Fog(FUNDO, 170, 380);
    if (!V3.cfg.rapido) cena.environment = reflexos(ren);
    paleta();

    const cam = V3.cam = new THREE.PerspectiveCamera(40, 1, 0.5, 5000); cam.layers.enable(1);      // camada 1: quem anda
    const ctl = V3.ctl = new THREE.OrbitControls(cam, cv);
    Object.assign(ctl, {enableDamping: true, dampingFactor: 0.08, screenSpacePanning: false, minDistance: 3, maxDistance: 1900,
      maxPolarAngle: 1.5, rotateSpeed: 0.7, zoomSpeed: 0.9, panSpeed: 0.9, autoRotateSpeed: 0.35});
    const ocupado = {x: 0, y: 0, ax: 0, ay: 0};                                   // a parte da tela com a réplica do sistema na frente
    let medida = ''; const ajustar = () => {
      const w = innerWidth, h = innerHeight, nova = medida !== `${w} ${h}`; medida = `${w} ${h}`; if (nova) { ren.setSize(w, h, false); F.redesenhar(); }      // o quadro só se refaz quando o tamanho muda mesmo
      cam.aspect = w / h; cam.fov = V3.lente || (w < h ? 52 : w < 760 ? 46 : 38); if (ocupado.x || ocupado.y) cam.setViewOffset(w, h, w * ocupado.x / 2, h * ocupado.y / 2, w, h); else cam.clearViewOffset();
      if (V3.imagem && nova) V3.imagem.tamanho(Math.round(w * V3.nitidez), Math.round(h * V3.nitidez));
    };
    V3.lente = null;                                                              // vista com lente própria (a planta): continua ao mudar o tamanho da tela
    if (V3.imagem && !V3.cfg.semAO) V3.imagem.iniciar(ren, cena, cam);
    ajustar();
    addEventListener('resize', ajustar);
    /** Atrás da tela de carregamento, a placa de vídeo recebe tudo o que vai usar, até o que ainda está escondido ou longe da câmera: primeiro os
     *  programas e depois as peças e as pinturas (F.aquecer e F.subir, em js/fluidez.js). Assim nada estreia no meio de um voo. */
    const preparar = () => F.aquecer(ren, cena, cam, V3.imagem && V3.imagem.ligada ? V3.imagem.alvo() : null);
    /** Uma parte da tela, à direita ou embaixo (0 a 1), fica ocupada: o galpão se centra no que sobra. V3.espaco() devolve tudo. */
    V3.espaco = (direita = 0, embaixo = 0) => { ocupado.ax = direita; ocupado.ay = embaixo; };
    /** A parte da tela que o painel não cobre, em pixels. */
    V3.areaLivre = () => ({x0: 0, y0: 0, x1: innerWidth, y1: innerHeight});
    V3.larguraLivre = () => cam.aspect * (1 - ocupado.ax) / (1 - ocupado.ay);      // largura ÷ altura do que sobra
    V3.animar(dt => { const k = V3.calmo ? 1 : 1 - Math.exp(-dt * 5); let mudou = false; for (const [e, a] of [['x', 'ax'], ['y', 'ay']]) { const d = ocupado[a] - ocupado[e]; if (d) { ocupado[e] = Math.abs(d) < 0.002 ? ocupado[a] : ocupado[e] + d * k; mudou = true; } } if (mudou) ajustar(); });

    V3.ceu = new THREE.HemisphereLight('#eef2ff', '#8d877c', V3.cfg.rapido ? 0.42 : 0.06); cena.add(V3.ceu);
    const sol = V3.sol = new THREE.DirectionalLight('#fff9f0', 0.76);             // luz principal, do alto, pela frente e à esquerda (como no desenho)
    sol.position.set(-42, 88, 46);
    sol.castShadow = true;
    const sm = V3.cfg.rapido || V3.fraco ? 2048 : 4096;
    sol.shadow.mapSize.set(sm, sm); if (ren.capabilities.isWebGL2) sol.shadow.map = F.mapaDeSombra(ren, sm);
    Object.assign(sol.shadow.camera, {left: -68, right: 68, top: 64, bottom: -64, near: 20, far: 230}); sol.shadow.camera.updateProjectionMatrix();
    sol.shadow.bias = -0.0004;
    sol.shadow.normalBias = 0.05;
    sol.shadow.radius = V3.fraco ? 0.17 : 0.34;
    const contra = new THREE.DirectionalLight('#d4e0ff', 0.13);
    contra.position.set(50, 40, -45);
    cena.add(sol, sol.target, contra);

    const lista = modulos.sort((a, b) => a.ordem - b.ordem).filter(m => !V3.cfg.modulos || V3.cfg.modulos.includes(m.nome));
    for (let i = 0, t = 0; i < lista.length; i++) {                               // a cada pouco, um respiro para a tela de carregamento andar
      V3.andamento = i / lista.length; aoAndar(V3.andamento); if (performance.now() - t > 40) { await new Promise(r => setTimeout(r, 0)); t = performance.now(); }
      try { lista[i].fn(V3); } catch (e) { V3.erros.push(`${lista[i].nome}: ${e.message}`); }
    }
    fecharTudo(); F.montado(); await preparar(); V3.andamento = 1; aoAndar(1);

    if (V3.cfg.regiao) enquadrar(V3.cfg.regiao, V3.cfg.angulo);
    // O relógio das animações: o da tela ou, com ?passo na barra de endereço, só o que V3.adiantar(segundos) mandar passar. É assim que
    // as fotos e os testes chegam a qualquer momento de uma cena, sempre do mesmo jeito e sem esperar.
    // O da tela é o instante em que o quadro vai aparecer, que o navegador diz, e não a hora em que a conta começou, que varia alguns milissegundos: com ela,
    // cada quadro andava um pouco a mais ou a menos, e um voo parecia engasgar. E quando um quadro se perde, o seguinte não dá o salto inteiro: o
    // atraso se desfaz aos poucos, sem ninguém notar (ver liso).
    let passou = 0, adiante = 0, hora = performance.now(), atraso = 0, comum = 16.7, antes = 0; V3.agora = () => (V3.cfg.passo ? 0 : hora) + adiante;
    /** Quantos milissegundos as animações andam neste quadro. ms: quanto passou de verdade desde o anterior. */
    const liso = ms => {
      if (!(ms > 0)) return 0; if (ms > 250 || atraso > 180) { ms += atraso; atraso = 0; comum = Math.min(comum, 50); return ms; }      // a página dormiu: vai direto para a hora certa
      const anda = Math.min(ms, comum * 1.5), falta = Math.min(atraso, anda * 0.12); comum += (Math.min(ms, comum * 2) - comum) * 0.2; atraso += ms - anda - falta; return anda + falta;
    };
    // Uma animação que falha três vezes seguidas sai da fila, e o resto do galpão continua: enfeite não derruba o mapa. Uma vital derruba, e o
    // painel mostra a planta de reserva.
    const rodar = (a, dt, agora) => {
      if (a.falhas > 2) return;
      try { a.fn(dt, passou, agora); a.falhas = 0; } catch (e) { a.falhas++; console.error(e); if (V3.erros.length < 50) V3.erros.push(`animação: ${e.message}`); if (a.vital && a.falhas > 2) V3.ponte.caiu('erro'); }
    };
    const andar = dt => { passou += dt; const agora = V3.agora(); for (const a of animacoes) rodar(a, dt, agora); for (const a of finais) rodar(a, dt, agora); };
    const canal = new MessageChannel(), respirar = () => new Promise(ok => { canal.port1.onmessage = ok; canal.port2.postMessage(0); });
    V3.carregando = new Set();                                                    // promessas de coisas de fora do galpão (a réplica do sistema): o ensaio espera por elas
    V3.adiantar = async (seg, passo = 1 / 30) => { for (let n = Math.max(1, Math.round(seg / passo)); n > 0; n--) { while (V3.carregando.size) await Promise.all(V3.carregando); adiante += passo * 1000; andar(passo); await respirar(); } desenhar(); };
    const quadro = agora => {
      requestAnimationFrame(quadro); if (F.perdida) { antes = agora; V3.quadros++; return; }      // sem placa de vídeo o tempo para: tudo continua do ponto onde estava
      if (!F.vez(agora)) { const t = V3.agora() + agora - antes; for (const a of entre) rodar(a, 0, t); return; } const bruto = agora - antes, passa = liso(bruto); antes = agora; hora += passa;
      F.passar(agora, bruto / 1000, () => { for (let t = Math.min(0.25, passa / 1000), k = Math.max(1, Math.ceil(t / 0.05)), i = 0; i < k; i++) andar(t / k); }, desenhar);      // aparelho lento: mais passos por quadro, para ninguém andar em câmera lenta
    };
    const desenhar = () => {
      const agora = V3.agora(), longe = cam.position.distanceTo(ctl.target), perto = Math.min(14, Math.max(0.22, longe * 0.035)); if (Math.abs(perto - cam.near) > cam.near * 0.12) { cam.near = perto; cam.updateProjectionMatrix(); }
      nivelar(); for (const a of noQuadro) rodar(a, 0, agora); F.horaDaSombra(agora);
      cena.fog.near = 90 + longe * 1.35; cena.fog.far = 260 + longe * 2.6; cena.fog.color.copy(V3.FUNDO); if (V3.imagem && V3.imagem.ligada) cena.fog.color.convertLinearToSRGB();      // no quadro à parte a névoa entra com a cor já pronta
      if (V3.imagem && V3.imagem.ligada) V3.imagem.desenhar(); else { ren.render(cena, cam); F.contar(); }
      V3.quadros++;
    };
    if (aoMontar) { aoMontar(V3); if (!V3.cfg.rapido) F.subir(); }      // o que a tela acrescentou (os destaques, a etiqueta) também sobe já
    if (V3.cfg.passo) V3.adiantar(0.1); else { hora = antes = performance.now(); quadro(antes); }
  };

  // Câmera olhando uma parte da planta (teste): de frente e do alto, de cima (cima), rasante (baixo) ou como o desenho (planta).
  function enquadrar(r, angulo) {
    const x = V3.X((r[0] + r[2]) / 2), z = V3.Z((r[1] + r[3]) / 2), w = (r[2] - r[0]) * V3.W, d = (r[3] - r[1]) * V3.D;
    if (angulo === 'planta') { V3.cam.fov = 12; V3.cam.updateProjectionMatrix(); }
    const k = angulo === 'cima' ? [0, 1, 0.004] : angulo === 'baixo' ? [0, 0.32, 0.95] : angulo === 'planta' ? [0.1, 0.82, 0.57] : [0, 0.74, 0.67];
    const tg = Math.tan(V3.cam.fov * Math.PI / 360), dist = Math.max(w / V3.cam.aspect, d * k[1] + 2) / (2 * tg) * 1.08;
    V3.ctl.target.set(x, 0.6, z);
    V3.cam.position.set(x + k[0] * dist, 0.6 + k[1] * dist, z + k[2] * dist);
    V3.cam.lookAt(V3.ctl.target);
    V3.travado = true;                                                           // o app não mexe na câmera
  }
  return V3;
})();
