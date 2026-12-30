/* ScorpionBits: a corrida da Aurora, jogada pela rolagem.

   Um palco em pixel art com a arte do Tirania: a rolagem é o controle. A
   posição p, de 0 a 1, leva a Aurora e a câmera; o que é ação (golpe, porta,
   fala, a entrada no Rei) começa num ponto do caminho e termina no tempo dela,
   pra quem para de rolar nunca ver um gesto congelado. Voltar desfaz. O desenho é feito no tamanho
   do jogo (um pixel da arte = um pixel do canvas) e o CSS amplia, por isso
   custa pouco até no celular. */
(() => {
    "use strict";
    const secao = document.querySelector(".corrida");
    if (!secao || !document.documentElement.classList.contains("com-porta")) return;

    const $ = (s) => secao.querySelector(s);
    const palco = $(".corrida__palco"), tela = $(".corrida__tela"), fala = $(".corrida__fala"), jogo = $(".corrida__jogo"), video = $(".corrida__jogo video"), baloes = [...secao.querySelectorAll(".corrida__balao")];
    const g = tela.getContext("2d");
    const limita = (v, a, b) => Math.min(b, Math.max(a, v)), trecho = (p, a, b) => limita((p - a) / (b - a), 0, 1), suave = (x) => x * x * (3 - 2 * x);

    /* onde cada peça está na folha (corrida.webp) */
    const F = { arvore: [0, 0, 576, 96], trono: [0, 97, 96, 96], porta: [97, 97, 320, 80], grama: [0, 194, 256, 64], muro: [257, 194, 128, 62], janela: [386, 194, 32, 62], ataca: [0, 259, 330, 51], rei: [331, 259, 288, 48], bisao: [0, 311, 59, 47], pedras: [60, 311, 128, 36], piso: [189, 311, 96, 32], tijolo: [286, 311, 32, 32], capuz: [319, 311, 32, 32], corre: [352, 311, 264, 31], parada: [0, 359, 182, 31], ayla: [183, 359, 18, 30], musaranho: [202, 359, 144, 30], tocha: [347, 359, 16, 20], fogo: [364, 359, 48, 20], bola: [413, 359, 20, 20] };
    const folha = new Image();

    /* o mundo, em pixels do jogo. "chao" é a linha onde a parede encosta */
    const VILA = 640, PORTAO = 1240, TRONO = 1700, FIM = 1830, PISA = 26;
    const ARVORES = [[-40, 0], [66, 6], [150, -4], [300, 4], [382, -6], [470, 2], [590, -2]];
    const LONGE = [0, 74, 131, 220, 286, 352, 441, 505, 590, 660, 742, 806, 898];
    const CAPUZES = [820, 960, 1100];
    const TOCHAS = [700, 890, 1035, 1180, 1390, 1500, 1610, 1800];
    const GENTE = [["musaranho", 236, 9, 130], ["bisao", 420, 1, 1], ["ayla", 566, 1, 1]];

    let w = 0, h = 0, q = 3, CHAO = 74, meio = [], alvo = 0, p = 0, antes = 0, lado = 1, parada = 0, porta = 0, entra = 0, golpeou = -9, id = 0, visivel = false, pronta = false;

    const medir = () => {
        const W = palco.clientWidth, H = palco.clientHeight;
        // o pixel do jogo cai sempre num número inteiro de pixels da tela
        const d = devicePixelRatio || 1; q = Math.max(1, Math.round((H < 520 ? 1.8 : W < 861 ? 2.6 : H >= 940 ? 4 : 3) * d)) / d;
        w = Math.ceil(W / q); h = Math.ceil(H / q);
        CHAO = Math.round(limita(h * (W < 861 && H > W ? .32 : .27), 62, 120)); meio = baloes.map((b) => b.offsetWidth / 2 + 10);
        tela.width = w; tela.height = h; tela.style.width = w * q + "px"; tela.style.height = h * q + "px";
        g.imageSmoothingEnabled = false;
    };
    /* a árvore de longe é a mesma, só que na sombra */
    const vulto = document.createElement("canvas");
    const sombrear = () => { vulto.width = vulto.height = 96; const v = vulto.getContext("2d"); v.drawImage(folha, F.arvore[0], F.arvore[1], 96, 96, 0, 0, 96, 96); v.globalCompositeOperation = "source-atop"; v.fillStyle = "rgb(34 20 60 / .86)"; v.fillRect(0, 0, 96, 96); };
    const poe = (nome, x, y, quadro = 0, larg = 0, espelha = false) => {
        const [fx, fy, fw, fh] = F[nome], l = larg || fw; x = Math.round(x); y = Math.round(y);
        if (x > w || x + l < 0) return;
        if (espelha) { g.save(); g.translate(x + l, y); g.scale(-1, 1); g.drawImage(folha, fx + quadro * l, fy, l, fh, 0, 0, l, fh); g.restore(); }
        else g.drawImage(folha, fx + quadro * l, fy, l, fh, x, y, l, fh);
    };
    /* azulejo: repete a peça de a até b */
    const forra = (nome, a, b, y, cam, alt = F[nome][3]) => {
        const [fx, fy, fw] = F[nome];
        for (let x = a; x < b; x += fw) { const s = Math.round(x - cam), l = Math.min(fw, b - x); if (s < w && s + l > 0) g.drawImage(folha, fx, fy, l, alt, s, Math.round(y), l, alt); }
    };
    const luz = (x, y, r, cor, f) => {
        if (x < -r || x > w + r) return;
        const d = g.createRadialGradient(x, y, 0, x, y, r); d.addColorStop(0, `rgb(${cor} / ${f})`); d.addColorStop(.45, `rgb(${cor} / ${f * .35})`); d.addColorStop(1, `rgb(${cor} / 0)`);
        g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2);
    };

    const caidos = CAPUZES.map(() => 0); // quanto cada encapuzado já virou brasa
    const rumo = (v, sim, dt, dura) => limita(v + (sim ? dt : -dt) / dura, 0, 1);
    const pintar = (t, dt) => {
        const anda = trecho(p, .025, .8), base = h - CHAO, fica = w < 260 ? .2 : .3;
        // ela espera na vila, corre com a câmera e para na frente do Rei
        const sai = Math.round(w * .1), mundo = sai + anda * (TRONO - 72 - sai), segue = limita(mundo - w * fica, 0, FIM - w + 40), cam = segue + suave(trecho(anda, .76, .94)) * Math.max(0, TRONO + 76 - w - segue), ela = mundo - cam;
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over";

        // céu, lua e o bosque ao longe, que andam devagar
        const ceu = g.createLinearGradient(0, 0, 0, base); ceu.addColorStop(0, "#07060c"); ceu.addColorStop(.2, "#120b26"); ceu.addColorStop(.62, "#2b1a45"); ceu.addColorStop(1, "#4a2c55"); g.fillStyle = ceu; g.fillRect(0, 0, w, base);
        for (let i = 0; i < 46; i++) { const sx = (i * 97.3 - cam * .05) % (w + 20), sy = (i * 53.7) % (base * .72); g.globalAlpha = .25 + .5 * Math.abs(Math.sin(t * .8 + i * 2.1)); g.fillStyle = "#efe3ff"; g.fillRect(Math.round((sx + w + 20) % (w + 20)), Math.round(sy), i % 9 ? 1 : 2, i % 9 ? 1 : 2); }
        g.globalAlpha = 1;
        const lx = Math.round(w * .74 - cam * .045), ly = Math.round(base * (w < 260 ? .5 : .3)); luz(lx, ly, 70, "214 190 255", .35); g.fillStyle = "#e9dcff"; g.beginPath(); g.arc(lx, ly, 15, 0, 7); g.fill(); g.fillStyle = "#cdb8ee"; g.fillRect(lx - 6, ly - 3, 4, 3); g.fillRect(lx + 3, ly + 4, 5, 3); g.fillRect(lx + 2, ly - 8, 3, 2);
        LONGE.forEach((x, i) => { const s = Math.round(x - cam * .36); if (s < w && s > -96) g.drawImage(vulto, s, base - 84 + (i % 3) * 7); });
        const nevoa = g.createLinearGradient(0, base - 90, 0, base); nevoa.addColorStop(0, "rgb(74 44 85 / 0)"); nevoa.addColorStop(1, "rgb(96 58 104 / .75)"); g.fillStyle = nevoa; g.fillRect(0, base - 90, w, 90);

        // o castelo: três fileiras de muro do lado de fora, sala escura por dentro
        const alto = Math.min(5, Math.ceil(base / 62));
        for (let k = alto - 1; k >= 0; k--) forra("muro", VILA, PORTAO, base - 62 * (k + 1), cam);
        { const s = Math.round(VILA - cam); if (s > -20 && s < w) { g.fillStyle = "#39435a"; g.fillRect(s - 5, 0, 13, base); g.fillStyle = "#8a93b4"; g.fillRect(s - 5, 0, 4, base); g.fillStyle = "#1b2030"; for (let y = base - 16; y > 0; y -= 16) g.fillRect(s - 5, y, 13, 1); } }
        [0, 1, 2, 3].forEach((i) => poe("janela", 752 + i * 128 - cam, base - 124, 0, 32));
        for (let y = base - 32; y > -32; y -= 32) forra("tijolo", PORTAO, FIM + 200, y, cam);
        [1320, 1450, 1560, 1840].forEach((x) => { const s = Math.round(x - cam); if (s < -20 || s > w) return; g.fillStyle = "#23233a"; g.fillRect(s, 0, 16, base); g.fillStyle = "#34344f"; g.fillRect(s, 0, 4, base); g.fillStyle = "#3f3f5e"; g.fillRect(s - 3, base - 10, 22, 10); });

        // chão: grama na vila, pedra no caminho, piso lá dentro
        forra("grama", -20, PORTAO, base, cam); forra("grama", -120, PORTAO, base + 64, cam);
        forra("pedras", 520, PORTAO, base + 20, cam);
        for (let k = 0; k < 4; k++) forra("piso", PORTAO, FIM + 200, base + 32 * k, cam);

        ARVORES.forEach(([x, d], i) => poe("arvore", x - cam, base - 82 + d, Math.floor(t * 5 + i * 1.7) % 6, 96));

        // a noite: escurece tudo e as tochas devolvem a luz
        g.globalCompositeOperation = "multiply"; g.fillStyle = "#a392d6"; g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = "source-over";
        TOCHAS.forEach((x, i) => { const s = x - cam; poe("tocha", s - 8, base - 58); poe("fogo", s - 8, base - 61, Math.floor(t * 9 + i) % 3, 16); });
        g.globalCompositeOperation = "lighter";
        TOCHAS.forEach((x, i) => luz(x - cam, base - 54, 62, "255 138 60", .42 + Math.sin(t * 11 + i * 4) * .05));
        g.globalCompositeOperation = "source-over";

        // a porta abre quando ela chega perto
        porta = rumo(porta, mundo > PORTAO - 104, dt, .38);
        g.save(); g.translate(Math.round(PORTAO - 40 - cam), base - 70); poe("porta", 0, 0, Math.min(3, Math.floor(porta * 4)), 80); g.restore();

        GENTE.forEach(([n, x, qs, ms]) => { const l = F[n][2] / qs; poe(n, x - cam, base + PISA - F[n][3], Math.floor(t * 1000 / ms) % qs, l); });

        // os encapuzados: ela chega perto, golpeia, e ele vira brasa
        CAPUZES.forEach((x, i) => {
            const caiu = mundo > x - 48; if (caiu && caidos[i] === 0 && lado > 0) golpeou = t;
            caidos[i] = caiu ? limita(caidos[i] + dt / 1.05, 0, 1) : limita(caidos[i] - dt / .4, 0, 1);
            const s = x - cam, f = caidos[i];
            if (f < .2 || !caiu) { g.globalAlpha = caiu ? 1 : 1 - f; poe("capuz", s, base + PISA - 32 + Math.round(Math.sin(t * 3 + i) * 1.5), 0, 32, true); g.globalAlpha = 1; }
            else if (f < 1) {
                const v = (f - .2) / .8, abre = 1 - (1 - v) * (1 - v);
                for (let k = 0; k < 34; k++) { const a = k * 2.4 + i, r = abre * (24 + (k % 6) * 9); g.globalAlpha = Math.max(0, 1 - v * 1.05); g.fillStyle = ["#ffd089", "#ff9446", "#ff5f45", "#8d3a86"][k % 4]; const z = k % 3 ? 2 : 3; g.fillRect(Math.round(s + 14 + Math.cos(a) * r), Math.round(base + PISA - 16 + Math.sin(a) * r * .8 - v * 30), z, z); }
                g.globalAlpha = 1;
            }
        });
        const golpe = t - golpeou < .46 ? Math.floor((t - golpeou) / .46 * 6) : -1;

        // o Rei no trono, soltando fogo em círculo
        const rx = TRONO - cam; poe("trono", rx - 24, base + 4 - 76);
        const ciclo = (t % 2.1) / 2.1; poe("rei", rx, base + PISA - 47, Math.floor(limita(ciclo * 9, 0, 5)), 48);
        // cada anel nasce no gesto dele e guarda o próprio giro até sumir
        const anel = t / 2.1 + .55;
        if (rx < w + 40) for (let k = 0; k < 12; k++) { const f = anel % 1, a = k / 12 * 6.283 + Math.floor(anel) * .26, r = 14 + f * 150; g.globalAlpha = Math.min(1, (1 - f) * 2.4); g.save(); g.translate(Math.round(rx + 24 + Math.cos(a) * r), Math.round(base + 4 + Math.sin(a) * r * .62)); g.scale(.6, .6); poeSolto("bola"); g.restore(); }
        g.globalAlpha = 1;

        // ela: corre pelo quanto a página andou, golpeia, ou espera parada
        const py = base + PISA + 6;
        g.fillStyle = "rgb(10 6 24 / .4)"; g.fillRect(Math.round(ela + 3), py - 2, 16, 3);
        if (golpe >= 0) poe("ataca", ela - 16, py - 42, golpe, 55, true);
        else if (t - parada > .16) poe("parada", ela + 4, py - 31, Math.floor(t * 11) % 13, 14);
        else poe("corre", ela, py - 31, ((Math.floor(mundo / 7) % 12) + 12) % 12, 22, lado < 0);

        // capim escuro na frente da câmera, mais rápido que o mundo
        g.fillStyle = "#0d0a1c";
        for (let i = 0; i < 90; i++) { const s = Math.round(i * 23.7 - cam * 1.5); if (s < -8 || s > w || i * 23.7 / 1.5 > PORTAO - 60) continue; const a = 7 + (i * 7) % 13; for (let k = 0; k < 4; k++) g.fillRect(s + k * 3 + Math.round(Math.sin(t * 1.4 + i) * (k % 2)), h - a - (k * 5) % 7, 2, a + 8); }

        // letreiro da seção e falas acompanham o mundo
        fala.classList.toggle("foi", p > .07);
        baloes.forEach((b, i) => { const [n, x, qs] = GENTE[i], cx = (x + F[n][2] / qs / 2 - cam) * q; b.classList.toggle("fala-agora", Math.abs(x - mundo - 18) < 86); b.style.transform = `translate(${limita(cx, meio[i], palco.clientWidth - meio[i])}px, ${(base + PISA - F[n][3] - 12) * q}px) translate(-50%, -100%)`; });

        // a câmera entra no Rei e vira a gravação do jogo
        entra = rumo(entra, p > (entra > 0 ? .8 : .825), dt, 1.35);
        const z = suave(trecho(entra, 0, .85)), ox = (rx + 24) * q, oy = (base + PISA - 24) * q;
        tela.style.transformOrigin = `${ox}px ${oy}px`; tela.style.transform = z ? `scale(${1 + z * 2.6})` : "";
        const abre = suave(trecho(entra, .3, 1)), raio = Math.hypot(Math.max(ox, palco.clientWidth - ox), Math.max(oy, palco.clientHeight - oy)) * abre;
        jogo.style.visibility = abre ? "visible" : "hidden"; jogo.style.clipPath = abre < 1 ? `circle(${raio}px at ${ox}px ${oy}px)` : "none"; jogo.classList.toggle("aberto", abre > .7);
        if (video) { if (abre > .02 && visivel) { if (video.paused) { if (!video.src) video.src = video.dataset.src; video.play().catch(() => {}); } } else if (!video.paused) video.pause(); }
    };
    const poeSolto = (nome) => { const [x, y, l, a] = F[nome]; g.drawImage(folha, x, y, l, a, -l / 2, -a / 2, l, a); };

    const passo = (agora) => {
        id = visivel ? requestAnimationFrame(passo) : 0;
        const t = agora / 1000, dt = Math.min(.05, t - antes); antes = t;
        const r = secao.getBoundingClientRect(); alvo = limita(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
        const era = p; p += (alvo - p) * (1 - Math.exp(-dt * 8)); if (Math.abs(alvo - p) < .0002) p = alvo;
        if (Math.abs(p - era) > .00012) { parada = t; lado = p > era ? 1 : -1; }
        if (pronta) pintar(t, dt);
    };
    new ResizeObserver(medir).observe(palco); medir();
    new IntersectionObserver(([e]) => {
        visivel = e.isIntersecting;
        if (visivel) { if (!folha.src) { folha.onload = () => { sombrear(); pronta = true; }; folha.src = tela.dataset.folha; } if (!id) { antes = performance.now() / 1000; id = requestAnimationFrame(passo); } }
        else if (video && !video.paused) video.pause();
    }, { rootMargin: "60% 0px" }).observe(secao);
})();
