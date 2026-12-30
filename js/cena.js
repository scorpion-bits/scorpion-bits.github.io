/* ScorpionBits: o chão de cubos e o escorpião que mora nele.

   Chão: um desenho só em WebGL2. Cada cubo é uma instância; altura, luz e
   ondas são contas do vértice, então mexer mil cubos custa o mesmo que mexer
   um. Escorpião: as peças da logo (escorpiao-pecas.webp) desenhadas num
   canvas, cada uma presa à anterior.

   Só roda enquanto aparece na tela. Sem WebGL2, ou com movimento reduzido,
   fica a imagem parada que já está na página. */
(() => {
    "use strict";

    const limita = (v, a, b) => Math.min(b, Math.max(a, v));
    const parado = matchMedia("(prefers-reduced-motion: reduce)");

    /* ------------------------------------------------------------ chão -- */
    const VERT = `#version 300 es
precision highp float;
uniform vec2 uTela, uCubo, uDono, uMouse;
uniform float uT, uCols, uMouseF, uAbre, uSobe, uSombra;
uniform vec4 uOnda[6];
out vec2 vUv; out float vLuz, vAcende, vSome, vSombra, vFuro; flat out int vFace;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float solo(vec2 a, vec2 b){ vec2 d = (a - b) * vec2(1., 1.732); return length(d); }
void main(){
    float n = float(gl_InstanceID), lin = floor(n / uCols), col = n - lin * uCols;
    vec2 g = vec2(col, lin);
    vec2 c = vec2((col + mod(lin, 2.) * .5) * uCubo.x - uCubo.x * .5, (lin - 3.) * uCubo.y * .5);
    float r = h1(g), d = solo(c, uDono) / uCubo.x;
    // relevo: plano perto do escorpião, mais acidentado longe dele
    float longe = smoothstep(2.4, 9., d);
    // o chão inteiro respira: duas ondas largas que se cruzam e, aqui e ali, um cubo que sobe sozinho
    vec2 e = c / uCubo.x; float solta = smoothstep(1., 4.2, d);
    float mar = (sin(e.x * .5 + e.y * .9 - uT * 1.15) * .34 + sin(e.y * 1.1 - e.x * .62 + uT * .8) * .2) * solta;
    float salto = pow(max(0., sin(uT * .62 + r * 628.)), 16.) * solta;
    float alt = mar + salto * .95 + floor(r * 3.4) * .42 * longe;
    float brilho = 0.;
    for (int i = 0; i < 6; i++) {
        float idade = uT - uOnda[i].z; if (idade < 0. || idade > 3.2 || uOnda[i].w == 0.) continue;
        float x = solo(c, uOnda[i].xy) / uCubo.x - idade * 7.;
        float f = exp(-x * x * .55) * uOnda[i].w * (1. - idade / 3.2);
        alt += f * .75; brilho += f;
    }
    float m = exp(-pow(solo(c, uMouse) / uCubo.x, 2.) * .16) * uMouseF;
    alt += m * .55;
    // a abertura: do centro para fora, os cubos afundam e somem
    float furo = smoothstep(0., 1., (uAbre * 1.5 - d * uCubo.x / length(uTela) - r * .1) * 5.);
    alt -= furo * furo * 9.; vSome = 1. - smoothstep(.35, 1., furo); vFuro = smoothstep(0., .35, furo);
    alt -= (1. - uSobe) * (4. + r * 7.) ;
    vAcende = step(.976, r) * (.55 + .45 * sin(uT * 1.3 + r * 900.)) * (1. - smoothstep(9., 16., d));
    vec2 sd = (c - uDono - vec2(-.1, .3) * uCubo.x) / uCubo.x; vSombra = uSombra * exp(-dot(sd * vec2(.52, .9), sd * vec2(.52, .9)));
    vLuz = exp(-d * d * .022) * .95 + m * .75 + brilho * .85 + max(0., mar) * .55 + salto * .5;
    int f = gl_VertexID / 6, k = gl_VertexID % 6;
    vec2 q = vec2[6](vec2(0,0), vec2(1,0), vec2(1,1), vec2(0,0), vec2(1,1), vec2(0,1))[k];
    float w = uCubo.x * .5, a = uCubo.y * .5, prof = uCubo.y * 3.4;
    vec2 p = f == 0 ? vec2((q.x - q.y) * w, (q.x + q.y - 1.) * a)
           : f == 1 ? vec2(-w + q.x * w, q.x * a + q.y * prof)
                    : vec2(q.x * w, a - q.x * a + q.y * prof);
    p = c + p * mix(1., .55, furo) - vec2(0., alt * uCubo.y);
    vUv = q; vFace = f;
    gl_Position = vec4(p.x / uTela.x * 2. - 1., 1. - p.y / uTela.y * 2., 0., 1.);
}`;
    const FRAG = `#version 300 es
precision highp float;
in vec2 vUv; in float vLuz, vAcende, vSome, vSombra, vFuro; flat in int vFace; uniform vec2 uTopo; out vec4 cor;
void main(){
    vec2 px = fwidth(vUv);
    float l = clamp(vLuz, 0., 1.5);
    vec3 topo = mix(vec3(.026,.049,.082), vec3(.10,.36,.72), l * .72);
    vec3 esq  = mix(vec3(.014,.030,.055), vec3(.045,.19,.46), l * .62);
    vec3 dir  = mix(vec3(.008,.016,.032), vec3(.02,.075,.22), l * .5);
    vec3 c = vFace == 0 ? topo : vFace == 1 ? esq : dir;
    if (vFace == 0) {
        c = mix(c, mix(vec3(.05,.38,.82), vec3(.30,.78,1.), l * .5 + .3), vAcende * .9);
        // o fio de luz nas duas quinas da frente
        vec2 b = smoothstep(px * 2.2, px * .6, 1. - vUv);
        c += max(b.x, b.y) * mix(vec3(.05,.10,.17), vec3(.42,.80,1.), clamp(l, 0., 1.)) * (.3 + l * .44);
    } else {
        c *= 1. - vUv.y * .72;
        if (vFace == 1) c += vAcende * vec3(.03,.14,.26) * (1. - vUv.y);
    }
    c *= 1. - vSombra * .72;
    // no fim da página o chão nasce do escuro, sem linha de corte
    float pe = vFace == 0 ? 1. : 1. - vFuro * smoothstep(.12, .85, vUv.y); // o pé da coluna some antes do corte
    cor = vec4(c, 1.) * pe * vSome * (uTopo.x > 0. ? smoothstep(uTopo.y, uTopo.y - uTopo.x, gl_FragCoord.y) : 1.);
}`;

    function chao(tela) {
        const gl = tela.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" });
        if (!gl) return null;
        const sh = (tipo, src) => { const s = gl.createShader(tipo); gl.shaderSource(s, src); gl.compileShader(s); return s; };
        const pr = gl.createProgram();
        gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG));
        gl.linkProgram(pr);
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.error("cena:", gl.getShaderInfoLog(gl.getAttachedShaders(pr)[0]) || gl.getProgramInfoLog(pr)); return null; }
        gl.useProgram(pr);
        gl.bindVertexArray(gl.createVertexArray());
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        const u = {};
        for (const n of ["uTela", "uCubo", "uDono", "uMouse", "uT", "uCols", "uMouseF", "uAbre", "uSobe", "uOnda", "uSombra", "uTopo"]) u[n] = gl.getUniformLocation(pr, n);
        const ondas = new Float32Array(24); let prox = 0;
        let W = 0, H = 0, cx = 80, cols = 0, total = 0;
        return {
            medir(w, h, dpr, topo) {
                W = w; H = h; tela.width = Math.round(w * dpr); tela.height = Math.round(h * dpr);
                cx = limita(w * .062, 52, 104);
                cols = Math.ceil(w / cx) + 2; total = cols * (Math.ceil(h / (cx * .2887)) + 12);
                gl.viewport(0, 0, tela.width, tela.height);
                gl.uniform2f(u.uTela, W, H); gl.uniform2f(u.uTopo, topo * tela.height, tela.height); gl.uniform2f(u.uCubo, cx, cx * .57735); gl.uniform1f(u.uCols, cols);
            },
            onda(x, y, t, f) { ondas.set([x, y, t, f], prox * 4); prox = (prox + 1) % 6; },
            pintar(t, dono, mouse, abre, sobe, sombra) {
                gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
                gl.uniform1f(u.uT, t); gl.uniform2f(u.uDono, dono.x, dono.y);
                gl.uniform2f(u.uMouse, mouse.x, mouse.y); gl.uniform1f(u.uMouseF, mouse.f);
                gl.uniform1f(u.uAbre, abre); gl.uniform1f(u.uSobe, sobe); gl.uniform1f(u.uSombra, sombra); gl.uniform4fv(u.uOnda, ondas);
                gl.drawArraysInstanced(gl.TRIANGLES, 0, 18, total);
            },
        };
    }

    /* ------------------------------------------------------- escorpião -- */
    /* [x, y, l, a] na folha e [x, y] no desenho de 434 × 478 (folha a 2,5×) */
    const P = {
        perna1: [458, 1349, 229, 212, 284.8, 205.6],
        perna2: [222, 1099, 239, 232, 317.2, 231.6],
        perna3: [697, 0, 286, 336, 322.4, 270.8],
        rabo1: [463, 1099, 226, 227, 84.8, 106.4],
        rabo2: [0, 1349, 227, 226, 51.6, 57.2],
        rabo3: [691, 1099, 226, 227, 64, 15.2],
        rabo4: [229, 1349, 227, 226, 108.8, -4],
        cabeca: [0, 0, 695, 759, 81.2, 112.8],
        rabo5: [919, 1099, 226, 227, 146.4, 32],
        pata1: [953, 761, 289, 265, -4, 276.4],
        pata2: [647, 761, 304, 312, 28.8, 318],
        pata3: [350, 761, 295, 315, 94, 344.8],
        pata4: [0, 761, 348, 336, 153.2, 345.2],
        ferrao: [0, 1099, 220, 248, 191.6, 40],
        olhoE: [689, 1349, 122, 147, 229.2, 292.4],
        boca: [937, 1349, 135, 125, 263.6, 288.4],
        olhoD: [813, 1349, 122, 147, 298.8, 244],
    };
    const K = 2.5, LARG = 434, ALT = 478, FOLGA = 130;
    const centro = (n) => ({ x: P[n][4] + P[n][2] / K / 2, y: P[n][5] + P[n][3] / K / 2 });
    const RABO = ["rabo1", "rabo2", "rabo3", "rabo4", "rabo5", "ferrao"];
    const BASE = { x: 176, y: 170 }; // onde o rabo nasce, nas costas
    // cada pata gira em volta do pé, que fica no chão
    const PATAS = { perna1: [360, 278], perna2: [398, 312], perna3: [420, 384], pata1: [8, 366], pata2: [44, 430], pata3: [112, 456], pata4: [272, 464] };
    const ORDEM = ["perna1", "perna2", "perna3", "rabo1", "rabo2", "rabo3", "rabo4", "cabeca", "rabo5", "pata1", "pata2", "pata3", "pata4", "ferrao"];

    let folha = null;
    const carregar = (url) => folha ??= new Promise((ok, falha) => {
        const i = new Image(); i.onload = () => ok(i); i.onerror = falha; i.src = url;
    });
    const volta = (x) => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    const mola = (x) => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

    function escorpiao(tela, img) {
        const g = tela.getContext("2d");
        let k = 1, pisca = 2, fechado = 0;
        const peca = (n, dx = 0, dy = 0, rot = 0, px = 0, py = 0, sx = 1, sy = 1) => {
            const [x, y, w, h, ox, oy] = P[n];
            g.save(); g.translate(px + dx, py + dy); if (rot) g.rotate(rot); if (sx !== 1 || sy !== 1) g.scale(sx, sy);
            g.drawImage(img, x, y, w, h, ox - px, oy - py, w / K, h / K); g.restore();
        };
        return {
            medir(alt, dpr) {
                k = alt / ALT; const w = (LARG + FOLGA * 2) * k, h = (ALT + FOLGA * 2) * k;
                tela.width = Math.round(w * dpr); tela.height = Math.round(h * dpr);
                tela.style.width = w + "px"; tela.style.height = h + "px";
                g.setTransform(k * dpr, 0, 0, k * dpr, FOLGA * k * dpr, FOLGA * k * dpr);
                g.imageSmoothingQuality = "high";
                return { w, h, folga: FOLGA * k };
            },
            /* e: { olhar: {x, y} de -1 a 1, pulo: 0..1 ou -1, chega: segundos desde a entrada, alegre } */
            pintar(t, e) {
                g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, tela.width, tela.height); g.restore();
                const cai = (i) => { // as peças chegam de cima, uma atrás da outra
                    const x = limita((e.chega - i * .05) / .62, 0, 1);
                    return { dy: -(1 - volta(x)) * 460, rot: (1 - x) * (i % 2 ? 1 : -1) * .9, some: x <= 0 };
                };
                // ferroada: o rabo arma pra trás, desce de uma vez e volta devagar
                const f = e.ferroa, golpe = f < 0 ? 0 : f < .34 ? -.055 * Math.sin(f / .34 * Math.PI / 2) : f < .46 ? -.055 + .215 * volta((f - .34) / .12) : .16 * (1 - volta((f - .46) / .54));
                const brilho = f < .34 || f > .8 ? 0 : 1 - Math.abs(f - .46) / .34;
                let alto = 0, amassa = 0;
                if (e.pulo >= 0) {
                    const p = e.pulo;
                    if (p < .18) amassa = Math.sin(p / .18 * Math.PI / 2) * .1;
                    else if (p < .82) { const q = (p - .18) / .64; alto = Math.sin(q * Math.PI) * 108; amassa = -.05 * Math.sin(q * Math.PI); }
                    else amassa = Math.sin((1 - (p - .82) / .18) * Math.PI) * .1;
                }
                g.save();
                g.translate(LARG / 2, 430); g.scale(1 + amassa, 1 - amassa); g.translate(-LARG / 2, -430 - alto);
                const ar = Math.sin(t * 1.7) * 3.2, giro = Math.sin(t * .85) * .008 + e.olhar.x * .012;
                // rabo: cada cubo segue o anterior com atraso
                const pos = {}; let ant = BASE, a = { x: BASE.x, y: BASE.y + ar }, soma = 0;
                RABO.forEach((n, i) => {
                    soma += Math.sin(t * 1.55 - i * .62) * (.022 + i * .011) + (e.alegre ? Math.sin(t * 9 - i * .8) * .05 : 0) + e.olhar.x * .012 + golpe;
                    const c = centro(n), v = { x: c.x - ant.x, y: c.y - ant.y };
                    a = { x: a.x + v.x * Math.cos(soma) - v.y * Math.sin(soma), y: a.y + v.x * Math.sin(soma) + v.y * Math.cos(soma) };
                    pos[n] = { dx: a.x - c.x, dy: a.y - c.y, rot: soma, c }; ant = c;
                });
                ORDEM.forEach((n, i) => {
                    const q = cai(n === "cabeca" ? 0 : i + 1); if (q.some) return;
                    if (pos[n]) { const r = pos[n]; peca(n, r.dx, r.dy + q.dy, r.rot + q.rot, r.c.x, r.c.y);
                        if (n === "ferrao" && brilho > 0) { // a ponta acende
                            const x = r.c.x + r.dx, y = r.c.y + r.dy, luz = g.createRadialGradient(x, y, 4, x, y, 96);
                            luz.addColorStop(0, `rgb(200 245 255 / ${brilho * .9})`); luz.addColorStop(.35, `rgb(93 225 255 / ${brilho * .4})`); luz.addColorStop(1, "rgb(93 225 255 / 0)");
                            g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = luz; g.fillRect(x - 96, y - 96, 192, 192); g.restore();
                        }
                        return; }
                    if (n === "cabeca") {
                        const cx = 212, cy = 256; peca(n, 0, ar + q.dy, giro + q.rot * .3, cx, cy);
                        const ox = e.olhar.x * 7, oy = e.olhar.y * 6 - e.olhar.x * 3.4;
                        if (t > pisca) { fechado = t; pisca = t + 2.2 + Math.random() * 3.6; }
                        const f = t - fechado < .16 ? .12 : 1;
                        g.save(); g.translate(cx, cy + ar + q.dy); g.rotate(giro + q.rot * .3); g.translate(-cx, -cy);
                        for (const o of ["olhoE", "olhoD"]) { const c = centro(o); peca(o, ox, oy, 0, c.x, c.y, 1, e.alegre ? .72 : f); }
                        const b = centro("boca"); peca("boca", ox * .8, oy * .8, 0, b.x, b.y, 1, e.alegre ? 1.28 : 1);
                        g.restore(); return;
                    }
                    const pe = PATAS[n], bate = n === "pata3" && e.bate > 0 ? Math.sin(e.bate * Math.PI) * -.16 : 0;
                    const jeito = Math.sin(t * 1.7 + i) * .006 + bate + (alto ? Math.sin(alto / 108 * Math.PI / 2) * (i < 3 ? .2 : -.2) : 0);
                    peca(n, 0, q.dy + (alto ? 0 : 0), jeito + q.rot, pe[0], pe[1]);
                });
                g.restore();
            },
        };
    }

    /* ------------------------------------------------------------ cena -- */
    function montar(el) {
        const tChao = el.querySelector(".cena__chao"), tBicho = el.querySelector(".cena__bicho");
        const piso = chao(tChao);
        if (!piso) { el.classList.add("cena--imagem"); return; }
        let bicho = null, W = 0, H = 0, m = null, vivo = false, quadro = 0, t0 = 0, nasceu = 0, ultimo = 0;
        const dono = { x: 0, y: 0 }, mouse = { x: 0, y: 0, f: 0, ax: 0, ay: 0, af: 0 }, olhar = { x: 0, y: 0 };
        let pulo = -1, bate = -1, ferroa = -1, proxima = 2.1, vez = 0, alegreAte = 0;
        const estado = { abre: 0 };
        el.cena = estado;

        const medir = () => {
            const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return;
            W = w; H = h; const cel = w < 860, dpr = Math.min(devicePixelRatio || 1, cel ? 1.5 : 1.75);
            piso.medir(w, h, dpr, el.matches(".fim") ? .34 : 0);
            const est = getComputedStyle(el), px = parseFloat(est.getPropertyValue("--bx")) / 100, py = parseFloat(est.getPropertyValue("--by")) / 100;
            const alt = limita(parseFloat(est.getPropertyValue("--ba")) / 100 * h, 150, w * parseFloat(est.getPropertyValue("--bl")) / 100);
            dono.x = w * px; dono.y = h * py;
            if (!bicho) return;
            m = bicho.medir(alt, Math.min(devicePixelRatio || 1, 2));
            // o pé do meio (y 430 do desenho) fica em cima do cubo do dono
            const k = alt / ALT; m.k = k;
            m.x = dono.x - m.w / 2; m.y = dono.y - m.folga - 372 * k;
            tBicho.style.transform = `translate(${m.x}px, ${m.y}px)`;
        };
        /* movimento desligado: a mesma cena, um quadro só */
        const quieto = () => { piso.pintar(1, dono, { x: 0, y: 0, f: 0 }, 0, 1, bicho ? 1 : 0); bicho?.pintar(1, { olhar: { x: .4, y: 0 }, pulo: -1, bate: -1, ferroa: -1, chega: 20 }); };
        const passo = (agora) => {
            quadro = vivo ? requestAnimationFrame(passo) : 0;
            const t = (agora - t0) / 1000, dt = Math.min(.05, t - ultimo); ultimo = t;
            const s = 1 - Math.exp(-dt * 7);
            mouse.x += (mouse.ax - mouse.x) * s; mouse.y += (mouse.ay - mouse.y) * s; mouse.f += (mouse.af - mouse.f) * s;
            const alvoX = mouse.af ? limita((mouse.ax - dono.x) / (W * .4), -1, 1) : Math.sin(t * .5) * .5;
            const alvoY = mouse.af ? limita((mouse.ay - (dono.y - 200)) / (H * .4), -1, 1) : 0;
            olhar.x += (alvoX - olhar.x) * s * .7; olhar.y += (alvoY - olhar.y) * s * .7;
            if (pulo >= 0) { const antes = pulo; pulo += dt / .72; if (antes < .82 && pulo >= .82) { piso.onda(dono.x, dono.y, t, 1.5); el.dispatchEvent(new CustomEvent("pisou")); } if (pulo >= 1) pulo = -1; }
            if (nasceu && t - nasceu > proxima && pulo < 0) { if (vez++ % 2) bate = 0; else ferroa = 0; proxima += 4.2 + Math.random() * 2.4; }
            if (ferroa >= 0) { const antes = ferroa; ferroa += dt / 1.05; if (antes < .46 && ferroa >= .46) { piso.onda(dono.x + 120 * (m?.k || 1), dono.y - 30, t, 1.1); el.dispatchEvent(new CustomEvent("ferroou")); } if (ferroa >= 1) ferroa = -1; }
            if (bate >= 0) { const antes = bate; bate += dt / .42; if (antes < .95 && bate >= .95) piso.onda(dono.x - 110 * (m?.k || 1), dono.y + 40, t, .55); if (bate >= 1) bate = -1; }
            const chega = nasceu ? t - nasceu : 0;
            if (nasceu && !estado.pousou && chega > .92) { estado.pousou = true; piso.onda(dono.x, dono.y, t, 1.25); el.dispatchEvent(new CustomEvent("pisou")); }
            piso.pintar(t, dono, mouse, estado.abre, volta(limita(t / 1.3, 0, 1)),
                limita((chega - .35) * 1.8, 0, 1) * (pulo > .18 && pulo < .82 ? .45 : 1) * (1 - limita(estado.abre * 4, 0, 1)));
            if (bicho) bicho.pintar(t, { olhar, pulo, bate, ferroa, chega, alegre: t < alegreAte });
        };
        const ligar = (sim) => {
            if (parado.matches) { if (sim) quieto(); return; }
            if (sim === vivo) return; vivo = sim;
            if (sim) { const agora = performance.now(); if (!t0) t0 = agora; else t0 = agora - ultimo * 1000; quadro = requestAnimationFrame(passo); }
            else cancelAnimationFrame(quadro);
        };
        el.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; const r = el.getBoundingClientRect(); mouse.ax = e.clientX - r.left; mouse.ay = e.clientY - r.top; mouse.af = 1; });
        el.addEventListener("pointerleave", () => { mouse.af = 0; });
        el.addEventListener("pointerdown", (e) => {
            if (e.target.closest("a, button:not(.cena__toque)")) return;
            const r = el.getBoundingClientRect(); piso.onda(e.clientX - r.left, e.clientY - r.top, ultimo, .9);
        });
        if (!parado.matches) estado.pular = () => { if (pulo < 0) pulo = 0; alegreAte = ultimo + 1.6; };
        const toque = el.querySelector(".cena__toque");
        toque?.addEventListener("pointerenter", () => { alegreAte = ultimo + .9; });

        let largura = innerWidth;
        new ResizeObserver(() => { if (innerWidth < 860 && innerWidth === largura && W && Math.abs(el.clientHeight - H) < 140) return; largura = innerWidth; medir(); if (parado.matches) quieto(); }).observe(el);
        medir();
        let visto = false; const olha = () => ligar(visto && !document.hidden && estado.abre < 1);
        new IntersectionObserver(([e]) => { visto = e.isIntersecting; olha(); }, { rootMargin: "80px" }).observe(el);
        document.addEventListener("visibilitychange", olha); estado.olha = olha;
        carregar(tBicho.dataset.pecas).then((img) => {
            bicho = escorpiao(tBicho, img); medir(); if (parado.matches) quieto(); el.classList.add("cena--viva"); nasceu = Math.max(ultimo, .35);
        }).catch(() => el.classList.add("cena--imagem"));
    }

    document.querySelectorAll(".cena3d").forEach(montar);
})();
