// A rolagem passa os sistemas, um de cada vez. Cada um chega fechado, se abre em camadas e se fecha antes de cair
const cena = document.querySelector('.cena'), palco = cena.querySelector('.palco'), itens = [...palco.querySelectorAll('article')];
const cabe = matchMedia('(min-width: 861px) and (min-height: 34rem) and (prefers-reduced-motion: no-preference), (min-height: 43rem) and (prefers-reduced-motion: no-preference)');
const n = itens.length, passos = document.createElement('div');
const suave = (x, de, ate) => { const k = Math.max(0, Math.min(1, (x - de) / (ate - de))); return k * k * (3 - 2 * k); };
let frente = 0;

function andar() {
    if (!cabe.matches) return;
    const r = cena.getBoundingClientRect(), curso = r.height - innerHeight;
    if (r.top > innerHeight || r.bottom < 0) return;
    const p = Math.max(0, Math.min(n - .001, -r.top / curso * n)), i = Math.floor(p);
    const f = p - i, ultimo = i === n - 1, posicao = i + (ultimo ? 0 : suave(f, .74, 1));
    const aberto = suave(f, .14, .36) * (ultimo ? 1 : 1 - suave(f, .6, .76));
    palco.style.setProperty('--a', aberto.toFixed(4));
    itens.forEach((item, j) => {
        item.style.setProperty('--d', (j - posicao).toFixed(4));
        item.style.setProperty('--a', j === i ? aberto.toFixed(4) : 0);
        item.classList.toggle('aberto', j === i && aberto > 0);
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
    scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * (j + .06) / n });
}
function montar() {
    cena.classList.toggle('viva', cabe.matches);
    for (const item of itens) {
        const [texto, pontos] = item.querySelector('.virada').children;
        item.style.setProperty('--falta', Math.max(0, pontos.offsetHeight - texto.offsetHeight) + 'px');
    }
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
addEventListener('resize', montar);
document.fonts.ready.then(montar);
cabe.addEventListener('change', montar);
montar();
