// Profundidade ligada à rolagem no resto da página: cada parte tem um trecho de tela em que chega,
// se junta ou recua, e o CSS decide o que fazer com esse número de 0 a 1
import { suave } from './malhas.js';

const raiz = document.documentElement, calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const cartas = [...document.querySelectorAll('.janelas article')], baralho = document.querySelector('.janelas'), rodape = document.querySelector('footer');
const partes = [];
let visto = scrollY, antes = 0, rodando = false, alto = innerHeight;

// Posição na página sem contar as transformações
function altura(el) {
    let y = 0;
    for (; el; el = el.offsetParent) y += el.offsetTop;
    return y;
}
function medir() {
    alto = innerHeight;
    for (const p of partes) p.y = altura(p.el);
    // As cartas grudam na tela, então o lugar de cada uma vem da soma das anteriores
    const vao = parseFloat(getComputedStyle(baralho).rowGap);
    let y = altura(baralho);
    cartas.forEach((c, i) => {
        c.style.setProperty('--i', i);
        c.style.setProperty('--h', c.offsetHeight + 'px');
        Object.assign(c, { inicio: y, preso: y - (alto - c.offsetHeight) / 2 - i * 11 });
        y += c.offsetHeight + vao;
    });
    acordar();
}
const por = (el, nome, valor) => {
    const v = valor.toFixed(4);
    if (el[nome] !== v) el.style.setProperty(nome, el[nome] = v);
};
function mover(y) {
    for (const p of partes) {
        const k = (y + alto - p.y) / alto;
        por(p.el, '--s', suave(k, p.de, p.ate));
        if (p.classe) p.el.classList.toggle(p.classe, k < p.ate);
    }
    cartas.forEach((c, i) => {
        por(c, '--v', suave((y + alto - c.inicio) / Math.max(1, alto - (c.inicio - c.preso)), 0, 1));
        const proxima = cartas[i + 1];
        por(c, '--r', proxima ? suave(y, proxima.inicio - alto, proxima.preso) : 0);
    });
    por(rodape, '--s', suave(raiz.scrollHeight - alto - y, rodape.offsetHeight * .9, 0));
}
function quadro(agora) {
    const falta = scrollY - visto, passou = Math.min(.05, (agora - antes) / 1000);
    antes = agora;
    visto = Math.abs(falta) > alto * 2.5 || Math.abs(falta) < .3 ? scrollY : visto + falta * (1 - Math.exp(-passou * 14));
    mover(visto);
    if (visto !== scrollY) requestAnimationFrame(quadro);
    else rodando = false;
}
function acordar() {
    if (rodando) return;
    rodando = true;
    antes = performance.now();
    requestAnimationFrame(quadro);
}

if (!calmo) {
    raiz.classList.add('funda');
    const chegar = (seletor, de, ate, classe) => { for (const el of document.querySelectorAll(seletor)) partes.push({ el, de, ate, classe }); };
    chegar('.secao:not(#projetos) > h2', .02, .42, 'vindo');
    chegar('.area ul', .04, .5, 'juntando');
    chegar('.artigo', .1, .72);
    chegar('.trajetoria li', .02, .36);
    // Cada palavra sai de um canto e de uma profundidade próprios, sempre os mesmos
    document.querySelectorAll('.area li').forEach((li, i) => {
        const acaso = n => { const s = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453; return s - Math.floor(s); };
        const z = acaso(1) * 1500 - 1050;
        for (const [nome, valor] of [['--x', acaso(2) * 36 - 18], ['--y', acaso(3) * 22 - 6], ['--z', z], ['--f', Math.abs(z) / 110]]) li.style.setProperty(nome, valor.toFixed(2));
    });
    addEventListener('scroll', acordar, { passive: true });
    addEventListener('resize', medir);
    new ResizeObserver(medir).observe(document.body);
    medir();
}
