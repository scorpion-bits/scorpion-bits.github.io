/* ScorpionBits: comportamento do site inteiro, sem dependência.
   Sem este arquivo a página continua inteira: só perde o movimento.
   A cena de cubos da abertura mora em cena.js. */
(() => {
    "use strict";
    const raiz = document.documentElement;
    const $ = (s, el = document) => el.querySelector(s);
    const $$ = (s, el = document) => [...el.querySelectorAll(s)];
    const parado = matchMedia("(prefers-reduced-motion: reduce)");
    const estreito = matchMedia("(max-width: 860px)");
    const comMouse = matchMedia("(hover: hover) and (pointer: fine)");
    const economia = navigator.connection?.saveData;
    const limita = (v, a, b) => Math.min(b, Math.max(a, v));
    const trecho = (v, a, b) => limita((v - a) / (b - a), 0, 1);
    const suave = (x) => x * x * (3 - 2 * x);
    /* liga e desliga o que só interessa enquanto aparece */
    const naTela = (el, fn, margem = "0px") => new IntersectionObserver(([e]) => fn(e.isIntersecting), { rootMargin: margem }).observe(el);

    /* ------------------------------------------------------ topo e menu -- */
    const topo = $(".topo"), abre = $(".topo__abre");
    if (topo && abre) {
        let antes = scrollY;
        addEventListener("scroll", () => {
            const y = Math.max(0, scrollY);
            if (Math.abs(y - antes) < 7) return;
            topo.classList.toggle("some", y > antes && y > 260 && !raiz.classList.contains("menu-aberto"));
            antes = y;
        }, { passive: true });
        const menu = (aberto) => {
            raiz.classList.toggle("menu-aberto", aberto);
            abre.setAttribute("aria-expanded", String(aberto));
            abre.textContent = aberto ? "Fechar" : "Menu";
            $$("main, .rodape").forEach((e) => { e.inert = aberto; });
        };
        abre.addEventListener("click", () => menu(!raiz.classList.contains("menu-aberto")));
        $("nav", topo).addEventListener("click", (e) => { if (e.target.closest("a")) menu(false); });
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && raiz.classList.contains("menu-aberto")) { menu(false); abre.focus(); }
        });
        document.addEventListener("click", (e) => { if (raiz.classList.contains("menu-aberto") && !topo.contains(e.target)) menu(false); });
        estreito.addEventListener("change", () => menu(false));
    }

    /* ------------------------------------------- o que anda com a rolagem -- */
    /* Cada trilho recebe de 0 a 1 quanto da seção já passou, com um atraso
       curto que tira o tranco da roda do mouse. */
    const trilhos = [];
    let quadro = 0;
    const andar = () => {
        let anda = false;
        for (const t of trilhos) {
            const alvo = t.ler();
            t.p = t.p === null || Math.abs(alvo - t.p) < .0004 ? alvo : t.p + (alvo - t.p) * .17;
            if (t.p !== alvo) anda = true;
            if (t.p !== t.feito) { t.feito = t.p; t.fazer(t.p); }
        }
        quadro = anda ? requestAnimationFrame(andar) : 0;
    };
    const pedir = () => { if (!quadro) quadro = requestAnimationFrame(andar); };
    const trilho = (ler, fazer) => trilhos.push({ ler, fazer, p: null, feito: null });
    const passou = (el) => () => { const r = el.getBoundingClientRect(); return limita(-r.top / Math.max(1, r.height - innerHeight), 0, 1); };
    const chegando = (el, de = 1, ate = .25) => () => { const r = el.getBoundingClientRect(); return trecho(-r.top, -innerHeight * de, -innerHeight * ate); };

    /* poeira na luz e fagulhas: pontos num canvas, só na tela */
    const particulas = (tela, { qtd, nova, cor }) => {
        const g = tela.getContext("2d"), lista = [];
        let id = 0, antes = 0, w = 0, h = 0;
        const medir = () => { w = tela.clientWidth; h = tela.clientHeight; const d = Math.min(devicePixelRatio || 1, 1.5); tela.width = w * d; tela.height = h * d; g.setTransform(d, 0, 0, d, 0, 0); };
        const passo = (t) => {
            id = requestAnimationFrame(passo);
            const dt = Math.min(.05, (t - antes) / 1000); antes = t;
            g.clearRect(0, 0, w, h);
            while (lista.length < qtd) lista.push(nova(w, h, true));
            lista.forEach((p, i) => {
                p.v += dt; if (p.v > p.dura) { lista[i] = nova(w, h, false); return; }
                p.x += (p.vx + Math.sin(p.v * p.f + p.s) * p.b) * dt; p.y += p.vy * dt;
                g.globalAlpha = Math.sin(Math.min(1, p.v / p.dura) * Math.PI) * p.o * (tela.forca ?? 1);
                g.fillStyle = cor(p); g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.2832); g.fill();
            });
        };
        new ResizeObserver(medir).observe(tela); medir();
        naTela(tela, (sim) => { cancelAnimationFrame(id); if (sim) { antes = performance.now(); id = requestAnimationFrame(passo); } });
    };
    const sorte = (a, b) => a + Math.random() * (b - a);
    if (!parado.matches) {
        const poucas = estreito.matches;
        $$(".tira__motas").forEach((c) => particulas(c, {
            qtd: poucas ? 22 : 54,
            nova: (w, h, ja) => ({ x: sorte(.16, .84) * w, y: sorte(.02, .92) * h, r: sorte(.8, 2.6), vx: sorte(-5, 5), vy: sorte(4, 15), b: sorte(3, 9), f: sorte(.4, 1), s: sorte(0, 6), v: ja ? sorte(0, 6) : 0, dura: sorte(5, 11), o: sorte(.25, .85) }),
            cor: () => "#efe7ff",
        }));
        $$(".lenda__motas").forEach((c) => particulas(c, {
            qtd: poucas ? 16 : 40,
            nova: (w, h, ja) => ({ x: w * .486 + sorte(-.09, .09) * w, y: h * .53 + sorte(-.02, .06) * h, r: sorte(1, 3), vx: sorte(-16, 16), vy: sorte(-74, -26), b: sorte(8, 26), f: sorte(1, 2.6), s: sorte(0, 6), v: ja ? sorte(0, 4) : 0, dura: sorte(2.4, 6), o: sorte(.5, 1), q: Math.random() }),
            cor: (p) => p.q > .6 ? "#ffd089" : p.q > .25 ? "#ff9446" : "#ff5f45",
        }));
    }

    if (!parado.matches) {
        /* abertura: os cubos afundam do centro para fora e o Tirania está embaixo */
        const porta = $(".porta");
        if (porta) {
            const capa = $(".capa", porta), texto = $(".capa__texto", porta), bicho = $(".cena__bicho", porta), arte = $(".tira__arte", porta), conta = $(".tira__texto", porta), rei = $(".tira__rei", porta);
            trilho(passou(porta), (p) => {
                const furo = trecho(p, .1, .66), some = trecho(p, 0, .15);
                texto.style.opacity = 1 - some; texto.style.transform = `translateY(${-some * 60}px)`;
                texto.classList.toggle("passou", some > .9);
                const pulo = trecho(p, .05, .3); bicho.style.translate = `0 ${-pulo * pulo * innerHeight * 1.35}px`;
                capa.style.setProperty("--veu", 1 - furo);
                if (capa.cena) { capa.cena.abre = furo; capa.cena.olha?.(); }
                else capa.style.opacity = 1 - furo;
                porta.classList.toggle("dentro", furo >= 1); porta.classList.toggle("fechada", furo <= 0);
                const z = suave(trecho(p, .1, 1)); arte.style.transform = `scale(${1.34 - z * .34})`;
                rei.style.transform = `translateY(${(1 - z) * 5}%)`;
                const l = suave(trecho(p, .52, .8)); conta.style.opacity = l; conta.style.transform = `translateY(${(1 - l) * 46}px)`; conta.classList.toggle("passou", l < .3);
            });
            // o foco pelo teclado atravessa a cena, nos dois sentidos
            capa.addEventListener("focusin", (e) => { if (!e.target.matches(".cena__toque") || porta.getBoundingClientRect().top < -80) scrollTo({ top: porta.offsetTop }); });
            conta.addEventListener("focusin", () => { if (conta.matches(".passou")) scrollTo({ top: porta.offsetTop + porta.offsetHeight - innerHeight }); });
        }
        /* a lenda: uma frase por vez, a luz subindo com a história */
        const lenda = $(".lenda");
        if (lenda) {
            const frases = $$(".lenda__texto p", lenda), arte = $(".lenda__arte", lenda), motas = $(".lenda__motas", lenda), n = frases.length;
            trilho(passou(lenda), (p) => {
                // quem para de rolar no meio sempre encontra uma frase inteira acesa
                const agora = Math.min(n - 1, Math.floor(p * n));
                frases.forEach((f, i) => { f.classList.toggle("agora", i === agora); f.classList.toggle("ja", i < agora); });
                const fogo = trecho(p, .42, .6);
                arte.style.setProperty("--luz", .2 + trecho(p, 0, .3) * .12 + fogo * .24 + trecho(p, .68, .86) * .44);
                arte.style.setProperty("--fogo", fogo); motas.forca = fogo;
                arte.style.transform = `scale(${1.1 - p * .1})`;
            });
        }
        $$(".tela--cresce").forEach((t) => trilho(chegando(t, 1, .3), (p) => t.style.setProperty("--cresce", .82 + suave(p) * .18)));
        $$(".janela--hub").forEach((j) => trilho(chegando(j, 1, .3), (p) => j.style.setProperty("--gira", estreito.matches ? 0 : 1 - suave(p))));
        if (trilhos.length) {
            addEventListener("scroll", pedir, { passive: true }); addEventListener("resize", pedir); addEventListener("load", pedir); pedir();
        }
    }

    /* o escorpião pula quando é cutucado; no terceiro pulo ele quer jogar */
    $$(".cena__toque").forEach((b) => {
        let vezes = 0, zera = 0;
        b.addEventListener("click", () => {
            const cena = b.closest(".cena3d").cena;
            clearTimeout(zera); zera = setTimeout(() => { vezes = 0; }, 5000);
            cena?.pular?.();
            if (++vezes >= 3 || !cena?.pular) { vezes = 0; setTimeout(() => abrirRabo(b), cena?.pular ? 620 : 0); }
        });
    });

    /* ----------------------------------------------- vídeos dos jogos -- */
    const icone = (d) => `<svg viewBox="0 0 18 18" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
    const botaoDePausa = (aoMudar) => {
        const b = document.createElement("button"); let fora = false;
        const pintar = () => { b.innerHTML = icone(fora ? "M4 2l12 7-12 7z" : "M3 2h4v14H3zM11 2h4v14h-4z"); b.setAttribute("aria-label", fora ? "Tocar o vídeo" : "Pausar o vídeo"); };
        b.type = "button"; b.className = "pausa"; pintar();
        b.addEventListener("click", () => { fora = !fora; pintar(); aoMudar(fora); });
        return b;
    };
    const quieto = parado.matches || economia;
    /* três trechos do jogo numa tela só: acabou um, começa o outro */
    $$("[data-clipes]").forEach((caixa) => {
        const tela = $(".tela", caixa), videos = $$("video", tela), botoes = $$(".clipe", caixa);
        let atual = 0, visivel = false, pausado = quieto;
        const tocar = () => {
            videos.forEach((v, i) => {
                v.classList.toggle("ativo", i === atual);
                if (i !== atual) { v.pause(); return; }
                if (!visivel) { v.pause(); return; }
                if (!v.src) v.src = v.dataset.src;
                if (pausado) v.pause(); else v.play().catch(() => {});
            });
            botoes.forEach((b, i) => b.setAttribute("aria-pressed", String(i === atual)));
        };
        const ir = (i) => { atual = i; videos[i].currentTime = 0; botoes[i].style.setProperty("--tempo", 0); tocar(); };
        botoes.forEach((b, i) => b.addEventListener("click", () => ir(i)));
        videos.forEach((v, i) => {
            v.addEventListener("ended", () => ir((i + 1) % videos.length));
            v.addEventListener("timeupdate", () => botoes[i].style.setProperty("--tempo", v.duration ? v.currentTime / v.duration : 0));
        });
        if (quieto) videos.forEach((v) => { v.controls = true; });
        else tela.append(botaoDePausa((fora) => { pausado = fora; tocar(); }));
        naTela(tela, (sim) => { visivel = sim; tocar(); }, "160px");
    });
    /* vídeo solto: baixa perto da tela, toca só na tela */
    $$("video[data-sozinho]").forEach((v) => {
        if (quieto) { v.src = v.dataset.src; v.controls = true; return; }
        let fora = false, visivel = false;
        const tocar = () => { if (visivel && !v.src) v.src = v.dataset.src; if (visivel && !fora) v.play().catch(() => {}); else v.pause(); };
        naTela(v, (sim) => { visivel = sim; tocar(); }, "120px");
        v.after(botaoDePausa((f) => { fora = f; tocar(); }));
    });

    /* --------------------------------------------------------- cartões -- */
    $$(".cartao").forEach((c) => {
        const v = $("video", c);
        if (v && !quieto && comMouse.matches) {
            c.addEventListener("pointerenter", () => { if (!v.src) v.src = v.dataset.src; v.play().then(() => v.classList.add("tocando")).catch(() => {}); });
            c.addEventListener("pointerleave", () => { v.pause(); v.classList.remove("tocando"); });
        }
        if (parado.matches || !comMouse.matches) return;
        c.addEventListener("pointermove", (e) => {
            const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
            c.style.setProperty("--rx", `${(.5 - y) * 7}deg`); c.style.setProperty("--ry", `${(x - .5) * 9}deg`);
            c.style.setProperty("--mx", `${x * 100}%`); c.style.setProperty("--my", `${y * 100}%`);
        });
        c.addEventListener("pointerleave", () => { c.style.setProperty("--rx", "0deg"); c.style.setProperty("--ry", "0deg"); });
    });

    /* a arte do Tirania tem três planos: o mouse mostra a distância entre eles */
    if (!parado.matches && comMouse.matches) $$("[data-planos]").forEach((el) => {
        const planos = [[$(".tira__fundo", el), -7], [$(".tira__rei", el), 13]];
        el.addEventListener("pointermove", (e) => {
            const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
            planos.forEach(([p, k]) => { if (p) { p.style.transition = "translate .5s cubic-bezier(.22,1,.36,1)"; p.style.translate = `${-x * k}px ${-y * k * .6}px`; } });
        });
    });

    /* ---------------------------------------- elenco: escolher personagem -- */
    $$(".elenco__mesa").forEach((mesa) => {
        const bonecos = $$(".boneco", mesa), retratos = $$(".elenco__retrato img", mesa), fichas = $$("article", mesa);
        const escolher = (i) => {
            bonecos.forEach((b, k) => b.setAttribute("aria-pressed", String(k === i)));
            [retratos, fichas].forEach((l) => l.forEach((e, k) => e.classList.toggle("ativo", k === i)));
            mesa.style.setProperty("--cor", bonecos[i].dataset.cor);
        };
        bonecos.forEach((b, i) => {
            b.addEventListener("click", () => escolher(i));
            b.addEventListener("keydown", (e) => {
                const para = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!para) return;
                e.preventDefault(); const n = (i + para + bonecos.length) % bonecos.length; bonecos[n].focus(); escolher(n);
            });
        });
    });

    /* ------------------------------------------------- o hub em miniatura -- */
    /* Os cartões são de verdade: dá pra arrastar. Enquanto ninguém mexe, a
       equipe mexe sozinha, como acontece no hub com gente de verdade. */
    $$(".hub").forEach((hub) => {
        const colunas = $$(".hub__coluna", hub), corpo = $(".hub__corpo", hub);
        corpo.style.position = "relative";
        const contar = () => colunas.forEach((c) => { $("h4 span", c).textContent = $$(".tarefa", c).length; });
        const premio = (t) => {
            const a = t.getBoundingClientRect(), b = corpo.getBoundingClientRect(), s = document.createElement("span");
            s.className = "rubis"; s.textContent = "+20"; s.style.left = `${a.left - b.left + a.width / 2 - 24}px`; s.style.top = `${a.top - b.top}px`;
            corpo.append(s); s.addEventListener("animationend", () => s.remove()); if (parado.matches) setTimeout(() => s.remove(), 900);
        };
        const mover = (t, col, dur = 520) => {
            const veio = t.closest(".hub__coluna"); if (veio === col) return;
            const todos = $$(".tarefa", hub), antes = new Map(todos.map((e) => [e, e.getBoundingClientRect()]));
            $("h4", col).after(t); contar();
            if (!parado.matches) todos.forEach((e) => {
                const a = antes.get(e), b = e.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
                if (dx || dy) e.animate([{ transform: `translate(${dx}px, ${dy}px)${e === t ? " rotate(-2deg)" : ""}` }, { transform: "none" }], { duration: e === t ? dur : 320, easing: "cubic-bezier(.22,1,.36,1)" });
            });
            if (col === colunas[2]) setTimeout(() => premio(t), parado.matches ? 0 : dur * .7);
        };
        let ultimoToque = -1e9;
        hub.addEventListener("pointerdown", (e) => {
            const t = e.target.closest(".tarefa"); if (!t || e.button) return;
            ultimoToque = performance.now(); t.setPointerCapture(e.pointerId); t.classList.add("pega");
            const x0 = e.clientX, y0 = e.clientY; let alvo = null;
            const anda = (m) => {
                t.style.transform = `translate(${m.clientX - x0}px, ${m.clientY - y0}px) rotate(${limita((m.clientX - x0) / 40, -4, 4)}deg)`;
                alvo = colunas.find((c) => { const r = c.getBoundingClientRect(); return m.clientX > r.left && m.clientX < r.right; }) || null;
                colunas.forEach((c) => c.classList.toggle("alvo", c === alvo && c !== t.closest(".hub__coluna")));
            };
            const solta = () => {
                t.removeEventListener("pointermove", anda); ["pointerup", "pointercancel"].forEach((n) => t.removeEventListener(n, solta));
                colunas.forEach((c) => c.classList.remove("alvo"));
                const veio = t.closest(".hub__coluna");
                if (alvo && alvo !== veio) mover(t, alvo, 300);
                t.style.transform = ""; t.classList.remove("pega"); ultimoToque = performance.now();
            };
            t.addEventListener("pointermove", anda); ["pointerup", "pointercancel"].forEach((n) => t.addEventListener(n, solta));
        });
        hub.addEventListener("keydown", (e) => {
            const t = e.target.closest?.(".tarefa"), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!t || !d) return;
            const n = colunas[colunas.indexOf(t.closest(".hub__coluna")) + d]; if (!n) return;
            e.preventDefault(); ultimoToque = performance.now(); mover(t, n); t.focus({ preventScroll: true });
        });
        contar();
        if (parado.matches) return;
        let relogio = 0;
        const equipe = () => {
            if (performance.now() - ultimoToque < 7000 || document.hidden) return;
            const abertas = $$(".tarefa", hub).filter((t) => t.closest(".hub__coluna") !== colunas[2]);
            if (abertas.length < 2) { $$(".tarefa", colunas[2]).slice(-3).forEach((t, i) => setTimeout(() => mover(t, colunas[i % 2]), i * 260)); return; }
            const t = abertas[Math.floor(Math.random() * abertas.length)];
            t.dataset.quem = t.dataset.dono; t.classList.add("outra");
            setTimeout(() => mover(t, colunas[colunas.indexOf(t.closest(".hub__coluna")) + 1], 720), 620);
            setTimeout(() => t.classList.remove("outra"), 1700);
        };
        naTela(hub, (sim) => { clearInterval(relogio); if (sim) relogio = setInterval(equipe, 2900); });
    });

    /* antes e depois: a régua é um controle deslizante comum */
    $$(".compara").forEach((c) => {
        const r = $("input", c), por = (v) => { c.style.setProperty("--x", `${v}%`); };
        r.addEventListener("input", () => por(r.value));
        if (parado.matches) return;
        const olho = new IntersectionObserver(([e]) => {
            if (!e.isIntersecting) return; olho.disconnect();
            const t0 = performance.now(), passo = (t) => {
                const x = (t - t0) / 1900; if (x >= 1 || +r.value !== r.dataset.v * 1) return;
                const v = 50 + Math.sin(x * Math.PI * 2) * 34 * (1 - x * .4); r.value = v; r.dataset.v = r.value; por(v); requestAnimationFrame(passo);
            };
            r.dataset.v = r.value; requestAnimationFrame(passo);
        }, { threshold: .5 });
        olho.observe(c);
    });

    /* ------------------------------------------------ jogar aqui mesmo -- */
    const carregarRabo = (() => {
        let carga = null;
        const script = (src) => new Promise((ok, falha) => {
            const s = document.createElement("script");
            s.src = src; s.onload = ok; s.onerror = () => falha(new Error(src));
            document.head.append(s);
        });
        return () => carga ??= (async () => {
            const css = document.createElement("link");
            css.rel = "stylesheet"; css.href = "/css/game.css?v=5".replace(/^\//, document.body.dataset.base || "");
            document.head.append(css);
            await script(`${document.body.dataset.base || ""}assets/vendor/pixi.min.js?v=8.22.0`);
            await script(`${document.body.dataset.base || ""}js/game.js?v=5`);
        })().catch((e) => { carga = null; throw e; });
    })();
    let raboAberto = false;
    async function abrirRabo(botao) {
        if (raboAberto) return;
        raboAberto = true;
        let audioCtx = null;
        try { // o Safari só libera o som se ele nascer dentro do clique
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) { audioCtx = new AC(); audioCtx.resume?.().catch(() => {}); }
        } catch { /* sem som o jogo segue */ }
        const origem = () => { const r = botao.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
        const rotulo = botao.matches(".botao") ? botao.textContent : null;
        if (rotulo) botao.textContent = "Carregando…";
        const volta = () => { if (rotulo) botao.textContent = rotulo; botao.removeAttribute("aria-busy"); };
        const fim = () => {
            raiz.classList.remove("sbg-open"); raboAberto = false; volta();
            if (history.state?.rabo) history.back(); // o botão Voltar do navegador fecha o jogo
            botao.focus({ preventScroll: true });
        };
        botao.setAttribute("aria-busy", "true");
        try {
            await carregarRabo();
            raiz.classList.add("sbg-open");
            history.pushState({ rabo: true }, "");
            await window.ScorpionGame.open({ origin: origem(), getOrigin: origem, lite: parado.matches, audioCtx, onClose: fim });
        } catch {
            fim();
            alert("Não consegui abrir o jogo neste navegador. Tente recarregar a página.");
        } finally { volta(); }
    }
    addEventListener("popstate", () => { if (raboAberto && !history.state?.rabo) window.ScorpionGame?.close(); });

    let jogando = null;
    const sair = () => {
        if (!jogando) return;
        const m = jogando; jogando = null;
        $("iframe", m)?.remove(); $(".maquina__sai", m)?.remove();
        m.closest(".jogo").querySelector("[data-joga]")?.focus({ preventScroll: true });
    };
    document.addEventListener("click", (e) => {
        const rabo = e.target.closest("[data-rabo]");
        if (rabo) { e.preventDefault(); return abrirRabo(rabo); }
        const joga = e.target.closest("[data-joga]");
        // no celular o jogo abre na página dele, que ocupa a tela inteira
        if (!joga || estreito.matches || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault(); sair();
        const maquina = joga.closest(".jogo").querySelector(".maquina"), pasta = new URL(joga.href).pathname;
        const quadroJogo = document.createElement("iframe");
        quadroJogo.src = joga.href; quadroJogo.title = joga.dataset.joga; quadroJogo.allow = "autoplay; fullscreen";
        // o botão de voltar do próprio jogo fecha a moldura
        quadroJogo.addEventListener("load", () => { try { if (!quadroJogo.contentWindow.location.pathname.startsWith(pasta)) sair(); else quadroJogo.focus(); } catch { /* outra origem */ } });
        const fecha = document.createElement("button");
        fecha.type = "button"; fecha.className = "botao botao--quieto botao--menor maquina__sai"; fecha.textContent = "Parar de jogar";
        fecha.addEventListener("click", sair);
        maquina.append(quadroJogo, fecha); jogando = maquina;
        maquina.scrollIntoView({ block: "center", behavior: parado.matches ? "auto" : "smooth" });
    });

    /* cores da marca: clicar copia o código */
    $$("[data-cor-marca]").forEach((b) => b.addEventListener("click", async () => {
        const rotulo = $("span", b), cor = b.dataset.corMarca, aviso = $("#aviso-cor");
        try { await navigator.clipboard.writeText(cor); rotulo.textContent = "Copiado"; if (aviso) aviso.textContent = `${cor} copiado`; }
        catch { rotulo.textContent = cor; }
        setTimeout(() => { rotulo.textContent = cor; }, 1400);
    }));

    /* --------------------------------------------- as partes chegando -- */
    if (!parado.matches) {
        const palavras = (el) => {
            const partes = el.textContent.trim().split(/\s+/);
            el.replaceChildren(...partes.flatMap((p, i) => {
                const fora = document.createElement("span"), dentro = document.createElement("span");
                fora.className = "mostra"; fora.style.display = dentro.style.display = "inline-block"; dentro.textContent = p; fora.append(dentro);
                return i ? [" ", fora] : [fora];
            }));
            return $$(".mostra > span", el);
        };
        const CLARO = "#5de1ff";
        const subir = (el) => {
            if (el.matches(".gigante")) { montar(emPecas(el)); return; }
            palavras(el).forEach((s, i) => {
                s.animate([{ transform: "translateY(112%) rotate(5deg)" }, { transform: "none" }], { duration: 900, delay: i * 70, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards" });
                s.animate([{ color: CLARO }, { color: CLARO, offset: .35 }, {}], { duration: 1300, delay: i * 90, fill: "backwards" });
            });
        };
        /* título grande: cada letra é uma peça. Quem lê com a voz ouve a frase inteira */
        const emPecas = (h) => {
            const tudo = document.createElement("span"); tudo.setAttribute("aria-hidden", "true");
            h.setAttribute("aria-label", h.innerText.replace(/\s+/g, " ").trim());
            const palavra = (texto, ferrao) => { const p = document.createElement("span"); p.className = "palavra"; for (const c of texto) { const l = document.createElement("span"); l.className = "letra"; l.textContent = c; if (ferrao) l.dataset.f = ""; p.append(l); } return p; };
            let ultima = null; // o ponto depois de "ferrão" não pode ir sozinho pra outra linha
            for (const no of [...h.childNodes]) {
                if (no.nodeName === "BR") { tudo.append(document.createElement("br")); ultima = null; continue; }
                const ferrao = no.nodeType === 1 && no.hasAttribute("data-ferrao");
                no.textContent.replace(/\s+/g, " ").split(/( )/).forEach((t) => {
                    if (!t) return; if (t === " ") { tudo.append(" "); ultima = null; return; }
                    const p = palavra(t, ferrao); if (ultima) ultima.append(...p.children); else { tudo.append(p); ultima = p; }
                });
            }
            h.replaceChildren(tudo);
            const letras = $$(".letra", h); if (mira.matches) levantar(h, letras);
            return letras;
        };
        const montar = (letras, atraso = 0) => letras.forEach((l, i) => {
            const d = atraso + i * 28;
            l.animate([{ transform: `translateY(-.85em) rotate(${i % 2 ? 16 : -16}deg)`, opacity: 0, easing: "cubic-bezier(.5,0,.9,.6)" }, { transform: "none", opacity: 1, offset: .5, easing: "ease-out" }, { transform: "translateY(-.09em)", offset: .7, easing: "ease-in" }, { transform: "none" }], { duration: 620, delay: d, fill: "backwards" });
            l.animate([{ color: CLARO }, { color: CLARO, offset: .4 }, {}], { duration: 1200, delay: d, fill: "backwards" });
        });
        /* perto do mouse as letras sobem, como os cubos do chão */
        const levantar = (h, letras) => {
            const area = h.closest(".cena3d, section") || h; let x = 0, y = 0, pedido = 0;
            const passo = () => {
                pedido = 0; const raio = parseFloat(getComputedStyle(h).fontSize) * 1.5;
                const onde = letras.map((l) => { const r = l.parentNode.getBoundingClientRect(); return [r.left + l.offsetLeft - l.parentNode.offsetLeft + l.offsetWidth / 2, r.top + r.height / 2]; });
                letras.forEach((l, i) => {
                    const f = Math.max(0, 1 - Math.hypot(onde[i][0] - x, onde[i][1] - y) / raio), alto = Math.round(f * f * 20) / 20;
                    if (l.alto !== alto) { l.alto = alto; l.style.setProperty("--a", alto); }
                });
            };
            area.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; x = e.clientX; y = e.clientY; pedido ||= requestAnimationFrame(passo); });
            area.addEventListener("pointerleave", () => { x = y = -9999; pedido ||= requestAnimationFrame(passo); });
        };
        const mira = matchMedia("(hover: hover) and (pointer: fine)");
        const capaTitulo = $(".capa h1");
        $$("h1[data-sobe]").forEach((h) => { const l = h.matches(".gigante, .capa h1") ? emPecas(h) : null; if (l) montar(l, h === capaTitulo ? 640 : 80); else subir(h); });
        /* a logo e o título sentem o peso e o ferrão do escorpião */
        const palco = capaTitulo?.closest(".cena3d");
        palco?.addEventListener("pisou", () => $$(".lt", palco).forEach((l) => {
            const x = l.getBoundingClientRect().left; // o tranco vem do lado do escorpião
            l.animate([{ translate: "0 0" }, { translate: "0 -7px", easing: "ease-in" }, { translate: "0 0" }], { duration: 340, delay: Math.max(0, 420 - x) * .5, easing: "ease-out" });
        }));
        palco?.addEventListener("ferroou", () => $$(".letra[data-f]", palco).forEach((l, i, t) => {
            const d = (t.length - 1 - i) * 45;
            l.animate([{ translate: "0 0" }, { translate: "0 -.16em", easing: "ease-in" }, { translate: "0 0" }], { duration: 420, delay: d, easing: "ease-out" });
            l.animate([{}, { color: CLARO, offset: .2 }, { color: CLARO, offset: .5 }, {}], { duration: 1100, delay: d });
        }));
        const olho = new IntersectionObserver((es) => es.forEach(({ target, isIntersecting }) => {
            if (!isIntersecting) return;
            olho.unobserve(target);
            if (target.matches("[data-sobe]")) { target.style.visibility = ""; subir(target); return; }
            target.classList.add("chega"); target.classList.remove("espera");
            target.addEventListener("transitionend", () => target.classList.remove("chega"), { once: true });
        }), { rootMargin: "0px 0px -9% 0px" });
        $$("h2[data-sobe]").forEach((h) => { if (h.getBoundingClientRect().top < innerHeight) return; h.style.visibility = "hidden"; olho.observe(h); });
        $$("[data-chega]").forEach((el) => {
            const filhos = el.dataset.chega === "filhos" ? [...el.children] : [el];
            filhos.forEach((f, i) => {
                if (f.getBoundingClientRect().top < innerHeight) return;
                f.style.setProperty("--i", i % 6); f.classList.add("espera"); olho.observe(f);
            });
        });
        /* números contam até o valor deles */
        const conta = new IntersectionObserver((es) => es.forEach(({ target, isIntersecting }) => {
            if (!isIntersecting) return; conta.unobserve(target);
            const fim = +target.textContent, t0 = performance.now();
            const passo = (t) => { const x = Math.min(1, (t - t0) / 1100); target.textContent = Math.round(fim * (1 - Math.pow(1 - x, 4))); if (x < 1) requestAnimationFrame(passo); };
            requestAnimationFrame(passo);
        }), { threshold: .6 });
        $$("[data-conta]").forEach((n) => conta.observe(n));
    }
})();
