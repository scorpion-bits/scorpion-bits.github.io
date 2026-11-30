/* ScorpionBits — home.

   Quatro coisas, cada uma no seu bloco:
   1. entradas: as peças de cada seção sobem em sequência ao aparecer;
   2. mascote animado: o vídeo substitui o poster quando dá;
   3. jogo escondido: o escorpião (e a peça do Rabo de Cubos) abrem o jogo;
   4. game feel: o cubo que o visitante controla, com os ajustes ao lado. */
(() => {
    "use strict";

    const raiz = document.documentElement;
    const nivelLeve = () => Number(raiz.dataset.leve || 0);
    const calmo = matchMedia("(prefers-reduced-motion: reduce)");

    /* ------------------------------------------------------ 1. entradas -- */
    /* As peças só ficam invisíveis depois desta linha confirmar que o
       observador existe; sem JS ou sem IntersectionObserver, tudo aparece
       parado, no lugar. */
    if ("IntersectionObserver" in window) {
        const grupos = [
            [".wall-head", ".game"],
            [".feel-copy", ".feel-panel"],
            [".ensino > *"],
            [".curso-ementa .giant", ".bar", ".curso-cover", ".curso-card"],
            [".servicos > *"],
            [".equipe .h2", ".member"],
            [".contato-body > *"],
            [".footer > *"],
        ];

        const pecas = [];
        grupos.forEach((seletores) => {
            let i = 0;
            seletores.forEach((sel) =>
                document.querySelectorAll(sel).forEach((el) => {
                    el.classList.add("rise");
                    el.style.setProperty("--i", String(Math.min(i++, 8)));
                    pecas.push(el);
                })
            );
        });

        const io = new IntersectionObserver(
            (entradas) => {
                entradas.forEach((e) => {
                    if (!e.isIntersecting) return;
                    e.target.classList.add("is-in");
                    io.unobserve(e.target);
                });
            },
            { rootMargin: "0px 0px 30% 0px" }
        );

        raiz.classList.add("reveal-ready");
        pecas.forEach((el) => io.observe(el));

        // quem pula direto para uma âncora não pode cair em peça vazia
        addEventListener("hashchange", () => pecas.forEach((el) => el.classList.add("is-in")));
    }

    /* ------------------------------------------------ 2. mascote animado -- */
    /* O poster (quadro 0 da animação) entra no primeiro paint; o vídeo só
       começa a baixar depois do load. Ficam de fora, e por quê:
       - quem não toca VP9 em WebM (WebKit do iOS);
       - Safari, que decodifica VP9 mas ignora o alpha e mostraria um
         retângulo preto;
       - economia de dados, 2g e modo leve nível 2.
       `prefers-reduced-motion` não é consultado aqui, por decisão do Milan:
       a animação é a peça central da marca. */
    {
        const video = document.querySelector("video[data-anim]");
        const poster = document.querySelector("img.mascot");
        const rede = navigator.connection || {};
        const lenta = /2g/.test(rede.effectiveType || "");
        const tocaWebm = video && video.canPlayType('video/webm; codecs="vp9"') !== "";
        const daApple = /Apple/.test(navigator.vendor || "");
        const marcar = (estado) => video && (video.dataset.estado = estado);

        const mostrar = () => {
            marcar("tocando");
            video.classList.add("is-on");
            poster.classList.add("is-off");
        };

        if (video && poster && tocaWebm && !daApple && !rede.saveData && !lenta && nivelLeve() < 2) {
            const iniciar = () => {
                marcar("baixando");
                video.src = video.dataset.anim;
                video.preload = "auto";
                video.load();
                video.addEventListener(
                    "loadeddata",
                    () => {
                        video.play().then(mostrar, () => {
                            // autoplay recusado: tenta de novo no primeiro gesto
                            marcar("aguardando-gesto");
                            const retentar = () => video.play().then(mostrar, () => {});
                            addEventListener("pointerdown", retentar, { once: true });
                            addEventListener("scroll", retentar, { once: true, passive: true });
                            addEventListener("keydown", retentar, { once: true });
                        });
                    },
                    { once: true }
                );
                video.addEventListener("error", () => {
                    marcar("erro-de-rede");
                    video.removeAttribute("src");
                    video.load();
                }, { once: true });
            };

            if (document.readyState === "complete") iniciar();
            else addEventListener("load", iniciar, { once: true });

            // fora da tela, não decodifica
            new IntersectionObserver(([e]) => {
                if (!video.src) return;
                if (e.isIntersecting) video.play().catch(() => {});
                else video.pause();
            }).observe(video);
        } else if (video) {
            marcar(!tocaWebm ? "sem-suporte-a-webm"
                : daApple ? "safari-sem-alpha-em-webm"
                    : nivelLeve() >= 2 ? "modo-leve"
                        : rede.saveData ? "economia-de-dados" : "conexao-lenta");
        }
    }

    /* -------------------------------------------------- 3. jogo escondido -- */
    /* O jogo (Pixi 840 KB, game.js, game.css) fica FORA da página: só
       começa a baixar quando o ponteiro chega perto de um gatilho e, no pior
       caso, durante a animação do clique. O AudioContext nasce dentro do
       gesto do clique, que é o que o Safari exige para tocar som. */
    {
        const gatilhos = [...document.querySelectorAll("[data-game-open]")];
        let carga = null;
        let aberto = false;

        const script = (src) => new Promise((ok, falha) => {
            const s = document.createElement("script");
            s.src = src;
            s.onload = ok;
            s.onerror = () => falha(new Error(src));
            document.head.appendChild(s);
        });

        const carregar = () => {
            if (window.ScorpionGame) return Promise.resolve();
            if (carga) return carga;
            const css = document.createElement("link");
            css.rel = "stylesheet";
            css.href = "css/game.css?v=1";
            document.head.appendChild(css);
            const estilo = new Promise((ok) => {
                css.onload = ok;
                css.onerror = ok;
            });
            carga = Promise.all([
                estilo,
                script("assets/vendor/pixi.min.js?v=8.22.0").then(() => script("js/game.js?v=1")),
            ]).then(() => {}, (e) => {
                carga = null; // deixa tentar de novo no próximo clique
                throw e;
            });
            return carga;
        };

        const rede = navigator.connection || {};
        const podeAquecer = !rede.saveData && !/2g/.test(rede.effectiveType || "");

        gatilhos.forEach((botao) => {
            const palco = botao.closest(".hero-stage") || botao;
            const origem = () => {
                const r = palco.getBoundingClientRect();
                return { x: r.left + r.width / 2, y: r.top + r.height * 0.52 };
            };

            if (podeAquecer) {
                ["pointerenter", "focus", "touchstart"].forEach((ev) =>
                    botao.addEventListener(ev, () => carregar().catch(() => {}), { once: true, passive: true })
                );
            }

            botao.addEventListener("click", async (ev) => {
                // é um link para jogos.html: com JS, o jogo abre aqui mesmo
                ev.preventDefault();
                if (aberto) return;
                aberto = true;

                let audio = null;
                try {
                    const AC = window.AudioContext || window.webkitAudioContext;
                    if (AC) {
                        audio = new AC();
                        if (audio.resume) audio.resume().catch(() => {});
                    }
                } catch (e) { /* sem som, o jogo segue */ }

                palco.classList.add("is-launching");
                const agachar = new Promise((ok) => setTimeout(ok, 380));
                try {
                    await Promise.all([carregar(), agachar]);
                } catch (e) {
                    palco.classList.remove("is-launching");
                    aberto = false;
                    return;
                }

                const video = document.querySelector("video[data-anim]");
                const tocava = !!video && !video.paused;
                if (tocava) video.pause(); // não decodifica por trás da tela cheia
                raiz.classList.add("sbg-open");

                window.ScorpionGame.open({
                    origin: origem(),
                    getOrigin: origem,
                    lite: nivelLeve() > 0,
                    audioCtx: audio,
                    onClose: () => {
                        raiz.classList.remove("sbg-open");
                        palco.classList.remove("is-launching");
                        aberto = false;
                        if (tocava) video.play().catch(() => {});
                        botao.focus({ preventScroll: true });
                    },
                }).catch(() => {
                    // WebGL indisponível: o jogo já se desmontou e chamou o onClose
                });
            });
        });
    }

    /* ------------------------------------------------------ 4. game feel -- */
    /* Um cubo da marca num chão de peças. Os ajustes mudam a física na hora.
       Tudo em unidades virtuais (altura fixa de 430), escaladas para o canvas,
       para o pulo ter o mesmo tamanho no celular e no computador.

       Sem ninguém mexendo, o cubo anda e pula sozinho, para a demonstração
       nunca estar parada. Basta uma tecla ou um toque para assumir. */
    {
        const painel = document.querySelector("[data-feel]");
        const canvas = painel && painel.querySelector(".feel-canvas");
        const ctx = canvas && canvas.getContext && canvas.getContext("2d");
        if (!painel || !ctx) return;

        const form = painel.querySelector(".feel-controls");

        // "Mais ajustes" só fica fechado no celular
        const mais = painel.querySelector("[data-feel-more]");
        const largo = matchMedia("(min-width: 760px)");
        const abrirMais = () => mais && largo.matches && (mais.open = true);
        abrirMais();
        largo.addEventListener("change", abrirMais);
        const VH = 430; // altura virtual do mundo

        const PRESETS = {
            cru: { velocidade: 330, aceleracao: 4000, atrito: 4000, gravidade: 1500, pulo: 690, pausa: 0, tremor: false, esticar: false, poeira: false },
            bom: { velocidade: 330, aceleracao: 2600, atrito: 2400, gravidade: 2600, pulo: 860, pausa: 60, tremor: true, esticar: true, poeira: true },
        };

        const ajuste = {};
        const lerAjustes = () => {
            [...form.elements].forEach((el) => {
                if (!el.name) return;
                ajuste[el.name] = el.type === "checkbox" ? el.checked : Number(el.value);
            });
        };
        lerAjustes();

        const botoesPreset = [...form.querySelectorAll("[data-preset]")];
        const marcarPreset = (nome) =>
            botoesPreset.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.preset === nome)));

        form.addEventListener("input", () => {
            lerAjustes();
            marcarPreset(null);
        });
        form.addEventListener("submit", (e) => e.preventDefault());

        botoesPreset.forEach((b) =>
            b.addEventListener("click", () => {
                const p = PRESETS[b.dataset.preset];
                Object.entries(p).forEach(([k, v]) => {
                    const el = form.elements[k];
                    if (!el) return;
                    if (el.type === "checkbox") el.checked = v;
                    else el.value = String(v);
                });
                lerAjustes();
                marcarPreset(b.dataset.preset);
                canvas.focus({ preventScroll: true });
            })
        );

        /* ------------------------------------------------- mundo -- */
        let W = 600; // largura virtual, depende da proporção do palco
        let escala = 1;
        const S = 64; // lado do cubo
        const CHAO = VH - 78; // topo do chão
        let plataformas = [];

        const montarMundo = () => {
            plataformas = [
                { x: W * 0.14, y: CHAO - 118, w: W * 0.22 },
                { x: W * 0.6, y: CHAO - 196, w: W * 0.24 },
            ];
        };

        const cubo = {
            x: 0, y: CHAO, vx: 0, vy: 0,
            noChao: true, coiote: 0, buffer: 0,
            sx: 1, sy: 1, olhar: 1, piscar: 0,
        };

        let tremor = 0;
        let pausa = 0;
        const poeira = [];

        const tamanho = () => {
            const r = canvas.getBoundingClientRect();
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.max(1, Math.round(r.width * dpr));
            canvas.height = Math.max(1, Math.round(r.height * dpr));
            escala = canvas.height / VH;
            W = canvas.width / escala;
            montarMundo();
            if (!cubo.x) cubo.x = W * 0.3;
            cubo.x = Math.min(Math.max(cubo.x, S / 2), W - S / 2);
            if (typeof desenhar === "function") desenhar();
        };

        /* ------------------------------------------------ entrada -- */
        const tecla = { left: false, right: false, jump: false };
        let ultimoToque = -1e9;
        const agora = () => performance.now();

        const pular = () => {
            cubo.buffer = 0.12; // aceita o pulo um pouquinho antes de pousar
        };

        const mapa = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", Space: "jump", ArrowUp: "jump", KeyW: "jump" };

        canvas.addEventListener("keydown", (e) => {
            const k = mapa[e.code];
            if (!k) return;
            e.preventDefault();
            ultimoToque = agora();
            if (k === "jump") {
                if (!tecla.jump) pular();
                tecla.jump = true;
            } else tecla[k] = true;
        });
        canvas.addEventListener("keyup", (e) => {
            const k = mapa[e.code];
            if (!k) return;
            tecla[k] = false;
        });
        canvas.addEventListener("blur", () => {
            tecla.left = tecla.right = tecla.jump = false;
        });
        // tocar no palco também pula; segurar o toque pula mais alto
        canvas.addEventListener("pointerdown", () => {
            ultimoToque = agora();
            pular();
            tecla.jump = true;
        });
        ["pointerup", "pointercancel", "pointerleave"].forEach((ev) =>
            canvas.addEventListener(ev, () => (tecla.jump = false))
        );

        painel.querySelectorAll("[data-hold]").forEach((b) => {
            const k = b.dataset.hold;
            const solta = () => {
                tecla[k] = false;
                b.classList.remove("is-down");
            };
            b.addEventListener("pointerdown", (e) => {
                e.preventDefault();
                ultimoToque = agora();
                if (k === "jump") pular();
                tecla[k] = true;
                b.classList.add("is-down");
                b.setPointerCapture && b.setPointerCapture(e.pointerId);
            });
            ["pointerup", "pointercancel", "lostpointercapture"].forEach((ev) => b.addEventListener(ev, solta));
            // teclado nos botões: Enter ou espaço dão um passo / um pulo
            b.addEventListener("click", (e) => {
                if (e.detail !== 0) return; // clique de mouse já foi tratado
                ultimoToque = agora();
                if (k === "jump") pular();
                else {
                    tecla[k] = true;
                    setTimeout(() => (tecla[k] = false), 220);
                }
            });
        });

        /* ------------------------------ piloto automático (vitrine) -- */
        let alvo = 0.75;
        let proximoPulo = 0.8;
        const piloto = (dt) => {
            if (calmo.matches) return { dir: 0, segura: false };
            const x = cubo.x / W;
            if (Math.abs(x - alvo) < 0.04) alvo = x < 0.5 ? 0.6 + Math.random() * 0.3 : 0.1 + Math.random() * 0.3;
            proximoPulo -= dt;
            let segura = false;
            if (proximoPulo <= 0 && cubo.noChao) {
                pular();
                segura = Math.random() < 0.7;
                proximoPulo = 0.9 + Math.random() * 1.2;
            }
            return { dir: Math.sign(alvo - x), segura };
        };
        let seguraAuto = false;

        /* ------------------------------------------------- física -- */
        const aproxima = (v, alvoV, passo) =>
            v < alvoV ? Math.min(v + passo, alvoV) : Math.max(v - passo, alvoV);

        const soltarPoeira = (x, y, forca) => {
            if (!ajuste.poeira) return;
            const n = Math.round(6 + forca * 10);
            for (let i = 0; i < n; i++) {
                const lado = i % 2 ? 1 : -1;
                poeira.push({
                    x, y,
                    vx: lado * (60 + Math.random() * 220) * (0.5 + forca),
                    vy: -(40 + Math.random() * 160) * (0.5 + forca),
                    vida: 0.35 + Math.random() * 0.35,
                    t: 0,
                    s: 5 + Math.random() * 6,
                });
            }
        };

        const passo = (dt) => {
            const manual = agora() - ultimoToque < 4000;
            let dir;
            let segurando;
            if (manual) {
                dir = (tecla.right ? 1 : 0) - (tecla.left ? 1 : 0);
                segurando = tecla.jump;
            } else {
                const p = piloto(dt);
                dir = p.dir;
                if (cubo.noChao) seguraAuto = p.segura;
                segurando = seguraAuto;
            }

            // andar: acelera até a velocidade, freia pelo atrito
            if (dir) {
                cubo.vx = aproxima(cubo.vx, dir * ajuste.velocidade, ajuste.aceleracao * dt);
                cubo.olhar = dir;
            } else {
                cubo.vx = aproxima(cubo.vx, 0, ajuste.atrito * dt);
            }

            // pulo, com tolerância de borda (coiote) e de antecipação (buffer)
            cubo.coiote = cubo.noChao ? 0.09 : cubo.coiote - dt;
            cubo.buffer -= dt;
            if (cubo.buffer > 0 && cubo.coiote > 0) {
                cubo.vy = -ajuste.pulo;
                cubo.noChao = false;
                cubo.coiote = 0;
                cubo.buffer = 0;
                if (ajuste.esticar) {
                    cubo.sx = 0.72;
                    cubo.sy = 1.32;
                }
            }
            // soltar o botão no meio da subida corta o pulo (pulo variável)
            if (!segurando && cubo.vy < 0) cubo.vy *= Math.pow(0.86, dt * 60);

            const antes = cubo.vy;
            cubo.vy += ajuste.gravidade * dt;
            cubo.x += cubo.vx * dt;
            const yAntes = cubo.y;
            cubo.y += cubo.vy * dt;

            if (cubo.x < S / 2) { cubo.x = S / 2; cubo.vx = 0; }
            if (cubo.x > W - S / 2) { cubo.x = W - S / 2; cubo.vx = 0; }

            // pouso: no chão ou no topo de uma plataforma, só vindo de cima
            let pouso = null;
            if (cubo.y >= CHAO) pouso = CHAO;
            plataformas.forEach((p) => {
                if (cubo.vy >= 0 && yAntes <= p.y && cubo.y >= p.y &&
                    cubo.x > p.x - S * 0.3 && cubo.x < p.x + p.w + S * 0.3) pouso = p.y;
            });

            const estava = cubo.noChao;
            if (pouso !== null && cubo.vy >= 0) {
                cubo.y = pouso;
                if (!estava) {
                    const forca = Math.min(1, Math.max(0, antes) / 1300);
                    if (forca > 0.25) {
                        pausa = ajuste.pausa / 1000 * forca * 1.4;
                        if (ajuste.tremor) tremor = 14 * forca;
                        if (ajuste.esticar) {
                            cubo.sx = 1 + 0.42 * forca;
                            cubo.sy = 1 - 0.36 * forca;
                        }
                        soltarPoeira(cubo.x, pouso, forca);
                    }
                }
                cubo.vy = 0;
                cubo.noChao = true;
            } else if (estava && !(cubo.y >= CHAO)) {
                // saiu da borda de uma plataforma
                const apoio = plataformas.some((p) => Math.abs(cubo.y - p.y) < 1 && cubo.x > p.x - S * 0.3 && cubo.x < p.x + p.w + S * 0.3);
                if (!apoio) cubo.noChao = false;
            }

            // a forma volta ao normal como uma mola
            const volta = 1 - Math.exp(-dt * 14);
            cubo.sx += (1 - cubo.sx) * volta;
            cubo.sy += (1 - cubo.sy) * volta;
            if (!ajuste.esticar) cubo.sx = cubo.sy = 1;

            tremor *= Math.exp(-dt * 12);
            cubo.piscar -= dt;
            if (cubo.piscar < -3 - Math.random() * 3) cubo.piscar = 0.12;

            for (let i = poeira.length - 1; i >= 0; i--) {
                const p = poeira[i];
                p.t += dt;
                p.vy += 900 * dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (p.y > CHAO) { p.y = CHAO; p.vy *= -0.3; p.vx *= 0.6; }
                if (p.t > p.vida) poeira.splice(i, 1);
            }
        };

        /* ------------------------------------------------- desenho -- */
        const COR = {
            fundo: "#0a1a3c",
            peca: "#10244d",
            pecaTopo: "#1747a6",
            topo: "#6fd2ff",
            esq: "#2b97f0",
            dir: "#13306f",
            linha: "#0b1f60",
            olho: "#ffffff",
            poeira: "#8fd8ff",
        };

        const blocos = (x, y, w, h) => {
            const n = Math.max(1, Math.round(w / 64));
            const bw = (w - (n - 1) * 6) / n;
            for (let i = 0; i < n; i++) {
                const bx = x + i * (bw + 6);
                ctx.fillStyle = COR.peca;
                ctx.fillRect(bx, y, bw, h);
                ctx.fillStyle = COR.pecaTopo;
                ctx.fillRect(bx, y, bw, 6);
            }
        };

        const desenharCubo = () => {
            const w = S * cubo.sx;
            const hTotal = S * 1.08 * cubo.sy;
            const cx = cubo.x;
            const base = cubo.y;
            const topo = base - hTotal;
            const q = w / 4; // inclinação do losango

            ctx.lineJoin = "round";
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = COR.linha;

            // face de cima
            ctx.beginPath();
            ctx.moveTo(cx, topo);
            ctx.lineTo(cx + w / 2, topo + q);
            ctx.lineTo(cx, topo + 2 * q);
            ctx.lineTo(cx - w / 2, topo + q);
            ctx.closePath();
            ctx.fillStyle = COR.topo;
            ctx.fill();
            ctx.stroke();

            // face da esquerda
            ctx.beginPath();
            ctx.moveTo(cx - w / 2, topo + q);
            ctx.lineTo(cx, topo + 2 * q);
            ctx.lineTo(cx, base);
            ctx.lineTo(cx - w / 2, base - q);
            ctx.closePath();
            ctx.fillStyle = COR.esq;
            ctx.fill();
            ctx.stroke();

            // face da direita, com o rosto
            ctx.beginPath();
            ctx.moveTo(cx, topo + 2 * q);
            ctx.lineTo(cx + w / 2, topo + q);
            ctx.lineTo(cx + w / 2, base - q);
            ctx.lineTo(cx, base);
            ctx.closePath();
            ctx.fillStyle = COR.dir;
            ctx.fill();
            ctx.stroke();

            // olhos: dois traços que seguem a inclinação da face e o lado do olhar
            const fx = cx + w * 0.25 + cubo.olhar * w * 0.03;
            const fy = topo + 2 * q + (base - topo - 2 * q) * 0.45 - q * 0.5;
            const aberto = cubo.piscar > 0 ? 0.15 : 1;
            ctx.strokeStyle = COR.olho;
            ctx.lineWidth = 3.5;
            ctx.lineCap = "round";
            [-1, 1].forEach((lado) => {
                const ex = fx + lado * w * 0.1;
                const ey = fy - lado * w * 0.05;
                ctx.beginPath();
                ctx.moveTo(ex, ey - 5 * aberto);
                ctx.lineTo(ex, ey + 5 * aberto);
                ctx.stroke();
            });
            ctx.lineCap = "butt";
        };

        const desenhar = () => {
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.fillStyle = COR.fundo;
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            const tx = tremor ? (Math.random() * 2 - 1) * tremor : 0;
            const ty = tremor ? (Math.random() * 2 - 1) * tremor : 0;
            ctx.setTransform(escala, 0, 0, escala, tx * escala, ty * escala);

            plataformas.forEach((p) => blocos(p.x, p.y, p.w, 26));
            blocos(-6, CHAO, W + 12, VH - CHAO + 10);

            // sombra do cubo no chão, menor quanto mais alto
            const altura = Math.max(0, CHAO - cubo.y);
            const k = Math.max(0.25, 1 - altura / 300);
            ctx.fillStyle = "rgba(5, 9, 15, 0.45)";
            ctx.fillRect(cubo.x - (S * 0.45) * k, CHAO + 2, S * 0.9 * k, 5);

            ctx.fillStyle = COR.poeira;
            poeira.forEach((p) => {
                const a = 1 - p.t / p.vida;
                ctx.globalAlpha = Math.max(0, a);
                ctx.fillRect(p.x - p.s / 2, p.y - p.s, p.s * a + 1, p.s * a + 1);
            });
            ctx.globalAlpha = 1;

            desenharCubo();
        };

        /* ---------------------------------------------------- laço -- */
        let visivel = false;
        let rodando = false;
        let antes = 0;

        const quadro = (t) => {
            if (!visivel || document.hidden) {
                rodando = false;
                return;
            }
            const dt = Math.min(0.033, (t - antes) / 1000 || 0);
            antes = t;
            if (pausa > 0) pausa -= dt; // pausa de impacto: o mundo congela
            else passo(dt);
            desenhar();
            requestAnimationFrame(quadro);
        };

        const ligar = () => {
            if (rodando || !visivel || document.hidden) return;
            rodando = true;
            antes = performance.now();
            requestAnimationFrame(quadro);
        };

        new IntersectionObserver(([e]) => {
            visivel = e.isIntersecting;
            ligar();
        }).observe(canvas);
        document.addEventListener("visibilitychange", ligar);

        // medir só depois de `desenhar` existir: o primeiro quadro sai já
        // no tamanho certo, mesmo antes de o palco entrar na tela
        tamanho();
        new ResizeObserver(tamanho).observe(canvas);
    }
})();
