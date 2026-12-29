// A rolagem passa as placas dos sistemas, uma de cada vez
const cena = document.querySelector('.cena'), palco = cena.querySelector('.palco'), itens = [...palco.querySelectorAll('article')];
const cabe = matchMedia('(min-width: 861px) and (min-height: 34rem) and (prefers-reduced-motion: no-preference), (min-height: 43rem) and (prefers-reduced-motion: no-preference)');
const n = itens.length, passos = document.createElement('div');
let frente = 0;

function andar() {
    if (!cabe.matches) return;
    const r = cena.getBoundingClientRect(), curso = r.height - innerHeight;
    if (r.top > innerHeight || r.bottom < 0) return;
    // Cada placa fica parada um tempo antes de cair, para dar tempo de ler
    const p = Math.max(0, Math.min(n - .001, -r.top / curso * n)), i = Math.floor(p);
    const k = i === n - 1 ? 0 : Math.max(0, (p - i - .55) / .45), posicao = i + k * k * (3 - 2 * k);
    itens.forEach((item, j) => {
        item.style.setProperty('--d', (j - posicao).toFixed(4));
        item.children[0].style.pointerEvents = Math.abs(j - posicao) < .3 ? '' : 'none';
    });
    if (Math.round(posicao) !== frente) {
        frente = Math.round(posicao);
        cena.dispatchEvent(new Event('troca'));
    }
    [...passos.children].forEach((b, j) => b.classList.toggle('agora', j === frente));
}
function irPara(j) {
    const r = cena.getBoundingClientRect();
    scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * (j + .25) / n });
}
function montar() {
    cena.classList.toggle('viva', cabe.matches);
    andar();
}

cena.style.setProperty('--n', n);
passos.className = 'passos';
itens.forEach((item, j) => {
    item.children[1].style.zIndex = n - j;
    const passo = document.createElement('button');
    passo.type = 'button';
    passo.textContent = item.querySelector('h4').textContent;
    passo.addEventListener('click', () => irPara(j));
    passos.append(passo);
    // Com o teclado, chegar em um link traz a placa dele para a frente
    item.addEventListener('focusin', () => { if (cabe.matches && j !== frente) irPara(j); });
});
palco.append(passos);
palco.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') palco.style.setProperty('--mx', (e.clientX / innerWidth - .5).toFixed(3)); });
addEventListener('scroll', andar, { passive: true });
addEventListener('resize', andar);
cabe.addEventListener('change', montar);
montar();
