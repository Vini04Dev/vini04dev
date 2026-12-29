// Marca na barra a seção que está no meio da tela e leva de uma a outra
import { espiar } from './abertura.js';
import { calmo } from './calmo.js';
import { mandarAoTopo } from './companheiro.js';
import { ir } from './salto.js';

const raiz = document.documentElement, nav = document.querySelector('.barra'), marcador = nav.querySelector('.marcador');
const links = new Map([...nav.querySelectorAll('a:not(.inicio)')].map(a => [document.querySelector(a.hash), a]));
let atual = null, subindo = false;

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
const recuo = secao => parseFloat(getComputedStyle(secao).scrollMarginTop);
function procurar() {
    const meio = innerHeight * .45;
    let link = null;
    for (const [secao, a] of links) {
        const r = secao.getBoundingClientRect();
        if (r.top - recuo(secao) <= meio && r.bottom > meio) link = a;
    }
    if (link !== atual) marcar(link);
}
// Volta ao começo, e o mascote sai de novo do cantinho
async function subir() {
    if (subindo) return;
    subindo = true;
    const longe = scrollY > innerHeight * .5;
    const pronto = longe && !calmo ? mandarAoTopo() : null;
    await ir(0, longe);
    if (pronto) {
        await espiar();
        pronto();
    }
    subindo = false;
}
document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"], .subir');
    if (!link || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const alvo = document.querySelector(link.hash || '#conteudo');
    if (alvo.id === 'conteudo') subir();
    else ir(scrollY + alvo.getBoundingClientRect().top - recuo(alvo) - parseFloat(getComputedStyle(raiz).scrollPaddingTop));
    // Com o teclado, a leitura continua de onde o link levou
    alvo.tabIndex = -1;
    alvo.focus({ preventScroll: true });
});
addEventListener('scroll', procurar, { passive: true });
addEventListener('salto', procurar);
procurar();
document.fonts.ready.then(() => marcar(atual));
addEventListener('resize', () => marcar(atual));
