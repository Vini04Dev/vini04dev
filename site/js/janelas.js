// As telas dos sites se levantam conforme entram pela parte de baixo
const telas = [...document.querySelectorAll('.janelas picture')];
function levantar() {
    for (const tela of telas) {
        const r = tela.parentElement.getBoundingClientRect();
        if (r.top > innerHeight * 1.2 || r.bottom < 0) continue;
        const k = Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight * .62)));
        tela.style.setProperty('--v', (1 - (1 - k) ** 2).toFixed(4));
    }
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    addEventListener('scroll', levantar, { passive: true });
    addEventListener('resize', levantar);
    levantar();
}
