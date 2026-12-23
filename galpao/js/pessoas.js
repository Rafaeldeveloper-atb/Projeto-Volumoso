// Galpão 3D do volumoso · PESSOAS: operadores de corpo inteiro (malha orgânica de modelos.js) com esqueleto de 19 juntas:
// colete refletivo, camisa e boné azul-marinho, calça com bolso, botina, crachá, rosto. As juntas de toda essa gente vão numa
// textura só, então o galpão inteiro de gente sai em três desenhos (perto, médio e longe).
// V3.pessoa({x, z, ry, pose, anda}) põe alguém no galpão; quem anda dá passos do tamanho certo, sem escorregar; quem segura
// alguma coisa (alça, caixa, coletor, prancheta) leva a mão até ela: o cotovelo dobra sozinho e os dedos fecham.
// V3.posar(p, pose, segundos) troca de pose aos poucos; V3.segurar(p, 'coletor') põe na mão e o objeto acompanha a mão.
// V3.quem('goleiro') é quem já mora no galpão; V3.figurante({...}) é alguém emprestado para uma cena.
'use strict';
V3.modulo('pessoas', V3 => {
  const {px, pz, semente, fraco} = V3, N = 46, NO = 19, D3 = Math.PI / 180, M4 = THREE.Matrix4, J = V3.modelo('pessoa').juntas, H = V3.modelo('pessoa').juntas.quadril[1], SOLA = [[0.106, 0, -0.095], [0.117, 0, 0.17]].map(p => p.map(v => v * 2.5));

  // ===================== a pele: o material pinta roupa e rosto pela posição no corpo =====================
  const dados = new Float32Array(NO * 3 * N * 4), ossos = new THREE.DataTexture(dados, NO * 3, N, THREE.RGBAFormat, THREE.FloatType), uOssos = {value: ossos}; ossos.magFilter = ossos.minFilter = THREE.NearestFilter; ossos.needsUpdate = true;
  const juntasGL = `attribute vec4 skinIndex; attribute vec4 skinWeight; attribute float peca; attribute vec4 quem; attribute vec4 corPele; uniform highp sampler2D ossos;
    mat4 osso( float b ) { float x = b * 3.0 + 0.5, y = ( quem.x + 0.5 ) / ${N}.0; vec4 a = texture2D( ossos, vec2( x / ${NO * 3}.0, y ) ), c = texture2D( ossos, vec2( ( x + 1.0 ) / ${NO * 3}.0, y ) ), d = texture2D( ossos, vec2( ( x + 2.0 ) / ${NO * 3}.0, y ) ); return mat4( a.x, c.x, d.x, 0.0, a.y, c.y, d.y, 0.0, a.z, c.z, d.z, 0.0, a.w, c.w, d.w, 1.0 ); }
    mat4 corpo() { return osso( skinIndex.x ) * skinWeight.x + osso( skinIndex.y ) * skinWeight.y + osso( skinIndex.z ) * skinWeight.z + osso( skinIndex.w ) * skinWeight.w; }\n`;
  const mat = V3.mat('#ffffff', {roughness: 0.78, envMapIntensity: 0.62});
  mat.onBeforeCompile = s => {
    s.uniforms.ossos = uOssos;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${juntasGL} attribute float ao; varying vec3 vB; varying float vPeca, vAo; varying vec4 vPele; varying vec2 vSorte;`)
      .replace('#include <beginnormal_vertex>', 'mat4 cp = corpo(); vec3 objectNormal = mat3( cp ) * normal;')
      .replace('#include <shadowmap_vertex>', 'worldPosition.xyz += normalize( objectNormal ) * 0.075;\n#include <shadowmap_vertex>')
      .replace('#include <begin_vertex>', 'vec3 transformed = ( cp * vec4( position, 1.0 ) ).xyz; vB = position / 2.5; vPeca = peca; vAo = ao; vPele = corPele; vSorte = quem.yz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vB; varying float vPeca, vAo; varying vec4 vPele; varying vec2 vSorte; float rugoso;
      float h3( vec3 p ) { p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) ); p += dot( p, p.yxz + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
      float ru( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( mix( h3( i ), h3( i + vec3( 1, 0, 0 ) ), f.x ), mix( h3( i + vec3( 0, 1, 0 ) ), h3( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( h3( i + vec3( 0, 0, 1 ) ), h3( i + vec3( 1, 0, 1 ) ), f.x ), mix( h3( i + vec3( 0, 1, 1 ) ), h3( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
      float faixa( float v, float a, float b, float s ) { return smoothstep( a - s, a + s, v ) * ( 1.0 - smoothstep( b - s, b + s, v ) ); }
      vec3 hx( float r, float g, float b ) { return pow( vec3( r, g, b ) / 255.0, vec3( 2.2 ) ); }
      vec3 pintura() {
        vec3 p = vB; float ax = abs( p.x ), s = 0.0012, n = ru( p * 60.0 ), q = floor( vPeca + 0.5 ); vec3 c; rugoso = 0.8;
        if ( q < 0.5 ) { c = hx( 50.0, 57.0, 80.0 ) * ( 0.86 + 0.28 * n ); if ( p.y > 1.13 && ax < 0.0035 && p.z > 0.0 ) c *= 0.6; }
        else if ( q < 1.5 ) {                                                              // colete: neon, faixas refletivas costuradas, zíper, viés nas bordas
          vec3 neon = hx( 214.0, 238.0, 22.0 ) * ( 0.93 + 0.14 * n ), prata = hx( 214.0, 219.0, 226.0 ), vies = hx( 178.0, 204.0, 6.0 ); c = neon;
          float gola = ax - ( p.y - 1.255 ) * 0.36, cava = length( vec3( ( ax - 0.225 ) / 0.078, ( p.y - 1.35 ) / 0.135, ( p.z + 0.012 ) / 0.16 ) ) - 1.0;
          c = mix( c, vies, max( max( ( 1.0 - smoothstep( 0.010, 0.013, gola ) ) * step( 0.0, p.z ) * step( 1.23, p.y ), 1.0 - smoothstep( 0.13, 0.16, cava ) ), 1.0 - smoothstep( 0.866, 0.869, p.y ) ) );
          float h = max( faixa( p.y, 0.935, 0.985, s ), faixa( p.y, 1.075, 1.125, s ) ), v = faixa( ax, 0.078, 0.122, s ) * smoothstep( 1.12, 1.124, p.y ), f = max( h, v );
          float cost = max( max( faixa( p.y, 0.9385, 0.9405, 0.0006 ), faixa( p.y, 0.9795, 0.9815, 0.0006 ) ), max( faixa( p.y, 1.0785, 1.0805, 0.0006 ), faixa( p.y, 1.1195, 1.1215, 0.0006 ) ) ) * h;
          c = mix( c, prata * ( 0.9 + 0.12 * h3( floor( p * 420.0 ) ) ), f ); c *= 1.0 - 0.35 * cost; if ( f > 0.5 ) rugoso = 0.34;
          float z = 1.0 - smoothstep( 0.0032, 0.0046, ax ); z *= step( 0.0, p.z ) * step( p.y, 1.262 ); c = mix( c, hx( 58.0, 62.0, 30.0 ), z * 0.85 );
        }
        else if ( q < 2.5 ) { c = hx( 42.0, 46.0, 60.0 ) * ( 0.84 + 0.32 * n ); float b = faixa( p.y, 0.722, 0.728, s ) + faixa( p.y, 0.588, 0.591, s ); if ( ax > 0.168 ) c *= 1.0 - 0.4 * min( b, 1.0 ); if ( p.y > 0.985 ) c = hx( 20.0, 20.0, 24.0 ); c *= 1.0 - 0.25 * faixa( p.y, 0.098, 0.101, s ); }
        else if ( q < 3.5 ) { float so = 1.0 - smoothstep( 0.025, 0.028, p.y ); c = mix( hx( 44.0, 36.0, 32.0 ) * ( 0.8 + 0.4 * n ), hx( 24.0, 23.0, 24.0 ), so ); rugoso = mix( 0.46, 0.85, so ); float l = abs( ax - 0.11 ); if ( l < 0.02 && p.z > 0.012 && p.z < 0.085 && p.y > 0.06 ) c = mix( c, hx( 92.0, 84.0, 76.0 ), faixa( fract( p.y * 62.0 ), 0.2, 0.55, 0.06 ) ); }
        else if ( q < 4.5 || q > 8.5 ) {                                                     // pele: rosto, orelhas, mãos (ou luva)
          c = vPele.rgb * ( 0.94 + 0.12 * ru( p * 90.0 ) ); rugoso = 0.56;
          if ( q < 4.5 ) {
            vec3 cab = hx( 34.0, 24.0, 20.0 ); float fr = smoothstep( 0.045, 0.07, p.z );
            c = mix( c, c * vec3( 1.12, 0.8, 0.76 ), 0.5 * fr * ( exp( - dot( ( p - vec3( 0.0, 1.609, 0.1 ) ) * vec3( 60.0, 60.0, 40.0 ), ( p - vec3( 0.0, 1.609, 0.1 ) ) * vec3( 60.0, 60.0, 40.0 ) ) ) + 0.7 * exp( - pow( ( ax - 0.041 ) * 48.0, 2.0 ) - pow( ( p.y - 1.605 ) * 48.0, 2.0 ) ) ) );
            float la = length( vec2( p.x / 0.0225, ( p.y - 1.5735 ) / 0.0092 ) ); c = mix( c, c * vec3( 0.88, 0.68, 0.66 ), ( 1.0 - smoothstep( 0.8, 1.05, la ) ) * fr ); c *= 1.0 - 0.5 * fr * ( 1.0 - smoothstep( 0.0006, 0.0016, abs( p.y - 1.5732 - 0.0018 * cos( p.x * 130.0 ) ) ) ) * step( ax, 0.022 );
            float so = p.y - ( 1.6672 - pow( ( ax - 0.03 ) * 9.0, 2.0 ) * 0.09 ); c = mix( c, cab, fr * ( 1.0 - smoothstep( 0.0018, 0.0036, abs( so ) ) ) * faixa( ax, 0.013, 0.05, 0.003 ) * 0.85 );
            float ba = smoothstep( 0.55, 0.7, vSorte.x ) * smoothstep( 0.0, 0.03, p.z + 0.02 ) * ( 1.0 - smoothstep( 1.588, 1.602, p.y - 0.35 * max( 0.0, ax - 0.03 ) ) ) * smoothstep( 1.51, 1.54, p.y ); c = mix( c, cab, ba * ( 0.35 + 0.35 * n ) * step( 1.05, la ) );
          } else if ( vPele.a > 0.5 ) { c = hx( 62.0, 66.0, 74.0 ) * ( 0.85 + 0.3 * n ); rugoso = 0.7; }
        }
        else if ( q < 5.5 ) { vec2 e = vec2( ax - 0.0312, p.y - 1.6412 ); float d = length( e ); c = hx( 226.0, 220.0, 214.0 ); c = mix( c, hx( 58.0, 36.0, 22.0 ), 1.0 - smoothstep( 0.0054, 0.0062, d ) ); c = mix( c, vec3( 0.004 ), 1.0 - smoothstep( 0.0024, 0.0031, d ) ); c = mix( c, vPele.rgb * 0.8, max( smoothstep( 0.0046, 0.0054, e.y + abs( e.x ) * 0.22 ), 1.0 - smoothstep( -0.0066, -0.0058, e.y - abs( e.x ) * 0.12 ) ) ); c *= 1.0 - 0.75 * faixa( e.y + abs( e.x ) * 0.22, 0.0038, 0.0054, 0.0005 ); rugoso = 0.18; }
        else if ( q < 6.5 ) { c = mix( hx( 26.0, 19.0, 16.0 ), hx( 74.0, 52.0, 36.0 ), step( 0.72, vSorte.y ) ) * ( 0.65 + 0.7 * ru( vec3( p.x * 340.0, p.y * 60.0, p.z * 340.0 ) ) ); rugoso = 0.6; }
        else if ( q < 7.5 ) { c = hx( 38.0, 45.0, 104.0 ) * ( 0.9 + 0.2 * n ); float g = atan( p.x, p.z + 0.008 ) * 0.95493; if ( p.y > 1.69 ) c *= 1.0 - 0.3 * ( 1.0 - smoothstep( 0.012, 0.03, abs( fract( g + 0.5 ) - 0.5 ) ) ); if ( p.y < 1.686 && p.z > 0.075 ) c *= 1.0 - 0.18 * faixa( fract( length( vec2( p.x, p.z - 0.02 ) ) * 110.0 ), 0.1, 0.3, 0.08 ); if ( p.y > 1.672 && p.y < 1.681 && p.z < 0.07 ) c *= 0.8; rugoso = 0.85; }
        else { vec2 u = vec2( ( p.x - 0.078 ) / 0.026, ( p.y - 1.235 ) / 0.036 ); c = hx( 244.0, 246.0, 250.0 ); if ( u.y > 0.62 ) c = hx( 27.0, 36.0, 104.0 ); if ( abs( u.x + 0.35 ) < 0.42 && abs( u.y - 0.1 ) < 0.36 ) c = hx( 150.0, 160.0, 178.0 ); if ( u.y < -0.38 && fract( u.y * 4.0 ) < 0.42 && abs( u.x ) < 0.72 ) c = hx( 60.0, 66.0, 84.0 ); rugoso = 0.3; }
        return c * ( 0.42 + 0.58 * vAo );
      }`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb = pintura();')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rugoso;')
      .replace('#include <normal_fragment_maps>', '{ vec3 p = vB * 240.0; float q = floor( vPeca + 0.5 ), k = q < 3.5 || q == 7.0 ? 0.16 : 0.0; if ( k > 0.0 ) { float a = ru( p ); normal = normalize( normal + k * ( vec3( ru( p + vec3( 0.6, 0.0, 0.0 ) ), ru( p + vec3( 0.0, 0.6, 0.0 ) ), ru( p + vec3( 0.0, 0.0, 0.6 ) ) ) - a ) ); } }')
      .replace('#include <emissivemap_fragment>', 'if ( vPeca > 0.5 && vPeca < 1.5 && rugoso > 0.5 ) totalEmissiveRadiance += diffuseColor.rgb * 0.1;');      // o neon do colete parece ter luz própria
  };
  V3.queSome(mat);
  const matSombra = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking}); matSombra.onBeforeCompile = s => { s.uniforms.ossos = uOssos; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + juntasGL).replace('#include <begin_vertex>', 'vec3 transformed = ( corpo() * vec4( position, 1.0 ) ).xyz;'); };

  // Três níveis da mesma pessoa; cada um desenha só quem está na distância dele
  const NIVEIS = (fraco ? ['pessoaLeve', 'pessoaMini', 'pessoaMini'] : ['pessoa', 'pessoaLeve', 'pessoaMini']).map(nome => {
    const m = V3.modelo(nome), g = new THREE.InstancedBufferGeometry(); g.setIndex(m.index); for (const k of ['position', 'normal', 'ao', 'peca', 'skinIndex', 'skinWeight']) g.setAttribute(k, m.attributes[k]);
    g.setAttribute('quem', new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4)); g.setAttribute('corPele', new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4)); g.instanceCount = 0; return g;
  });
  const vistos = NIVEIS.slice(0, 3).map(g => { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.name = 'pessoas'; V3.cena.add(m); return m; });
  const geoSo = NIVEIS[2].clone(), so = new THREE.Mesh(geoSo, new THREE.MeshBasicMaterial()); so.frustumCulled = false; so.customDepthMaterial = matSombra; V3.silhueta(so);

  const texS = V3.tela(64, 64, g => { const q = g.createRadialGradient(32, 32, 3, 32, 32, 31); q.addColorStop(0, 'rgba(6,8,16,.34)'); q.addColorStop(1, 'rgba(6,8,16,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  const imS = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: texS, transparent: true, depthWrite: false, toneMapped: false}), N); imS.count = 0; imS.frustumCulled = false; imS.renderOrder = 2; V3.cena.add(imS);

  // ===================== poses: t = tronco, k = cabeça, c = [coxa, joelho] em graus; pega = o que as mãos seguram =====================
  // pega.D (a mão do lado do crachá) e pega.E: p = ponto que a mão segura, no espaço da pessoa (x para o lado D, y altura, z para a
  // frente), f = para onde apontam os dedos, n = para onde a palma olha, r = meia espessura do objeto, fecha = dedos de 0 a 1.
  const caixaNaMao = l => ({p: [l * 0.43, 2.44, 0.9], f: [-l * 0.12, -0.25, 1], n: [-l, 0.12, 0], fecha: 0.12});
  const naBarra = l => ({p: [l * 0.5, V3.GAIOLA.h - 0.042, 1.95 - V3.GAIOLA.d / 2 + 0.062], f: [-l * 0.08, 0.36, 0.93], n: [0, -0.93, 0.36], r: 0.042, fecha: 0.95});
  const POSES = {
    parado: {cE: [2, 3], cD: [-2, 4], t: 0, k: 2, pesa: 1},
    mesa: {cE: [4, 5], cD: [-5, 4], t: 11, k: 18},
    caixa: {luva: true, cE: [6, 8], cD: [-6, 5], t: 3, k: 14, pega: {D: caixaNaMao(1), E: caixaNaMao(-1)}},
    tela: {cE: [3, 4], cD: [-3, 5], t: 6, k: 9},
    puxar: {luva: true, cE: [18, 16], cD: [-16, 9], t: 8, k: 3},
    empurrar: {luva: true, cE: [0, 0], cD: [0, 0], t: 10, k: -7, pega: {D: naBarra(1), E: naBarra(-1)}},
    coletor: {segura: ['coletor'], cE: [2, 3], cD: [-3, 5], t: 3, k: 27, pesa: 0.5, pega: {E: {p: [-0.13, 2.856, 0.75], f: [0.72, 0.42, 0.55], n: [0.05, 0.79, -0.62], r: 0.045, fecha: 0.85}, D: {p: [0.16, 2.92, 0.86], f: [-0.62, -0.1, 0.75], n: [-0.35, -0.9, -0.15], r: 0.03, fecha: 0.5, treme: 0.022}}},
    bipar: {segura: ['coletor'], cE: [9, 9], cD: [-8, 6], t: 7, k: 12, pega: {E: {p: [-0.29, 2.91, 1.11], f: [0.72, -0.12, 0.68], n: [0.05, 0.98, 0.18], r: 0.045, fecha: 0.85}}},
    prancheta: {segura: ['prancheta', 'caneta'], cE: [3, 4], cD: [-3, 3], t: 2, k: 24, pesa: 0.5, pega: {D: {p: [0.36, 2.74, 0.72], f: [-0.5, 0.34, 0.8], n: [-0.1, 0.8, -0.6], r: 0.03, fecha: 0.3}, E: {p: [-0.16, 3.035, 0.715], f: [0.55, -0.2, 0.8], n: [0.5, -0.86, 0.1], r: 0.02, fecha: 0.72, treme: 0.012}}},
  };
  const PELES = ['#d9a987', '#c88f6a', '#b17a54', '#8a5a3c', '#d9a681', '#6b4632', '#c48a63'].map(c => new THREE.Color(c)), pessoas = [], r = semente(88);
  const S = Array.from({length: NO}, () => new M4()), A = new M4(), B = new M4(), E = new THREE.Euler(), v = new THREE.Vector3();
  // junta filha: gira em volta do próprio ponto, a partir do lugar onde a junta mãe já está
  const junta = (f, m, j, rx, ry, rz, dx = 0, dy = 0, dz = 0) => { A.makeTranslation(j[0] + dx, j[1] + dy, j[2] + dz); A.multiply(B.makeRotationFromEuler(E.set(rx * D3, ry * D3, rz * D3, 'YXZ'))); A.multiply(B.makeTranslation(-j[0], -j[1], -j[2])); S[f].multiplyMatrices(m, A); };
  const AB = 38 * D3, esp = (p, l) => [p[0] * l, p[1], p[2]], RZ = {1: new M4().makeRotationZ(AB), '-1': new M4().makeRotationZ(-AB)}, RZi = {1: new M4().makeRotationZ(-AB), '-1': new M4().makeRotationZ(AB)};
  const braco = (f, m, j, R, dx = 0, dy = 0) => { A.makeTranslation(j[0] + dx, j[1] + dy, j[2]).multiply(R).multiply(B.makeTranslation(-j[0], -j[1], -j[2])); S[f].multiplyMatrices(m, A); }, Q = new M4(), W = new M4();

  // ---------- braço que alcança: leva a palma até o ponto e a gira como pedido; ombro, cotovelo e antebraço acompanham ----------
  const vet = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), eixoC = vet(), base = (a, b, o = new M4()) => o.makeBasis(a, b, eixoC.crossVectors(a, b)), reto = (a, b) => b.addScaledVector(a, -b.dot(a)).normalize(), REPOUSO = {};
  for (const l of [1, -1]) {                                           // o braço da malha parada: comprimentos e eixos de cada osso
    const [jb, je, jm] = [J.bracoD, J.antebracoD, J.maoD].map(j => vet(...esp(j, l))), u = je.clone().sub(jb), w = jm.clone().sub(je), L1 = u.length(), L2 = w.length(), f = vet(l * Math.sin(AB), -Math.cos(AB)), n = vet(-l * Math.cos(AB), -Math.sin(AB));
    u.normalize(); w.normalize(); REPOUSO[l] = {jb, je, jm, L1, L2, R1: base(u, reto(u, vet(0, 0, 1))).transpose(), R2: base(w, reto(w, vet(0, 0, 1))).transpose(), R3: base(f, n).transpose()};
  }
  const Mi = new M4(), R = new M4(), Bs = new M4(), alvo = vet(), dedos = vet(), palma = vet(), sP = vet(), sF = vet(), sN = vet(), ombro = vet(), coto = vet(), punho = vet(), u1 = vet(), u2 = vet(), dobra = vet(), frente = vet(), fora = vet();
  const osso = (k, m, lugar, j) => { A.copy(R).setPosition(lugar).multiply(B.makeTranslation(-j.x, -j.y, -j.z)); S[k].multiplyMatrices(m, A); };
  function alcancar(p, l, al, sobe, t, vivo, w) {                      // w: quanto a mão já chegou (0 = solta ao lado do corpo, 1 = no alvo)
    const q = REPOUSO[l], b = l < 0 ? 8 : 5, m = S[2], c = Math.cos(p.ry), s = Math.sin(p.ry), mx = (al.treme || 0) * vivo, no = (d, o) => o.set(d[0] * c + d[2] * s, d[1], d[2] * c - d[0] * s);
    Mi.copy(m).invert(); no([al.p[0] + Math.sin(t * 1.4 + l) * mx, al.p[1] + Math.sin(t * 2.1 + l * 2) * mx * 0.5, al.p[2] + Math.cos(t * 1.1 + l) * mx], alvo); alvo.x += p.x; alvo.y -= sobe; alvo.z += p.z; alvo.applyMatrix4(Mi);
    no(al.f, dedos).transformDirection(Mi); reto(dedos, no(al.n, palma).transformDirection(Mi));
    if (w < 1) {
      A.multiplyMatrices(Mi, S[b + 2]); sF.set(l * Math.sin(AB), -Math.cos(AB), 0).transformDirection(A); sN.set(-l * Math.cos(AB), -Math.sin(AB), 0).transformDirection(A); sP.copy(q.jm).applyMatrix4(A).addScaledVector(sF, 0.165).addScaledVector(sN, 0.034);
      alvo.lerpVectors(sP, alvo, w); dedos.lerpVectors(sF, dedos, w).normalize(); reto(dedos, palma.lerpVectors(sN, palma, w));
    }
    punho.copy(alvo).addScaledVector(dedos, -0.165).addScaledVector(palma, -0.034 - (al.r || 0) * w); ombro.set(q.jb.x - l * 0.012, q.jb.y - 0.026, q.jb.z);
    u1.subVectors(punho, ombro); const d = u1.length(), D = Math.min(d, (q.L1 + q.L2) * 0.998); u1.divideScalar(d); punho.copy(ombro).addScaledVector(u1, D);
    const a = (q.L1 * q.L1 - q.L2 * q.L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, q.L1 * q.L1 - a * a)); fora.set(l * 0.5, -0.8, -0.35); reto(u1, fora);      // o cotovelo cai para baixo e para fora
    coto.copy(ombro).addScaledVector(u1, a).addScaledVector(fora, h); u1.subVectors(coto, ombro).normalize(); u2.subVectors(punho, coto).normalize(); reto(u1, dobra.copy(fora).negate());
    R.multiplyMatrices(base(u1, dobra, Bs), q.R1); osso(b, m, ombro, q.jb);
    frente.copy(dobra).multiplyScalar(u2.dot(u1)).addScaledVector(u1, -u2.dot(dobra)); fora.crossVectors(dedos, palma).multiplyScalar(-l); reto(u2, fora); const giro = Math.atan2(eixoC.crossVectors(frente, fora).dot(u2), frente.dot(fora)); frente.applyAxisAngle(u2, giro * 0.5);
    R.multiplyMatrices(base(u2, frente, Bs), q.R2); osso(b + 1, m, coto, q.je); R.multiplyMatrices(base(dedos, palma, Bs), q.R3); osso(b + 2, m, punho, q.jm);
  }

  // ---------- perna de quem anda: o pé que apoia fica preso no chão (calcanhar, planta, ponta), o outro passa por cima e o joelho acompanha ----------
  const PERNA = {}, APOIO = 0.62, TOR = J.peD[1], CAL = SOLA[0][2] - J.peD[2], PON = SOLA[1][2] - J.peD[2], P0 = {}, P1 = {}, pisa = {}, Bacia = new M4(), quadril = vet(), joelho = vet(), pePos = vet();
  for (const l of [1, -1]) { const [jc, jj, jp] = [J.coxaD, J.canelaD, J.peD].map(j => vet(...esp(j, l))), u = jj.clone().sub(jc), w = jp.clone().sub(jj), L1 = u.length(), L2 = w.length(); u.normalize(); w.normalize(); PERNA[l] = {jc, jj, jp, L1, L2, R1: base(u, reto(u, vet(0, 0, 1))).transpose(), R2: base(w, reto(w, vet(0, 0, 1))).transpose()}; }
  const suave = k => k * k * (3 - 2 * k), entre = (a, b, k) => a + (b - a) * k, ligar = (a, b, va, vb, s) => a + s * (va + s * (3 * (b - a) - 2 * va - vb + s * (va + vb - 2 * (b - a))));
  function pisada(u, D, o, m) {                                        // u: 0 = o calcanhar toca, APOIO = a ponta sai, 1 = toca de novo; D: a passada (dois passos); m: de 0 (parado) a 1 (andando)
    if (u <= APOIO) {
      const g = m * (u < 0.1 ? -0.3 * (1 - suave(u / 0.1)) : u < 0.34 ? 0 : 0.86 * ((u - 0.34) / (APOIO - 0.34)) ** 2), q = g < 0 ? CAL : PON, c = Math.cos(g), s = Math.sin(g);
      o.y = TOR * c + q * s; o.z = D * (APOIO / 2 - u) - 0.19 + q + TOR * s - q * c; o.g = g; return o;
    }
    const k = 1 - APOIO, s = (u - APOIO) / k, e = 1e-3; pisada(APOIO, D, P0, m); pisada(APOIO - e, D, P1, m); const vy = (P0.y - P1.y) / e * k, vz = (P0.z - P1.z) / e * k, vg = (P0.g - P1.g) / e * k; pisada(0, D, P1, m);
    o.y = ligar(P0.y, P1.y, vy, 0, s) + m * 0.07 * Math.sin(Math.PI * s) ** 2; o.z = ligar(P0.z, P1.z, vz, -0.35 * D * k, s); o.g = ligar(P0.g, P1.g, vg, 0, s); return o;
  }
  const ciclo = ph => { const u = (ph / (2 * Math.PI) - 0.25) % 1; return u < 0 ? u + 1 : u; };
  function alturaBacia(f, D, m) { const q = PERNA[1], o = pisada(0, D, pisa, m), L = (q.L1 + q.L2) * (0.997 - 0.012 * m); return Math.sqrt(L * L - o.z * o.z) + o.y + m * 0.055 * (0.5 - 0.5 * Math.cos(4 * Math.PI * (ciclo(f) - 0.06))) - J.coxaD[1]; }
  function pernaAnda(l, c0, raiz, u, D, m) {
    const q = PERNA[l], o = pisada(u, D, pisa, m); quadril.copy(q.jc).applyMatrix4(Bacia); pePos.set(l * entre(J.peD[0] + 0.03, 0.15, m), o.y, o.z); u1.subVectors(pePos, quadril); const d = u1.length(), k = Math.min(d, (q.L1 + q.L2) * 0.998); u1.divideScalar(d); pePos.copy(quadril).addScaledVector(u1, k);
    const a = (q.L1 * q.L1 - q.L2 * q.L2 + k * k) / (2 * k), h = Math.sqrt(Math.max(0, q.L1 * q.L1 - a * a)); fora.set(l * 0.1, 0, 1); reto(u1, fora); joelho.copy(quadril).addScaledVector(u1, a).addScaledVector(fora, h);
    u1.subVectors(joelho, quadril).normalize(); R.multiplyMatrices(base(u1, reto(u1, dobra.set(l * 0.1, 0, 1)), Bs), q.R1); osso(c0, raiz, quadril, q.jc);
    u2.subVectors(pePos, joelho).normalize(); R.multiplyMatrices(base(u2, reto(u2, dobra.set(l * 0.1, 0, 1)), Bs), q.R2); osso(c0 + 1, raiz, joelho, q.jj); R.makeRotationFromEuler(E.set(o.g, l * 0.1, 0, 'YXZ')); osso(c0 + 2, raiz, pePos, q.jp);
  }

  // ---------- a pose de agora: quem está trocando de pose (p.de → p.pose) fica entre as duas, na proporção p.k ----------
  const poseDe = x => (typeof x === 'string' ? POSES[x] : x) || POSES.parado, peso = m => (m.w === undefined ? 1 : m.w);
  function poseAgora(p) {
    const B = poseDe(p.pose); if (!p.de) return B;
    const A = poseDe(p.de), k = suave(Math.min(1, p.k)), o = {pega: {}}; for (const c of ['t', 'k', 'pesa']) o[c] = entre(A[c] || 0, B[c] || 0, k); for (const c of ['cE', 'cD']) o[c] = [0, 1].map(i => entre(A[c][i], B[c][i], k));
    for (const m of ['D', 'E']) {
      const a = A.pega && A.pega[m], b = B.pega && B.pega[m]; if (!a && !b) continue;
      const u = a || b, v = b || a, h = o.pega[m] = {w: entre(a ? peso(a) : 0, b ? peso(b) : 0, k)}; for (const c of ['p', 'f', 'n']) h[c] = [0, 1, 2].map(i => entre(u[c][i], v[c][i], k)); for (const c of ['r', 'fecha', 'treme']) h[c] = entre(u[c] || 0, v[c] || 0, k);
    }
    return o;
  }

  function mover(p, quieto) {                                          // põe as juntas no lugar; devolve quanto o corpo subiu para os pés ficarem no chão
    const q = poseAgora(p), a = p.anda, f = p.fase, s = Math.sin(f), t = p.t + p.i * 7.3, i0 = p.i * NO * 12, e = p.alt, vivo = V3.calmo || quieto ? 0 : 1, pega = q.pega || {};
    const pesa = Math.sin(t * 0.33 + p.i) * vivo * (q.pesa || 0) * (1 - a), resp = Math.sin(t * 1.5) * vivo;
    S[0].compose(v.set(p.x, 0, p.z), new THREE.Quaternion().setFromEuler(E.set(0, p.ry, 0)), new THREE.Vector3(e * p.largo, e, e * p.largo)); const raiz = W.copy(S[0]);
    const D = (p.passada || 3.2) * a; junta(0, raiz, J.quadril, a * 3, a * s * -5.5, a * Math.cos(f) * 1.6 + pesa * 2.4, a * Math.cos(f) * 0.035 + pesa * 0.075, a ? alturaBacia(f, D, a) : 0, 0); Bacia.copy(A);
    junta(1, S[0], J.coluna, q.t * 0.5 + a * 2, a * s * 3, -pesa * 2.2 - a * Math.cos(f) * 1.2); junta(2, S[1], J.peito, q.t * 0.5 + resp * 0.5, a * s * 7, -pesa * 1.2);
    const olhar = (p.olha || 0) / D3 + Math.sin(t * 0.21) * 7 * vivo * (1 - a) - a * s * 4; junta(3, S[2], J.pescoco, q.k * 0.45 - q.t * 0.3, olhar * 0.4, 0); junta(4, S[3], J.cabeca, q.k * 0.55 - q.t * 0.35 + Math.sin(t * 0.37) * 1.6 * vivo, olhar * 0.6, pesa * 1.5);
    for (const l of [-1, 1]) {                                         // pernas
      const c = l < 0 ? q.cE : q.cD, c0 = l < 0 ? 14 : 11; if (a) { pernaAnda(l, c0, raiz, ciclo(f + (l > 0 ? 0 : Math.PI)), D, a); continue; }
      const cx = c[0] + pesa * l * 1.5, jo = c[1] + Math.max(0, pesa * l) * 6; junta(c0, S[0], esp(J.coxaD, l), -cx, 0, l * 2.2 - pesa * 2); junta(c0 + 1, S[c0], esp(J.canelaD, l), jo, 0, 0); junta(c0 + 2, S[c0 + 1], esp(J.peD, l), cx - jo, l * 7, 0);
    }
    let baixo = 1e9; for (const [k, l] of [[13, 1], [16, -1]]) for (const o of SOLA) { const m = S[k].elements; baixo = Math.min(baixo, m[1] * o[0] * l + m[5] * o[1] + m[9] * o[2] + m[13]); }      // o pé mais baixo encosta no chão
    const sobe = (p.y || 0) + 0.004 - baixo;
    for (const l of [-1, 1]) {                                         // braços: seguram alguma coisa ou balançam com o passo
      const b = l < 0 ? 8 : 5, al = l < 0 ? pega.E : pega.D, w = al ? peso(al) : 0, sp = Math.sin(f + (l > 0 ? 0 : Math.PI));
      if (w < 1) {
        Q.makeRotationFromEuler(E.set((sp * 22 * a - 3) * D3, 0, l * 8 * D3, 'XYZ')).multiply(RZi[l]); braco(b, S[2], esp(J.bracoD, l), Q, l * -0.012, -0.026);
        Q.copy(RZ[l]).multiply(B.makeRotationFromEuler(E.set(-(17 + 12 * Math.max(0, -sp) * a) * D3, 0, 0))).multiply(B.makeRotationY(-l * 6 * D3)).multiply(RZi[l]); braco(b + 1, S[b], esp(J.antebracoD, l), Q);
        Q.copy(RZ[l]).multiply(B.makeRotationFromEuler(E.set(-4 * D3, -l * 7 * D3, 0, 'YXZ'))).multiply(RZi[l]); braco(b + 2, S[b + 1], esp(J.maoD, l), Q);
      }
      if (w) alcancar(p, l, al, sobe, t, vivo, w);
      braco(l > 0 ? 17 : 18, S[b + 2], esp(J.dedosD, l), Q.makeRotationZ(-l * (w ? entre(0.3, al.fecha || 0, w) : 0.3) * 1.25));                                    // os dedos fecham no nó
    }
    for (const m in p.mao) { const o = p.mao[m]; o.malha.matrix.makeTranslation(0, sobe, 0).multiply(S[PUNHO[m]]).multiply(o.rel); o.malha.matrixWorldNeedsUpdate = true; }     // o que está na mão vai junto com ela
    for (let k = 0; k < NO; k++) { const m = S[k].elements, o = i0 + k * 12; dados[o] = m[0]; dados[o + 1] = m[4]; dados[o + 2] = m[8]; dados[o + 3] = m[12]; dados[o + 4] = m[1]; dados[o + 5] = m[5]; dados[o + 6] = m[9]; dados[o + 7] = m[13] + sobe; dados[o + 8] = m[2]; dados[o + 9] = m[6]; dados[o + 10] = m[10]; dados[o + 11] = m[14]; }
    return sobe;
  }

  // ---------- quem aparece em cada nível de detalhe ----------
  const LIM = fraco ? [11, 40] : [15, 46];
  function repartir() {
    const n = [0, 0, 0]; let k = 0;
    const por = (g, i, p) => { g.attributes.quem.setXYZW(i, p.i, p.s1, p.s2, 0); g.attributes.corPele.setXYZW(i, p.cor.r, p.cor.g, p.cor.b, p.luva ? 1 : 0); };
    for (const p of pessoas) {
      if (p.some) { imS.setMatrixAt(p.i, V3.ZERO); continue; } const d = V3.longeDaCamera(p.x, 2.2, p.z), q = d < LIM[0] * (p.nv === 0 ? 1.1 : 1) ? 0 : d < LIM[1] * (p.nv === 1 ? 1.1 : 1) ? 1 : 2, fora = Math.max(0, V3.CASA.X0 - p.x, p.x - V3.CASA.X1), m = Math.max(0, 1 - fora / 3) * p.alt;
      p.nv = q; por(NIVEIS[q], n[q]++, p); if (fora < 1.8) por(geoSo, k++, p); imS.setMatrixAt(p.i, V3.mtx(p.x, (p.y || 0) + 0.022, p.z, p.ry, m, 1, m));        // quem sai por uma passagem perde a sombra antes de sumir
    }
    NIVEIS.forEach((g, q) => { g.instanceCount = n[q]; vistos[q].visible = n[q] > 0; g.attributes.quem.needsUpdate = g.attributes.corPele.needsUpdate = true; }); geoSo.instanceCount = k; geoSo.attributes.quem.needsUpdate = geoSo.attributes.corPele.needsUpdate = true; imS.count = pessoas.length; imS.instanceMatrix.needsUpdate = true;
  }
  // ===================== o que vai na mão: cada objeto diz em que mão vai e onde fica numa pose; daí em diante ele acompanha a mão =====================
  const PUNHO = {D: 7, E: 10}, PELE_OBJ = {lustro: V3.queSome(V3.M.lustro.clone()), tinta: V3.queSome(V3.M.tinta.clone())}, OBJETOS = {};
  V3.objeto = (nome, o) => { OBJETOS[nome] = o; };                     // {mao: 'D' | 'E', pose, lugar: matriz no espaço da pessoa, material: 'lustro' | 'tinta', faz: b => peças}
  V3.segurar = (p, nome) => {
    const o = OBJETOS[nome], antes = [p.pose, p.de, p.anda]; o.geo = o.geo || V3.geoDe(o.faz); if (p.mao[o.mao]) V3.soltar(p, p.mao[o.mao].nome);
    p.pose = o.pose; p.de = null; p.anda = 0; const sobe = mover(p, true); [p.pose, p.de, p.anda] = antes;
    const rel = new M4().makeTranslation(0, sobe, 0).multiply(S[PUNHO[o.mao]]).invert().multiply(V3.mtx(p.x, 0, p.z, p.ry)).multiply(o.lugar), malha = new THREE.Mesh(o.geo, PELE_OBJ[o.material]);
    malha.matrixAutoUpdate = false; malha.castShadow = malha.receiveShadow = true; malha.name = 'na-mao:' + nome; V3.cena.add(malha); p.mao[o.mao] = {nome, malha, rel}; p.pronto = false;
  };
  V3.soltar = (p, nome) => { for (const m in p.mao) if (!nome || p.mao[m].nome === nome) { V3.cena.remove(p.mao[m].malha); delete p.mao[m]; } };      // sem nome: solta tudo
  V3.objeto('coletor', {mao: 'E', pose: 'coletor', material: 'lustro', lugar: V3.mtx(-0.08, 2.87, 0.84, Math.PI, 1, 1, 1, 0.66), faz: b => V3.pecasColetor(b)});
  V3.objeto('prancheta', {mao: 'D', pose: 'prancheta', material: 'tinta', lugar: V3.mtx(0.1, 2.84, 0.84, Math.PI, 1, 1, 1, 0.7), faz: tn => {
      tn.laje('#7a5230', 0, 0, 0, 0.64, 0.03, 0.88, {rc: 0.05, b: 0.01}); tn.laje('#fdfdfb', 0, 0.02, 0.03, 0.55, 0.012, 0.74, {rc: 0.012, b: 0.003}); tn.laje('#c9ced6', 0, 0.035, -0.385, 0.3, 0.035, 0.1, {rc: 0.03, b: 0.012}); tn.cil('#9aa1ab', 0, 0.055, -0.41, 0.026, 0.3, {eixo: 'x', seg: 12});
      tn.laje('#1b2468', 0, 0.027, -0.27, 0.47, 0.002, 0.05, {rc: 0.004, b: 0.0008}); for (let i = 0; i < 7; i++) { tn.laje('#9aa3b5', 0.05, 0.027, -0.18 + i * 0.075, 0.37, 0.002, 0.011, {rc: 0.002, b: 0.0008, nc: 1}); tn.laje(i < 4 ? '#12894a' : '#d5dae3', -0.19, 0.027, -0.18 + i * 0.075, 0.036, 0.002, 0.036, {rc: 0.005, b: 0.0008, nc: 1}); }
  }});
  V3.objeto('caneta', {mao: 'E', pose: 'prancheta', material: 'tinta', lugar: new M4(), faz: tn => { tn.tubo('#1a3fa8', [-0.02, 2.915, 0.816], [-0.2, 3.255, 0.615], 0.016, 10); tn.tubo('#e9edf4', [0, 2.88, 0.838], [-0.02, 2.915, 0.816], 0.009, 8); }});

  V3.pessoa = o => {
    if (pessoas.length >= N) return null;
    const i = pessoas.length, p = Object.assign({i, x: 0, z: 0, ry: 0, pose: 'parado', anda: 0, fase: r() * 6, alt: 0.945 + r() * 0.085, largo: 0.96 + r() * 0.12, vel: 2.9, t: r() * 40, s1: r(), s2: r(), cor: PELES[Math.floor(r() * PELES.length)], mao: {}, de: null, k: 1, kv: 1}, o); if (p.luva === undefined) p.luva = !!poseDe(p.pose).luva || r() < 0.2;
    p.ux = p.x; p.uz = p.z; p.ury = p.ry; pessoas.push(p); for (const n of poseDe(p.pose).segura || []) V3.segurar(p, n); mover(p); ossos.needsUpdate = true; return p;
  };
  V3.POSES = POSES; V3.pose = (base, o) => Object.assign({}, poseDe(base), o, {pega: Object.assign({}, poseDe(base).pega, o.pega)});      // uma pose a partir de outra, mudando só o que interessa
  V3.posar = (p, pose, seg = 0.4) => { const ja = V3.calmo || !(seg > 0); p.de = ja ? null : p.de ? poseAgora(p) : p.pose; p.pose = pose; p.k = 0; p.kv = ja ? 0 : 1 / seg; p.pronto = false; };
  V3.pessoas = pessoas; V3.quem = nome => pessoas.find(p => p.nome === nome) || null;
  V3.figurante = o => {                                                // alguém emprestado: usa quem já saiu de cena ou põe mais uma pessoa (null se o galpão já está cheio de gente)
    const p = pessoas.find(p => p.reserva && p.some); if (!p) return V3.pessoa(Object.assign({reserva: true}, o));
    const s = Math.random; V3.soltar(p); Object.assign(p, {pose: 'parado', de: null, anda: 0, olha: 0, y: 0, some: false, cor: PELES[Math.floor(s() * PELES.length)], alt: 0.945 + s() * 0.085, largo: 0.96 + s() * 0.12, s1: s(), s2: s(), luva: s() < 0.3}, o); p.ux = p.x; p.uz = p.z; p.ury = p.ry; p.pronto = false; for (const n of poseDe(p.pose).segura || []) V3.segurar(p, n); return p;
  };
  let vez = 0;
  V3.animar((dt, t, agora) => {
    let mexeu = false, passou = false;
    for (const p of pessoas) {
      const d = Math.hypot(p.x - p.ux, p.z - p.uz) + (p.anda ? Math.abs(Math.atan2(Math.sin(p.ry - p.ury), Math.cos(p.ry - p.ury))) * 0.42 : 0); p.ux = p.x; p.uz = p.z; p.ury = p.ry;      // girar no lugar também dá passinhos
      if (p.some !== p.estava) { p.estava = p.some; for (const m in p.mao) p.mao[m].malha.visible = !p.some; } if (p.some) { p.sumiu = true; continue; } if (V3.calmo && d < 0.001 && !p.sumiu && p.pronto) continue;
      if (p.de && (p.k += dt * p.kv) >= 1) p.de = null; p.t += dt; if (p.anda) { p.vel += (Math.min(d / Math.max(dt, 1e-3), 12) - p.vel) * Math.min(1, dt * 2.5); p.passada = 5 * Math.min(0.78, Math.max(0.36, 0.42 + 0.08 * p.vel)); p.fase += Math.min(d, 1.5) * 2 * Math.PI / (p.passada * Math.max(0.2, p.anda) * p.alt * p.largo); passou = true; } else if (p.nv === 2 && (p.i + Math.round(agora / 16)) % 3) continue;           // quem está longe e parado se mexe em menos quadros
      p.sumiu = false; p.pronto = true; mover(p); mexeu = true;
    }
    if (mexeu) { ossos.needsUpdate = true; if (passou && !fraco) V3.sombra(); }
    if (passou || agora - vez > 200) { vez = agora; repartir(); }
  }, true);

  // ===================== quem mora no galpão, cada um com a mão no que está fazendo (V3.quem(nome) devolve a pessoa) =====================
  const G = Math.PI, mao = (x, y, z, f, n, r = 0.02, fecha = 0.15, treme = 0.02) => ({p: [x, y, z], f, n, r, fecha, treme}), PLANA = [0, -0.94, -0.33], morador = (nome, x, z, ry, pose, o) => { const p = V3.pessoa(Object.assign({nome, x, z, ry, pose, olha: 0}, o)); p.casa = {x, z, ry, pose, olha: p.olha}; return p; }, com = (pose, D, E) => V3.pose(pose, {pega: {D, E}});
  morador('area-ps', px(727), pz(232) - 2.4, 0, com('mesa', mao(-0.36, 2.64, 0.57, [0, -0.36, 0.93], [0, -0.93, -0.36], 0.015, 0.45), mao(-1.0, 2.64, 0.57, [0.1, -0.36, 0.93], [0, -0.93, -0.36], 0.015, 0.45)));     // Área PS: abrindo a caixa
  [1476, 1516].forEach((x, i) => { morador('flow-' + (i + 1), px(x), pz(193) - 1.3, 0, 'caixa'); V3.caixa(px(x), 2.2, pz(193) - 0.4, 0.86, 0.56, 0.62, {r}); });                                                 // abastecendo a esteira
  [[px(1423) - 0.5, 252, 1], [px(1570) + 0.5, 250, -1]].forEach(([x, z, s], i) => {                                                                                       // bancadas: uma mão na etiqueta que sai da impressora, a outra na mesa
    const etiqueta = mao(s * 0.3, 2.46, 1.0, [s * 0.18, -0.24, 0.95], [0, -0.96, -0.24], 0.012, 0.42, 0.02), mesa = mao(-s * 0.42, 2.03, 0.8, [s * 0.12, -0.35, 0.93], PLANA, 0.02, 0.25, 0.05);
    morador('bancada-' + (i + 1), x, pz(z), s * G / 2, s > 0 ? com('mesa', etiqueta, mesa) : com('mesa', mesa, etiqueta), {olha: s * 0.35});
  });
  morador('goleiro', px(1497), pz(1369) + 0.42, G, com('mesa', mao(-0.24, 2.34, 0.9, [-0.1, 0.75, 0.66], [0, -0.66, 0.75], 0, 0.1, 0.012), mao(-0.86, 2.34, 0.9, [0.1, 0.75, 0.66], [0, -0.66, 0.75], 0, 0.1, 0.012)), {olha: -0.3});       // empurrando o volume
  morador('ps', px(1594), pz(1450), -G / 2 - 0.25, com('tela', mao(0.02, 2.2, 0.94, [-0.2, -0.2, 0.96], [0, -0.98, -0.2], 0.035, 0.3, 0.012), mao(-0.56, 2.84, 1.24, [0, 0.1, 1], [0.35, -0.93, 0.1], 0, 0.45, 0.03)));                       // um dedo na tela e a outra mão no mouse
  morador('recebimento', px(2176) - 2.12, pz(249) - 1.0, G / 2, com('puxar', mao(0.24, 2.68, 1.06, [0, 0.38, 0.92], [0, -0.92, 0.38], 0.042, 0.95, 0), mao(-0.24, 2.68, 1.06, [0, 0.38, 0.92], [0, -0.92, 0.38], 0.042, 0.95, 0)));       // as duas mãos na alça
  morador('area-big', px(88), pz(712), G, 'coletor'); morador('tintas', px(300), pz(1120), 0.2, 'bipar'); morador('lider-b', px(560), pz(860), -G / 2, 'prancheta'); morador('lider-topo', px(1200), pz(300), 0.5, 'prancheta');       // conferência, leitura e líderes
}, 60);
