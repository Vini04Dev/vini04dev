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
// A seção pode começar atrás do topo; o começo que vale é aquele para onde o link leva
function procurar() {
    const meio = innerHeight * .45;
    let link = null;
    for (const [secao, a] of links) {
        const r = secao.getBoundingClientRect();
        if (r.top - parseFloat(getComputedStyle(secao).scrollMarginTop) <= meio && r.bottom > meio) link = a;
    }
    if (link !== atual) marcar(link);
}
addEventListener('scroll', procurar, { passive: true });
procurar();
document.fonts.ready.then(() => marcar(atual));
addEventListener('resize', () => marcar(atual));
