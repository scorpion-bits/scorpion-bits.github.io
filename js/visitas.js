/* ScorpionBits: conta as visitas do site. Os números aparecem no hub do estúdio.

   Sem cookie e sem guardar quem é a pessoa: o banco faz um código que muda todo
   dia e esquece o de ontem (a conta é a função `site_hit`, no repositório do
   hub; em palavras, em privacidade.html). Nada aqui segura a página: roda
   depois que ela carregou e, se falhar, ninguém percebe. */
(() => {
    "use strict";
    const BANCO = "https://kjikoiatlhcoyajjpjne.supabase.co/rest/v1/rpc/site_hit";
    const CHAVE = "sb_publishable_xmyLca4JitdP3MzfPCHGqw_bMN5Q5qP"; // pública por natureza: sem login, só alcança a conta de visitas
    const CIDADE = "https://hub.scorpionbits.com/api/site/place";
    const NOSSOS = /(^|\.)scorpionbits\.com$/;

    // Quem é do estúdio abre /?equipe=1 uma vez e este aparelho deixa de contar (?equipe=0 volta).
    const busca = new URLSearchParams(location.search), equipe = busca.get("equipe");
    let nosso = false;
    try {
        if (equipe !== null) equipe === "0" ? localStorage.removeItem("equipe") : localStorage.setItem("equipe", "1");
        nosso = localStorage.getItem("equipe") === "1";
    } catch { /* navegador sem armazenamento: conta normal */ }
    if (equipe !== null) {
        const aviso = document.createElement("p");
        aviso.setAttribute("role", "status");
        aviso.textContent = nosso ? "Pronto: este aparelho não conta mais nas visitas." : "Este aparelho voltou a contar nas visitas.";
        aviso.style.cssText = "position:fixed;z-index:200;left:50%;bottom:24px;translate:-50% 0;margin:0;padding:14px 20px;border-radius:12px;background:#0b121b;color:#f0f4f7;font:600 1rem/1.4 Onest,system-ui,sans-serif;box-shadow:0 0 0 1px rgb(76 192 255 / .5),0 20px 50px #000;width:max-content;max-width:calc(100vw - 32px)";
        document.body.append(aviso);
        setTimeout(() => aviso.remove(), 6000);
    }
    if (nosso || navigator.webdriver || !/^(www\.)?scorpionbits\.com$/.test(location.hostname)) return;

    const pagina = document.body.dataset.pagina === "404" ? "/404" : location.pathname.replace(/(index)?\.html$/, "").replace(/(.)\/$/, "$1");
    const curto = Math.min(screen.width, screen.height), dedo = matchMedia("(pointer: coarse)").matches;
    const aparelho = !dedo ? "desktop" : curto < 600 ? "phone" : "tablet";
    /* de onde veio: o que o link diz, o site anterior ou o app que abriu a página por dentro dele */
    const origem = () => {
        const marcada = busca.get("utm_source"); if (marcada) return marcada;
        try { const site = new URL(document.referrer).hostname; if (site && !(NOSSOS.test(site) && !/^learn\./.test(site))) return site; } catch { /* chegou direto */ }
        const app = [[/Instagram/, "instagram"], [/FBAN|FBAV/, "facebook"], [/LinkedInApp/, "linkedin"], [/musical_ly|BytedanceWebview/, "tiktok"]].find(([a]) => a.test(navigator.userAgent));
        return app ? app[1] : null;
    };
    const conta = async (tipo, nome) => {
        try {
            const r = await fetch(BANCO, {
                method: "POST", keepalive: true, headers: { apikey: CHAVE, "Content-Type": "application/json" },
                body: JSON.stringify({ p_kind: tipo, p_name: nome, p_device: aparelho, p_source: origem(), p_campaign: busca.get("utm_campaign") }),
            });
            // o bilhete vem uma vez por dia: com ele a cidade (aproximada) entra na conta
            const bilhete = r.ok ? await r.json() : null;
            if (bilhete) navigator.sendBeacon(CIDADE, bilhete);
        } catch { /* sem internet ou bloqueado: não conta */ }
    };
    const feitos = new Set();
    const fez = (o) => { if (!feitos.has(o)) { feitos.add(o); conta("goal", o); } };

    document.addEventListener("click", (e) => {
        const a = e.target.closest?.("a[href]"); if (!a) return;
        if (a.protocol === "mailto:") return fez("email");
        if (/(^|\.)itch\.io$/.test(a.hostname) || (NOSSOS.test(a.hostname) && /^\/(loja|jogo)\//.test(a.pathname))) return fez("jogar");
        if (a.hostname === "learn.scorpionbits.com") fez("curso");
    }, { capture: true });
    // o formulário e o Rabo de Cubos avisam quando acontece de verdade
    addEventListener("visita", (e) => fez(e.detail));

    const comeca = () => {
        if (document.visibilityState !== "visible") return document.addEventListener("visibilitychange", comeca, { once: true });
        // Quem cai direto na página de um jogo já está jogando.
        conta("page", pagina).then(() => { if (/^\/(loja|jogo)$/.test(pagina)) fez("jogar"); });
    };
    const espera = () => ("requestIdleCallback" in window ? requestIdleCallback(comeca, { timeout: 2500 }) : setTimeout(comeca, 400));
    if (document.readyState === "complete") espera(); else addEventListener("load", espera, { once: true });
})();
