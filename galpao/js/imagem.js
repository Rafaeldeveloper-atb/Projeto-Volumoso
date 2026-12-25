// Galpão 3D do volumoso · IMAGEM: o acabamento da câmera. Desenha a cena num quadro à parte, calcula onde a luz chega
// menos (cantos, embaixo das gaiolas, entre as caixas), escurece esses pontos de leve e entrega a imagem final.
// Quem manda no capricho é js/fluidez.js: I.esc, quanto do quadro é usado (menos pontos, mais velocidade; trocar não custa nada, porque o quadro
// continua o mesmo), e I.fino, com ou sem esse sombreado.
'use strict';
V3.imagem = (() => {
  const T = THREE, I = {ligada: false, esc: 1, fino: true}; let ren, cena, cam, quadro, meia, meia2, q, tela, olho, mAO, mBorra, mFim, mLimpo;
  const vs = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
  const comum = `precision highp float; varying vec2 vUv; uniform highp sampler2D prof; uniform mat4 desfaz; uniform vec2 uso, usoM, beira;      // uso e usoM: a parte usada do quadro e do quadro pela metade
    float funda( vec2 u ) { return texture2DLodEXT( prof, clamp( u, beira, 1.0 - beira ) * uso, 0.0 ).x; }
    vec3 ponto( vec2 u, float d ) { vec4 p = desfaz * vec4( vec3( u, d ) * 2.0 - 1.0, 1.0 ); return p.xyz / p.w; }
    float grao( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
    vec2 guarda( float k ) { k = clamp( k, 0.0, 1.0 ) * 255.0; return vec2( floor( k ) / 255.0, fract( k ) ); }
    float le( vec2 g ) { return g.x + g.y / 255.0; }`, acaba = `
        vec2 v = vUv - 0.5; c *= 1.0 - dot( v, v ) * 0.2; c = mix( vec3( dot( c, vec3( 0.3, 0.59, 0.11 ) ) ), c, 1.06 );
        gl_FragColor = vec4( c + ( grao( gl_FragCoord.xy ) - 0.5 ) / 255.0, 1.0 );`,
    // com menos pontos que a tela, a imagem é ampliada: um realce nas bordas devolve o que a ampliação borra
    amplia = `vec3 imagem( vec2 u ) { vec2 k = clamp( u, beira, 1.0 - beira ) * uso; vec3 c = texture2D( cor, k ).rgb; if ( realce < 0.01 ) return c;
        vec2 p = beira * uso * 1.6; vec3 a = texture2D( cor, k + vec2( p.x, 0.0 ) ).rgb, b = texture2D( cor, k - vec2( p.x, 0.0 ) ).rgb, d = texture2D( cor, k + vec2( 0.0, p.y ) ).rgb, e = texture2D( cor, k - vec2( 0.0, p.y ) ).rgb;
        return clamp( c + ( c - ( a + b + d + e ) * 0.25 ) * realce, min( c, min( min( a, b ), min( d, e ) ) ), max( c, max( max( a, b ), max( d, e ) ) ) ); }`;
  const mat = (fs, u) => new T.ShaderMaterial({vertexShader: vs, fragmentShader: comum + fs, uniforms: Object.assign({prof: {value: null}, desfaz: {value: new T.Matrix4()}, uso: {value: new T.Vector2(1, 1)}, usoM: {value: new T.Vector2(1, 1)}, beira: {value: new T.Vector2()}}, u), depthTest: false, depthWrite: false, toneMapped: false});

  I.iniciar = (r, c, k) => {
    ren = r; cena = c; cam = k; if (!ren.capabilities.isWebGL2) return;
    const N = V3.fraco ? 9 : 16;
    mAO = mat(`uniform vec2 px; uniform float escala, alcance, fim;
      void main() {
        float d = funda( vUv ); if ( d >= 0.99999 ) { gl_FragColor = vec4( 1.0, guarda( 1.0 ), 1.0 ); return; }
        vec3 C = ponto( vUv, d );
        vec3 l = C - ponto( vUv - vec2( px.x, 0.0 ), funda( vUv - vec2( px.x, 0.0 ) ) ), r = ponto( vUv + vec2( px.x, 0.0 ), funda( vUv + vec2( px.x, 0.0 ) ) ) - C;
        vec3 b = C - ponto( vUv - vec2( 0.0, px.y ), funda( vUv - vec2( 0.0, px.y ) ) ), t = ponto( vUv + vec2( 0.0, px.y ), funda( vUv + vec2( 0.0, px.y ) ) ) - C;
        vec3 n = normalize( cross( abs( l.z ) < abs( r.z ) ? l : r, abs( b.z ) < abs( t.z ) ? b : t ) );
        float giro = grao( gl_FragCoord.xy ) * 6.2832, rp = clamp( escala * alcance / - C.z, 3.0, 150.0 ), r2 = alcance * alcance, vies = 0.018 + 0.0009 * - C.z, s = 0.0;
        for ( int i = 0; i < ${N}; i ++ ) {
          float a = ( float( i ) + 0.5 ) / ${N}.0, g = float( i ) * 2.39996 + giro; vec2 u = vUv + vec2( cos( g ), sin( g ) ) * pow( a, 0.75 ) * rp * px;
          vec3 v = ponto( u, funda( u ) ) - C; float vv = dot( v, v ), f = max( 1.0 - vv / r2, 0.0 );
          s += f * f * max( dot( v, n ) - vies, 0.0 ) / ( sqrt( vv ) + 0.02 );
        }
        gl_FragColor = vec4( clamp( 1.0 - s * 2.1 / ${N}.0, 0.0, 1.0 ), guarda( - C.z / fim ), 1.0 );
      }`, {px: {value: new T.Vector2()}, escala: {value: 1}, alcance: {value: 1.5}, fim: {value: 1}});
    mBorra = mat(`uniform sampler2D ao; uniform vec2 passo;
      void main() { vec4 c = texture2D( ao, vUv * usoM ); float z = le( c.yz ), s = c.x * 1.4, p = 1.4;
        for ( int i = 1; i < 4; i ++ ) for ( int k = -1; k < 2; k += 2 ) { vec4 v = texture2D( ao, clamp( vUv + passo * float( i * k ), beira, 1.0 - beira ) * usoM ); float w = ( 1.0 - float( i ) * 0.2 ) * exp( - abs( le( v.yz ) - z ) * 900.0 ); s += v.x * w; p += w; }
        gl_FragColor = vec4( s / p, c.yz, 1.0 ); }`, {ao: {value: null}, passo: {value: new T.Vector2()}});
    mFim = mat(`uniform sampler2D cor, ao; uniform vec2 meio; uniform float fim, forca, realce; ${amplia}
      void main() {
        vec3 c = imagem( vUv ); float d = funda( vUv ), a = 1.0;
        if ( d < 0.99999 ) { float z = - ponto( vUv, d ).z / fim, s = 0.0, p = 0.0001; for ( int i = 0; i < 4; i ++ ) { vec4 v = texture2D( ao, clamp( vUv + ( vec2( float( i & 1 ), float( i >> 1 ) ) - 0.5 ) * meio, meio * 0.5, 1.0 - meio * 0.5 ) * usoM ); float w = exp( - abs( le( v.yz ) - z ) * 700.0 ) + 0.0005; s += v.x * w; p += w; } a = s / p; }
        c = pow( c, vec3( 2.2 ) ); a = mix( 1.0, a, forca ); c *= vec3( pow( a, 1.12 ), pow( a, 1.04 ), pow( a, 0.94 ) );
        c = pow( c, vec3( 1.0 / 2.2 ) );${acaba}
      }`, {cor: {value: null}, ao: {value: null}, meio: {value: new T.Vector2()}, fim: {value: 1}, forca: {value: 0.92}, realce: {value: 0}});
    mLimpo = mat(`uniform sampler2D cor; uniform float realce; ${amplia}
      void main() { vec3 c = imagem( vUv );${acaba} }`, {cor: {value: null}, realce: {value: 0}});      // sem o sombreado dos cantos
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    q = new T.Mesh(g, mAO); q.frustumCulled = false; tela = new T.Scene(); tela.add(q); olho = new T.Camera(); I.ligada = true;
  };
  I.tamanho = (w, h) => {
    if (!I.ligada) return; for (const a of [quadro, meia, meia2]) if (a) { if (a.depthTexture) a.depthTexture.dispose(); a.dispose(); }
    quadro = new T.WebGLRenderTarget(w, h, {samples: 4, encoding: T.sRGBEncoding, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType), stencilBuffer: false});
    quadro.texture.internalFormat = 'RGBA8'; quadro.isXRRenderTarget = true;            // a cor já sai pronta (curva e sRGB), igual a desenhar direto na tela
    const mw = Math.ceil(w / 2), mh = Math.ceil(h / 2), o = {depthBuffer: false}; meia = new T.WebGLRenderTarget(mw, mh, o); meia2 = new T.WebGLRenderTarget(mw, mh, o);
    I.w = w; I.h = h; I.mw = mw; I.mh = mh; I.ew = 0;
  };
  const janela = (a, w, h, W, H) => { a.viewport.set(0, 0, w, h); a.scissor.set(0, 0, w, h); a.scissorTest = w < W || h < H; };
  // só uma parte do quadro: menos pontos para a placa pintar. width e height dizem ao three.js quanto copiar do quadro de bordas lisas para a imagem: só a
  // parte pintada, e não o quadro inteiro, que num tablet custava quase tanto quanto pintar. O tamanho de verdade, na placa, é I.w por I.h.
  function usar() {
    const w = Math.max(2, Math.round(I.w * I.esc)), h = Math.max(2, Math.round(I.h * I.esc)); if (w === I.ew && h === I.eh) return; I.ew = w; I.eh = h; const mw = Math.ceil(w / 2), mh = Math.ceil(h / 2);
    janela(quadro, w, h, I.w, I.h); quadro.width = w; quadro.height = h; janela(meia, mw, mh, I.mw, I.mh); janela(meia2, mw, mh, I.mw, I.mh); I.fw = 1 / mw; I.fh = 1 / mh;
    for (const m of [mAO, mBorra, mFim, mLimpo]) { const u = m.uniforms; u.uso.value.set(w / I.w, h / I.h); u.usoM.value.set(mw / I.mw, mh / I.mh); u.beira.value.set(0.5 / w, 0.5 / h); if (u.realce) u.realce.value = Math.max(0, 1 - w / I.w) * 1.7; }
    mBorra.uniforms.beira.value.set(0.5 / mw, 0.5 / mh); mAO.uniforms.px.value.set(1 / w, 1 / h); mFim.uniforms.meio.value.set(1 / mw, 1 / mh);
  }
  /** O quadro, com o tamanho de verdade de volta: é com ele que o three.js o refaz na placa, se ela soltou a página. */
  I.alvo = () => { if (quadro) { quadro.width = I.w; quadro.height = I.h; I.ew = 0; } return quadro; };
  /** Os quatro acabamentos já ficam prontos na partida: trocar de nível no meio do caminho não faz a placa preparar nada. */
  I.preparar = () => { for (const [m, alvo] of [[mAO, meia], [mBorra, meia], [mFim, null], [mLimpo, null]]) { q.material = m; ren.setRenderTarget(alvo); ren.compile(tela, olho); } ren.setRenderTarget(null); };
  const passar = (m, alvo) => { q.material = m; ren.setRenderTarget(alvo); ren.render(tela, olho); };
  /** A profundidade só é copiada quando o sombreado dos cantos vai precisar dela. */
  I.desenhar = () => {
    if (!ren.properties.get(quadro).__webglFramebuffer) ren.setRenderTarget(I.alvo());      // quadro novo (a janela mudou de tamanho): ele nasce na placa inteiro, e só depois se usa uma parte
    usar(); ren.setRenderTarget(quadro); ren.properties.get(quadro).__ignoreDepthValues = !I.fino; ren.render(cena, cam); V3.fluidez.contar(); if (!I.fino) { mLimpo.uniforms.cor.value = quadro.texture; passar(mLimpo, null); return; }
    const fim = Math.min(3000, cam.position.distanceTo(V3.ctl.target) * 3 + 160);
    for (const m of [mAO, mBorra, mFim]) { m.uniforms.prof.value = quadro.depthTexture; m.uniforms.desfaz.value.copy(cam.projectionMatrixInverse); }
    mAO.uniforms.fim.value = mFim.uniforms.fim.value = fim; mAO.uniforms.escala.value = I.eh * 0.5 / Math.tan(cam.fov * Math.PI / 360);
    passar(mAO, meia); mBorra.uniforms.ao.value = meia.texture; mBorra.uniforms.passo.value.set(I.fw, 0); passar(mBorra, meia2); mBorra.uniforms.ao.value = meia2.texture; mBorra.uniforms.passo.value.set(0, I.fh); passar(mBorra, meia);
    mFim.uniforms.cor.value = quadro.texture; mFim.uniforms.ao.value = meia.texture; passar(mFim, null);
  };
  return I;
})();
