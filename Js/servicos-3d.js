// Serviços · maquete 3D premium da fazenda (Three.js pelo importmap do <head>)
// Lê data-ativa (1 a 6) e --servicos-progresso da seção #servicos, que o
// Js/servicos.js atualiza no scroll. Dá pra arrastar pra girar; ao soltar,
// a câmera volta pro ângulo do serviço. Sem WebGL, o SVG do mapa continua.
// Assets (CC0, Poly Haven): Imagens/Maquete/. Em file:// eles não carregam
// (o navegador bloqueia textura local no WebGL) e a maquete usa só cor.
(function () {
  const secao = document.getElementById('servicos');
  const alvo = document.getElementById('servicos3d');
  if (!secao || !alvo) return;

  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches || location.hash === '#estatico';
  const mobile = window.matchMedia('(max-width: 1023px)').matches;
  // só o celular (tela em pé) ganha a câmera mais perto e mais alta; tablet fica como era
  const celular = window.matchMedia('(max-width: 767px)').matches;
  const toque = window.matchMedia('(pointer: coarse)').matches;

  // Com WebGL, esconde o mapa antigo (SVG) desde já, pra ele não piscar antes
  // da maquete. Se o 3D falhar ou demorar demais, o SVG volta.
  const mapaEl = alvo.closest('.servicos__mapa');
  function voltarSvg(e) {
    if (e) console.warn('Maquete 3D indisponível:', e);
    if (!mapaEl.classList.contains('tem-3d')) mapaEl.classList.remove('vai-3d');
  }
  let temWebgl = false;
  try {
    const c = document.createElement('canvas');
    temWebgl = !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { temWebgl = false; }
  if (temWebgl) mapaEl.classList.add('vai-3d');

  let montando = false;
  function iniciar() {
    if (montando) return;
    montando = true;
    io.disconnect();
      Promise.all([
        import('three'),
        import('three/addons/controls/OrbitControls.js'),
        import('three/addons/loaders/RGBELoader.js'),
        import('three/addons/utils/BufferGeometryUtils.js'),
        import('three/addons/geometries/RoundedBoxGeometry.js'),
      ])
        .then(([THREE, oc, rgbe, bgu, rb]) => montar(THREE, oc.OrbitControls, rgbe.RGBELoader, bgu, rb.RoundedBoxGeometry))
        .catch(voltarSvg);
      setTimeout(() => voltarSvg(), 20000); // rede muito lenta: mostra o mapa antigo
  }
  const io = new IntersectionObserver((entradas) => {
    if (entradas.some((e) => e.isIntersecting)) iniciar();
  }, { rootMargin: '800px 0px' });
  // Tela de carregamento (14/12/2026, João: "até a maquete aparecer eu scrollo
  // e tudo quebra"): o Js/carregando.js pede a montagem logo depois do "load",
  // com a tela na frente, e a maquete fica pronta antes da pessoa rolar.
  window.addEventListener('gaia:montar-maquete', iniciar, { once: true });
  // Leveza (09/12/2026): a seção fica logo abaixo da hero, então o gatilho
  // disparava junto com a abertura e os ~3 MB da maquete disputavam a rede
  // com a foto da hero. Agora só começa depois do "load" e de uma folga.
  function comecar() {
    const folga = window.requestIdleCallback || ((f) => setTimeout(f, 200));
    folga(() => io.observe(secao), { timeout: 1500 });
  }
  // 11/12/2026 (João: "demorando muito para carregar"): esperar o "load" deixava
  // a maquete refém de script de fora (o Clarity segurava o load até ~4,6 s no
  // 4G). Agora basta a foto da hero ter chegado (ou o load, o que vier antes).
  // 14/12/2026 (PageSpeed 47, João: "quero melhorar"): a maquete montava logo
  // depois da foto do hero, sem ninguém rolar, e travava a página (~2 s de
  // processador no celular). Agora ela espera o primeiro sinal de uso (rolar,
  // tocar, mover o mouse, tecla); sem nenhum em 8 s, começa do mesmo jeito.
  // Se a página já abriu rolada (voltar, âncora), começa na hora.
  let comecou = false;
  const sinais = ['scroll', 'wheel', 'touchstart', 'pointermove', 'keydown'];
  const vai = () => {
    if (comecou) return;
    comecou = true;
    sinais.forEach((ev) => window.removeEventListener(ev, vai));
    comecar();
  };
  // Baixar antes, montar depois (14/12/2026, João: "a maquete ainda demora
  // para carregar"). Depois do "load", em tempo ocioso, o navegador só BAIXA
  // os arquivos da maquete (three.js, céu e texturas) pro cache, em baixa
  // prioridade; não monta nada, então não trava a página. Na 1ª rolagem a
  // montagem acha tudo pronto. Mesmas URLs que o montar() usa.
  function preBaixar() {
    if (!temWebgl || location.protocol === 'file:') return;
    const mapa = document.querySelector('script[type="importmap"]');
    let imp = {};
    try { imp = JSON.parse(mapa.textContent).imports || {}; } catch (e) { return; }
    const ext = imp['three/addons/'] || '';
    const tam = celular ? '-512' : '';
    const M = 'Imagens/Maquete/';
    [
      imp.three,
      ext + 'controls/OrbitControls.js',
      ext + 'loaders/RGBELoader.js',
      ext + 'utils/BufferGeometryUtils.js',
      ext + 'geometries/RoundedBoxGeometry.js',
      M + 'ceu-entardecer-512.hdr',
      M + 'folhas.webp',
      M + `grama-cor${tam}.webp`, M + `grama-normal${tam}.webp`,
      M + `solo-cor${tam}.webp`, M + `solo-normal${tam}.webp`, M + 'casca-cor.webp',
    ].forEach((url) => {
      if (url && !comecou) fetch(url, { priority: 'low', mode: 'cors', credentials: 'same-origin' }).catch(() => {});
    });
  }
  // Começar antes do "load" (na foto do hero, ou foto + fontes) foi testado
  // em 14/12/2026 e derrubou o PageSpeed (LCP 5 s → 10,5 s): o download
  // disputava a fonte do botão do hero. Fica no "load"; o vazio enquanto a
  // maquete monta agora é coberto pela foto dela (.servicos__poster).
  const ocioso = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 2000 }) : setTimeout(f, 300));
  if (document.readyState === 'complete') ocioso(preBaixar);
  else window.addEventListener('load', () => ocioso(preBaixar), { once: true });

  if (window.scrollY > 0 || location.hash) vai();
  else {
    sinais.forEach((ev) => window.addEventListener(ev, vai, { once: true, passive: true }));
    // sem o "8 s sem uso, monta assim mesmo" (15/12/2026): montar sem ninguém
    // olhar travava o processador na medição do PageSpeed; a foto da maquete
    // (.servicos__poster) já fica no lugar até a 1ª rolagem
  }

  async function montar(THREE, OrbitControls, RGBELoader, BGU, RoundedBoxGeometry) {
    // A montagem é pesada (~0,6 s). Ela é feita em pedaços, devolvendo a vez
    // ao navegador entre um e outro, pra rolagem não congelar.
    const tempos = [];
    let marco = performance.now();
    function pausa(nome) {
      const agora = performance.now();
      tempos.push([nome, Math.round(agora - marco), Math.round(agora)]);
      return new Promise((r) => setTimeout(() => { marco = performance.now(); r(); }, 0));
    }
    // Dentro de laço comprido: devolve a vez ao navegador a cada ~30 ms de conta
    // (11/12/2026: o relevo fazia ~0,45 s seguidos num computador mais lento)
    let ultimaFolga = performance.now();
    function folga() {
      if (performance.now() - ultimaFolga < 30) return null;
      return new Promise((r) => setTimeout(() => { ultimaFolga = performance.now(); r(); }, 0));
    }
    // ---------- Renderer ----------
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch (e) {
      voltarSvg(e);
      return;
    }
    // Nítida (João, 07/12/2026: a de desfoque de miniatura ficou "borrada"):
    // no computador desenha em pelo menos 1,5x a tela (superamostragem);
    // a qualidade adaptativa volta pra 1x se o computador não aguentar.
    const dprBase = window.devicePixelRatio || 1;
    // Teto 1,75x (08/12/2026): em 2x a placa não fechava o quadro nas trocas de etapa
    // (33 ms); em 1,75x, 0 quadro lento nas 6 etapas, com a mesma nitidez (MSAA)
    // Celular em 1,25x: o teste de 1,75x + sombra 2048 + mais capim (11/12/2026)
    // deixou a rolagem travada no celular do João; medido: ~20% menos quadros e
    // tarefas de 50 a 100 ms. Voltou pro de antes.
    renderer.setPixelRatio(mobile ? Math.min(dprBase, 1.25) : Math.min(Math.max(dprBase, 1.5), 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // O sol é fixo: a sombra só é recalculada quando alguma camada cresce
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;

    // ---------- Assets (HDRI e texturas) ----------
    const BASE = 'Imagens/Maquete/';
    const TEX_CEL = celular ? '-512' : '';
    const comAssets = location.protocol !== 'file:';
    const tempo = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);
    const texLoader = new THREE.TextureLoader();
    // 11/12/2026: com createImageBitmap a foto da textura é decodificada fora
    // do fio principal (o <img> do TextureLoader decodificava ~0,3 s de uma vez
    // no 1º quadro). flipY na própria decodificação = mesma orientação de antes.
    const bitmapLoader = typeof createImageBitmap === 'function'
      ? new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none' })
      : null;
    const carregarTex = (url) => (bitmapLoader
      ? bitmapLoader.loadAsync(url).then((bmp) => { const t = new THREE.Texture(bmp); t.flipY = false; t.needsUpdate = true; return t; })
      : texLoader.loadAsync(url));
    const tex = (nome, ehCor) => (comAssets
      ? tempo(carregarTex(BASE + nome).then((t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        if (ehCor) t.colorSpace = THREE.SRGBColorSpace;
        return t;
      }).catch(() => null), 9000)
      : Promise.resolve(null));
    // Foto de folhas de verdade (6 folhas com transparência): vira os cachos da copa
    const imgFolhas = comAssets ? await tempo(new Promise((r) => {
      const im = new Image();
      im.onload = () => r(im);
      im.onerror = () => r(null);
      im.src = BASE + 'folhas.webp';
    }), 9000) : null;
    const [hdr, gramaCor, gramaNormal, soloCor, soloNormal, cascaCor] = await Promise.all([
      comAssets ? tempo(new RGBELoader().loadAsync(BASE + 'ceu-entardecer-512.hdr').catch(() => null), 9000) : null,
      // Celular baixa as texturas de 512 px (11/12/2026): na tela pequena a de 1024
      // não aparece (a grama se repete 6 vezes) e eram ~1,3 MB a mais no 4G
      tex(`grama-cor${TEX_CEL}.webp`, true), tex(`grama-normal${TEX_CEL}.webp`), tex(`solo-cor${TEX_CEL}.webp`, true), tex(`solo-normal${TEX_CEL}.webp`), tex('casca-cor.webp', true),
    ]);

    // Cara de maquete fotografada: sombra de
    // contato (GTAO). Só no computador; a qualidade adaptativa desliga se pesar.
    // Desligado em 09/12/2026 (leveza): era o passo mais caro da placa de vídeo.
    const USAR_AO = false;
    const modPos = !USAR_AO || mobile || !comAssets ? null : await Promise.all([
      import('three/addons/postprocessing/EffectComposer.js'),
      import('three/addons/postprocessing/RenderPass.js'),
      import('three/addons/postprocessing/GTAOPass.js'),
      import('three/addons/postprocessing/OutputPass.js'),
    ]).catch(() => null);

    await pausa('Luz (depois de baixar os assets)');
    alvo.appendChild(renderer.domElement);
    const cena = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);

    // ---------- Luz: céu de fim de tarde + sol baixo ----------
    if (hdr) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      cena.environment = pmrem.fromEquirectangular(hdr).texture;
      cena.environmentIntensity = 0.8;
      hdr.dispose();
      pmrem.dispose();
    }
    cena.add(new THREE.HemisphereLight(0xdfe8f0, 0x4a4030, hdr ? 0.42 : 1.1));
    const sol = new THREE.DirectionalLight(0xffd6a8, hdr ? 3.5 : 2.6);
    sol.position.set(-14, 10, 9);
    sol.castShadow = true;
    const tamSombra = mobile ? 1024 : 4096;
    sol.shadow.mapSize.set(tamSombra, tamSombra);
    Object.assign(sol.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 1, far: 60 });
    sol.shadow.bias = -0.0003;
    sol.shadow.normalBias = 0.015;
    cena.add(sol);
    const contraluz = new THREE.DirectionalLight(0x9fb4bf, 0.3);
    contraluz.position.set(12, 6, -10);
    cena.add(contraluz);

    await pausa('Relevo');
    // ---------- Relevo ----------
    const TAM = 20;
    const MEIO = TAM / 2;
    const BASE_Y = -2.4;

    function hash(x, y) {
      const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
      return s - Math.floor(s);
    }
    function ruido(x, y) {
      const xi = Math.floor(x), yi = Math.floor(y);
      const xf = x - xi, yf = y - yi;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
    function fbm(x, y) {
      return ruido(x, y) * 0.6 + ruido(x * 2.1, y * 2.1) * 0.28 + ruido(x * 4.3, y * 4.3) * 0.12;
    }

    const rioCurva = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-10.5, 0, -3), new THREE.Vector3(-6, 0, -1.6), new THREE.Vector3(-2, 0, 0.8),
      new THREE.Vector3(2.5, 0, 1.6), new THREE.Vector3(6.5, 0, 4), new THREE.Vector3(10.5, 0, 5.2),
    ]);
    const rioPts = rioCurva.getSpacedPoints(400);
    // Busca em dois passos (grossa a cada 16 pontos, depois fina em volta):
    // mesmo resultado que varrer de 2 em 2, com ~4x menos conta. O relevo
    // chama isso dezenas de milhares de vezes na montagem.
    const rioX = rioPts.map((p) => p.x), rioZ = rioPts.map((p) => p.z);
    function distRio(x, z) {
      let m = Infinity, mi = 0;
      for (let i = 0; i < rioX.length; i += 16) {
        const dx = x - rioX[i], dz = z - rioZ[i];
        const d = dx * dx + dz * dz;
        if (d < m) { m = d; mi = i; }
      }
      const a = Math.max(0, mi - 16), b = Math.min(rioX.length - 1, mi + 16);
      for (let i = a; i <= b; i += 2) {
        const dx = x - rioX[i], dz = z - rioZ[i];
        const d = dx * dx + dz * dz;
        if (d < m) m = d;
      }
      return Math.sqrt(m);
    }
    const ACUDE = { x: 2.6, z: 5.2 };
    const SEDE = { x: -1.1, z: 6.2 };
    const CURRAL = { x: 0.6, z: 6.7 };

    function alturaBase(x, z) {
      let h = fbm(x * 0.11 + 3.2, z * 0.11 + 7.9) * 1.25 - 0.1;
      const d = distRio(x, z);
      h -= 0.85 * Math.exp(-(d / 1.7) * (d / 1.7));
      // Calha do rio: leito mais fundo e de largura irregular (poços e trechos estreitos)
      const larg = 0.36 * (0.75 + fbm(x * 0.55 + 4.1, z * 0.55 + 1.7) * 0.7);
      h -= 0.26 * Math.exp(-(d / larg) * (d / larg));
      return h;
    }
    // Açude: o terreno em volta vira um patamar nivelado (como açude escavado) e a
    // bacia tem fundo chato, barranco firme e contorno irregular. Assim a água
    // fecha num espelho só, sem escorrer morro abaixo.
    const ACUDE_NIVEL = alturaBase(ACUDE.x, ACUDE.z);
    function altura(x, z) {
      let h = alturaBase(x, z);
      const da = Math.hypot(x - ACUDE.x, z - ACUDE.z);
      if (da < 3.2) {
        const w = Math.exp(-Math.pow(da / 1.8, 4));
        h += (ACUDE_NIVEL - h) * w;
        const r = da / (0.82 * (0.8 + 0.45 * fbm(x * 0.9 + 3.3, z * 0.9 + 9.1)));
        h -= 0.42 * Math.exp(-r * r * r * r);
      }
      return Math.max(h, -0.62);
    }

    const cor = (hex) => new THREE.Color(hex);
    // Com textura, a cor do vértice só tinge; sem textura, ela é a cor
    const C = gramaCor
      ? { claro: cor(0xe2eea6), medio: cor(0xcfe092), escuro: cor(0xb4cc7e), vale: cor(0x9cb86e), umido: cor(0x83a25e) }
      : { claro: cor(0x8a9470), medio: cor(0x6b7547), escuro: cor(0x4a5233), vale: cor(0x3f4a2c), umido: cor(0x37422a) };

    const SEG = mobile ? 120 : 180;
    const topoGeo = new THREE.PlaneGeometry(TAM, TAM, SEG, SEG);
    topoGeo.rotateX(-Math.PI / 2);
    const pos = topoGeo.attributes.position;
    const cores = new Float32Array(pos.count * 3);
    const mistura = new Float32Array(pos.count); // 0 = capim, 1 = terra batida
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      if ((i & 511) === 0) { const f = folga(); if (f) await f; }
      const x = pos.getX(i), z = pos.getZ(i);
      const h = altura(x, z);
      pos.setY(i, h);
      const t = THREE.MathUtils.clamp((h + 0.35) / 1.3, 0, 1);
      tmp.copy(C.vale).lerp(C.escuro, Math.min(t * 2, 1));
      if (t > 0.5) tmp.lerp(C.medio, (t - 0.5) * 1.4);
      if (t > 0.75) tmp.lerp(C.claro, (t - 0.75) * 1.6);
      const dr = distRio(x, z); // margem úmida
      if (dr < 1.3) tmp.lerp(C.umido, (1 - dr / 1.3) * 0.75);
      // Terra aparecendo: manchas de pasto gasto, pátio da sede, curral e barranco do rio
      let mt = THREE.MathUtils.smoothstep(fbm(x * 0.42 + 11.3, z * 0.42 + 5.7), 0.68, 0.86) * 0.6;
      const borda = (fbm(x * 1.9 + 2.1, z * 1.9 + 8.4) - 0.5) * 0.7; // contorno irregular, sem círculo perfeito
      mt = Math.max(mt, 1 - THREE.MathUtils.smoothstep(Math.hypot(x - SEDE.x, z - SEDE.z) + borda, 0.45, 1.2));
      mt = Math.max(mt, 1 - THREE.MathUtils.smoothstep(Math.hypot(x - CURRAL.x, z - CURRAL.z) + borda, 0.45, 0.95));
      if (dr < 0.95) mt = Math.max(mt, (1 - THREE.MathUtils.smoothstep(dr, 0.5, 0.95)) * 0.9); // leito e barranco de terra
      const dAc = Math.hypot(x - ACUDE.x, z - ACUDE.z); // barranco de terra molhada em volta do açude
      const rAc = dAc / (0.82 * (0.8 + 0.45 * fbm(x * 0.9 + 3.3, z * 0.9 + 9.1)));
      mt = Math.max(mt, (1 - THREE.MathUtils.smoothstep(rAc, 1.22, 1.5)) * 0.9); // faixa fina, logo depois da margem
      mistura[i] = mt;
      const v = (fbm(x * 0.9, z * 0.9) - 0.5) * 0.14;
      cores[i * 3] = tmp.r * (1 + v);
      cores[i * 3 + 1] = tmp.g * (1 + v);
      cores[i * 3 + 2] = tmp.b * (1 + v);
    }
    topoGeo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    topoGeo.setAttribute('mistura', new THREE.BufferAttribute(mistura, 1));
    topoGeo.computeVertexNormals();
    await pausa('Relevo: malha');
    if (gramaCor) gramaCor.repeat.set(6, 6);
    if (gramaNormal) gramaNormal.repeat.set(6, 6);
    const matTopo = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.95, metalness: 0,
      map: gramaCor, normalMap: gramaNormal, normalScale: new THREE.Vector2(0.45, 0.45),
    });
    // Chão de verdade: o capim é amostrado em duas escalas (some a repetição da
    // textura) e dá lugar à terra onde a máscara manda, com borda irregular.
    if (gramaCor && soloCor) {
      matTopo.onBeforeCompile = (sh) => {
        sh.uniforms.uSolo = { value: soloCor };
        sh.vertexShader = sh.vertexShader
          .replace('#include <common>', '#include <common>\nattribute float mistura;\nvarying float vMistura;\nvarying vec2 vUvSolo;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMistura = mistura;\nvUvSolo = uv * 9.0;');
        sh.fragmentShader = sh.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform sampler2D uSolo;\nvarying float vMistura;\nvarying vec2 vUvSolo;')
          .replace('#include <map_fragment>', [
            'vec4 gPerto = texture2D(map, vMapUv);',
            'vec4 gLonge = texture2D(map, vMapUv * 0.23 + vec2(0.37, 0.11));',
            'vec4 gramaT = vec4(gPerto.rgb * mix(vec3(1.0), gLonge.rgb * 3.3, 0.5), 1.0);',
            'gramaT.rgb *= vec3(0.97, 1.07, 0.8);', // capim do cerrado: verde-dourado, sem o oliva turvo
            'vec4 soloT = texture2D(uSolo, vUvSolo) * vec4(1.12, 1.0, 0.9, 1.0);',
            'float mTerra = smoothstep(0.38, 0.62, vMistura + (gPerto.g - 0.32) * 0.9);',
            'diffuseColor *= mix(gramaT, soloT, mTerra);',
          ].join('\n'));
      };
    }
    const topo = new THREE.Mesh(topoGeo, matTopo);
    topo.receiveShadow = true;
    topo.castShadow = true;
    cena.add(topo);

    // Laterais cortadas com faixas de solo laterítico
    const S = soloCor
      ? { grama: cor(0x8e9a66), s1: cor(0xd6d2c6), s2: cor(0xb3ab9c), s3: cor(0x8c8274) }
      : { grama: cor(0x3f4a2c), s1: cor(0x8a5a3c), s2: cor(0x6a4532), s3: cor(0x3e3226) };
    const matSaia = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 1, side: THREE.DoubleSide,
      map: soloCor, normalMap: soloNormal,
    });
    // Corte de barranco: o laterítico da foto é vermelho demais; tira metade da saturação
    matSaia.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', [
        '#include <map_fragment>',
        'float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));',
        'diffuseColor.rgb = mix(vec3(lum), diffuseColor.rgb, 0.5);',
      ].join('\n'));
    };
    function saia(pontos) {
      const linhas = (h) => [h, h - 0.1, h - 0.16, -0.8, -0.86, -1.6, -1.66, BASE_Y];
      const coresLinha = [S.grama, S.grama, S.s1, S.s1, S.s2, S.s2, S.s3, S.s3];
      const R = 8;
      const v = [], c = [], uv = [], idx = [];
      pontos.forEach(([x, z, s]) => {
        linhas(altura(x, z)).forEach((y, r) => {
          v.push(x, y, z);
          c.push(coresLinha[r].r, coresLinha[r].g, coresLinha[r].b);
          uv.push(s / 5, y / 5);
        });
      });
      for (let i = 0; i < pontos.length - 1; i++) {
        for (let r = 0; r < R - 1; r++) {
          const a = i * R + r, b = (i + 1) * R + r;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, matSaia);
      // As paredes de terra também projetam sombra: sem isso a luz vazava em
      // tracejado na base, por baixo da beira do gramado (07/12/2026)
      m.castShadow = m.receiveShadow = true;
      cena.add(m);
    }
    const lado = (f) => Array.from({ length: SEG + 1 }, (_, i) => f(-MEIO + (TAM * i) / SEG));
    saia(lado((s) => [s, -MEIO, s]));
    saia(lado((s) => [s, MEIO, s]));
    saia(lado((s) => [-MEIO, s, s]));
    saia(lado((s) => [MEIO, s, s]));
    await pausa('Relevo: laterais');
    const fundo = new THREE.Mesh(new THREE.PlaneGeometry(TAM, TAM), new THREE.MeshStandardMaterial({ color: 0x2b231c, roughness: 1 }));
    fundo.rotation.x = Math.PI / 2;
    fundo.position.y = BASE_Y;
    fundo.castShadow = true;
    cena.add(fundo);

    // Base da maquete (refino de 07/12/2026): plinto de nogueira escura e fosca,
    // fino e com a quina arredondada, e um vão escuro entre o terreno e a madeira
    // (o terreno parece pousado sobre a base, como maquete de arquitetura)
    const REVELO = 0.16, BASE_ALT = 0.24, BASE_SOBRA = 0.5;
    const BASE_TOPO = BASE_Y - REVELO, BASE_FUNDO = BASE_TOPO - BASE_ALT;
    const madeira = (() => {
      const cv = document.createElement('canvas');
      cv.width = 2048; cv.height = 512;
      const x = cv.getContext('2d');
      x.fillStyle = '#4a3523';
      x.fillRect(0, 0, 2048, 512);
      // faixas largas de tom (tábuas coladas) e veio fino e reto
      for (let i = 0; i < 6; i++) {
        x.fillStyle = `rgba(${i % 2 ? '20,13,8' : '92,68,48'},${0.05 + Math.random() * 0.05})`;
        x.fillRect(0, i * 86 + Math.random() * 10, 2048, 70 + Math.random() * 30);
      }
      for (let i = 0; i < 260; i++) {
        const y0 = Math.random() * 512, a = 0.03 + Math.random() * 0.07;
        x.strokeStyle = Math.random() < 0.6 ? `rgba(18,11,6,${a})` : `rgba(110,82,58,${a})`;
        x.lineWidth = 0.5 + Math.random() * 1.2;
        x.beginPath();
        for (let px = 0; px <= 2048; px += 32) x.lineTo(px, y0 + Math.sin(px * 0.004 + i) * 4 + Math.sin(px * 0.02 + i * 2) * 0.6);
        x.stroke();
      }
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return t;
    })();
    const ladoBase = TAM + BASE_SOBRA * 2;
    const matBase = new THREE.MeshStandardMaterial({ map: madeira, roughness: 0.72, metalness: 0, envMapIntensity: 0.3 });
    const tabua = new THREE.Mesh(new RoundedBoxGeometry(ladoBase, BASE_ALT, ladoBase, 3, 0.05), matBase);
    tabua.position.y = BASE_FUNDO + BASE_ALT / 2;
    tabua.castShadow = true;
    tabua.receiveShadow = true;
    cena.add(tabua);
    // Vão escuro (recuado 0,3 do terreno)
    const revelo = new THREE.Mesh(
      new THREE.BoxGeometry(TAM - 0.6, REVELO + 0.02, TAM - 0.6),
      new THREE.MeshStandardMaterial({ color: 0x0e0b08, roughness: 0.95 })
    );
    revelo.position.y = BASE_TOPO + REVELO / 2;
    revelo.castShadow = revelo.receiveShadow = true;
    cena.add(revelo);
    // Sombra de contato embaixo do bloco
    const sc = document.createElement('canvas');
    sc.width = sc.height = 256;
    const scx = sc.getContext('2d');
    const grad = scx.createRadialGradient(128, 128, 40, 128, 128, 128);
    grad.addColorStop(0, 'rgba(70,52,36,0.42)');
    grad.addColorStop(0.55, 'rgba(70,52,36,0.16)');
    grad.addColorStop(1, 'rgba(70,52,36,0)');
    scx.fillStyle = grad;
    scx.fillRect(0, 0, 256, 256);
    const sombra = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 26),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false })
    );
    sombra.rotation.x = -Math.PI / 2;
    sombra.position.y = BASE_FUNDO - 0.02;
    cena.add(sombra);

    // ---------- Utilitários ----------
    const LIMITE = [[-7.5, -6.5], [2.5, -8], [8, -3.5], [7.6, 5.6], [0.5, 8], [-6.5, 6.6], [-8.5, -0.5]];
    function dentro(x, z) {
      let ok = false;
      for (let i = 0, j = LIMITE.length - 1; i < LIMITE.length; j = i++) {
        const [xi, zi] = LIMITE[i], [xj, zj] = LIMITE[j];
        if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ok = !ok;
      }
      return ok;
    }
    const TALHAO = { x0: 0, x1: 4.6, z0: -6.1, z1: -3.1 };
    const noTalhao = (x, z, m = 0.4) => x > TALHAO.x0 - m && x < TALHAO.x1 + m && z > TALHAO.z0 - m && z < TALHAO.z1 + m;
    const livre = (x, z) => Math.hypot(x - SEDE.x, z - SEDE.z) > 1.1 && Math.hypot(x - CURRAL.x, z - CURRAL.z) > 1.0
      && Math.hypot(x - ACUDE.x, z - ACUDE.z) > 1.2;
    let semente = 7;
    const rnd = () => {
      semente = (semente * 16807) % 2147483647;
      return (semente - 1) / 2147483646;
    };
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);
    const easeBack = (t) => {
      const c1 = 1.4, c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    };
    const clamp01 = (t) => Math.min(Math.max(t, 0), 1);

    const camadas = [];
    const camada = (atualizar) => camadas.push({ t: 0, alvo: 0, atualizar });

    // Fita que segue um caminho (rio, limite); índices em ordem pra desenhar aos poucos
    function fita(pts, larg, deslY, passosX, seguirRelevo) {
      const v = [], uv = [], idx = [];
      const L = pts.length;
      pts.forEach((p, i) => {
        const q = pts[Math.min(i + 1, L - 1)], o = pts[Math.max(i - 1, 0)];
        const dx = q.x - o.x, dz = q.z - o.z, len = Math.hypot(dx, dz) || 1;
        const nx = -dz / len, nz = dx / len;
        for (let k = 0; k <= passosX; k++) {
          const f = (k / passosX - 0.5) * 2 * larg;
          const x = THREE.MathUtils.clamp(p.x + nx * f, -MEIO, MEIO), z = THREE.MathUtils.clamp(p.z + nz * f, -MEIO, MEIO);
          v.push(x, (seguirRelevo ? altura(x, z) : altura(p.x, p.z)) + deslY, z);
          uv.push(k / passosX, (i / L) * 30);
        }
      });
      const W = passosX + 1;
      for (let i = 0; i < L - 1; i++) {
        for (let k = 0; k < passosX; k++) {
          const a = i * W + k, b = (i + 1) * W + k;
          idx.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return { g, total: (L - 1) * passosX * 6 };
    }

    await pausa('Vegetação procedural');
    // ---------- Vegetação procedural ----------
    function limpar(g) {
      g.deleteAttribute('uv');
      g.deleteAttribute('normal');
      return BGU.mergeVertices(g);
    }
    // Folhagem: atlas 2x2 de cachos de folha desenhado em canvas (recorte por alphaTest)
    let folhasEscuras = null;
    if (imgFolhas) {
      folhasEscuras = document.createElement('canvas');
      folhasEscuras.width = imgFolhas.width;
      folhasEscuras.height = imgFolhas.height;
      const fx = folhasEscuras.getContext('2d');
      fx.drawImage(imgFolhas, 0, 0);
      fx.globalCompositeOperation = 'source-atop';
      fx.fillStyle = 'rgba(14,28,8,0.5)';
      fx.fillRect(0, 0, folhasEscuras.width, folhasEscuras.height);
    }
    function atlasFolhas() {
      const N = 1024, cv = document.createElement('canvas');
      cv.width = cv.height = N;
      const x = cv.getContext('2d');
      for (let q = 0; q < 4; q++) {
        const cx = (q % 2) * 512 + 256, cy = Math.floor(q / 2) * 512 + 256;
        // galhinhos
        x.strokeStyle = 'rgba(70,56,40,0.9)';
        x.lineWidth = 3;
        for (let g = 0; g < 5; g++) {
          x.beginPath();
          x.moveTo(cx, cy + 120);
          x.quadraticCurveTo(cx + (rnd() - 0.5) * 160, cy, cx + (rnd() - 0.5) * 320, cy - 60 - rnd() * 140);
          x.stroke();
        }
        for (let f = 0; f < (imgFolhas ? 400 : 480); f++) {
          const ang = rnd() * Math.PI * 2, d = Math.pow(rnd(), 0.6) * 215;
          const px = cx + Math.cos(ang) * d, py = cy + Math.sin(ang) * d * 0.9;
          const luz = 1 - (py - (cy - 215)) / 430; // mais claro em cima
          if (imgFolhas) {
            // folha fotografada: uma das 6 do atlas, girada; as de baixo saem da versão escurecida
            const fw = imgFolhas.width / 3, fh = imgFolhas.height / 2;
            const cel = Math.floor(rnd() * 6);
            const alt = 40 + rnd() * 22;
            x.save();
            x.translate(px, py);
            x.rotate(rnd() * Math.PI * 2);
            x.drawImage(luz + rnd() * 0.35 < 0.6 ? folhasEscuras : imgFolhas, (cel % 3) * fw, Math.floor(cel / 3) * fh, fw, fh, -alt * 0.33, -alt * 0.5, alt * 0.66, alt);
            x.restore();
            continue;
          }
          const l = 20 + luz * 26 + rnd() * 10;
          x.save();
          x.translate(px, py);
          x.rotate(rnd() * Math.PI * 2);
          x.fillStyle = 'hsl(' + (72 + rnd() * 26) + ',' + (28 + rnd() * 20) + '%,' + l + '%)';
          x.beginPath();
          x.ellipse(0, 0, 13 + rnd() * 9, 5 + rnd() * 3.5, 0, 0, Math.PI * 2);
          x.fill();
          x.strokeStyle = 'hsla(80,30%,' + (l - 8) + '%,0.6)';
          x.lineWidth = 1.2;
          x.beginPath();
          x.moveTo(-12, 0);
          x.lineTo(12, 0);
          x.stroke();
          x.restore();
        }
      }
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      t.generateMipmaps = true;
      return t;
    }
    const matFolha = new THREE.MeshStandardMaterial({
      map: atlasFolhas(), alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.74, metalness: 0,
    });
    // Folha deixa passar luz: o lado contra o sol ganha um brilho quente em vez de ficar preto
    const uSolVista = { value: new THREE.Vector3(0, 1, 0) };
    matFolha.onBeforeCompile = (sh) => {
      sh.uniforms.uSolVista = uSolVista;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uSolVista;')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.0, 0.9, 0.55) * 0.55 * max(dot(-normal, uSolVista), 0.0);');
    };

    // Copa: miolo (volume escuro que fecha a copa) + cartas de folhagem por cima.
    // As cartas usam normal "esférica" (do centro do tufo pra fora): luz macia de copa de verdade.
    function copa(tufos, raio, achatar, alturaBase, espalhar, cartasPorTufo, vertical = 0) {
      const miolos = [], cartas = [];
      const centro = new THREE.Vector3(), pt = new THREE.Vector3(), nrm = new THREE.Vector3();
      const q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), eixo = new THREE.Vector3();
      const Z = new THREE.Vector3(0, 0, 1);
      for (let i = 0; i < tufos; i++) {
        const r = raio * (0.7 + rnd() * 0.45);
        const ang = (i / tufos) * Math.PI * 2 + rnd();
        const d = i === 0 ? 0 : espalhar * (0.6 + rnd() * 0.5);
        centro.set(Math.cos(ang) * d, alturaBase + (rnd() - 0.3) * raio * 0.5, Math.sin(ang) * d);
        const g = limpar(new THREE.IcosahedronGeometry(r * 0.68, 1));
        const p = g.attributes.position;
        for (let k = 0; k < p.count; k++) {
          const x = p.getX(k), y = p.getY(k), z = p.getZ(k);
          const n = 1 + (fbm(x * 9 + i * 3.1, z * 9 + y * 7) - 0.5) * 0.5;
          p.setXYZ(k, x * n + centro.x, y * n * achatar + centro.y, z * n + centro.z);
        }
        miolos.push(g);
        for (let c = 0; c < cartasPorTufo; c++) {
          // ponto na casca do tufo, mais denso em cima
          const u = rnd() * 2 - 1, th = rnd() * Math.PI * 2;
          const sy = Math.max(-0.6, u * 0.9 + 0.15);
          const sr = Math.sqrt(1 - Math.min(1, sy * sy));
          nrm.set(Math.cos(th) * sr, sy * (1 - vertical), Math.sin(th) * sr).normalize();
          const dist = r * (0.62 + rnd() * 0.42);
          pt.set(nrm.x * dist, nrm.y * dist * achatar, nrm.z * dist).add(centro);
          const tam = r * (0.7 + rnd() * 0.4);
          const pl = new THREE.PlaneGeometry(tam, tam);
          // carta deitada sobre a casca do tufo: gira em torno da normal e inclina até ±25°
          q.setFromUnitVectors(Z, nrm);
          q2.setFromAxisAngle(nrm, rnd() * Math.PI * 2);
          q.premultiply(q2);
          eixo.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
          q2.setFromAxisAngle(eixo, (rnd() - 0.5) * 0.87);
          q.premultiply(q2);
          pl.applyQuaternion(q);
          pl.translate(pt.x, pt.y, pt.z);
          const pn = pl.attributes.normal, puv = pl.attributes.uv;
          const quad = Math.floor(rnd() * 4), ou = (quad % 2) * 0.5, ov = Math.floor(quad / 2) * 0.5;
          for (let k = 0; k < pn.count; k++) {
            pn.setXYZ(k, nrm.x, nrm.y * 0.8 + 0.2, nrm.z);
            puv.setXY(k, puv.getX(k) * 0.5 + ou, puv.getY(k) * 0.5 + ov);
          }
          cartas.push(pl);
        }
      }
      const pinta = (g, base, ganho) => {
        g.computeBoundingBox();
        const { min, max } = g.boundingBox;
        const p = g.attributes.position;
        const c = new Float32Array(p.count * 3);
        for (let k = 0; k < p.count; k++) {
          const t = (p.getY(k) - min.y) / (max.y - min.y || 1);
          c[k * 3] = c[k * 3 + 1] = c[k * 3 + 2] = base + t * ganho;
        }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
        return g;
      };
      const miolo = BGU.mergeGeometries(miolos);
      miolo.computeVertexNormals();
      const folhas = BGU.mergeGeometries(cartas);
      return { copa: pinta(miolo, 0.2, 0.22), folhas: pinta(folhas, 0.55, 0.6) };
    }
    // Tronco torto com até 2 galhos
    function tronco(alt, raio, torto, galhos) {
      const partes = [];
      const g = new THREE.CylinderGeometry(raio * 0.6, raio, alt, 8, 5);
      g.translate(0, alt / 2, 0);
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) {
        const y = p.getY(k);
        p.setX(k, p.getX(k) + torto * (y / alt) * (y / alt));
      }
      partes.push(g);
      for (let i = 0; i < galhos; i++) {
        const b = new THREE.CylinderGeometry(raio * 0.3, raio * 0.5, alt * 0.55, 6);
        b.translate(0, alt * 0.27, 0);
        b.rotateZ((i ? -1 : 1) * (0.6 + rnd() * 0.3));
        b.rotateY(rnd() * 6);
        b.translate(torto * 0.4, alt * 0.55, 0);
        partes.push(b);
      }
      const m = BGU.mergeGeometries(partes);
      m.computeVertexNormals();
      return m;
    }

    const dummy = new THREE.Object3D();
    const cvPe = document.createElement('canvas');
    cvPe.width = cvPe.height = 128;
    const cxPe = cvPe.getContext('2d');
    const grPe = cxPe.createRadialGradient(64, 64, 4, 64, 64, 64);
    grPe.addColorStop(0, 'rgba(18,22,10,0.55)');
    grPe.addColorStop(0.5, 'rgba(18,22,10,0.24)');
    grPe.addColorStop(1, 'rgba(18,22,10,0)');
    cxPe.fillStyle = grPe;
    cxPe.fillRect(0, 0, 128, 128);
    const matPe = new THREE.MeshBasicMaterial({
      map: new THREE.CanvasTexture(cvPe), transparent: true, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -4,
    });
    const geoPe = new THREE.PlaneGeometry(1, 1);
    geoPe.rotateX(-Math.PI / 2);
    const matCopa = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 });
    // Um bosque: variantes de árvore, cada uma num InstancedMesh; cresce do chão
    function bosque(lista, variantes, paleta, corTronco) {
      const grupos = variantes.map(() => []);
      lista.forEach((a) => grupos[Math.floor(rnd() * variantes.length)].push(a));
      const matTronco = new THREE.MeshStandardMaterial({ color: cascaCor ? cor(corTronco).multiplyScalar(2.4) : corTronco, map: cascaCor, roughness: 1 });
      const posers = grupos.map((g, vi) => {
        if (!g.length) return () => {};
        const tr = new THREE.InstancedMesh(variantes[vi].tronco, matTronco, g.length);
        const cp = new THREE.InstancedMesh(variantes[vi].copa, matCopa, g.length);
        const fo = new THREE.InstancedMesh(variantes[vi].folhas, matFolha, g.length);
        tr.castShadow = cp.castShadow = fo.castShadow = true;
        cp.receiveShadow = fo.receiveShadow = true;
        g.forEach((a, i) => {
          const c = paleta[Math.floor(rnd() * paleta.length)].clone().offsetHSL(0, 0, (rnd() - 0.5) * 0.05);
          cp.setColorAt(i, c);
          fo.setColorAt(i, c.clone().multiplyScalar(1.5));
        });
        const pe = new THREE.InstancedMesh(geoPe, matPe, g.length);
        cena.add(tr, cp, fo, pe);
        return (t) => {
          g.forEach((a, i) => {
            const s = Math.max(0.0001, easeBack(clamp01(t * 1.5 - a.atraso * 0.5)));
            dummy.position.set(a.x, a.y - 0.03, a.z);
            dummy.rotation.set(0, a.rot, a.incl);
            dummy.scale.set(a.esc * s, a.alt * s, a.esc * s);
            dummy.updateMatrix();
            tr.setMatrixAt(i, dummy.matrix);
            cp.setMatrixAt(i, dummy.matrix);
            fo.setMatrixAt(i, dummy.matrix);
            dummy.position.y = a.y + 0.035;
            dummy.rotation.set(0, 0, 0);
            dummy.scale.set(a.esc * s * 0.95, 1, a.esc * s * 0.95);
            dummy.updateMatrix();
            pe.setMatrixAt(i, dummy.matrix);
          });
          pe.instanceMatrix.needsUpdate = true;
          tr.instanceMatrix.needsUpdate = cp.instanceMatrix.needsUpdate = fo.instanceMatrix.needsUpdate = true;
        };
      });
      const posar = (t) => posers.forEach((f) => f(t));
      posar(0);
      return posar;
    }

    await pausa('1. CAR');
    // ---------- 1. CAR: linha do limite + mourões ----------
    const limPts = [];
    LIMITE.forEach(([x1, z1], i) => {
      const [x2, z2] = LIMITE[(i + 1) % LIMITE.length];
      const passos = Math.ceil(Math.hypot(x2 - x1, z2 - z1) * 6);
      for (let k = 0; k < passos; k++) {
        limPts.push(new THREE.Vector3(x1 + ((x2 - x1) * k) / passos, 0, z1 + ((z2 - z1) * k) / passos));
      }
    });
    limPts.push(limPts[0].clone());
    const linha = fita(limPts, 0.022, 0.03, 1, true);
    const matLinha = new THREE.MeshStandardMaterial({
      color: 0xefe7d2, roughness: 0.7, emissive: 0xf1e6c8, emissiveIntensity: 0.06,
      polygonOffset: true, polygonOffsetFactor: -3,
    });
    const limite = new THREE.Mesh(linha.g, matLinha);
    limite.geometry.setDrawRange(0, 0);
    cena.add(limite);
    // Mourões de madeira ao longo do limite
    const caminhoLim = new THREE.CatmullRomCurve3(limPts, false, 'centripetal');
    const nMour = Math.round(caminhoLim.getLength() / 0.7);
    const mourPts = caminhoLim.getSpacedPoints(nMour).slice(0, -1);
    const mourGeo = new THREE.CylinderGeometry(0.022, 0.028, 0.26, 6);
    mourGeo.translate(0, 0.13, 0);
    const mouroes = new THREE.InstancedMesh(mourGeo, new THREE.MeshStandardMaterial({ color: 0x8a7258, roughness: 0.9 }), mourPts.length);
    mouroes.castShadow = true;
    function posarMouroes(t) {
      mourPts.forEach((p, i) => {
        const k = Math.max(0.0001, easeBack(clamp01(t * 1.4 - (i / mourPts.length) * 0.9)));
        dummy.position.set(p.x, altura(p.x, p.z), p.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(k > 0.01 ? 1 : k, k, k > 0.01 ? 1 : k);
        dummy.updateMatrix();
        mouroes.setMatrixAt(i, dummy.matrix);
      });
      mouroes.instanceMatrix.needsUpdate = true;
    }
    posarMouroes(0);
    cena.add(mouroes);
    camada((t) => {
      limite.geometry.setDrawRange(0, Math.floor(linha.total * easeOut(t)));
      posarMouroes(t);
    });

    await pausa('2. Fitofisionomias');
    // ---------- 2. Fitofisionomias: cerrado e mata ciliar ----------
    const varCerrado = [0, 1, 2].map(() => ({
      tronco: tronco(0.32 + rnd() * 0.1, 0.035, (rnd() - 0.5) * 0.18, 1 + Math.round(rnd())),
      ...copa(4 + Math.round(rnd() * 2), 0.17, 0.45, 0.42, 0.2, mobile ? 14 : 30),
    }));
    const varMata = [0, 1, 2].map(() => ({
      tronco: tronco(0.5, 0.04, (rnd() - 0.5) * 0.08, 0),
      ...copa(4 + Math.round(rnd() * 2), 0.2, 0.85, 0.6, 0.15, mobile ? 14 : 30),
    }));
    const cerrado = [];
    [[-4.4, -3.6, 2.4, 75], [-3.6, 4.0, 2.0, 50], [5.4, -0.6, 1.5, 26], [-6.6, -4.6, 1.2, 14]].forEach(([cx, cz, r, qtd]) => {
      let n = 0, tent = 0;
      while (n < qtd && tent < qtd * 8) {
        tent++;
        const ang = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * r;
        const x = cx + Math.cos(ang) * d, z = cz + Math.sin(ang) * d * 0.8;
        if (!dentro(x, z) || distRio(x, z) < 1.5 || noTalhao(x, z) || !livre(x, z)) continue;
        if (cerrado.some((a) => Math.hypot(a.x - x, a.z - z) < 0.36)) continue;
        cerrado.push({ x, z, y: altura(x, z), rot: rnd() * 6.3, incl: (rnd() - 0.5) * 0.2, esc: 0.75 + rnd() * 0.6, alt: 0.8 + rnd() * 0.5, atraso: 0 });
        n++;
      }
    });
    const mata = [];
    for (let i = 0; i < rioPts.length; i += 2) {
      const p = rioPts[i];
      for (const s of [-1, 1]) {
        if (rnd() < 0.2) continue;
        const q = rioPts[Math.min(i + 1, rioPts.length - 1)];
        const dx = q.x - p.x, dz = q.z - p.z, len = Math.hypot(dx, dz) || 1;
        const off = 0.5 + rnd() * 1.0;
        const x = p.x + (-dz / len) * off * s, z = p.z + (dx / len) * off * s;
        if (!dentro(x, z) || noTalhao(x, z) || !livre(x, z)) continue;
        if (mata.some((a) => Math.hypot(a.x - x, a.z - z) < 0.26)) continue;
        mata.push({ x, z, y: altura(x, z), rot: rnd() * 6.3, incl: 0, esc: 0.9 + rnd() * 0.5, alt: 1 + rnd() * 0.6, atraso: 0 });
      }
    }
    cerrado.concat(mata).forEach((a) => { a.atraso = clamp01(((a.x + MEIO) / TAM) * 0.7 + rnd() * 0.3); });
    const posarCerrado = bosque(cerrado, varCerrado, [cor(0x76804c), cor(0x67713f), cor(0x88905a), cor(0x9a9a62), cor(0x6f6a3c)], 0x4b3d2f);
    const posarMata = bosque(mata, varMata, [cor(0x55633a), cor(0x62703f), cor(0x4a5733), cor(0x6d7a46)], 0x3a2f25);
    camada((t) => { posarCerrado(t); posarMata(t); });

    await pausa('Capim do cerrado');
    // ---------- Capim do cerrado (sempre visível; textura de maquete) ----------
    const tufoPartes = [];
    for (let i = 0; i < 5; i++) {
      const g = limpar(new THREE.ConeGeometry(0.014, 0.1 + rnd() * 0.06, 3));
      g.translate(0, 0.05, 0);
      g.rotateZ((rnd() - 0.5) * 0.7);
      g.rotateX((rnd() - 0.5) * 0.7);
      g.translate((rnd() - 0.5) * 0.05, 0, (rnd() - 0.5) * 0.05);
      tufoPartes.push(g);
    }
    const tufoGeo = BGU.mergeGeometries(tufoPartes);
    tufoGeo.computeVertexNormals();
    const nCapim = mobile ? 1500 : 4500;
    const capim = new THREE.InstancedMesh(tufoGeo, new THREE.MeshStandardMaterial({ roughness: 0.95 }), nCapim);
    capim.receiveShadow = true;
    const palhas = [cor(0x4f5830), cor(0x5a5f34), cor(0x47502c), cor(0x635f38), cor(0x515a30)];
    let nc = 0, tc = 0;
    while (nc < nCapim && tc < nCapim * 4) {
      tc++;
      const x = (rnd() - 0.5) * (TAM - 0.3), z = (rnd() - 0.5) * (TAM - 0.3);
      if (distRio(x, z) < 0.55 || noTalhao(x, z, 0.1) || !livre(x, z)) continue;
      dummy.position.set(x, altura(x, z) - 0.01, z);
      dummy.rotation.set(0, rnd() * 6.3, 0);
      const s = 0.55 + rnd() * 0.5;
      dummy.scale.set(s, s * (0.7 + rnd() * 0.4), s);
      dummy.updateMatrix();
      capim.setMatrixAt(nc, dummy.matrix);
      capim.setColorAt(nc, palhas[Math.floor(rnd() * palhas.length)]);
      nc++;
    }
    capim.count = nc;
    cena.add(capim);

    await pausa('3. Hidrografia');
    // ---------- 3. Hidrografia: rio, açude e APP ----------
    // Normal de ondinha gerada em canvas (sem baixar nada)
    function normalAgua() {
      const N = 128, cv = document.createElement('canvas');
      cv.width = cv.height = N;
      const x = cv.getContext('2d'), img = x.createImageData(N, N);
      const h = (i, j) => Math.sin(i * 0.31) * 0.5 + Math.sin(j * 0.23 + i * 0.07) * 0.5 + ruido(i * 0.15, j * 0.15) * 1.2;
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          const dx = h(i + 1, j) - h(i - 1, j), dz = h(i, j + 1) - h(i, j - 1);
          const l = Math.hypot(dx, dz, 2);
          const o = (j * N + i) * 4;
          img.data[o] = (-dx / l * 0.5 + 0.5) * 255;
          img.data[o + 1] = (-dz / l * 0.5 + 0.5) * 255;
          img.data[o + 2] = (2 / l * 0.5 + 0.5) * 255;
          img.data[o + 3] = 255;
        }
      }
      x.putImageData(img, 0, 0);
      const t = new THREE.CanvasTexture(cv);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      return t;
    }
    const ondas = normalAgua();
    // Água de rio de cerrado: funda e esverdeada no meio, rasa e barrenta na margem,
    // sumindo na beirada (sem borda reta) e refletindo o céu
    const matAgua = new THREE.MeshPhysicalMaterial({
      color: 0x1a2c22, roughness: 0.08, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.06,
      normalMap: ondas, normalScale: new THREE.Vector2(0.22, 0.22),
      emissive: 0x10201f, emissiveIntensity: hdr ? 0 : 0.45, envMapIntensity: 0.55,
      transparent: true, depthWrite: false,
    });
    // "prof" = quanto de água há em cima do chão naquele ponto (calculado na montagem)
    matAgua.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float prof;\nvarying float vProf;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvProf = prof;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vProf;')
        .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb * 0.7, diffuseColor.rgb, smoothstep(0.0, 0.1, vProf));')
        .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.a *= smoothstep(0.0, 0.008, vProf);');
    };
    function medirProf(g, ox, oz) {
      const p = g.attributes.position, prof = new Float32Array(p.count);
      for (let i = 0; i < p.count; i++) {
        prof[i] = p.getY(i) - altura(p.getX(i) + ox, p.getZ(i) + oz) + (ox || oz ? acudeY : 0);
        // açude: a água acaba antes da borda do disco, nunca escorre pra fora da bacia
        if (ox || oz) prof[i] = Math.min(prof[i], (1.12 - Math.hypot(p.getX(i), p.getZ(i))) * 0.5);
      }
      g.setAttribute('prof', new THREE.BufferAttribute(prof, 1));
    }
    const agua = fita(rioPts, 0.85, 0.2, 12, false);
    medirProf(agua.g, 0, 0);
    const rio = new THREE.Mesh(agua.g, matAgua);
    rio.receiveShadow = true;
    rio.geometry.setDrawRange(0, 0);
    cena.add(rio);
    const acudeY = ACUDE_NIVEL - 0.05;
    const acudeGeo = new THREE.RingGeometry(0.001, 1.2, 64, 16);
    acudeGeo.rotateX(-Math.PI / 2);
    medirProf(acudeGeo, ACUDE.x, ACUDE.z);
    const acude = new THREE.Mesh(acudeGeo, matAgua);
    acude.position.set(ACUDE.x, acudeY, ACUDE.z);
    acude.scale.set(0.0001, 0.0001, 0.0001);
    acude.receiveShadow = true;
    cena.add(acude);
    const app = fita(rioPts, 1.7, 0.03, 8, true);
    const matApp = new THREE.MeshBasicMaterial({ color: 0xcfe0e6, transparent: true, opacity: 0, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    cena.add(new THREE.Mesh(app.g, matApp));
    camada((t) => {
      rio.geometry.setDrawRange(0, Math.floor(agua.total * easeOut(t)));
      const s = Math.max(0.0001, easeBack(clamp01(t * 1.4 - 0.4)));
      acude.scale.set(s, 1, s);
      // com o efeito de foto a mistura é feita em luz linear e clareia mais
      matApp.opacity = (composer ? 0.07 : 0.14) * clamp01(t * 1.5 - 0.3);
    });

    await pausa('Sede e curral');
    // ---------- Sede e curral (dão escala à maquete) ----------
    const sede = new THREE.Group();
    // Telha de barro desenhada em canvas: fiadas de capa e canal, cada telha com um tom
    function texTelha() {
      const cv = document.createElement('canvas');
      cv.width = cv.height = 256;
      const x = cv.getContext('2d');
      for (let lin = 0; lin < 8; lin++) {
        for (let col = 0; col < 16; col++) {
          const tom = 0.82 + rnd() * 0.3;
          const g = x.createLinearGradient(col * 16, 0, col * 16 + 16, 0);
          const c = (k) => 'rgb(' + Math.round(168 * tom * k) + ',' + Math.round(92 * tom * k) + ',' + Math.round(62 * tom * k) + ')';
          g.addColorStop(0, c(0.55));
          g.addColorStop(0.5, c(1.08));
          g.addColorStop(1, c(0.55));
          x.fillStyle = g;
          x.fillRect(col * 16, lin * 32, 16, 32);
        }
        x.fillStyle = 'rgba(40,20,12,0.5)';
        x.fillRect(0, lin * 32, 256, 3);
      }
      const t = new THREE.CanvasTexture(cv);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(3, 1.5);
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return t;
    }
    const matReboco = new THREE.MeshStandardMaterial({ color: 0xefe7d8, roughness: 0.92 });
    const matTelha = new THREE.MeshStandardMaterial({ map: texTelha(), roughness: 0.85 });
    const matMadeiraSede = new THREE.MeshStandardMaterial({ color: 0x5a4636, roughness: 0.9 });
    const matVidro = new THREE.MeshStandardMaterial({ color: 0x1f2a30, roughness: 0.12, metalness: 0.3, envMapIntensity: 1.6 });
    const matJanela = new THREE.MeshStandardMaterial({ color: 0x3d6a7a, roughness: 0.7 });
    const pecasSede = [];
    const peca = (geo, mat, x, y, z, rx = 0) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.x = rx;
      pecasSede.push(m);
      return m;
    };
    peca(new THREE.BoxGeometry(0.8, 0.32, 0.5), matReboco, 0, 0.16, 0);
    peca(new THREE.BoxGeometry(0.815, 0.05, 0.515), new THREE.MeshStandardMaterial({ color: 0x8c7a66, roughness: 1 }), 0, 0.025, 0); // barrado
    // Oitões (o triângulo de parede embaixo do telhado)
    const oitao = new THREE.ExtrudeGeometry(
      new THREE.Shape([new THREE.Vector2(-0.25, 0), new THREE.Vector2(0.25, 0), new THREE.Vector2(0, 0.129)]),
      { depth: 0.8, bevelEnabled: false }
    );
    oitao.rotateY(Math.PI / 2);
    peca(oitao, matReboco, -0.4, 0.32, 0);
    // Telhado de duas águas com beiral, cumeeira e a água mais baixa da varanda
    const incl = Math.atan2(0.17, 0.33);
    peca(new THREE.BoxGeometry(0.96, 0.02, 0.375), matTelha, 0, 0.412, 0.165, incl);
    peca(new THREE.BoxGeometry(0.96, 0.02, 0.375), matTelha, 0, 0.412, -0.165, -incl);
    const cumeeira = new THREE.CylinderGeometry(0.016, 0.016, 0.97, 8);
    cumeeira.rotateZ(Math.PI / 2);
    peca(cumeeira, new THREE.MeshStandardMaterial({ color: 0x7c4430, roughness: 0.9 }), 0, 0.502, 0);
    peca(new THREE.BoxGeometry(0.96, 0.016, 0.28), matTelha, 0, 0.262, 0.455, 0.19);
    peca(new THREE.BoxGeometry(0.92, 0.02, 0.32), new THREE.MeshStandardMaterial({ color: 0xa79c8c, roughness: 1 }), 0, 0.012, 0.41); // piso da varanda
    for (const px of [-0.43, -0.145, 0.145, 0.43]) peca(new THREE.CylinderGeometry(0.011, 0.011, 0.23, 6), matMadeiraSede, px, 0.125, 0.555);
    // Porta e janelas (moldura azul, vidro escuro que reflete o céu)
    peca(new THREE.BoxGeometry(0.1, 0.2, 0.012), matMadeiraSede, 0.04, 0.1, 0.254);
    const janela = (x, y, z, lado) => {
      const a = peca(new THREE.BoxGeometry(0.12, 0.11, 0.01), matJanela, x, y, z);
      const v = peca(new THREE.BoxGeometry(0.09, 0.08, 0.014), matVidro, x, y, z);
      if (lado) a.rotation.y = v.rotation.y = Math.PI / 2;
    };
    janela(-0.24, 0.17, 0.252); janela(0.27, 0.17, 0.252);
    janela(-0.2, 0.17, -0.252); janela(0.2, 0.17, -0.252);
    janela(0.402, 0.17, 0, true); janela(-0.402, 0.17, 0, true);
    pecasSede.forEach((m) => { m.castShadow = m.receiveShadow = true; sede.add(m); });
    sede.position.set(SEDE.x, altura(SEDE.x, SEDE.z) - 0.02, SEDE.z);
    sede.rotation.y = 0.35;
    cena.add(sede);
    const curral = new THREE.Group();
    const matMadeira = new THREE.MeshStandardMaterial({ color: 0x7a6248, roughness: 0.9 });
    const CW = 1.1, CD = 0.7;
    [[CW, 0, CD / 2], [CW, 0, -CD / 2], [CD, Math.PI / 2, CW / 2], [CD, Math.PI / 2, -CW / 2]].forEach(([comp, rot, off]) => {
      for (const y of [0.05, 0.1, 0.15]) {
        const r = new THREE.Mesh(new THREE.BoxGeometry(comp, 0.015, 0.015), matMadeira);
        r.rotation.y = rot;
        if (rot) r.position.set(off, y, 0); else r.position.set(0, y, off);
        r.castShadow = true;
        curral.add(r);
      }
    });
    for (const [px, pz] of [[-CW / 2, -CD / 2], [CW / 2, -CD / 2], [CW / 2, CD / 2], [-CW / 2, CD / 2], [0, -CD / 2], [0, CD / 2]]) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.2, 5), matMadeira);
      m.position.set(px, 0.1, pz);
      m.castShadow = true;
      curral.add(m);
    }
    const cocho = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 0.07), matMadeira);
    cocho.position.set(0.2, 0.03, -0.2);
    cocho.castShadow = cocho.receiveShadow = true;
    curral.add(cocho);
    curral.position.set(CURRAL.x, altura(CURRAL.x, CURRAL.z), CURRAL.z);
    curral.rotation.y = 0.2;
    cena.add(curral);

    await pausa('Detalhes de fazenda');
    // ---------- Detalhes de fazenda de MT (sempre visíveis) ----------
    const longeDasArvores = (x, z, m) => !cerrado.some((a) => Math.hypot(a.x - x, a.z - z) < m)
      && !mata.some((a) => Math.hypot(a.x - x, a.z - z) < m);

    // Estrada de terra: da sede até a borda da frente, passando pela porteira
    const estradaPts = new THREE.CatmullRomCurve3([
      new THREE.Vector3(SEDE.x + 0.15, 0, SEDE.z + 0.45), new THREE.Vector3(-1.35, 0, 7.6),
      new THREE.Vector3(-2.1, 0, 8.6), new THREE.Vector3(-2.5, 0, 9.4), new THREE.Vector3(-2.6, 0, 10),
    ]).getSpacedPoints(90);
    const estrada = fita(estradaPts, 0.095, 0.022, 2, true).g;
    const matEstrada = new THREE.MeshStandardMaterial({
      color: soloCor ? 0xfff0e2 : 0xb88a68, map: soloCor, roughness: 1,
      polygonOffset: true, polygonOffsetFactor: -2,
    });
    const meshEstrada = new THREE.Mesh(estrada, matEstrada);
    meshEstrada.receiveShadow = true;
    cena.add(meshEstrada);

    // Cupinzeiros: montinhos de terra vermelha espalhados no pasto
    const cupGeo = limpar(new THREE.SphereGeometry(0.055, 8, 6));
    cupGeo.scale(1, 1.7, 1);
    const pc = cupGeo.attributes.position;
    for (let k = 0; k < pc.count; k++) {
      const x = pc.getX(k), y = pc.getY(k), z = pc.getZ(k);
      const n = 1 + (fbm(x * 40, z * 40 + y * 20) - 0.5) * 0.6;
      pc.setXYZ(k, x * n * (1 - Math.max(0, y) * 4.5), y + 0.03, z * n * (1 - Math.max(0, y) * 4.5));
    }
    cupGeo.computeVertexNormals();
    const cupins = [];
    for (let t = 0; t < 600 && cupins.length < 16; t++) {
      const x = (rnd() - 0.5) * (TAM - 1), z = (rnd() - 0.5) * (TAM - 1);
      if (distRio(x, z) < 1.3 || noTalhao(x, z) || !livre(x, z) || !longeDasArvores(x, z, 0.35)) continue;
      cupins.push([x, z]);
    }
    const cupim = new THREE.InstancedMesh(cupGeo, new THREE.MeshStandardMaterial({ color: soloCor ? 0xcdb8a8 : 0x7d5a45, map: soloCor, roughness: 1 }), cupins.length);
    cupins.forEach(([x, z], i) => {
      const s = 0.6 + rnd() * 0.8;
      dummy.position.set(x, altura(x, z) - 0.02, z);
      dummy.rotation.set(0, rnd() * 6.3, 0);
      dummy.scale.set(s, s * (0.8 + rnd() * 0.6), s);
      dummy.updateMatrix();
      cupim.setMatrixAt(i, dummy.matrix);
    });
    cupim.castShadow = cupim.receiveShadow = true;
    cena.add(cupim);

    // Gado nelore: corpo, cupim (giba), cabeça e pernas, numa malha só
    function geoBoi() {
      const partes = [];
      const corpo = limpar(new THREE.CapsuleGeometry(0.042, 0.11, 4, 10));
      corpo.rotateZ(Math.PI / 2);
      corpo.translate(0, 0.1, 0);
      const giba = limpar(new THREE.SphereGeometry(0.03, 8, 6));
      giba.scale(1, 0.8, 0.9);
      giba.translate(0.045, 0.14, 0);
      const cabeca = limpar(new THREE.BoxGeometry(0.05, 0.035, 0.034));
      cabeca.rotateZ(-0.5);
      cabeca.translate(0.115, 0.115, 0);
      partes.push(corpo, giba, cabeca);
      for (const [px, pz] of [[0.05, 0.022], [0.05, -0.022], [-0.05, 0.022], [-0.05, -0.022]]) {
        const perna = limpar(new THREE.CylinderGeometry(0.009, 0.007, 0.07, 5));
        perna.translate(px, 0.035, pz);
        partes.push(perna);
      }
      const g = BGU.mergeGeometries(partes);
      g.computeVertexNormals();
      return g;
    }
    const bois = [];
    // 3 no curral, o resto pastando
    for (let i = 0; i < 3; i++) bois.push([CURRAL.x + (rnd() - 0.5) * 0.7, CURRAL.z + (rnd() - 0.5) * 0.4, rnd() * 6.3]);
    for (let t = 0; t < 900 && bois.length < 17; t++) {
      const x = -6 + rnd() * 5, z = 1.6 + rnd() * 4.6;
      if (!dentro(x, z) || distRio(x, z) < 1.9 || !livre(x, z) || !longeDasArvores(x, z, 0.4)) continue;
      if (bois.some(([bx, bz]) => Math.hypot(bx - x, bz - z) < 0.22)) continue;
      bois.push([x, z, rnd() * 6.3]);
    }
    const gado = new THREE.InstancedMesh(geoBoi(), new THREE.MeshStandardMaterial({ roughness: 0.75 }), bois.length);
    const pelagens = [cor(0xeeeae2), cor(0xe2ddd2), cor(0xd3ccc0), cor(0xbdb4a6)];
    bois.forEach(([x, z, r], i) => {
      dummy.position.set(x, altura(x, z) - 0.01, z);
      dummy.rotation.set(0, r, 0);
      dummy.scale.setScalar(0.95 + rnd() * 0.15);
      dummy.updateMatrix();
      gado.setMatrixAt(i, dummy.matrix);
      gado.setColorAt(i, pelagens[Math.floor(rnd() * pelagens.length)]);
    });
    gado.castShadow = gado.receiveShadow = true;
    cena.add(gado);

    // Pedras: no alto dos morros e nas margens
    const pedraGeo = limpar(new THREE.IcosahedronGeometry(1, 1));
    const pp = pedraGeo.attributes.position;
    for (let k = 0; k < pp.count; k++) {
      const x = pp.getX(k), y = pp.getY(k), z = pp.getZ(k);
      const n = 0.75 + fbm(x * 3 + 5, z * 3 + y * 2) * 0.5;
      pp.setXYZ(k, x * n, y * n * 0.6, z * n);
    }
    pedraGeo.computeVertexNormals();
    const pedras = [];
    for (let t = 0; t < 3000 && pedras.length < 34; t++) {
      const x = (rnd() - 0.5) * (TAM - 0.6), z = (rnd() - 0.5) * (TAM - 0.6);
      const h = altura(x, z), dr = distRio(x, z);
      const ok = (h > 0.75 && rnd() < 0.5) || (dr > 0.38 && dr < 0.7 && rnd() < 0.35);
      if (!ok || noTalhao(x, z) || !livre(x, z)) continue;
      pedras.push([x, z]);
    }
    const pedra = new THREE.InstancedMesh(pedraGeo, new THREE.MeshStandardMaterial({ roughness: 0.92, flatShading: true }), pedras.length);
    const tonsPedra = [cor(0x6f685d), cor(0x625a50), cor(0x7a7165), cor(0x575048)];
    pedras.forEach(([x, z], i) => {
      const s = 0.025 + rnd() * 0.05;
      dummy.position.set(x, altura(x, z), z);
      dummy.rotation.set(rnd() * 0.4, rnd() * 6.3, rnd() * 0.4);
      dummy.scale.set(s * (0.8 + rnd() * 0.6), s, s * (0.8 + rnd() * 0.6));
      dummy.updateMatrix();
      pedra.setMatrixAt(i, dummy.matrix);
      pedra.setColorAt(i, tonsPedra[Math.floor(rnd() * tonsPedra.length)]);
    });
    pedra.castShadow = pedra.receiveShadow = true;
    cena.add(pedra);

    await pausa('4. Eucalipto');
    // ---------- 4. Eucalipto: talhão em fileiras ----------
    const varEuc = [0, 1].map(() => ({
      tronco: tronco(0.95, 0.022, (rnd() - 0.5) * 0.03, 0),
      ...copa(4, 0.12, 2.0, 0.74, 0.04, 14, 0.5),
    }));
    const euc = [];
    const fil = Math.round((TALHAO.z1 - TALHAO.z0) / 0.3);
    const col = Math.round((TALHAO.x1 - TALHAO.x0) / 0.36);
    for (let r = 0; r <= fil; r++) {
      for (let c = 0; c <= col; c++) {
        const x = TALHAO.x0 + (c * (TALHAO.x1 - TALHAO.x0)) / col + (rnd() - 0.5) * 0.04;
        const z = TALHAO.z0 + (r * (TALHAO.z1 - TALHAO.z0)) / fil + (rnd() - 0.5) * 0.04;
        if (!dentro(x, z)) continue;
        euc.push({ x, z, y: altura(x, z), rot: rnd() * 6.3, incl: (rnd() - 0.5) * 0.04, esc: 0.9 + rnd() * 0.2, alt: 0.9 + rnd() * 0.25, atraso: r / fil });
      }
    }
    const posarEuc = bosque(euc, varEuc, [cor(0x7d8a5a), cor(0x6b7a4c), cor(0x8c9868), cor(0x74835a)], 0xd8cfc0);
    const soloTGeo = new THREE.PlaneGeometry(TALHAO.x1 - TALHAO.x0 + 0.5, TALHAO.z1 - TALHAO.z0 + 0.5, 30, 20);
    soloTGeo.rotateX(-Math.PI / 2);
    const cxT = (TALHAO.x0 + TALHAO.x1) / 2, czT = (TALHAO.z0 + TALHAO.z1) / 2;
    const pst = soloTGeo.attributes.position;
    for (let i = 0; i < pst.count; i++) pst.setY(i, altura(pst.getX(i) + cxT, pst.getZ(i) + czT) + 0.02);
    soloTGeo.computeVertexNormals();
    const matSoloT = new THREE.MeshStandardMaterial({
      color: soloCor ? 0xd9b8a0 : 0x8a7458, map: soloCor, roughness: 1, transparent: true, opacity: 0,
      polygonOffset: true, polygonOffsetFactor: -1,
    });
    const soloTalhao = new THREE.Mesh(soloTGeo, matSoloT);
    soloTalhao.position.set(cxT, 0, czT);
    soloTalhao.receiveShadow = true;
    cena.add(soloTalhao);
    camada((t) => {
      matSoloT.opacity = 0.6 * clamp01(t * 2);
      posarEuc(clamp01(t * 1.15 - 0.1));
    });

    await pausa('5. Licenciamento');
    // ---------- 5. Licenciamento: o limite sobe como uma parede de luz ----------
    const ALT_PAREDE = 0.9;
    const pv = [], pb = [], puv = [], pidx = [];
    limPts.forEach((p, i) => {
      const base = altura(p.x, p.z) + 0.02;
      for (const v of [0, 1]) {
        pv.push(p.x, base, p.z);
        pb.push(base);
        puv.push(i / (limPts.length - 1), v);
      }
      if (i < limPts.length - 1) {
        const a0 = i * 2;
        pidx.push(a0, a0 + 2, a0 + 1, a0 + 1, a0 + 2, a0 + 3);
      }
    });
    const paredeGeo = new THREE.BufferGeometry();
    paredeGeo.setAttribute('position', new THREE.Float32BufferAttribute(pv, 3));
    paredeGeo.setAttribute('base', new THREE.Float32BufferAttribute(pb, 1));
    paredeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(puv, 2));
    paredeGeo.setIndex(pidx);
    const matParede = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { uAlt: { value: 0 }, uForca: { value: 1 }, uTempo: { value: 0 }, uCor: { value: new THREE.Color(0xd9b56a) } },
      vertexShader: `
        attribute float base;
        uniform float uAlt;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.y = base + uv.y * ${ALT_PAREDE.toFixed(2)} * uAlt;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: `
        uniform float uAlt;
        uniform float uForca;
        uniform float uTempo;
        uniform vec3 uCor;
        varying vec2 vUv;
        void main() {
          float corpo = pow(1.0 - vUv.y, 1.5) * 0.72;
          float brilho = exp(-pow((vUv.y - fract(uTempo * 0.22)) * 14.0, 2.0)) * 0.3;
          float pe = smoothstep(0.06, 0.0, vUv.y) * 0.45;
          float a = (corpo + brilho * (1.0 - vUv.y) + pe) * smoothstep(0.0, 0.15, uAlt);
          gl_FragColor = vec4(mix(uCor, vec3(1.0, 0.97, 0.88), pe + brilho), a * uForca);
        }`,
    });
    const paredeLuz = new THREE.Mesh(paredeGeo, matParede);
    paredeLuz.frustumCulled = false;
    paredeLuz.renderOrder = 3;
    cena.add(paredeLuz);
    camada((t) => { matParede.uniforms.uAlt.value = easeOut(t); });

    await pausa('Câmera');
    // ---------- Câmera: segue o scroll; arrastar gira ----------
    const foco = new THREE.Vector3(0, -1, 0);
    const focoAlvo = new THREE.Vector3();
    // Maquete parada no lugar (14/12/2026, João: "ela se move pra cima e para
    // baixo quando vou scrollando"). Cada etapa tinha foco e zoom próprios e a
    // câmera deslizava até eles, mudando a altura da maquete na tela. Agora o
    // foco é o centro e o zoom é um só em todas as etapas; a etapa muda só o
    // ângulo (e os nomes destacam a área). Antes: scratchpad servicos-3d-antes-foco.js.
    const FOCOS = Array.from({ length: 7 }, () => [0, -0.9, 0]);
    const ZOOMS = Array.from({ length: 7 }, () => 1.0);
    // Sem botão de zoom (10/12/2026, João): a câmera só segue o scroll e o arrastar
    const vistaGeral = false;
    // No celular a câmera fica mais alta: a tela em pé tem altura sobrando e a
    // maquete vista mais de cima ocupa esse espaço (11/12/2026)
    const ELEV = THREE.MathUtils.degToRad(celular ? 42 : 33);
    let ang = 0.75, elev = ELEV, raio = 40, orbita = 0;
    let ativa = 0;

    function lerAtiva() {
      ativa = parseInt(secao.dataset.ativa || '0', 10) || 0;
      camadas.forEach((c, i) => { c.alvo = ativa >= i + 1 ? 1 : 0; });
    }
    new MutationObserver(lerAtiva).observe(secao, { attributes: true, attributeFilter: ['data-ativa'] });
    lerAtiva();

    // Enquadramento garantido: afasta a câmera até os 8 cantos da tábua (e o topo
    // das árvores) caberem na tela, com folga. Vale pra qualquer tamanho de janela.
    const camTeste = new THREE.PerspectiveCamera();
    const LB = MEIO + BASE_SOBRA;
    const CANTOS = [];
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => [BASE_FUNDO, 1.3].forEach((y) => CANTOS.push(new THREE.Vector3(sx * LB, y, sz * LB)))));
    const vTeste = new THREE.Vector3();
    // Celular (11/12/2026, João: "a maquete ocupe um espaço maior"): a tela em pé
    // deixava a câmera longe demais (raioBase usa a largura) e sobrava vazio em
    // cima e embaixo. Lá a câmera parte mais perto e só recua até caber, quase
    // de borda a borda.
    const FOLGA_X = celular ? 0.94 : 0.9; // um respiro dos lados pros nomes
    const FOLGA_BAIXO = celular ? 0.88 : 0.8;
    const PARTIDA = celular ? 0.7 : 1;
    // Enquadra como a foto da maquete (.servicos__poster, object-fit: contain):
    // janela mais larga que a foto não aproxima a câmera. Sem isso a foto
    // aparecia menor e o 3D entrava maior por cima (15/12/2026, João: "a
    // maquete começa pequena e ao scrollar dá um salto e aumenta").
    const ASPECTO_FOTO = celular ? 487 / 643 : 1806 / 1575;
    const aspectoUtil = () => Math.min(camera.aspect, ASPECTO_FOTO);
    function raioQueCabe(a, e, f, r) {
      r *= PARTIDA;
      camTeste.fov = camera.fov;
      camTeste.aspect = aspectoUtil();
      camTeste.updateProjectionMatrix();
      for (let i = 0; i < 24; i++) {
        camTeste.position.set(f.x + Math.cos(a) * Math.cos(e) * r, f.y + Math.sin(e) * r, f.z + Math.sin(a) * Math.cos(e) * r);
        camTeste.lookAt(f);
        camTeste.updateMatrixWorld();
        let m = 0;
        for (const c of CANTOS) {
          vTeste.copy(c).project(camTeste);
          // embaixo sobra mais espaço: lá ficam o "Ver tudo" e a dica de girar
          m = Math.max(m, Math.abs(vTeste.x) / FOLGA_X, vTeste.y / 0.9, -vTeste.y / FOLGA_BAIXO);
        }
        if (m <= 1) return r;
        r *= celular ? 1.03 : 1.05; // no computador, o passo de antes (sem mudar o enquadramento)
      }
      return r;
    }

    function raioBase() {
      const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      return (18.4 * 0.9) / (tanV * Math.min(aspectoUtil(), 1.25));
    }

    const controles = new OrbitControls(camera, renderer.domElement);
    controles.enableZoom = false;
    controles.enablePan = false;
    controles.enableDamping = true;
    controles.dampingFactor = 0.08;
    controles.rotateSpeed = 0.6;
    controles.minPolarAngle = toque ? Math.PI / 2 - ELEV : THREE.MathUtils.degToRad(30);
    controles.maxPolarAngle = toque ? Math.PI / 2 - ELEV : THREE.MathUtils.degToRad(72);
    controles.enabled = !reduzir;
    renderer.domElement.style.touchAction = 'pan-y'; // arrasto vertical continua rolando a página
    const dica = alvo.closest('.servicos__mapa').querySelector('.servicos__dica');
    let arrastando = false, soltouEm = -1e9, sincronizar = false;
    controles.addEventListener('start', () => {
      arrastando = true;
      if (dica) dica.classList.add('is-oculta');
    });
    controles.addEventListener('end', () => {
      arrastando = false;
      soltouEm = performance.now();
      sincronizar = true;
    });

    // Tilt-shift (desfoque por backdrop-filter) desligado em 02/12/2026: o
    // navegador refazia o desfoque a cada quadro e a seção perdia ~10 quadros/s.

    // ---------- Etiquetas HTML ancoradas na maquete (licença e visão do consultor) ----------
    const caixaEtiq = document.createElement('div');
    caixaEtiq.className = 'servicos__etiquetas';
    caixaEtiq.setAttribute('aria-hidden', 'true');
    alvo.appendChild(caixaEtiq);
    const etiquetas = [];
    // noCelular: true (todas as etapas), false (nunca) ou uma função da etapa.
    // Nas etapas 1 a 4 a etiqueta do assunto aparece logo (--atraso curto) e, no
    // celular, já com o nome aberto (João, 08/12/2026: "fique claro o que está sendo falado")
    function etiqueta(html, classe, x, dy, z, quando, noCelular, ordem) {
      if (mobile && noCelular === false) return;
      const el = document.createElement('div');
      el.className = 'servicos__etiqueta ' + classe + (mobile && classe.includes('--pino') ? ' servicos__etiqueta--toque' : '');
      el.style.setProperty('--ordem', ordem || 0);
      el.innerHTML = html;
      caixaEtiq.appendChild(el);
      const naEtapa = typeof noCelular === 'function' && mobile ? (n) => quando(n) && noCelular(n) : quando;
      etiquetas.push({
        el, pos: new THREE.Vector3(x, altura(x, z) + dy, z), quando: naEtapa, on: false,
        pino: classe.includes('--pino'), licenca: classe.includes('--licenca'),
        rot: el.querySelector('.servicos__etiqueta-rotulo'), lin: el.querySelector('.servicos__etiqueta-linha'),
        tam: null, dx: 0, sobe: 0, px: 0, py: 0, dentro: false,
      });
    }
    const soAte4 = (n) => n >= 1 && n <= 4;
    // No celular as etiquetas se encavalavam: lá fica só o ponto, e o nome abre ao tocar
    const pino = (txt) => '<span class="servicos__etiqueta-rotulo">' + txt + '</span><span class="servicos__etiqueta-linha"></span>'
      + (mobile
        ? '<button type="button" class="servicos__etiqueta-ponto" aria-label="' + txt + '" aria-expanded="false"></button>'
        : '<span class="servicos__etiqueta-ponto"></span>');
    if (mobile) {
      caixaEtiq.addEventListener('click', (ev) => {
        const botao = ev.target.closest('.servicos__etiqueta-ponto');
        if (!botao) return;
        const el = botao.parentElement;
        const abrir = !el.classList.contains('is-aberta');
        caixaEtiq.querySelectorAll('.is-aberta').forEach((o) => {
          o.classList.remove('is-aberta');
          o.querySelector('.servicos__etiqueta-ponto').setAttribute('aria-expanded', 'false');
        });
        if (abrir) { el.classList.add('is-aberta'); botao.setAttribute('aria-expanded', 'true'); }
      });
    }
    etiqueta('<span class="servicos__etiqueta-check"><i class="fa-solid fa-check"></i></span><span class="servicos__etiqueta-texto"><span class="servicos__etiqueta-titulo">Licença ambiental</span><span class="servicos__etiqueta-sub">Emitida</span></span>',
      'servicos__etiqueta--licenca', 7.6, ALT_PAREDE + 0.1, 5.6, (n) => n === 5, true, 0);
    // Etapa 6 (consultoria): a visão do consultor, todas juntas
    etiqueta(pino('Limite do CAR'), 'servicos__etiqueta--pino', -6.5, 0.05, 6.6, (n) => n === 1 || n === 6, true, 0);
    etiqueta(pino('Reserva legal'), 'servicos__etiqueta--pino', -4.4, 0.6, -3.6, (n) => n === 6, true, 1);
    etiqueta(pino('APP do rio'), 'servicos__etiqueta--pino', 5.6, 0.55, 3.3, (n) => n === 3 || n === 6, true, 2);
    etiqueta(pino('Talhão de eucalipto'), 'servicos__etiqueta--pino', 2.3, 1.15, -4.6, (n) => n === 4 || n === 6, soAte4, 3);
    etiqueta(pino('Sede'), 'servicos__etiqueta--pino', SEDE.x, 0.55, SEDE.z, (n) => n === 6, false, 4);
    // Só da etapa delas
    etiqueta(pino('Cerrado'), 'servicos__etiqueta--pino', -4.0, 0.95, -2.8, (n) => n === 2, true, 0);
    etiqueta(pino('Mata ciliar'), 'servicos__etiqueta--pino', 4.6, 1.05, 2.0, (n) => n === 2, true, 1);
    etiqueta(pino('Açude'), 'servicos__etiqueta--pino', ACUDE.x, 0.12, ACUDE.z, (n) => n === 3, false, 1); // no celular encavalava com a APP
    const proj = new THREE.Vector3();
    function posicionarEtiquetas() {
      // A matriz da câmera só se atualiza sozinha dentro do render. Sem isso a
      // etiqueta usava a posição do quadro anterior e "tremia" com a câmera andando.
      camera.updateMatrixWorld();
      const w = alvo.clientWidth, h = alvo.clientHeight;
      etiquetas.forEach((e) => {
        const on = e.quando(ativa);
        if (on !== e.on) {
          e.on = on;
          e.el.classList.toggle('is-visivel', on);
          // Etapas 1 a 4: aparece logo e, no celular, já com o nome aberto
          const doAssunto = on && soAte4(ativa);
          e.el.style.setProperty('--atraso', doAssunto ? '0.08s' : '0.35s');
          // No celular o nome já vem aberto nas etapas 1 a 4 e também na 6 (11/12/2026,
          // João: os pinos da etapa 6 ficavam "sem bullet"); arrumarNoCelular evita encavalar
          if (mobile) e.el.classList.toggle('is-aberta', on && (soAte4(ativa) || ativa === 6));
          e.tam = null;
          if (!on) e.el.classList.remove('is-aberta'); // saiu da etapa: fecha o nome aberto
        }
        if (!on && !e.el.classList.contains('is-visivel')) return;
        proj.copy(e.pos).project(camera);
        const dentroTela = proj.z < 1 && Math.abs(proj.x) < 1.02 && Math.abs(proj.y) < 1.02;
        e.el.style.visibility = dentroTela ? '' : 'hidden';
        e.px = (proj.x * 0.5 + 0.5) * w;
        e.py = (-proj.y * 0.5 + 0.5) * h;
        e.dentro = dentroTela;
        e.el.style.transform = 'translate3d(' + e.px.toFixed(1) + 'px,' + e.py.toFixed(1) + 'px,0)';
      });
      if (mobile) arrumarNoCelular(w);
    }

    // Celular (11/12/2026): os nomes nunca saem da tela nem se encavalam. O ponto fica
    // no lugar certo da maquete; quem anda é o rótulo (de lado, até caber) e a linha
    // guia (cresce pra cima quando um rótulo bate em outro). O selo da licença só
    // anda de lado. Tudo suavizado, pra não tremer com a câmera girando.
    function arrumarNoCelular(w) {
      const MARGEM = 8, LINHA = 24, FOLGA = 4;
      const postos = [];
      const lista = etiquetas.filter((e) => e.dentro && e.el.classList.contains('is-visivel')
        && (e.licenca || (e.pino && e.el.classList.contains('is-aberta'))));
      lista.sort((a, b) => b.py - a.py); // de baixo pra cima: o de cima é que desvia
      for (const e of lista) {
        const caixa = e.pino ? e.rot : e.el;
        if (!e.tam) e.tam = [caixa.offsetWidth, caixa.offsetHeight];
        const [lw, lh] = e.tam;
        const cx = Math.min(Math.max(e.px, MARGEM + lw / 2), w - MARGEM - lw / 2);
        const base = e.pino ? e.py - 7 - LINHA : e.py - 0.3 * lh; // fundo da caixa
        let sobe = 0;
        for (let i = 0; i < 16; i++) {
          const b = base - sobe, t = b - lh, l = cx - lw / 2, r = cx + lw / 2;
          if (!postos.some((p) => l < p[2] + FOLGA && r + FOLGA > p[0] && t < p[3] + FOLGA && b + FOLGA > p[1])) break;
          sobe += 8;
        }
        if (!e.pino) sobe = 0;
        postos.push([cx - lw / 2, base - sobe - lh, cx + lw / 2, base - sobe]);
        e.dx += (cx - e.px - e.dx) * 0.25;
        e.sobe += (sobe - e.sobe) * 0.25;
        if (e.pino) {
          e.rot.style.translate = e.dx.toFixed(1) + 'px 0';
          e.lin.style.height = (LINHA + e.sobe).toFixed(1) + 'px';
        } else {
          e.el.style.translate = 'calc(-50% + ' + e.dx.toFixed(1) + 'px) -130%';
        }
      }
    }

    let composer = null, passoAO = null;
    if (modPos) {
      const [mEC, mRP, mAO, mOut] = modPos;
      // O alvo do pós-processamento precisa de antisserrilhado próprio (MSAA 4x):
      // o "antialias" do renderer não vale dentro do composer
      composer = new mEC.EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
      composer.addPass(new mRP.RenderPass(cena, camera));
      passoAO = new mAO.GTAOPass(cena, camera, 1, 1);
      passoAO.updateGtaoMaterial({ radius: 0.35, distanceExponent: 1.4, thickness: 1.2, scale: 1.1, samples: 12 });
      passoAO.blendIntensity = 0.85;
      // Água, parede de luz e faixas são transparentes: ficam fora da AO
      const renderAO = passoAO.render.bind(passoAO);
      passoAO.render = (...args) => {
        const escondidos = [];
        cena.traverse((o) => { if (o.visible && o.material && o.material.transparent) { o.visible = false; escondidos.push(o); } });
        renderAO(...args);
        escondidos.forEach((o) => { o.visible = true; });
      };
      composer.addPass(passoAO);
      // Desfoque de miniatura (tilt-shift) tirado em 07/12/2026: borrava a maquete
      // O fundo da tela é transparente: a imagem chega pré-multiplicada pelo alfa.
      // Tira o alfa antes do tom e da cor e devolve depois (sem halo na borda).
      const saida = new mOut.OutputPass();
      saida.material.fragmentShader = saida.material.fragmentShader
        .replace('gl_FragColor = texture2D( tDiffuse, vUv );',
          'gl_FragColor = texture2D( tDiffuse, vUv );\n\t\t\tfloat aSaida = gl_FragColor.a;\n\t\t\tif ( aSaida > 0.0 ) gl_FragColor.rgb /= aSaida;')
        .replace(/}\s*$/, '\tgl_FragColor.rgb *= aSaida;\n\t\t}');
      composer.addPass(saida);
    }
    const desenhar = () => (composer ? composer.render() : renderer.render(cena, camera));

    function redimensionar() {
      const w = alvo.clientWidth, h = alvo.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      if (composer) {
        composer.setPixelRatio(renderer.getPixelRatio());
        composer.setSize(w, h);
      }
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      // setSize apaga o desenho: redesenha já, senão a tela mostra 1 quadro vazio
      try { desenhar(); } catch (e) { /* cena ainda montando */ }
    }
    new ResizeObserver(redimensionar).observe(alvo);
    redimensionar();
    raio = raioBase();

    let visivel = true;
    // Borda encostada na janela também conta como "intersecting": exige 1% à mostra,
    // senão a maquete seguia desenhando (com AO e desfoque) fora da tela
    new IntersectionObserver((e) => { visivel = e[0].intersectionRatio > 0; if (visivel) loop(); }, { threshold: [0, 0.01] }).observe(alvo);

    const relogio = new THREE.Clock();
    let rodando = false;
    function loop() {
      if (rodando) return;
      rodando = true;
      requestAnimationFrame(quadro);
    }

    // Qualidade adaptativa: mede os 2 primeiros segundos visíveis
    const medida = { quadros: 0, desde: 0 };
    let qualidadeOk = reduzir;
    function ajustarQualidade(agora) {
      if (qualidadeOk) return;
      // espera a cena assentar (texturas e sombra do 1º quadro) antes de medir
      if (!medida.inicio) medida.inicio = agora;
      if (agora - medida.inicio < 1500) return;
      if (!medida.desde) medida.desde = agora;
      medida.quadros++;
      const dt = agora - medida.desde;
      if (dt < 2000) return;
      qualidadeOk = true;
      const fps = (medida.quadros * 1000) / dt;
      if (fps < 46 && composer) {
        composer = null; // o efeito de foto é o primeiro a sair quando pesa
        camadas.forEach((c) => { c.primeira = undefined; }); // refaz a faixa da APP na força de sem efeito
      }
      if (fps < 36) {
        renderer.setPixelRatio(1);
        redimensionar();
        const tilt = alvo.querySelector('.servicos__tilt');
        if (tilt) tilt.remove();
      }
      if (fps < 28) {
        capim.visible = false;
        if (sol.shadow.map) { sol.shadow.map.dispose(); sol.shadow.map = null; }
        sol.shadow.mapSize.set(1024, 1024);
        renderer.shadowMap.needsUpdate = true;
      }
    }

    let ultimaSombra = 0;
    // 1º quadro visível já no lugar final (câmera e camadas), igual à foto da
    // maquete que fica embaixo enquanto o 3D carrega: assim a troca não pula
    // (14/12/2026)
    let encaixar = true;
    function quadro() {
      rodando = false;
      if (!visivel) return;
      const agora = performance.now();
      const dt = Math.min(relogio.getDelta(), 0.05);
      const t = relogio.elapsedTime;
      ajustarQualidade(agora);

      // Sombra (mapa de 4096) enquanto a camada cresce: no máximo a cada 150 ms,
      // e sempre no quadro em que ela termina. Refazer a cada quadro derrubava
      // a troca de etapa pra ~30 FPS (medido em 08/12/2026)
      let mudou = false, terminou = false;
      camadas.forEach((c) => {
        const antes = c.t;
        if (reduzir || encaixar) c.t = c.alvo;
        else c.t += (c.alvo - c.t) * Math.min(1, dt * (c.alvo > c.t ? 1.25 : 3));
        if (Math.abs(c.t - c.alvo) < 0.0005) c.t = c.alvo;
        if (c.t !== antes || c.primeira === undefined) {
          c.atualizar(c.t);
          c.primeira = true;
          mudou = true;
          if (c.t === c.alvo) terminou = true;
        }
      });
      if (mudou && (terminou || agora - ultimaSombra > 150)) {
        renderer.shadowMap.needsUpdate = true;
        ultimaSombra = agora;
      }

      if (!reduzir) {
        ondas.offset.x = t * 0.03;
        ondas.offset.y = t * 0.05;
      }

      if (arrastando || agora - soltouEm < 1200) {
        controles.update();
      } else {
        if (sincronizar) {
          // Parte de onde a pessoa largou a câmera
          const off = camera.position.clone().sub(foco);
          raio = off.length();
          elev = Math.asin(THREE.MathUtils.clamp(off.y / raio, -1, 1));
          ang = Math.atan2(off.z, off.x);
          sincronizar = false;
        }
        // O Js/servicos.js grava o progresso direto no elemento (sem estilo)
        const prog = secao.gaiaProgresso || 0;
        // Visão do consultor: na etapa 6 a câmera dá uma volta lenta e contínua
        if (ativa === 6 && !reduzir) orbita += dt * 0.07;
        else orbita = Math.atan2(Math.sin(orbita), Math.cos(orbita)) * (1 - Math.min(1, dt * 1.5));
        const angAlvo = reduzir ? 0.95 : 0.55 + prog * 1.25 + orbita;
        const push = 1; // sem aproximação dentro da etapa (maquete parada)
        const f = FOCOS[Math.min(ativa, 6)];
        focoAlvo.set(f[0], f[1], f[2]);
        const raioAlvo = raioQueCabe(angAlvo, ELEV, focoAlvo, raioBase() * (vistaGeral ? 1.1 : ZOOMS[Math.min(ativa, 6)]) * push);
        const k = reduzir || encaixar ? 1 : Math.min(1, dt * 1.6);
        let d = angAlvo - ang;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        ang += d * k;
        elev += (ELEV - elev) * k;
        raio += (raioAlvo - raio) * k;
        foco.lerp(focoAlvo, k);
        camera.position.set(
          foco.x + Math.cos(ang) * Math.cos(elev) * raio,
          foco.y + Math.sin(elev) * raio,
          foco.z + Math.sin(ang) * Math.cos(elev) * raio
        );
        camera.lookAt(foco);
        controles.target.copy(foco);
      }

      matParede.uniforms.uTempo.value = reduzir ? 0.3 : t;
      matParede.uniforms.uForca.value = composer ? 0.45 : 1; // em luz linear a parede clareia mais
      posicionarEtiquetas();
      uSolVista.value.copy(sol.position).normalize().transformDirection(camera.matrixWorldInverse);

      desenhar();
      encaixar = false;
      loop();
    }

    // Compila os shaders um objeto por vez, com pausa entre eles: o primeiro
    // render compilaria tudo de uma vez e congelava a página por ~0,6 s.
    await pausa('compilar');
    // 11/12/2026: compileAsync deixa a placa compilar em paralelo e só segue
    // quando os shaders estão prontos, sem travar a página (o compile() antigo
    // só "pedia" a compilação: a espera caía no 1º quadro visível, ~1 s de
    // travada no meio da rolagem num computador mais lento)
    if (renderer.compileAsync) {
      try { await renderer.compileAsync(cena, camera); } catch (e) { /* compila no 1º quadro */ }
      await pausa('shaders');
    } else {
      for (const obj of cena.children.slice()) {
        try { renderer.compile(obj, camera, cena); } catch (e) { /* compila no 1º quadro */ }
        await pausa('shader');
      }
    }
    // Sobe as texturas pra GPU uma por vez
    for (const t of [gramaCor, gramaNormal, soloCor, soloNormal]) {
      if (t) { renderer.initTexture(t); await pausa('textura'); }
    }
    // Primeiro quadro (o mais caro: sombra, links de shader) já na carga,
    // enquanto a pessoa ainda está no topo, e não no meio da rolagem
    // Desenha tudo, até o que está fora do enquadramento inicial (a câmera da
    // carga não vê a maquete inteira): sombra e shaders ficam prontos agora
    const cortados = [];
    cena.traverse((o) => { if (o.frustumCulled) { o.frustumCulled = false; cortados.push(o); } });
    renderer.shadowMap.needsUpdate = true;
    renderer.render(cena, camera);
    cortados.forEach((o) => { o.frustumCulled = true; });
    await pausa('primeiro quadro');
    // E o primeiro quadro com os efeitos de foto: compila AO e desfoque agora,
    // e não no quadro em que a maquete aparece (travava ~230 ms ao rolar)
    if (composer) {
      redimensionar();
      composer.render();
      await pausa('primeiro quadro com efeito');
    }
    await pausa('fim');

    alvo.closest('.servicos__mapa').classList.add('tem-3d');
    window.__gaiaMaquete = { temEfeito: () => !!composer, renderer, cena, camera, comAssets, hdr: !!hdr, texturas: !!gramaCor, tempos };
    loop();
  }
})();
