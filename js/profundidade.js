// Profundidade ligada à rolagem no resto da página: cada parte tem um trecho de tela em que chega,
// se junta ou recua, e o CSS decide o que fazer com esse número de 0 a 1
import { calmo } from './calmo.js';
import { suave } from './malhas.js';
import { criarMiniatura } from './miniaturas.js';
import { por, tela } from './tela.js';

const raiz = document.documentElement;
const cartas = [...document.querySelectorAll('.janelas article')], baralho = document.querySelector('.janelas'), rodape = document.querySelector('footer');
const partes = [], chegada = { el: document.querySelector('.chegada'), y: 0, solta: 0 };
let visto = scrollY, antes = 0, rodando = false, alto = tela.altura, comprida = 0;

// Onde parar para ver cada site; sem o movimento eles não grudam, e não há resposta
export const alturaDoSite = i => calmo ? null : cartas[i].preso + 4;
// Posição na página sem contar as transformações
function altura(el) {
    let y = 0;
    for (; el; el = el.offsetParent) y += el.offsetTop;
    return y;
}
function medir() {
    alto = tela.altura;
    comprida = raiz.offsetHeight; // o scrollHeight cresce com o rodapé ainda deslocado
    for (const p of partes) p.y = altura(p.el);
    chegada.y = altura(chegada.el);
    chegada.solta = chegada.y + chegada.el.offsetHeight - alto;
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
function mover(y) {
    for (const p of partes) {
        const k = (y + alto - p.y) / alto;
        por(p.el, '--s', suave(k, p.de, p.ate));
        if (p.classe) p.el.classList.toggle(p.classe, k < p.ate);
    }
    // O título dos sites vem do fundo do corredor (cena.js), para sozinho no meio da tela e sobe à frente da primeira carta
    por(chegada.el, '--sai', suave(y, chegada.solta + alto * .12, chegada.solta + alto * .42));
    cartas.forEach((c, i) => {
        por(c, '--v', suave((y + alto - c.inicio) / Math.max(1, alto - (c.inicio - c.preso)), 0, 1));
        const proxima = cartas[i + 1];
        // A gravação toca com a carta inteira na tela, até a próxima cobrir metade dela
        c.mostrar(y >= c.preso - 2 && y < (proxima ? proxima.inicio - alto * .5 : c.preso + alto));
        por(c, '--r', proxima ? suave(y, proxima.inicio - alto, proxima.preso) : 0);
    });
    // Aqui vale a altura de agora: o fim da página muda quando a barra do navegador some
    const fim = comprida - innerHeight;
    por(rodape, '--s', suave(y, fim - alto * .85, fim - alto * .02));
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
    chegar('.anel', .05, .6);
    chegar('.artigo', .1, .72);
    chegar('.trajetoria li', .02, .36);
    // Cada palavra sai de um canto e de uma profundidade próprios, sempre os mesmos
    document.querySelectorAll('.area li').forEach((li, i) => {
        const acaso = n => { const s = Math.sin((i + 1) * 12.9898 + n * 78.233) * 43758.5453; return s - Math.floor(s); };
        const z = acaso(1) * 1500 - 1050;
        for (const [nome, valor] of [['--x', acaso(2) * 36 - 18], ['--y', acaso(3) * 22 - 6], ['--z', z], ['--f', Math.abs(z) / 110]]) li.style.setProperty(nome, valor.toFixed(2));
    });
    // Uma carta coberta ainda está na tela para o navegador: o foco do teclado a traz de volta
    for (const c of cartas) c.addEventListener('focusin', () => { if (parseFloat(c.gravado['--r']) > .05 || parseFloat(c.gravado['--v']) < .9) scrollTo({ top: c.preso + 4 }); });
    for (const lista of document.querySelectorAll('.area ul')) lista.addEventListener('focusin', () => { if (lista.matches('.juntando')) lista.scrollIntoView({ block: 'center' }); });
    addEventListener('scroll', acordar, { passive: true });
    addEventListener('salto', () => mover(visto = scrollY));
    addEventListener('resize', medir);
    new ResizeObserver(medir).observe(document.body);
    medir();
}
