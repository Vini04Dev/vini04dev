// Os fios da trajetória se estendem quando aparecem na tela
const lista = document.querySelector('.trajetoria');
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    lista.classList.add('espera');
    const olho = new IntersectionObserver(entradas => {
        for (const e of entradas) if (e.isIntersecting) { e.target.classList.add('visto'); olho.unobserve(e.target); }
    }, { rootMargin: '0px 0px -12% 0px' });
    for (const item of lista.children) olho.observe(item);
}
