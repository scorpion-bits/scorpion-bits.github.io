/* ScorpionBits: comportamento do site inteiro, sem dependência.
   Sem este arquivo a página continua inteira: só perde o movimento. */
(() => {
    "use strict";
    const raiz = document.documentElement;
    const $ = (s, el = document) => el.querySelector(s);
    const $$ = (s, el = document) => [...el.querySelectorAll(s)];
    const parado = matchMedia("(prefers-reduced-motion: reduce)");
    const estreito = matchMedia("(max-width: 860px)");
    const limita = (v, a, b) => Math.min(b, Math.max(a, v));

    /* ------------------------------------------------------ topo e menu -- */
    const topo = $(".topo");
    const abre = $(".topo__abre");
    if (topo && abre) {
        let antes = scrollY;
        const olhar = () => {
            const y = Math.max(0, scrollY);
            topo.classList.toggle("assentado", y > 24);
            if (Math.abs(y - antes) > 6) {
                topo.classList.toggle("some", y > antes && y > 240);
                antes = y;
            }
        };
        addEventListener("scroll", olhar, { passive: true });
        olhar();

        const menu = (aberto) => {
            raiz.classList.toggle("menu-aberto", aberto);
            abre.setAttribute("aria-expanded", String(aberto));
            abre.textContent = aberto ? "Fechar" : "Menu";
        };
        abre.addEventListener("click", () => menu(!raiz.classList.contains("menu-aberto")));
        $("nav", topo).addEventListener("click", (e) => { if (e.target.closest("a")) menu(false); });
        document.addEventListener("keydown", (e) => {
            if (e.key === "Escape" && raiz.classList.contains("menu-aberto")) { menu(false); abre.focus(); }
        });
        estreito.addEventListener("change", () => menu(false));
    }

    /* --------------------------------------------------- a porta do "O" -- */
    /* Rolar aproxima a câmera do "O" de SCOR até ele passar da tela. O buraco
       é um recorte em hexágono na seção do Tirania, que mora atrás da logo.
       As medidas vêm do desenho em assets/marca/bloco.svg. */
    const porta = $(".porta");
    if (porta && !parado.matches) {
        const LOGO = 323, O = { x: 201 / 323, y: 56.9 / 347.8, w: 16.5, ombro: 22.5, h: 32 };
        const capa = $(".capa", porta), logo = $(".capa__logo", porta), texto = $(".capa__texto", porta);
        const mundo = $(".mundo", porta), arte = $(".mundo__arte", porta);
        let m = null, pedido = 0;

        const medir = () => {
            logo.style.transform = arte.style.transform = "none";
            raiz.classList.add("com-porta");
            const palco = $(".palco", porta).getBoundingClientRect();
            const l = logo.getBoundingClientRect(), a = arte.getBoundingClientRect();
            const vw = palco.width, vh = palco.height, k = l.width / LOGO;
            const c0 = { x: l.left - palco.left + l.width * O.x, y: l.top - palco.top + l.height * O.y };
            // o rosto do rei, na posição final da ilustração
            const f = { x: a.left - palco.left + a.width * .517, y: a.top - palco.top + a.height * .27 };
            m = {
                vw, vh, k, c0, f,
                lados: { esq: a.width * .517, dir: a.width * .483, cima: a.height * .27, baixo: a.height * .73 },
                S: Math.max(vw / 2 / (O.w * k), vh / 2 / (O.ombro * k)) * 1.2,
                z0: limita((O.w * 2 * k * 1.45) / (a.width * .15), .12, 1),
            };
            logo.style.transformOrigin = `${O.x * 100}% ${O.y * 100}%`;
            arte.style.transformOrigin = `${f.x - (a.left - palco.left)}px ${f.y - (a.top - palco.top)}px`;
            pintar();
        };

        const pintar = () => {
            pedido = 0;
            if (!m) return;
            const caixa = porta.getBoundingClientRect();
            const p = limita(-caixa.top / (caixa.height - m.vh), 0, 1);
            const q = limita(p / .82, 0, 1);
            const suave = q * q * (3 - 2 * q) * .5 + q * .5;
            const s = Math.pow(m.S, suave);
            const t = (s - 1) / (m.S - 1);
            const c = { x: m.c0.x + (m.vw / 2 - m.c0.x) * t, y: m.c0.y + (m.vh / 2 - m.c0.y) * t };
            const dentro = q >= .985;

            porta.classList.toggle("dentro", dentro);
            raiz.classList.toggle("na-capa", p < .5 && caixa.bottom > 0);
            logo.style.transform = q ? `translate(${c.x - m.c0.x}px, ${c.y - m.c0.y}px) scale(${s})` : "none";
            texto.style.opacity = String(limita(1 - q * 4.5, 0, 1));
            texto.style.visibility = q > .24 ? "hidden" : "";

            // a borda do recorte fica embaixo do traço da letra (5 a mais)
            const u = m.k * s, w = (O.w + 5) * u, ombro = (O.ombro + 3) * u, h = (O.h + 6) * u;
            mundo.style.clipPath = dentro ? "none" : `polygon(${[
                [0, -h], [w, -ombro], [w, ombro], [0, h], [-w, ombro], [-w, -ombro],
            ].map(([x, y]) => `${(c.x + x).toFixed(1)}px ${(c.y + y).toFixed(1)}px`).join(",")})`;
            // onde o rosto do rei está agora, e o menor tamanho em que a pintura ainda tapa o buraco todo
            const r = { x: c.x + (m.f.x - m.vw / 2) * t, y: c.y + (m.f.y - m.vh / 2) * t };
            const z = Math.max(
                Math.pow(m.z0, 1 - suave),
                (r.x - Math.max(0, c.x - w)) / m.lados.esq, (Math.min(m.vw, c.x + w) - r.x) / m.lados.dir,
                (r.y - Math.max(0, c.y - h)) / m.lados.cima, (Math.min(m.vh, c.y + h) - r.y) / m.lados.baixo,
            );
            arte.style.transform = dentro ? "none" : `translate(${r.x - m.f.x}px, ${r.y - m.f.y}px) scale(${z})`;
        };

        const pedir = () => { if (!pedido) pedido = requestAnimationFrame(pintar); };
        addEventListener("scroll", pedir, { passive: true });
        let largura = innerWidth;
        addEventListener("resize", () => {
            // no celular a barra do navegador muda só a altura: não refaz no meio da rolagem
            if (estreito.matches && innerWidth === largura) return;
            largura = innerWidth;
            medir();
        });
        medir();
        if (!arte.complete) arte.addEventListener("load", medir, { once: true });
        document.fonts?.ready.then(medir);

        // "Jogar agora" e o foco pelo teclado atravessam a porta
        mundo.addEventListener("focusin", () => {
            if (!porta.classList.contains("dentro")) scrollTo({ top: porta.offsetTop + porta.offsetHeight - innerHeight });
        });
    } else if (porta) {
        raiz.classList.add("na-capa");
        new IntersectionObserver(([e]) => raiz.classList.toggle("na-capa", e.isIntersecting)).observe($(".capa"));
    }

    /* ----------------------------------------------- vídeos dos jogos -- */
    /* Só baixam perto da tela e só tocam na tela. Sem movimento ou com
       economia de dados fica a imagem parada, com os controles. */
    const videos = $$("video[data-src]");
    const economia = navigator.connection?.saveData;
    if (parado.matches || economia) {
        videos.forEach((v) => { v.src = v.dataset.src; v.preload = "none"; v.controls = true; });
    } else {
        const olho = new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
            if (!isIntersecting) return v.pause();
            if (!v.src) v.src = v.dataset.src;
            v.play().catch(() => {});
        }), { rootMargin: "120px" });
        videos.forEach((v) => olho.observe(v));
    }

    /* ------------------------------------------------ jogar aqui mesmo -- */
    /* No computador o jogo abre dentro da própria moldura; no celular, na
       página dele, que ocupa a tela inteira. */
    const carregarRabo = (() => {
        let carga = null;
        const script = (src) => new Promise((ok, falha) => {
            const s = document.createElement("script");
            s.src = src; s.onload = ok; s.onerror = () => falha(new Error(src));
            document.head.append(s);
        });
        return () => carga ??= (async () => {
            const css = document.createElement("link");
            css.rel = "stylesheet"; css.href = "css/game.css?v=1";
            document.head.append(css);
            await script("assets/vendor/pixi.min.js?v=8.22.0");
            await script("js/game.js?v=1");
        })().catch((e) => { carga = null; throw e; });
    })();

    let raboAberto = false;
    const abrirRabo = async (botao) => {
        if (raboAberto) return;
        raboAberto = true;
        let audioCtx = null;
        try { // o Safari só libera o som se ele nascer dentro do clique
            const AC = window.AudioContext || window.webkitAudioContext;
            if (AC) { audioCtx = new AC(); audioCtx.resume?.().catch(() => {}); }
        } catch { /* sem som o jogo segue */ }
        const origem = () => {
            const r = botao.getBoundingClientRect();
            return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        };
        const fim = () => {
            raiz.classList.remove("sbg-open");
            raboAberto = false;
            botao.focus({ preventScroll: true });
        };
        botao.setAttribute("aria-busy", "true");
        try {
            await carregarRabo();
            raiz.classList.add("sbg-open");
            await window.ScorpionGame.open({ origin: origem(), getOrigin: origem, lite: parado.matches, audioCtx, onClose: fim });
        } catch {
            fim();
            alert("Não consegui abrir o jogo neste navegador. Tente recarregar a página.");
        } finally {
            botao.removeAttribute("aria-busy");
        }
    };

    const sair = (maquina) => {
        $("iframe", maquina)?.remove();
        if (maquina.nextElementSibling?.matches(".maquina__sai")) maquina.nextElementSibling.remove();
        $$(".cena, .maquina__joga", maquina).forEach((e) => e.removeAttribute("inert"));
        $(".maquina__joga", maquina)?.focus({ preventScroll: true });
    };
    const jogarAqui = (maquina, url, nome) => {
        const pasta = new URL(url, location.href).pathname;
        const quadro = document.createElement("iframe");
        quadro.src = url; quadro.title = nome; quadro.allow = "autoplay; fullscreen";
        // o jogo tem um botão de voltar para o site: aqui dentro ele fecha a moldura
        quadro.addEventListener("load", () => {
            try { if (!quadro.contentWindow.location.pathname.startsWith(pasta)) sair(maquina); else quadro.focus(); } catch { /* outra origem */ }
        });
        const fecha = document.createElement("button");
        fecha.type = "button"; fecha.className = "botao botao--branco maquina__sai"; fecha.textContent = "Parar de jogar";
        fecha.addEventListener("click", () => sair(maquina));
        $$(".cena, .maquina__joga", maquina).forEach((e) => e.setAttribute("inert", ""));
        maquina.append(quadro);
        maquina.after(fecha);
    };
    document.addEventListener("click", (e) => {
        const rabo = e.target.closest("[data-rabo]");
        if (rabo) { e.preventDefault(); return abrirRabo(rabo); }
        const joga = e.target.closest("[data-joga]");
        if (!joga || estreito.matches || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        jogarAqui(joga.closest(".maquina"), joga.getAttribute("href"), joga.dataset.joga);
    });

    /* fliperama da inicial: escolher a ficha troca a cena */
    const fliper = $(".fliperama");
    if (fliper) {
        const maquina = $(".maquina", fliper), joga = $(".maquina__joga", maquina);
        $$(".ficha", fliper).forEach((f) => f.addEventListener("click", () => {
            sair(maquina);
            fliper.dataset.jogo = f.dataset.jogo;
            $$(".ficha", fliper).forEach((o) => o.setAttribute("aria-pressed", String(o === f)));
            $$(".cena", maquina).forEach((c) => { c.hidden = !c.classList.contains(`cena--${f.dataset.jogo}`); });
            joga.href = f.dataset.url;
            joga.textContent = `Jogar ${f.dataset.nome}`;
            if (f.dataset.jogo === "rabo") { joga.dataset.rabo = ""; delete joga.dataset.joga; }
            else { joga.dataset.joga = f.dataset.nome; delete joga.dataset.rabo; }
            f.focus({ preventScroll: true });
        }));
    }
    // links antigos: jogos.html#rabo-de-cubos cai na seção do jogo, que já tem o botão

    /* serviços na inicial: a janela acompanha a linha */
    const janela = $(".janela");
    if (janela) {
        const linhas = $$("[data-janela]");
        const trocar = (l) => {
            linhas.forEach((o) => o.classList.toggle("ativo", o === l));
            $$("img", janela).forEach((i, n) => i.classList.toggle("ativo", n === linhas.indexOf(l)));
        };
        linhas.forEach((l) => ["pointerenter", "focus"].forEach((ev) => l.addEventListener(ev, () => trocar(l))));
    }

    /* cores da marca: clicar copia o código */
    $$("[data-cor]").forEach((b) => b.addEventListener("click", async () => {
        const rotulo = $("span", b), antes = b.dataset.cor;
        try { await navigator.clipboard.writeText(antes); rotulo.textContent = "Copiado"; }
        catch { rotulo.textContent = antes; }
        setTimeout(() => { rotulo.textContent = antes; }, 1400);
    }));

    /* --------------------------------------------- as partes chegando -- */
    if (!parado.matches) {
        const chega = new IntersectionObserver((es) => es.forEach(({ target, isIntersecting }) => {
            if (!isIntersecting) return;
            chega.unobserve(target);
            target.classList.add("chega");
            target.classList.remove("espera");
            target.addEventListener("transitionend", () => target.classList.remove("chega"), { once: true });
        }), { rootMargin: "0px 0px -8% 0px" });
        $$("[data-chega]").forEach((el) => {
            const filhos = el.dataset.chega === "filhos" ? [...el.children] : [el];
            filhos.forEach((f, i) => {
                if (f.getBoundingClientRect().top < innerHeight) return;
                f.style.setProperty("--i", i);
                f.classList.add("espera");
                chega.observe(f);
            });
        });
    }
})();
