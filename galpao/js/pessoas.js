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
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${juntasGL} attribute float ao; varying vec3 vB; varying float vPeca, vAo; varying vec4 vPele; varying vec3 vSorte;`)
      .replace('#include <beginnormal_vertex>', 'mat4 cp = corpo(); vec3 objectNormal = mat3( cp ) * normal;')
      .replace('#include <shadowmap_vertex>', 'worldPosition.xyz += normalize( objectNormal ) * 0.075;\n#include <shadowmap_vertex>')
      .replace('#include <begin_vertex>', 'vec3 transformed = ( cp * vec4( position, 1.0 ) ).xyz; vB = position / 2.5; vPeca = peca; vAo = ao; vPele = corPele; vSorte = quem.yzw;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vB; varying float vPeca, vAo; varying vec4 vPele; varying vec3 vSorte; float rugoso;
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
      .replace('#include <color_fragment>', 'if ( vSorte.z > 0.0 && vSorte.z > fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) ) discard; diffuseColor.rgb = pintura();')      // quem está aparecendo ou sumindo no lugar
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = rugoso;')
      .replace('#include <normal_fragment_maps>', '{ vec3 p = vB * 240.0; float q = floor( vPeca + 0.5 ), k = q < 3.5 || q == 7.0 ? 0.16 : 0.0; if ( k > 0.0 ) { float a = ru( p ); normal = normalize( normal + k * ( vec3( ru( p + vec3( 0.6, 0.0, 0.0 ) ), ru( p + vec3( 0.0, 0.6, 0.0 ) ), ru( p + vec3( 0.0, 0.0, 0.6 ) ) ) - a ) ); } }')
      .replace('#include <emissivemap_fragment>', 'if ( vPeca > 0.5 && vPeca < 1.5 && rugoso > 0.5 ) totalEmissiveRadiance += diffuseColor.rgb * 0.1;');      // o neon do colete parece ter luz própria
  };
  V3.queSome(mat);
  const matSombra = new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking}); matSombra.onBeforeCompile = s => { s.uniforms.ossos = uOssos; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + juntasGL).replace('#include <begin_vertex>', 'vec3 transformed = ( corpo() * vec4( position, 1.0 ) ).xyz;'); };

  // A camisa por baixo do colete não acompanha o braço: só a manga vai com ele. Sem isto, com o cotovelo aberto a camisa sai por fora do colete.
  function soltarCamisa(m) {
    const P = m.attributes.position, Q = m.attributes.peca, I = m.attributes.skinIndex.clone(), W = m.attributes.skinWeight.clone(), a = J.bracoD, b = J.antebracoD, c = J.maoD, perto = (x, y, z, a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], k = Math.min(1, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (d[0] * d[0] + d[1] * d[1] + d[2] * d[2])); return Math.hypot(x - a[0] - d[0] * k, y - a[1] - d[1] * k, z - a[2] - d[2] * k); };
    for (let i = 0; i < P.count; i++) {
      if (Math.round(Q.getX(i))) continue; const x = Math.abs(P.getX(i)), y = P.getY(i), z = P.getZ(i), fica = Math.max(0, Math.min(1, (0.212 - Math.min(perto(x, y, z, a, b), perto(x, y, z, b, c))) / 0.045)); if (fica === 1) continue;
      const w = [0, 1, 2, 3].map(k => W.array[i * 4 + k]), q = [0, 1, 2, 3].map(k => I.array[i * 4 + k]); let tira = 0; for (let k = 0; k < 4; k++) if (q[k] >= 5 && q[k] <= 10) { tira += w[k] * (1 - fica); w[k] *= fica; } if (!tira) continue;
      let k = q.indexOf(y > 2.8 ? 2 : 1); if (k < 0) { k = w.indexOf(Math.min(...w)); tira += w[k]; w[k] = 0; q[k] = y > 2.8 ? 2 : 1; } w[k] += tira; W.setXYZW(i, ...w); I.setXYZW(i, ...q);
    }
    return {skinIndex: I, skinWeight: W};
  }
  // Três níveis da mesma pessoa; cada um desenha só quem está na distância dele
  const NIVEIS = (fraco ? ['pessoaLeve', 'pessoaMini', 'pessoaMini'] : ['pessoa', 'pessoaLeve', 'pessoaMini']).map(nome => {
    const m = V3.modelo(nome), g = new THREE.InstancedBufferGeometry(), at = Object.assign({}, m.attributes, soltarCamisa(m)); g.setIndex(m.index); for (const k of ['position', 'normal', 'ao', 'peca', 'skinIndex', 'skinWeight']) g.setAttribute(k, at[k]);
    g.setAttribute('quem', new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4)); g.setAttribute('corPele', new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4)); g.instanceCount = 0; return g;
  });
  const vistos = NIVEIS.slice(0, 3).map(g => { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.name = 'pessoas'; V3.cena.add(m); return m; });
  const geoSo = NIVEIS[2].clone(), so = new THREE.Mesh(geoSo, new THREE.MeshBasicMaterial()); so.frustumCulled = false; so.customDepthMaterial = matSombra; V3.silhueta(so); so.layers.set(1); V3.vivo(marca => { for (const p of pessoas) if (!p.some && p.vulto > 0.5) marca(p.x, (p.y || 0) + p.piso + 2.2, p.z, 3.4); });      // a sombra de quem anda se refaz sozinha, sem mexer na do resto

  const texS = V3.tela(64, 64, g => { const q = g.createRadialGradient(32, 32, 3, 32, 32, 31); q.addColorStop(0, 'rgba(6,8,16,.34)'); q.addColorStop(1, 'rgba(6,8,16,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
  const imS = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.5, 1.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map: texS, transparent: true, depthWrite: false, toneMapped: false}), N); imS.count = 0; imS.frustumCulled = false; imS.renderOrder = 2; V3.cena.add(imS);

  // ===================== poses: t = tronco, k = cabeça, c = [coxa, joelho] em graus; pega = o que as mãos seguram =====================
  // pega.D (a mão do lado do crachá) e pega.E: p = ponto que a mão segura, no espaço da pessoa (x para o lado D, y altura, z para a
  // frente), f = para onde apontam os dedos, n = para onde a palma olha, r = meia espessura do objeto, fecha = dedos de 0 a 1,
  // abre = quanto o cotovelo se afasta do corpo (0.5 se não disser). Ele sempre aponta para baixo.
  const caixaNaMao = l => ({p: [l * 0.43, 2.44, 0.9], f: [-l * 0.12, -0.25, 1], n: [-l, 0.12, 0], fecha: 0.12});
  const naBarra = l => ({p: [l * 0.5, V3.GAIOLA.h - 0.042, 1.95 - V3.GAIOLA.d / 2 + 0.062], f: [-l * 0.08, 0.36, 0.93], n: [0, -0.93, 0.36], r: 0.042, fecha: 0.95});
  const POSES = {
    parado: {cE: [2, 3], cD: [-2, 4], t: 0, k: 2, pesa: 1},
    mesa: {cE: [4, 5], cD: [-5, 4], t: 11, k: 18},
    caixa: {luva: true, cE: [6, 8], cD: [-6, 5], t: 3, k: 14, pega: {D: caixaNaMao(1), E: caixaNaMao(-1)}},
    tela: {cE: [3, 4], cD: [-3, 5], t: 6, k: 9},
    puxar: {luva: true, cE: [18, 16], cD: [-16, 9], t: 8, k: 3},
    empurrar: {luva: true, cE: [0, 0], cD: [0, 0], t: 10, k: -7, pega: {D: naBarra(1), E: naBarra(-1)}},
    coletor: {segura: ['coletor'], cE: [2, 3], cD: [-3, 5], t: 3, k: 27, pesa: 0.5, pega: {E: {p: [-0.006, 2.889, 0.879], f: [0.866, 0.306, 0.395], n: [0, 0.79, -0.613], r: 0.045, fecha: 0.6}, D: {p: [0.16, 2.92, 0.86], f: [-0.62, -0.1, 0.75], n: [-0.35, -0.9, -0.15], r: 0.03, fecha: 0.5, treme: 0.022}}},
    bipar: {segura: ['coletor'], cE: [9, 9], cD: [-8, 6], t: 7, k: 12, pega: {E: {p: [-0.165, 2.838, 1.221], f: [0.867, -0.08, 0.493], n: [-0.01, 0.984, 0.176], r: 0.045, fecha: 0.6}}},
    prancheta: {segura: ['prancheta', 'caneta'], cE: [3, 4], cD: [-3, 3], t: 2, k: 24, pesa: 0.5, pega: {D: {p: [0.36, 2.74, 0.72], f: [-0.5, 0.34, 0.8], n: [-0.1, 0.8, -0.6], r: 0.052, fecha: -0.25}, E: {p: [-0.16, 3.035, 0.715], f: [0.55, -0.2, 0.8], n: [0.5, -0.86, 0.1], r: 0.02, fecha: 0.72, treme: 0.012}}},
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
    u.normalize(); w.normalize(); REPOUSO[l] = {jb, je, jm, L1, L2, u, manga: reto(u, vet(0, 0, 1)).clone(), R1: base(u, reto(u, vet(0, 0, 1))).transpose(), R2: base(w, reto(w, vet(0, 0, 1))).transpose(), R3: base(f, n).transpose()};
  }
  const Mi = new M4(), R = new M4(), Bs = new M4(), alvo = vet(), dedos = vet(), palma = vet(), sP = vet(), sF = vet(), sN = vet(), ombro = vet(), coto = vet(), punho = vet(), u1 = vet(), u2 = vet(), dobra = vet(), frente = vet(), fora = vet(), manga = vet(), arcoQ = new THREE.Quaternion();
  const osso = (k, m, lugar, j) => { A.copy(R).setPosition(lugar).multiply(B.makeTranslation(-j.x, -j.y, -j.z)); S[k].multiplyMatrices(m, A); };
  function alcancar(p, l, al, t, vivo, w) {                            // w: quanto a mão já chegou (0 = solta ao lado do corpo, 1 = no alvo); devolve quanto faltou de braço
    const q = REPOUSO[l], b = l < 0 ? 8 : 5, m = S[2], c = Math.cos(p.ry), s = Math.sin(p.ry), mx = (al.treme || 0) * vivo, no = (d, o) => o.set(d[0] * c + d[2] * s, d[1], d[2] * c - d[0] * s);
    Mi.copy(m).invert(); no([al.p[0] + Math.sin(t * 1.4 + l) * mx, al.p[1] + Math.sin(t * 2.1 + l * 2) * mx * 0.5, al.p[2] + Math.cos(t * 1.1 + l) * mx], alvo); alvo.x += p.x; alvo.y -= 0.004; alvo.z += p.z; alvo.applyMatrix4(Mi);
    no(al.f, dedos).transformDirection(Mi); reto(dedos, no(al.n, palma).transformDirection(Mi));
    if (w < 1) {
      A.multiplyMatrices(Mi, S[b + 2]); sF.set(l * Math.sin(AB), -Math.cos(AB), 0).transformDirection(A); sN.set(-l * Math.cos(AB), -Math.sin(AB), 0).transformDirection(A); sP.copy(q.jm).applyMatrix4(A).addScaledVector(sF, 0.165).addScaledVector(sN, 0.034);
      alvo.lerpVectors(sP, alvo, w); dedos.lerpVectors(sF, dedos, w).normalize(); reto(dedos, palma.lerpVectors(sN, palma, w));
    }
    punho.copy(alvo).addScaledVector(dedos, -0.165).addScaledVector(palma, -0.034 - (al.r || 0) * w); ombro.set(q.jb.x - l * 0.012, q.jb.y - 0.026, q.jb.z);
    u1.subVectors(punho, ombro); const d = u1.length(), D = Math.min(d, (q.L1 + q.L2) * 0.998); u1.divideScalar(d); punho.copy(ombro).addScaledVector(u1, D);
    const a = (q.L1 * q.L1 - q.L2 * q.L2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, q.L1 * q.L1 - a * a)); fora.set(l * (al.abre || 0.5), -0.8, -0.35); reto(u1, fora);      // o cotovelo cai para baixo, para trás e um pouco para fora
    coto.copy(ombro).addScaledVector(u1, a).addScaledVector(fora, h); u1.subVectors(coto, ombro).normalize(); u2.subVectors(punho, coto).normalize(); reto(u1, dobra.copy(fora).negate());
    manga.copy(q.manga).applyQuaternion(arcoQ.setFromUnitVectors(q.u, u1)); manga.applyAxisAngle(u1, Math.atan2(eixoC.crossVectors(manga, dobra).dot(u1), manga.dot(dobra)) * 0.45);      // a manga quase não torce no ombro: quem torce é o cotovelo
    R.multiplyMatrices(base(u1, reto(u1, manga), Bs), q.R1); osso(b, m, ombro, q.jb);
    frente.copy(dobra).multiplyScalar(u2.dot(u1)).addScaledVector(u1, -u2.dot(dobra)); fora.crossVectors(dedos, palma).multiplyScalar(-l); reto(u2, fora); const giro = Math.atan2(eixoC.crossVectors(frente, fora).dot(u2), frente.dot(fora)); frente.applyAxisAngle(u2, giro * 0.5);
    R.multiplyMatrices(base(u2, frente, Bs), q.R2); osso(b + 1, m, coto, q.je); R.multiplyMatrices(base(dedos, palma, Bs), q.R3); osso(b + 2, m, punho, q.jm); return d - D;
  }

  /** A mão como um lugar só, no galpão: a palma, com os eixos dos dedos e da palma, sem a largura nem a altura do corpo. */
  function lugarDaMao(l, o) {
    const q = REPOUSO[l], m = S[l < 0 ? 10 : 7]; sF.set(l * Math.sin(AB), -Math.cos(AB), 0); sN.set(-l * Math.cos(AB), -Math.sin(AB), 0); sP.copy(q.jm).addScaledVector(sF, 0.165).addScaledVector(sN, 0.034).applyMatrix4(m);
    sF.transformDirection(m); reto(sF, sN.transformDirection(m)); return base(sF, sN, o).setPosition(sP);
  }

  // ---------- a altura do chão: as placas das ruas e os nomes das áreas são chapas; quem passa por cima sobe nelas ----------
  const CHAPAS = []; { const por = (x, z, w, d, h) => CHAPAS.push([x - w / 2, x + w / 2, z - d / 2, z + d / 2, h]);
    for (const r of V3.RUAS) por(px(r.lado === 'B' ? 911.5 : 2077), r.zPlaca, 3.8, 5.46, 0.118); for (const [x, y, w, d, h] of [[911.5, 1351, 3.8, 5.46, 0.118], [2077, 1351, 3.8, 5.46, 0.118], [902, 309, 5.6, 1.72, 0.172], [2091, 309, 5.6, 1.72, 0.172], [698, 264, 5.9, 1.5, 0.172], [590, 630, 1.74, 8.4, 0.172], [590, 1126, 1.74, 13.4, 0.172], [186, 1496, 7, 1.42, 0.172], [645.5, 1382, 9.1, 2.9, 0.112], [694, 1247, 6.6, 0.98, 0.172], [2196, 1247, 5.3, 0.88, 0.172], [1310, 258, 1, 4.7, 0.172], [1681, 258, 1, 4.7, 0.172], [1563, 1364, 4.1, 1.08, 0.172], [1628, 1460, 1.95, 1.08, 0.172], [1412, 1474, 5.7, 1.08, 0.172]]) por(px(x), pz(y), w, d, h); }
  /** Quanto o chão sobe neste ponto, com uma rampa curta em volta de cada chapa. */
  V3.altoDoPiso = (x, z) => { let h = 0; for (const [x0, x1, z0, z1, a] of CHAPAS) { const f = Math.max(x0 - x, x - x1, z0 - z, z - z1); if (f < 0.22) { const k = Math.min(1, (0.22 - f) / 0.22); h = Math.max(h, a * k * k * (3 - 2 * k)); } } return h; };

  // ---------- pernas: cada pé fica plantado num ponto do chão do galpão e só sai dali para dar um passo ----------
  // u é o momento do passo de um pé: 0 = o calcanhar toca, APOIO = a ponta sai, 1 = toca de novo. No chão o pé rola do calcanhar para a
  // ponta sem sair do lugar; no ar, vai de onde saiu até onde o corpo vai estar quando ele pousar. Quem para com um pé longe do lugar dá
  // um passinho para se ajeitar. Um pé: x, z e ry no galpão; y, dz e g: altura do tornozelo, quanto ele avança por rolar e a inclinação.
  const PERNA = {}, APOIO = 0.62, TOR = J.peD[1], CAL = SOLA[0][2] - J.peD[2], PON = SOLA[1][2] - J.peD[2], R0 = {}, R1 = {}, P0 = {}, P1 = {}, rola = {}, onde = {}, Bacia = new M4(), quadril = vet(), joelho = vet(), pePos = vet(), LADOS = [1, -1];
  for (const l of LADOS) { const [jc, jj, jp] = [J.coxaD, J.canelaD, J.peD].map(j => vet(...esp(j, l))), u = jj.clone().sub(jc), w = jp.clone().sub(jj), L1 = u.length(), L2 = w.length(); u.normalize(); w.normalize(); PERNA[l] = {jc, jj, jp, L1, L2, R1: base(u, reto(u, vet(0, 0, 1))).transpose(), R2: base(w, reto(w, vet(0, 0, 1))).transpose()}; }
  const de01 = k => (k < 0 ? 0 : k > 1 ? 1 : k), suave = k => k * k * (3 - 2 * k), entre = (a, b, k) => a + (b - a) * k, volta = a => Math.atan2(Math.sin(a), Math.cos(a)), ligar = (a, b, va, vb, s) => a + s * (va + s * (3 * (b - a) - 2 * va - vb + s * (va + vb - 2 * (b - a))));
  const ciclo = ph => { const u = (ph / (2 * Math.PI) - 0.25) % 1; return u < 0 ? u + 1 : u; }, PERNA_TODA = PERNA[1].L1 + PERNA[1].L2;
  const inclinar = (g, o) => { const q = g < 0 ? CAL : PON, c = Math.cos(g), s = Math.sin(g); o.y = TOR * c + q * s; o.dz = q + TOR * s - q * c; o.g = g; return o; };      // o pé inclinado em cima do calcanhar ou da ponta
  function rolar(u, m, o, ergue = 0) {                                 // m: a força do passo, de 0 a 1; negativa = andando de costas; ergue: quanto o pé levanta no ar
    if (u <= APOIO) return inclinar(m * (u < 0.1 ? -0.3 * (1 - suave(u / 0.1)) : u < 0.34 ? 0 : (m < 0 ? 0.4 : 0.86) * ((u - 0.34) / (APOIO - 0.34)) ** 2), o);
    const k = 1 - APOIO, s = (u - APOIO) / k, e = 1e-3; rolar(APOIO, m, R0); rolar(APOIO - e, m, R1); const vy = (R0.y - R1.y) / e * k, vz = (R0.dz - R1.dz) / e * k, vg = (R0.g - R1.g) / e * k; rolar(0, m, R1);
    const v = Math.sin(Math.PI * s) ** 2, y = ligar(R0.y, R1.y, vy, 0, s) + ergue * 0.07 * v, dz = ligar(R0.dz, R1.dz, vz, 0, s); inclinar(ligar(R0.g, R1.g, vg, 0, s), o); o.y = Math.max(y, o.y + ergue * 0.06 * v); o.dz = dz; return o;
  }
  // parado: onde fica o tornozelo em relação ao quadril, pelos ângulos da pose
  const Y1 = J.canelaD[1] - J.coxaD[1], Z1 = J.canelaD[2] - J.coxaD[2], Y2 = J.peD[1] - J.canelaD[1], Z2 = J.peD[2] - J.canelaD[2], altoEmPe = c => { const a = -c[0] * D3, b = (c[1] - c[0]) * D3; return Y1 * Math.cos(a) - Z1 * Math.sin(a) + Y2 * Math.cos(b) - Z2 * Math.sin(b); }, avancoEmPe = c => { const a = -c[0] * D3, b = (c[1] - c[0]) * D3; return Y1 * Math.sin(a) + Z1 * Math.cos(a) + Y2 * Math.sin(b) + Z2 * Math.cos(b); };
  const noGalpao = (p, x, z, o) => { const c = Math.cos(p.ry), s = Math.sin(p.ry), e = p.alt * p.largo; o.x = p.x + (x * c + z * s) * e; o.z = p.z + (z * c - x * s) * e; return o; }, lugarDoPe = (p, q, l) => noGalpao(p, l * 0.335, avancoEmPe(l < 0 ? q.cE : q.cD), onde);
  function plantar(p, q) { for (const l of LADOS) { lugarDoPe(p, q, l); Object.assign(p.pes[l], {x: onde.x, z: onde.z, ry: p.ry + l * 0.1, y: TOR, dz: 0, g: 0, no: true, s: 1}); } p.vinha = false; p.desce = 0; p.piso = V3.altoDoPiso(p.x, p.z); }      // direto no lugar: quem acaba de aparecer
  const levanta = (pe, seg) => { pe.no = false; pe.s = 0; pe.seg = seg; pe.ox = pe.x; pe.oz = pe.z; pe.ory = pe.ry; pe.oy = pe.y; pe.odz = pe.dz; pe.og = pe.g; };
  /** O bico do pé de quem anda nunca pisa debaixo de uma gaiola: se ia cair ali, o passo sai para o lado mais perto. */
  function desviarPe(o, ry) {
    const bx = Math.sin(ry) * 0.4, bz = Math.cos(ry) * 0.4; for (const g of V3.gaiolas ? V3.gaiolas.lista : []) {
      if (!g || g.y > 1) continue; const x = o.x + bx - g.x - g.dx, z = o.z + bz - g.z - g.dz; if (Math.abs(x) > 1.4 || Math.abs(z) > 1.4) continue; const c = Math.cos(g.ry), s = Math.sin(g.ry), u = x * c - z * s, v = x * s + z * c, a = V3.GAIOLA.w / 2 + 0.1 - Math.abs(u), b = V3.GAIOLA.d / 2 + 0.1 - Math.abs(v); if (a <= 0 || b <= 0) continue;
      const du = a < b ? Math.sign(u) * a : 0, dv = a < b ? 0 : Math.sign(v) * b; o.x += du * c + dv * s; o.z += dv * c - du * s;
    }
  }
  const ATRAS_PES = 0.16;                                              // quem empurra anda com os pés este tanto mais para trás
  /** Até onde, à frente do corpo, dá para pisar: quem leva uma gaiola pisa antes dela, também na volta apertada. Quem puxa (coisa.atras) tem a frente livre. */
  function livreAFrente(p) {
    const h = p.presa.D || p.presa.E; if (!h || h.coisa.atras) return 9; const g = h.coisa, r = (g.ry || 0) - p.ry; return (g.x - p.x) * Math.sin(p.ry) + (g.z - p.z) * Math.cos(p.ry) - V3.GAIOLA.w / 2 * Math.abs(Math.sin(r)) - V3.GAIOLA.d / 2 * Math.abs(Math.cos(r)) - 0.47 * p.alt;
  }
  function pisar(p, q, dt, mx, mz, giro) {                             // mx, mz e giro: quanto o corpo andou e virou neste quadro
    const a = p.anda, reta = Math.hypot(mx, mz), tot = reta + Math.abs(giro) * 0.42, c = Math.cos(p.ry), s = Math.sin(p.ry); p.desce *= Math.exp(-dt * 6);
    if (p.novo || (reta > 0.9 && !a)) { p.novo = false; plantar(p, q); }
    if (a) {
      const k = p.vinha ? 1 - Math.exp(-dt * 10) : 1, D = p.passada * a; if (tot > 1e-5) { p.dx += ((mx * c - mz * s) / tot - p.dx) * k; p.dz += ((mx * s + mz * c) / tot - p.dz) * k; }      // para onde vai a passada, no espaço da pessoa
      if (!p.vinha) { const at = l => (p.pes[l].x - p.x) * mx + (p.pes[l].z - p.z) * mz, dif = at(1) - at(-1); p.vinha = true; p.fase = 2 * Math.PI * (APOIO + 0.23) - ((Math.abs(dif) > 1e-4 ? dif < 0 : p.i % 2) ? 0 : Math.PI); }      // o primeiro passo é do pé que ficou atrás
      p.fase += Math.min(tot, 1.5) * 2 * Math.PI / (p.passada * Math.max(0.2, a) * p.alt * p.largo); const m = a * Math.max(-1, Math.min(1, p.dz * 1.15)), xs = entre(0.335, 0.15, a * Math.abs(p.dz));
      for (const l of LADOS) {
        const pe = p.pes[l], u = ciclo(p.fase + (l > 0 ? 0 : Math.PI)); rolar(u, m, rola, a);
        if (u <= APOIO) pe.no = true;
        else { if (pe.no) levanta(pe, 0); const ido = suave((u - APOIO) / (1 - APOIO)), av = (1 - u + APOIO / 2) * D; noGalpao(p, l * xs + p.dx * av, Math.min(p.ate, p.dz * av - (0.19 + ATRAS_PES * p.fp) * a), onde); desviarPe(onde, p.ry + l * 0.1); pe.x = entre(pe.ox, onde.x, ido); pe.z = entre(pe.oz, onde.z, ido); pe.ry = pe.ory + volta(p.ry + l * 0.1 - pe.ory) * ido; }
        pe.y = rola.y; pe.dz = rola.dz; pe.g = rola.g; pe.s = 1;
      }
      return;
    }
    let pior = null, erro = 0.11, noAr = false;
    for (const l of LADOS) {
      const pe = p.pes[l]; lugarDoPe(p, q, l); const vira = volta(p.ry + l * 0.1 - pe.ry);
      if (!pe.no && pe.s >= 1) levanta(pe, 0.26);                      // parou com este pé no ar: ele termina o passo
      if (!pe.no) {
        noAr = true; pe.s = Math.min(1, pe.s + dt / pe.seg); const h = suave(pe.s), v = Math.sin(Math.PI * pe.s); pe.x = entre(pe.ox, onde.x, h); pe.z = entre(pe.oz, onde.z, h); pe.ry = pe.ory + volta(p.ry + l * 0.1 - pe.ory) * h; inclinar(entre(pe.og, 0, h) + 0.22 * v * (1 - pe.s), rola); pe.y = Math.max(entre(pe.oy, TOR, h), rola.y) + 0.075 * v * v; pe.dz = entre(pe.odz, 0, h); pe.g = rola.g; if (pe.s >= 1) { pe.no = true; pe.y = TOR; pe.dz = pe.g = 0; }
      } else { if (pe.g) inclinar(Math.abs(pe.g) < 0.004 ? 0 : pe.g * Math.exp(-dt * 13), pe); const e = Math.hypot(onde.x - pe.x, onde.z - pe.z) + Math.abs(vira) * 0.4; if (e > erro) { erro = e; pior = pe; } }
    }
    if (pior && !noAr) levanta(pior, 0.25 + 0.12 * Math.min(1, erro)); p.vinha = false; p.ajeita = noAr || !!pior;
  }
  function alturaBacia(f, D, m, atras) { const o = rolar(0, m, rola), L = PERNA_TODA * (0.997 - 0.012 * m), z = D * APOIO / 2 - 0.19 - atras + o.dz; return Math.sqrt(Math.max(1, L * L - z * z)) + o.y + m * 0.07 * (0.5 - 0.5 * Math.cos(4 * Math.PI * (ciclo(f) - 0.06))) - J.coxaD[1]; }
  function perna(l, c0, raiz, x, y, z, giro, g) {                      // leva o tornozelo até o ponto; o joelho dobra para a frente, entre o rumo do quadril e o do pé
    const q = PERNA[l]; quadril.copy(q.jc).applyMatrix4(Bacia); pePos.set(x, y, z); u1.subVectors(pePos, quadril); const d = u1.length(), k = Math.min(d, PERNA_TODA * 0.998); u1.divideScalar(d); pePos.copy(quadril).addScaledVector(u1, k); frente.set(Math.sin(giro * 0.6), 0, Math.cos(giro * 0.6));
    const a = (q.L1 * q.L1 - q.L2 * q.L2 + k * k) / (2 * k), h = Math.sqrt(Math.max(0, q.L1 * q.L1 - a * a)); reto(u1, fora.copy(frente)); joelho.copy(quadril).addScaledVector(u1, a).addScaledVector(fora, h);
    u1.subVectors(joelho, quadril).normalize(); R.multiplyMatrices(base(u1, reto(u1, dobra.copy(frente)), Bs), q.R1); osso(c0, raiz, quadril, q.jc);
    u2.subVectors(pePos, joelho).normalize(); R.multiplyMatrices(base(u2, reto(u2, dobra.copy(frente)), Bs), q.R2); osso(c0 + 1, raiz, joelho, q.jj); R.makeRotationFromEuler(E.set(g, giro, 0, 'YXZ')); osso(c0 + 2, raiz, pePos, q.jp);
  }

  // ---------- a pose de agora ----------
  // Numa troca de pose (p.de → p.pose, na proporção p.k) cada parte do corpo tem o seu tempo: a cabeça sai na frente, depois o tronco e as
  // pernas, e por fim as mãos, que recuam um pouco antes de ir (antes), fazem um arco e passam um pouco do ponto antes de assentar (depois).
  const poseDe = x => (typeof x === 'string' ? POSES[x] : x) || POSES.parado, peso = m => (m.w === undefined ? 1 : m.w), curva = (k, antes, depois) => { k = de01(k); const s = Math.sin(Math.PI * k); return suave(k) + s * s * (depois * k - antes * (1 - k)); };
  const novaMao = () => ({p: [0, 0, 0], f: [0, 0, 1], n: [0, -1, 0], r: 0, fecha: 0, treme: 0, w: 0}), AGORA = {t: 0, k: 0, pesa: 0, cE: [0, 0], cD: [0, 0], pega: {}}, MAO = {D: novaMao(), E: novaMao()};
  // gira uma direção na outra; quando são quase opostas, passa por um lado só, sem sumir no meio do caminho
  const girar = (a, b, k, o) => { const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], s = d < -0.5 ? Math.sin(Math.PI * de01(k)) * 0.9 : 0; o[0] = entre(a[0], b[0], k) + s * (a[1] * b[2] - a[2] * b[1] + 0.35 * a[1]); o[1] = entre(a[1], b[1], k) + s * (a[2] * b[0] - a[0] * b[2] - 0.35 * a[0]); o[2] = entre(a[2], b[2], k) + s * (a[0] * b[1] - a[1] * b[0]); return o; };
  function juntarMaos(a, b, k, l, o, arco = 1) {                       // de a para b; uma pode faltar: aí a mão vem do lado do corpo, ou volta para lá
    const u = a || b, v = b || a, q = de01(k), dx = v.p[0] - u.p[0], dy = v.p[1] - u.p[1], dz = v.p[2] - u.p[2], h = Math.hypot(dx, dy, dz) * Math.sin(Math.PI * q) * arco; o.w = entre(a ? peso(a) : 0, b ? peso(b) : 0, q);
    o.p[0] = u.p[0] + dx * k + l * 0.1 * h; o.p[1] = u.p[1] + dy * k + 0.13 * h; o.p[2] = u.p[2] + dz * k + 0.05 * h; girar(u.f, v.f, q, o.f); girar(u.n, v.n, q, o.n); o.r = entre(u.r || 0, v.r || 0, q); o.fecha = entre(u.fecha || 0, v.fecha || 0, q); o.treme = entre(u.treme || 0, v.treme || 0, q); o.abre = entre(u.abre || 0.5, v.abre || 0.5, q); return o;
  }
  function poseAgora(p) {
    const B = poseDe(p.pose); if (!p.de) return B; const A = poseDe(p.de), k = p.k, o = AGORA, kc = curva(k / 0.64, 0, p.depois * 0.35), kt = curva((k - 0.05) / 0.86, p.antes * 0.6, p.depois * 0.7), kp = suave(de01((k - 0.06) / 0.9));
    o.k = entre(A.k || 0, B.k || 0, kc); o.t = entre(A.t || 0, B.t || 0, kt); o.pesa = entre(A.pesa || 0, B.pesa || 0, kp); for (let i = 0; i < 2; i++) { o.cE[i] = entre(A.cE[i], B.cE[i], kp); o.cD[i] = entre(A.cD[i], B.cD[i], kp); }
    for (const m of ['D', 'E']) { const a = A.pega && A.pega[m], b = B.pega && B.pega[m]; o.pega[m] = a || b ? juntarMaos(a, b, curva((k - (m === 'D' ? 0.19 : 0.13)) / 0.81, p.antes, p.depois), m === 'D' ? 1 : -1, MAO[m]) : null; }
    return o;
  }
  const guardar = h => ({p: h.p.slice(), f: h.f.slice(), n: h.n.slice(), r: h.r, fecha: h.fecha, treme: h.treme, abre: h.abre, w: h.w}), copiar = q => { const o = Object.assign({}, q, {cE: q.cE.slice(), cD: q.cD.slice(), pega: {}}); for (const m in q.pega || {}) if (q.pega[m]) o.pega[m] = guardar(q.pega[m]); return o; };
  /** A mão presa num ponto de alguma coisa que pode andar: o ponto dela agora, no espaço da pessoa. */
  function maoPresa(p, m, pose) {
    const h = p.presa[m]; if (!h) return pose; if (h.solta) return juntarMaos(pose || null, h.solta, suave(h.k), m === 'D' ? 1 : -1, h.agora, 0.8); const g = h.coisa, q = h.pega, cg = Math.cos(g.ry || 0), sg = Math.sin(g.ry || 0), c = Math.cos(p.ry), s = Math.sin(p.ry), x = g.x + q.p[0] * cg + q.p[2] * sg - p.x, z = g.z + q.p[2] * cg - q.p[0] * sg - p.z, a = (g.ry || 0) - p.ry, ca = Math.cos(a), sa = Math.sin(a);
    const v = h.vai; v.p[0] = x * c - z * s; v.p[1] = q.p[1] + (g.y || 0) - p.piso - (p.y || 0); v.p[2] = x * s + z * c; for (const e of ['f', 'n']) { v[e][0] = q[e][0] * ca + q[e][2] * sa; v[e][1] = q[e][1]; v[e][2] = q[e][2] * ca - q[e][0] * sa; }
    v.r = q.r || 0; v.fecha = entre(0.14, q.fecha || 0, suave(de01((h.k - 0.74) / 0.26))); v.treme = 0; v.abre = q.abre || 0.5; v.w = 1; if (h.k >= 1) return v;
    return juntarMaos(h.de || pose || null, v, suave(h.k), m === 'D' ? 1 : -1, h.agora, 0.8);
  }

  function mover(p, q, quieto) {                                       // põe as juntas no lugar; devolve a altura do chão onde a pessoa está
    const a = p.anda, f = p.fase, s = Math.sin(f), t = p.t + p.i * 7.3, i0 = p.i * NO * 12, e = p.alt, vivo = V3.calmo || quieto ? 0 : 1, pega = q.pega || {}, forca = quieto ? 0 : p.fv, tronco = q.t + forca * 13 + p.falta * 46, ex = e * p.largo;
    const pesa = Math.sin(t * 0.33 + p.i) * vivo * (q.pesa || 0) * (1 - a), resp = Math.sin(t * 1.5) * vivo, jeito = (p.s1 - 0.5) * 3 * vivo;
    S[0].compose(v.set(p.x, 0, p.z), new THREE.Quaternion().setFromEuler(E.set(0, p.ry, 0)), new THREE.Vector3(ex, e, ex)); const raiz = W.copy(S[0]);
    const D = p.passada * a, emPe = TOR - J.coxaD[1] - Math.min(altoEmPe(q.cE), altoEmPe(q.cD)), alto = entre(emPe, a ? alturaBacia(f, D, a, 0.14 * p.fp) - 0.05 * p.fp * a : 0, suave(de01(a / 0.4))) - Math.abs(forca) * 0.045, cr = Math.cos(p.ry), sr = Math.sin(p.ry);
    const bacia = () => junta(0, raiz, J.quadril, a * 3 + forca * 5, a * s * -8 * Math.max(0, p.dz), a * Math.cos(f) * 2.8 + pesa * 2.4, a * Math.cos(f) * 0.05 + pesa * 0.075, alto - p.desce, -forca * 0.1 - p.falta * 0.12); bacia(); Bacia.copy(A);
    for (const l of LADOS) {                                           // a bacia desce o que for preciso para os dois pés alcançarem o chão
      const pe = p.pes[l], x = pe.x - p.x, z = pe.z - p.z, gi = volta(pe.ry - p.ry), o = l > 0 ? P0 : P1; o.gi = gi; o.x = (x * cr - z * sr) / ex + pe.dz * Math.sin(gi); o.z = (x * sr + z * cr) / ex + pe.dz * Math.cos(gi); o.y = pe.y + (V3.altoDoPiso(pe.x, pe.z) - p.piso) / e;
      quadril.copy(PERNA[l].jc).applyMatrix4(Bacia); const passa = quadril.y - o.y - Math.sqrt(Math.max(0.2, (PERNA_TODA * 0.997) ** 2 - (o.x - quadril.x) ** 2 - (o.z - quadril.z) ** 2)); if (passa > 0.001) { p.desce += passa; bacia(); Bacia.copy(A); }
    }
    perna(1, 11, raiz, P0.x, P0.y, P0.z, P0.gi, p.pes[1].g); perna(-1, 14, raiz, P1.x, P1.y, P1.z, P1.gi, p.pes[-1].g);
    junta(1, S[0], J.coluna, tronco * 0.5 + a * 2 + jeito * 0.4, a * s * 5, -pesa * 2.2 - a * Math.cos(f) * 2.4); junta(2, S[1], J.peito, tronco * 0.5 + resp * 0.5, a * s * (10 - 4 * p.fp), -pesa * 1.2 - a * Math.cos(f) * 0.8);
    const solta = 1 - p.ak, lado = ((p.olha || 0) / D3 + Math.sin(t * 0.21) * 7 * vivo * (1 - a)) * solta + p.oy * p.ak - a * s * 4, desce = (q.k + tronco * 0.35) * solta + p.op * p.ak - tronco * 0.35 - tronco * 0.65 * p.ak;      // quem olha para um ponto leva a cabeça até ele, incline o corpo ou não
    junta(3, S[2], J.pescoco, desce * 0.45 - tronco * 0.3 * solta, lado * 0.4, 0); junta(4, S[3], J.cabeca, desce * 0.55 - tronco * 0.35 * solta + Math.sin(t * 0.37) * 1.6 * vivo, lado * 0.6, pesa * 1.5);
    const chao = (p.y || 0) + p.piso, sobe = chao + 0.004; let falta = 0;
    for (const l of [-1, 1]) {                                         // braços: seguram alguma coisa ou balançam com o passo
      const m = l < 0 ? 'E' : 'D', b = l < 0 ? 8 : 5, al = quieto ? pega[m] : maoPresa(p, m, pega[m]), w = al ? de01(peso(al)) : 0, sp = Math.sin(f + (l > 0 ? 0 : Math.PI)), solto = 0.82 + p.s2 * 0.36;
      if (w < 1) {
        Q.makeRotationFromEuler(E.set((sp * 30 * a * solto - 3) * D3, 0, l * 8 * D3, 'XYZ')).multiply(RZi[l]); braco(b, S[2], esp(J.bracoD, l), Q, l * -0.012, -0.026);
        Q.copy(RZ[l]).multiply(B.makeRotationFromEuler(E.set(-(17 + a * 10 + 24 * Math.max(0, -sp) * a) * D3, 0, 0))).multiply(B.makeRotationY(-l * 6 * D3)).multiply(RZi[l]); braco(b + 1, S[b], esp(J.antebracoD, l), Q);
        Q.copy(RZ[l]).multiply(B.makeRotationFromEuler(E.set(-4 * D3, -l * 7 * D3, 0, 'YXZ'))).multiply(RZi[l]); braco(b + 2, S[b + 1], esp(J.maoD, l), Q);
      }
      if (w) { const longe = alcancar(p, l, al, t, vivo, w); if (p.presa[m]) falta = Math.max(falta, longe * w); }
      braco(l > 0 ? 17 : 18, S[b + 2], esp(J.dedosD, l), Q.makeRotationZ(-l * (w ? entre(0.3, al.fecha || 0, w) : 0.3) * 1.25));                                    // os dedos fecham no nó
    }
    p.longe = falta;
    for (const m in p.mao) { const o = p.mao[m]; o.malha.matrix.makeTranslation(0, sobe, 0).multiply(lugarDaMao(m === 'E' ? -1 : 1, Q)).multiply(o.rel); o.malha.matrixWorldNeedsUpdate = true; }     // o que está na mão vai junto com ela
    for (let k = 0; k < NO; k++) { const m = S[k].elements, o = i0 + k * 12; dados[o] = m[0]; dados[o + 1] = m[4]; dados[o + 2] = m[8]; dados[o + 3] = m[12]; dados[o + 4] = m[1]; dados[o + 5] = m[5]; dados[o + 6] = m[9]; dados[o + 7] = m[13] + sobe; dados[o + 8] = m[2]; dados[o + 9] = m[6]; dados[o + 10] = m[10]; dados[o + 11] = m[14]; }
    return chao;
  }

  // ---------- quem aparece em cada nível de detalhe ----------
  const LIM = fraco ? [11, 40] : [15, 46];
  function repartir() {
    const n = [0, 0, 0]; let k = 0;
    const por = (g, i, p) => { g.attributes.quem.setXYZW(i, p.i, p.s1, p.s2, 1 - p.vulto); g.attributes.corPele.setXYZW(i, p.cor.r, p.cor.g, p.cor.b, p.luva ? 1 : 0); };
    for (const p of pessoas) {
      if (p.some || !p.vulto) { imS.setMatrixAt(p.i, V3.ZERO); continue; } const d = V3.longeDaCamera(p.x, 2.2, p.z), q = d < LIM[0] * (p.nv === 0 ? 1.1 : 1) ? 0 : d < LIM[1] * (p.nv === 1 ? 1.1 : 1) ? 1 : 2, fora = Math.max(0, V3.CASA.X0 - p.x, p.x - V3.CASA.X1), m = Math.max(0, 1 - fora / 3) * p.alt * p.vulto;
      p.nv = q; por(NIVEIS[q], n[q]++, p); if (fora < 1.8 && p.vulto > 0.5) por(geoSo, k++, p); imS.setMatrixAt(p.i, V3.mtx(p.x, (p.y || 0) + p.piso + 0.022, p.z, p.ry, m, 1, m));        // quem sai por uma passagem perde a sombra antes de sumir
    }
    NIVEIS.forEach((g, q) => { g.instanceCount = n[q]; vistos[q].visible = n[q] > 0; g.attributes.quem.needsUpdate = g.attributes.corPele.needsUpdate = true; }); geoSo.instanceCount = k; geoSo.attributes.quem.needsUpdate = geoSo.attributes.corPele.needsUpdate = true; imS.count = pessoas.length; imS.instanceMatrix.needsUpdate = true;
  }
  // ===================== o que vai na mão: cada objeto diz em que mão vai e onde fica numa pose; daí em diante ele acompanha a mão =====================
  const PELE_OBJ = {lustro: V3.queSome(V3.M.lustro.clone()), tinta: V3.queSome(V3.M.tinta.clone())}, OBJETOS = {};
  V3.objeto = (nome, o) => { OBJETOS[nome] = o; };                     // {mao: 'D' | 'E', pose, lugar: matriz no espaço da pessoa, material: 'lustro' | 'tinta', faz: b => peças}
  V3.segurar = (p, nome) => {
    const o = OBJETOS[nome], anda = p.anda; o.geo = o.geo || V3.geoDe(o.faz); if (p.mao[o.mao]) V3.soltar(p, p.mao[o.mao].nome);
    p.anda = 0; const chao = mover(p, poseDe(o.pose), true); p.anda = anda;
    const rel = new M4().makeTranslation(0, chao + 0.004, 0).multiply(lugarDaMao(o.mao === 'E' ? -1 : 1, Q)).invert().multiply(V3.mtx(p.x, chao, p.z, p.ry)).multiply(o.lugar), malha = new THREE.Mesh(o.geo, PELE_OBJ[o.material]);
    malha.matrixAutoUpdate = false; malha.castShadow = malha.receiveShadow = true; malha.layers.set(1); malha.name = 'na-mao:' + nome; malha.visible = !p.some && p.vulto > 0.5; V3.cena.add(malha); p.mao[o.mao] = {nome, malha, rel}; p.pronto = false; mover(p, poseAgora(p));      // a pose de medir não aparece
  };
  V3.prever(() => Object.values(OBJETOS).map(o => { if (o.amostra) return o.amostra; o.geo = o.geo || V3.geoDe(o.faz); const m = o.amostra = new THREE.Mesh(o.geo, PELE_OBJ[o.material]); m.castShadow = m.receiveShadow = true; m.layers.set(1); return m; }));      // o primeiro bip do dia não espera a prancheta ser montada
  V3.soltar = (p, nome) => { for (const m in p.mao) if (!nome || p.mao[m].nome === nome) { V3.cena.remove(p.mao[m].malha); delete p.mao[m]; } };      // sem nome: solta tudo
  V3.objeto('coletor', {mao: 'E', pose: 'coletor', material: 'lustro', lugar: V3.mtx(-0.08, 2.87, 0.84, Math.PI, 1, 1, 1, 0.66), faz: b => V3.pecasColetor(b)});
  // atrás da prancheta vai o QR da expedição: o desenho de qr/expedicao.svg, linha por linha, com as partes vizinhas juntas num retângulo só
  const QR = '1fc716b7f 105189241 175c8405d 1742c695d 174dfcf5d 104688241 1fd55557f 00083a100 0ec185f06 090b9e3e6 1bd5c5e7f 0991b8c58 1b4631da2 031dd126c 03ee5bdb2 1f9cd483f 085871d70 199720656 0ff18593e 1e37946d3 024ab2515 102619607 01ca4fe4b 0b3b716b9 124b3e5f4 001daa910 1fc4afb52 105d7d117 174d927ff 1751b24ab 1757419ec 105c05791 1fc062850'
    .split(' ').map(h => parseInt(h, 16).toString(2).padStart(33, '0').split('').map(Number));
  function qrDaExpedicao(b, y, zc, lado) {                             // olhando por trás, com o prendedor para cima
    const n = QR.length, m = lado / (n + 8), g = QR.map(l => l.slice()), chapa = new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2); b.laje('#fdfdfb', 0, y, zc, lado + 0.03, 0.006, lado + 0.03, {rc: 0.02, b: 0.002});
    for (let l = 0; l < n; l++) for (let c = 0; c < n; c++) {
      if (!g[l][c]) continue; let w = 1, h = 1; while (g[l][c + w]) w++; while (l + h < n && g[l + h].slice(c, c + w).every(Boolean)) h++;
      for (let i = 0; i < h; i++) g[l + i].fill(0, c, c + w); b.geo(chapa, '#101114', V3.mtx((n / 2 - c - w / 2) * m, y - 0.0045, zc + (l + h / 2 - n / 2) * m, 0, w * m, 1, h * m)); c += w - 1;
    }
  }
  V3.objeto('prancheta', {mao: 'D', pose: 'prancheta', material: 'tinta', lugar: V3.mtx(0.1, 2.84, 0.84, Math.PI, 1, 1, 1, 0.7), faz: tn => {
      qrDaExpedicao(tn, -0.016, -0.06, 0.52); tn.laje('#7a5230', 0, 0, 0, 0.64, 0.03, 0.88, {rc: 0.05, b: 0.01}); tn.laje('#fdfdfb', 0, 0.02, 0.03, 0.55, 0.012, 0.74, {rc: 0.012, b: 0.003}); tn.laje('#c9ced6', 0, 0.035, -0.385, 0.3, 0.035, 0.1, {rc: 0.03, b: 0.012}); tn.cil('#9aa1ab', 0, 0.055, -0.41, 0.026, 0.3, {eixo: 'x', seg: 12});
      tn.laje('#1b2468', 0, 0.027, -0.27, 0.47, 0.002, 0.05, {rc: 0.004, b: 0.0008}); for (let i = 0; i < 7; i++) { tn.laje('#9aa3b5', 0.05, 0.027, -0.18 + i * 0.075, 0.37, 0.002, 0.011, {rc: 0.002, b: 0.0008, nc: 1}); tn.laje(i < 4 ? '#12894a' : '#d5dae3', -0.19, 0.027, -0.18 + i * 0.075, 0.036, 0.002, 0.036, {rc: 0.005, b: 0.0008, nc: 1}); }
  }});
  V3.objeto('caneta', {mao: 'E', pose: 'prancheta', material: 'tinta', lugar: new M4(), faz: tn => { tn.tubo('#1a3fa8', [-0.02, 2.915, 0.816], [-0.2, 3.255, 0.615], 0.016, 10); tn.tubo('#e9edf4', [0, 2.88, 0.838], [-0.02, 2.915, 0.816], 0.009, 8); }});

  // pes: ver pisar; presa: as mãos presas em alguma coisa; fv: o corpo inclinado pela força; av, ak, oy e op: a cabeça voltada para um ponto;
  // vulto: de 0 (não se vê, mas já é de alguém) a 1; vv: está aparecendo ou sumindo
  const NOVA_PESSOA = () => ({ate: 9, pes: {1: {}, '-1': {}}, presa: {}, forca: 0, fv: 0, fp: 0, falta: 0, longe: 0, desce: 0, piso: 0, dx: 0, dz: 1, passada: 3.2, antes: 0.3, depois: 0.45, alvo: null, av: 0, ak: 0, oy: 0, op: 0, novo: true, vinha: false, vulto: 1, vv: 0});
  V3.pessoa = o => {
    if (pessoas.length >= N) return null;
    const i = pessoas.length, p = Object.assign({i, x: 0, z: 0, ry: 0, pose: 'parado', anda: 0, ate: 9, fase: r() * 6, alt: 0.945 + r() * 0.085, largo: 0.96 + r() * 0.12, vel: 2.9, t: r() * 40, s1: r(), s2: r(), cor: PELES[Math.floor(r() * PELES.length)], mao: {}, de: null, k: 1, kv: 1}, NOVA_PESSOA(), o); if (p.luva === undefined) p.luva = !!poseDe(p.pose).luva || r() < 0.2;
    p.ux = p.x; p.uz = p.z; p.ury = p.ry; pessoas.push(p); plantar(p, poseDe(p.pose)); for (const n of poseDe(p.pose).segura || []) V3.segurar(p, n); mover(p, poseAgora(p)); ossos.needsUpdate = true; return p;
  };
  V3.POSES = POSES; V3.pose = (base, o) => Object.assign({}, poseDe(base), o, {pega: Object.assign({}, poseDe(base).pega, o.pega)});      // uma pose a partir de outra, mudando só o que interessa
  /** Troca de pose aos poucos. antes: quanto a mão recua antes de ir; depois: quanto passa do ponto antes de assentar (0 = nada). */
  V3.posar = (p, pose, seg = 0.4, {antes = 0.3, depois = 0.45} = {}) => { const ja = V3.calmo || !(seg > 0); p.de = ja ? null : p.de ? copiar(poseAgora(p)) : p.pose; p.pose = pose; p.k = 0; p.kv = ja ? 0 : 1 / seg; p.antes = antes; p.depois = depois; p.pronto = false; };
  const maoAgora = h => (h.k > 0 ? guardar(h.solta && h.k >= 1 ? h.solta : h.k >= 1 ? h.vai : h.agora) : h.de);      // onde a mão presa está agora
  /** Leva as mãos até pontos de uma coisa ({x, z, ry, y}) e as deixa presas ali: a coisa anda e os braços acompanham. pega: {D, E}, no espaço da coisa. */
  V3.agarrar = (p, coisa, pega, seg = 0.35) => { for (const m of ['D', 'E']) if (pega[m]) { const h = p.presa[m]; p.presa[m] = {coisa, pega: pega[m], k: V3.calmo ? 1 : 0, kv: 1 / Math.max(0.01, seg), de: h ? maoAgora(h) : null, vai: novaMao(), agora: novaMao()}; } p.pronto = false; };
  V3.largar = (p, seg = 0.3, maos = 'DE') => { for (const m of maos) { const h = p.presa[m]; if (!h) continue; if (h.de && h.k < 1) { h.solta = maoAgora(h); h.k = 1; } h.de = null; h.kv = -1 / Math.max(0.01, V3.calmo ? 0.01 : seg); } };      // de onde está para a pose, sem passar de novo pelo ponto de antes
  /** Olha para um ponto ({x, y, z}, que pode andar). null: volta a olhar para onde a pose manda. */
  V3.olhar = (p, alvo, seg = 0.3) => { if (alvo) p.alvo = alvo; p.av = (alvo ? 1 : -1) / Math.max(0.01, seg); };
  /** Como a mão fica quando o objeto que ela segura está em `lugar` (matriz no espaço da pessoa): monta a pose pelo objeto, e não pela mão. */
  V3.maoNoObjeto = (nome, lugar) => { const o = OBJETOS[nome], h = poseDe(o.pose).pega[o.mao], m = new M4().multiplyMatrices(lugar, new M4().copy(o.lugar).invert()); return {p: vet(...h.p).applyMatrix4(m).toArray(), f: vet(...h.f).transformDirection(m).toArray(), n: vet(...h.n).transformDirection(m).toArray(), r: h.r, fecha: h.fecha, treme: 0}; };
  /** Um ponto do objeto que está na mão, no galpão agora (x, y e z são os da peça); null se a pessoa não está com ele. */
  V3.noObjeto = (p, nome, x = 0, y = 0, z = 0) => { for (const m in p.mao) if (p.mao[m].nome === nome) return vet(x, y, z).applyMatrix4(p.mao[m].malha.matrix); return null; };
  const JUNTAS = {quadril: 0, coluna: 1, peito: 2, pescoco: 3, cabeca: 4, bracoD: 5, antebracoD: 6, maoD: 7, bracoE: 8, antebracoE: 9, maoE: 10, coxaD: 11, canelaD: 12, peD: 13, coxaE: 14, canelaE: 15, peE: 16};
  /** Onde está um ponto do corpo agora, no galpão. x, y e z são os da malha parada. */
  V3.noCorpo = (p, nome, x, y, z, o = vet()) => { const d = dados, i = (p.i * NO + JUNTAS[nome]) * 12; return o.set(d[i] * x + d[i + 1] * y + d[i + 2] * z + d[i + 3], d[i + 4] * x + d[i + 5] * y + d[i + 6] * z + d[i + 7], d[i + 8] * x + d[i + 9] * y + d[i + 10] * z + d[i + 11]); };
  V3.palma = (p, m, o) => { const l = m === 'E' ? -1 : 1, j = J.maoD; return V3.noCorpo(p, 'mao' + m, l * (j[0] + Math.sin(AB) * 0.165 - Math.cos(AB) * 0.034), j[1] - Math.cos(AB) * 0.165 - Math.sin(AB) * 0.034, j[2], o); };
  V3.pessoas = pessoas; V3.quem = nome => pessoas.find(p => p.nome === nome) || null;
  V3.figurante = o => {                                                // alguém emprestado: usa quem já saiu de cena (não quem ainda espera, escondido, a vez de entrar) ou põe mais uma pessoa (null se o galpão já está cheio de gente)
    const p = pessoas.find(p => p.reserva && p.some && !p.espera); if (!p) return V3.pessoa(Object.assign({reserva: true}, o));
    const s = Math.random; V3.soltar(p); Object.assign(p, NOVA_PESSOA(), {pose: 'parado', de: null, anda: 0, olha: 0, y: 0, some: false, cor: PELES[Math.floor(s() * PELES.length)], alt: 0.945 + s() * 0.085, largo: 0.96 + s() * 0.12, s1: s(), s2: s(), luva: s() < 0.3}, o); p.ux = p.x; p.uz = p.z; p.ury = p.ry; p.pronto = false; for (const n of poseDe(p.pose).segura || []) V3.segurar(p, n); return p;
  };
  /** Aparece ou some no lugar, aos poucos, sem vir andando. Quem some volta a ficar livre para outra cena. */
  V3.surgir = (p, seg = 0.45) => { p.vv = V3.calmo ? 1e3 : 1 / seg; };
  V3.sumir = (p, seg = 0.4) => { p.vv = V3.calmo ? -1e3 : -1 / seg; };
  let vez = 0;
  function sentir(p, dt) {                                             // o que muda sozinho a cada quadro: a força do corpo, o olhar, as mãos presas e o chão
    p.fv += (Math.max(-1, Math.min(1, p.forca)) - p.fv) * Math.min(1, dt * 7); p.fp += ((p.presa.D || p.presa.E ? 1 : 0) - p.fp) * Math.min(1, dt * 6); p.falta += (Math.min(0.4, p.longe) - p.falta) * Math.min(1, dt * 7); p.piso += (V3.altoDoPiso(p.x, p.z) - p.piso) * Math.min(1, dt * 12);
    for (const m of ['D', 'E']) { const h = p.presa[m]; if (h) { h.k = Math.min(1, h.k + dt * h.kv); if (h.k <= 0) delete p.presa[m]; } }
    if (p.vv) { p.vulto = de01(p.vulto + dt * p.vv); for (const m in p.mao) p.mao[m].malha.visible = p.vulto > 0.5; if (p.vulto === (p.vv > 0 ? 1 : 0)) { if (p.vv < 0) { V3.soltar(p); p.some = true; p.vulto = 1; } p.vv = 0; } }
    if (p.av) { p.ak = de01(p.ak + dt * p.av); if (p.ak <= 0) { p.alvo = null; p.av = 0; } }
    if (p.alvo) { const g = p.alvo, x = g.x - p.x, z = g.z - p.z, k = p.ak < 0.05 ? 1 : 1 - Math.exp(-dt * 10), oy = Math.max(-72, Math.min(72, volta(Math.atan2(x, z) - p.ry) / D3)), op = Math.max(-28, Math.min(58, Math.atan2(3.95 * p.alt + p.piso - g.y, Math.max(0.4, Math.hypot(x, z))) / D3)); p.oy += (oy - p.oy) * k; p.op += (op - p.op) * k; }
  }
  V3.animar((dt, t, agora) => {
    let mexeu = false, passou = false;
    for (const p of pessoas) {
      const mx = p.x - p.ux, mz = p.z - p.uz, giro = volta(p.ry - p.ury), d = Math.hypot(mx, mz) + (p.anda ? Math.abs(giro) * 0.42 : 0); p.ux = p.x; p.uz = p.z; p.ury = p.ry;      // girar no lugar também dá passinhos
      if (p.some !== p.estava) { p.estava = p.some; passou = true; for (const m in p.mao) p.mao[m].malha.visible = !p.some && p.vulto > 0.5; if (!p.some) p.novo = true; } if (p.some) { p.sumiu = true; continue; } if (V3.calmo && d < 0.001 && !p.sumiu && p.pronto && !p.vv) continue;
      if (p.de && (p.k += dt * p.kv) >= 1) p.de = null; p.t += dt; sentir(p, dt); if (p.anda) { p.vel += (Math.min(d / Math.max(dt, 1e-3), 12) - p.vel) * Math.min(1, dt * 2.5); p.passada = 5 * Math.min(0.84, Math.max(0.36, 0.42 + 0.08 * p.vel)) * (0.96 + 0.08 * p.s2) * (p.dz < -0.3 ? 0.6 : 1); p.ate = livreAFrente(p); if (p.ate < 9) p.passada = Math.max(1.5, Math.min(p.passada * (1 - 0.15 * p.fp), (Math.max(0, p.ate) + 0.19 + ATRAS_PES * p.fp) * 2 / APOIO)); passou = true; } else if (p.vv) passou = true; else if (p.nv === 2 && !p.ajeita && !p.presa.D && !p.presa.E && (p.i + Math.round(agora / 16)) % 3) continue;      // empurrando, o passo é mais curto e mais ligeiro: o corpo não afunda. Quem está longe e parado se mexe em menos quadros
      p.sumiu = false; p.pronto = true; const q = poseAgora(p); pisar(p, q, dt, mx, mz, giro); mover(p, q); mexeu = true;
    }
    if (mexeu) { ossos.needsUpdate = true; V3.sombraViva(); }
    if (passou || agora - vez > 200) { vez = agora; repartir(); }
  }, true);

  // ===================== quem mora no galpão, cada um com a mão no que está fazendo (V3.quem(nome) devolve a pessoa) =====================
  const G = Math.PI, mao = (x, y, z, f, n, r = 0.02, fecha = 0.15, treme = 0.02) => ({p: [x, y, z], f, n, r, fecha, treme}), PLANA = [0, -0.94, -0.33], morador = (nome, x, z, ry, pose, o) => { const p = V3.pessoa(Object.assign({nome, x, z, ry, pose, olha: 0}, o)); p.casa = {x, z, ry, pose, olha: p.olha}; return p; }, com = (pose, D, E) => V3.pose(pose, {pega: {D, E}});
  morador('area-ps', px(727), pz(232) - 2.4, 0, com('mesa', mao(-0.36, 2.64, 0.57, [0, -0.36, 0.93], [0, -0.93, -0.36], 0.015, 0.45), mao(-1.0, 2.64, 0.57, [0.1, -0.36, 0.93], [0, -0.93, -0.36], 0.015, 0.45)));     // Área PS: abrindo a caixa
  [1476, 1516].forEach((x, i) => { morador('flow-' + (i + 1), px(x), pz(193) - 1.3, 0, 'caixa'); V3.quem('flow-' + (i + 1)).caixa = V3.esteiraCentral.solto({x: px(x), y: 2.48, z: pz(193) - 0.4, ry: 0, w: 0.86, h: 0.56, p: 0.62, pele: V3.pele('parda', r), naMao: true}); });                                                 // abastecendo a esteira
  [[px(1423) - 0.5, 252, 1], [px(1570) + 0.5, 250, -1]].forEach(([x, z, s], i) => {                                                                                       // bancadas: uma mão na etiqueta que sai da impressora, a outra na mesa
    const etiqueta = mao(s * 0.3, 2.46, 1.0, [s * 0.18, -0.24, 0.95], [0, -0.96, -0.24], 0.012, 0.42, 0.02), mesa = mao(-s * 0.42, 2.03, 0.8, [s * 0.12, -0.35, 0.93], PLANA, 0.02, 0.25, 0.05);
    morador('bancada-' + (i + 1), x, pz(z), s * G / 2, s > 0 ? com('mesa', etiqueta, mesa) : com('mesa', mesa, etiqueta), {olha: s * 0.35});
  });
  morador('goleiro', px(1497), pz(1369) + 0.42, G, com('mesa', mao(-0.24, 2.34, 0.9, [-0.1, 0.75, 0.66], [0, -0.66, 0.75], 0, 0.1, 0.012), mao(-0.86, 2.34, 0.9, [0.1, 0.75, 0.66], [0, -0.66, 0.75], 0, 0.1, 0.012)), {olha: -0.3});       // empurrando o volume
  morador('ps', px(1594), pz(1450), -G / 2 - 0.25, com('tela', mao(0.02, 2.2, 0.94, [-0.2, -0.2, 0.96], [0, -0.98, -0.2], 0.035, 0.3, 0.012), mao(-0.56, 2.84, 1.24, [0, 0.1, 1], [0.35, -0.93, 0.1], 0, 0.45, 0.03)));                       // um dedo na tela e a outra mão no mouse
  V3.PUXA = {braco: 0.44, alto: 2.36, D: mao(0.24, 0, 0, [0, -0.87, -0.5], [0, 0.5, -0.87], 0.042, 0.95, 0)};      // quem puxa a transpaleteira: a alça fica atrás do corpo, a esta distância e nesta altura
  morador('recebimento', px(2176) - 1.97, pz(249) - 1.0, -G / 2, Object.assign(com('puxar', Object.assign({}, V3.PUXA.D, {p: [V3.PUXA.D.p[0], V3.PUXA.alto, -V3.PUXA.braco]})), {segura: ['coletor']}));       // entrando com o palete, uma mão na alça e o coletor na outra
  morador('area-big', px(147), pz(687), -G / 2, 'coletor'); morador('tintas', px(300), pz(1120), 0.2, 'bipar'); morador('lider-b', px(574), pz(860), -G / 2, 'prancheta'); morador('lider-topo', px(1200), pz(210), 0.5, 'prancheta');       // conferência, leitura e líderes (o de cima fica fora do caminho atrás da Rua 1)
}, 60);
