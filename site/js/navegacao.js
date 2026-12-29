// Marca na barra a seção que está no meio da tela
const nav = document.querySelector('.barra'), marcador = nav.querySelector('.marcador');
const links = new Map([...nav.querySelectorAll('a:not(.inicio)')].map(a => [document.querySelector(a.hash), a]));
let atual = null;

function marcar(link) {
    atual?.removeAttribute('aria-current');
    atual = link;
    link?.setAttribute('aria-current', 'true');
    marcador.style.opacity = link ? 1 : 0;
    if (link) {
        marcador.style.width = link.offsetWidth + 'px';
        marcador.style.translate = link.offsetLeft + 'px 0';
    }
}
const olho = new IntersectionObserver(entradas => {
    for (const e of entradas) {
        const link = links.get(e.target) ?? null;
        if (e.isIntersecting) marcar(link);
        else if (link && link === atual) marcar(null);
    }
}, { rootMargin: '-45% 0px -54% 0px' });
for (const secao of links.keys()) olho.observe(secao);
document.fonts.ready.then(() => marcar(atual));
addEventListener('resize', () => marcar(atual));

// Trocar de idioma mantém a pessoa na mesma seção
document.querySelector('.idioma').addEventListener('click', e => {
    if (atual) e.currentTarget.hash = atual.hash;
    try { sessionStorage.semAbertura = 1; } catch {}
});
