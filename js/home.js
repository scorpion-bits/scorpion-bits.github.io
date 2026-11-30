/* ScorpionBits — o que só a home tem: o menu de jogos.

   A lista à esquerda escolhe o jogo em destaque, como a tela de seleção de
   um jogo. Sem JS, ou no celular, os cinco aparecem um embaixo do outro
   (o CSS só esconde os outros quando a classe .is-menu está ligada). */
(() => {
    "use strict";

    const menu = document.querySelector("[data-select]");
    if (!menu) return;

    const botoes = [...menu.querySelectorAll("[data-pick]")];
    const jogos = [...menu.querySelectorAll("[data-game]")];
    if (!botoes.length || !jogos.length) return;

    const escolher = (id, foco) => {
        botoes.forEach((b) => {
            const sim = b.dataset.pick === id;
            b.setAttribute("aria-pressed", String(sim));
            if (sim && foco) b.focus();
        });
        jogos.forEach((j) => j.classList.toggle("is-on", j.dataset.game === id));
    };

    botoes.forEach((b, i) => {
        b.addEventListener("click", () => escolher(b.dataset.pick));
        // setas para cima e para baixo andam pela lista, como num menu
        b.addEventListener("keydown", (e) => {
            const passo = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
            if (!passo) return;
            e.preventDefault();
            const prox = botoes[(i + passo + botoes.length) % botoes.length];
            escolher(prox.dataset.pick, true);
        });
    });

    menu.classList.add("is-menu");
})();
