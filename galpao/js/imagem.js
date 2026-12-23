// Galpão 3D do volumoso · IMAGEM: o acabamento da câmera. Desenha a cena num quadro à parte, calcula onde a luz chega
// menos (cantos, embaixo das gaiolas, entre as caixas), escurece esses pontos de leve e entrega a imagem final.
// Se o aparelho não acompanhar, o núcleo desliga esta parte sozinho e a cena continua, só sem esse sombreado fino.
'use strict';
V3.imagem = (() => {
  const T = THREE, I = {ligada: false}; let ren, cena, cam, quadro, meia, meia2, q, tela, olho, mAO, mBorra, mFim;
  const vs = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
  const comum = `precision highp float; varying vec2 vUv; uniform highp sampler2D prof; uniform mat4 desfaz;
    vec3 ponto( vec2 u, float d ) { vec4 p = desfaz * vec4( vec3( u, d ) * 2.0 - 1.0, 1.0 ); return p.xyz / p.w; }
    float grao( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }
    vec2 guarda( float k ) { k = clamp( k, 0.0, 1.0 ) * 255.0; return vec2( floor( k ) / 255.0, fract( k ) ); }
    float le( vec2 g ) { return g.x + g.y / 255.0; }`;
  const mat = (fs, u) => new T.ShaderMaterial({vertexShader: vs, fragmentShader: comum + fs, uniforms: Object.assign({prof: {value: null}, desfaz: {value: new T.Matrix4()}}, u), depthTest: false, depthWrite: false, toneMapped: false});

  I.iniciar = (r, c, k) => {
    ren = r; cena = c; cam = k; if (!ren.capabilities.isWebGL2) return;
    const N = V3.fraco ? 9 : 16;
    mAO = mat(`uniform vec2 px; uniform float escala, alcance, fim;
      void main() {
        float d = texture2D( prof, vUv ).x; if ( d >= 0.99999 ) { gl_FragColor = vec4( 1.0, guarda( 1.0 ), 1.0 ); return; }
        vec3 C = ponto( vUv, d );
        vec3 l = C - ponto( vUv - vec2( px.x, 0.0 ), texture2D( prof, vUv - vec2( px.x, 0.0 ) ).x ), r = ponto( vUv + vec2( px.x, 0.0 ), texture2D( prof, vUv + vec2( px.x, 0.0 ) ).x ) - C;
        vec3 b = C - ponto( vUv - vec2( 0.0, px.y ), texture2D( prof, vUv - vec2( 0.0, px.y ) ).x ), t = ponto( vUv + vec2( 0.0, px.y ), texture2D( prof, vUv + vec2( 0.0, px.y ) ).x ) - C;
        vec3 n = normalize( cross( abs( l.z ) < abs( r.z ) ? l : r, abs( b.z ) < abs( t.z ) ? b : t ) );
        float giro = grao( gl_FragCoord.xy ) * 6.2832, rp = clamp( escala * alcance / - C.z, 3.0, 150.0 ), r2 = alcance * alcance, vies = 0.018 + 0.0009 * - C.z, s = 0.0;
        for ( int i = 0; i < ${N}; i ++ ) {
          float a = ( float( i ) + 0.5 ) / ${N}.0, g = float( i ) * 2.39996 + giro; vec2 u = vUv + vec2( cos( g ), sin( g ) ) * pow( a, 0.75 ) * rp * px;
          vec3 v = ponto( u, texture2D( prof, u ).x ) - C; float vv = dot( v, v ), f = max( 1.0 - vv / r2, 0.0 );
          s += f * f * max( dot( v, n ) - vies, 0.0 ) / ( sqrt( vv ) + 0.02 );
        }
        gl_FragColor = vec4( clamp( 1.0 - s * 2.1 / ${N}.0, 0.0, 1.0 ), guarda( - C.z / fim ), 1.0 );
      }`, {px: {value: new T.Vector2()}, escala: {value: 1}, alcance: {value: 1.5}, fim: {value: 1}});
    mBorra = mat(`uniform sampler2D ao; uniform vec2 passo;
      void main() { vec4 c = texture2D( ao, vUv ); float z = le( c.yz ), s = c.x * 1.4, p = 1.4;
        for ( int i = 1; i < 4; i ++ ) for ( int k = -1; k < 2; k += 2 ) { vec4 v = texture2D( ao, vUv + passo * float( i * k ) ); float w = ( 1.0 - float( i ) * 0.2 ) * exp( - abs( le( v.yz ) - z ) * 900.0 ); s += v.x * w; p += w; }
        gl_FragColor = vec4( s / p, c.yz, 1.0 ); }`, {ao: {value: null}, passo: {value: new T.Vector2()}});
    mFim = mat(`uniform sampler2D cor, ao; uniform vec2 meio; uniform float fim, forca;
      void main() {
        vec3 c = texture2D( cor, vUv ).rgb; float d = texture2D( prof, vUv ).x, a = 1.0;
        if ( d < 0.99999 ) { float z = - ponto( vUv, d ).z / fim, s = 0.0, p = 0.0001; for ( int i = 0; i < 4; i ++ ) { vec4 v = texture2D( ao, vUv + ( vec2( float( i & 1 ), float( i >> 1 ) ) - 0.5 ) * meio ); float w = exp( - abs( le( v.yz ) - z ) * 700.0 ) + 0.0005; s += v.x * w; p += w; } a = s / p; }
        c = pow( c, vec3( 2.2 ) ); a = mix( 1.0, a, forca ); c *= vec3( pow( a, 1.12 ), pow( a, 1.04 ), pow( a, 0.94 ) );
        c = pow( c, vec3( 1.0 / 2.2 ) ); vec2 v = vUv - 0.5; c *= 1.0 - dot( v, v ) * 0.2; c = mix( vec3( dot( c, vec3( 0.3, 0.59, 0.11 ) ) ), c, 1.06 );
        gl_FragColor = vec4( c + ( grao( gl_FragCoord.xy ) - 0.5 ) / 255.0, 1.0 );
      }`, {cor: {value: null}, ao: {value: null}, meio: {value: new T.Vector2()}, fim: {value: 1}, forca: {value: 0.92}});
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));
    q = new T.Mesh(g, mAO); q.frustumCulled = false; tela = new T.Scene(); tela.add(q); olho = new T.Camera(); I.ligada = true;
  };
  I.tamanho = (w, h) => {
    if (!I.ligada) return; for (const a of [quadro, meia, meia2]) if (a) { if (a.depthTexture) a.depthTexture.dispose(); a.dispose(); }
    quadro = new T.WebGLRenderTarget(w, h, {samples: 4, encoding: T.sRGBEncoding, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType), stencilBuffer: false});
    quadro.texture.internalFormat = 'RGBA8'; quadro.isXRRenderTarget = true;            // a cor já sai pronta (curva e sRGB), igual a desenhar direto na tela
    const mw = Math.ceil(w / 2), mh = Math.ceil(h / 2), o = {depthBuffer: false}; meia = new T.WebGLRenderTarget(mw, mh, o); meia2 = new T.WebGLRenderTarget(mw, mh, o);
    mAO.uniforms.px.value.set(1 / w, 1 / h); mFim.uniforms.meio.value.set(1 / mw, 1 / mh); I.w = w; I.h = h; I.mw = mw; I.mh = mh;
  };
  const passar = (m, alvo) => { q.material = m; ren.setRenderTarget(alvo); ren.render(tela, olho); };
  I.desenhar = () => {
    ren.setRenderTarget(quadro); ren.render(cena, cam);
    const fim = Math.min(3000, cam.position.distanceTo(V3.ctl.target) * 3 + 160), sr = ren.shadowMap.autoUpdate;
    for (const m of [mAO, mBorra, mFim]) { m.uniforms.prof.value = quadro.depthTexture; m.uniforms.desfaz.value.copy(cam.projectionMatrixInverse); }
    mAO.uniforms.fim.value = mFim.uniforms.fim.value = fim; mAO.uniforms.escala.value = I.h * 0.5 / Math.tan(cam.fov * Math.PI / 360);
    passar(mAO, meia); mBorra.uniforms.ao.value = meia.texture; mBorra.uniforms.passo.value.set(1 / I.mw, 0); passar(mBorra, meia2); mBorra.uniforms.ao.value = meia2.texture; mBorra.uniforms.passo.value.set(0, 1 / I.mh); passar(mBorra, meia);
    mFim.uniforms.cor.value = quadro.texture; mFim.uniforms.ao.value = meia.texture; passar(mFim, null); ren.shadowMap.autoUpdate = sr;
  };
  I.desligar = () => { I.ligada = false; for (const a of [quadro, meia, meia2]) if (a) a.dispose(); quadro = meia = meia2 = null; ren.setRenderTarget(null); };
  return I;
})();
