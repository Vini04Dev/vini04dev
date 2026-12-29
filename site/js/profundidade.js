// Profundidade ligada à rolagem no resto da página: cada parte tem um trecho de tela em que chega,
// se junta ou recua, e o CSS decide o que fazer com esse número de 0 a 1
import { calmo } from './calmo.js';
import { suave } from './malhas.js';
import { criarMiniatura } from './miniaturas.js';

const raiz = document.documentElement;
const cartas = [...document.querySelectorAll('.janelas article')], baralho = document.querySelector('.janelas'), rodape = document.querySelector('footer');
const partes = [], chegada = { el: document.querySelector('.chegada'), y: 0 };
let visto = scrollY, antes = 0, rodando = false, alto = innerHeight;

// Onde parar para ver cada site; sem o movimento eles não grudam, e não há resposta
export const alturaDoSite = i => calmo ? null : cartas[i].preso + 4;
// Posição na página sem contar as transformações
function altura(el) {
    let y = 0;
    for (; el; el = el.offsetParent) y += el.offsetTop;
    return y;
}
function medir() {
    alto = innerHeight;
    for (const p of partes) p.y = altura(p.el);
    chegada.y = altura(chegada.el);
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
    // O título dos sites vem do fundo do corredor, e a primeira carta sai de trás dele
    const chegou = chegada.y, passo = (y - chegou) / alto;
    por(chegada.el, '--t', suave(passo, .06, .56));
    por(chegada.el, '--sai', suave(y, cartas[0].preso - alto * .62, cartas[0].preso - alto * .1));
    cartas.forEach((c, i) => {
        por(c, '--v', suave((y + alto - c.inicio) / Math.max(1, alto - (c.inicio - c.preso)), 0, 1));
        const proxima = cartas[i + 1];
        const passeio = Math.max(0, Math.min(1, (y - c.preso + alto * .12) / (proxima ? proxima.inicio - alto * .8 - c.preso + alto * .12 : alto * .8)));
        if (c.passeio !== passeio) c.mostrar(c.passeio = passeio);
        por(c, '--r', proxima ? suave(y, proxima.inicio - alto, proxima.preso) : 0);
    });
    // A primeira não sobe: fica no meio da tela e cresce, vindo de longe
    const falta = Math.max(0, cartas[0].preso - y);
    por(cartas[0], '--longe', Math.min(1, falta / (alto * .8)));
    cartas[0].style.setProperty('--sobe', -falta + 'px');
    por(rodape, '--s', suave(y, raiz.scrollHeight - alto * 1.85, raiz.scrollHeight - alto * 1.02));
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
    for (const c of cartas) c.mostrar = criarMiniatura(c);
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
    // Uma carta coberta ainda está na tela para o navegador: o foco do teclado a traz de volta
    for (const c of cartas) c.addEventListener('focusin', () => { if (parseFloat(c['--r']) > .05 || parseFloat(c['--v']) < .9) scrollTo({ top: c.preso + 4 }); });
    for (const lista of document.querySelectorAll('.area ul')) lista.addEventListener('focusin', () => { if (lista.matches('.juntando')) lista.scrollIntoView({ block: 'center' }); });
    addEventListener('scroll', acordar, { passive: true });
    addEventListener('salto', () => mover(visto = scrollY));
    addEventListener('resize', medir);
    new ResizeObserver(medir).observe(document.body);
    medir();
}
