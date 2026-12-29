// Passagens entre seções, ligadas à rolagem: o topo recua sob os projetos e os artigos se abrem como uma folha dobrada
const topo = document.querySelector('.topo'), artigos = [...document.querySelectorAll('.artigo')];
function andar() {
    if (scrollY < innerHeight * 1.4) topo.style.setProperty('--s', Math.min(1, scrollY / innerHeight).toFixed(4));
    for (const artigo of artigos) {
        const r = artigo.parentElement.getBoundingClientRect(), y = r.top + artigo.offsetTop - artigo.parentElement.offsetTop;
        if (y > innerHeight * 1.2 || r.bottom < 0) continue;
        const k = Math.max(0, Math.min(1, (innerHeight * .98 - y) / (innerHeight * .55)));
        artigo.style.setProperty('--v', (1 - (1 - k) ** 2).toFixed(4));
    }
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    addEventListener('scroll', andar, { passive: true });
    addEventListener('resize', andar);
    andar();
    // O calendário do GitHub acende em onda na primeira vez que aparece
    const calendario = document.querySelector('.calendario');
    calendario.classList.add('apagado');
    const olho = new IntersectionObserver(avisos => {
        if (!avisos.at(-1).isIntersecting) return;
        calendario.classList.replace('apagado', 'aceso');
        olho.disconnect();
    }, { threshold: .4 });
    olho.observe(calendario);
}
