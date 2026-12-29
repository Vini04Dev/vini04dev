// Cada título de seção chega de um jeito: as letras se movem conforme a rolagem, e a frase inteira fica para o leitor de tela
const titulos = [...document.querySelectorAll('h2[data-chega]')].map(h2 => {
    const frase = document.createElement('span'), letras = document.createElement('span');
    frase.className = 'frase';
    letras.className = 'letras';
    letras.setAttribute('aria-hidden', 'true');
    frase.textContent = h2.firstChild.data;
    h2.firstChild.replaceWith(frase, letras);
    return { h2, frase, letras, k: -1 };
});
function montar() {
    for (const t of titulos) {
        const palavras = t.frase.textContent.trim().split(' ');
        let i = 0;
        t.letras.replaceChildren(...palavras.flatMap((palavra, n) => {
            const caixa = document.createElement('span');
            caixa.append(...[...palavra].map(letra => {
                const l = document.createElement('i');
                l.textContent = letra;
                l.style.setProperty('--i', i++);
                return l;
            }));
            return n ? [' ', caixa] : [caixa];
        }));
        t.letras.style.setProperty('--total', i);
    }
}
function andar() {
    for (const t of titulos) {
        const r = t.h2.getBoundingClientRect();
        if (r.top > innerHeight * 1.3 || r.bottom < -200) continue;
        const k = Math.max(0, Math.min(1, (innerHeight * 1.02 - r.top) / (innerHeight * .5)));
        if (k !== t.k) t.letras.style.setProperty('--k', (t.k = k).toFixed(4));
    }
}
montar();
if (matchMedia('(prefers-reduced-motion: reduce)').matches) for (const t of titulos) t.letras.style.setProperty('--k', 1);
else {
    addEventListener('scroll', andar, { passive: true });
    addEventListener('resize', andar);
    andar();
}
addEventListener('idioma', montar);
