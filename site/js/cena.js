// A rolagem conduz tudo: a seda do topo cai, a câmera mergulha no corredor dos sistemas, para em cada um
// enquanto ele se abre em camadas e, no fim, segue até os sites
import { calmo } from './calmo.js';
import { criarMundo, RUMOS } from './mundo.js';
import { suave } from './malhas.js';
import { ir } from './salto.js';

const topo = document.querySelector('.topo'), cena = document.querySelector('.cena'), palco = cena.querySelector('.palco');
const itens = [...palco.querySelectorAll('article')], n = itens.length, passos = document.createElement('div');
const cabe = matchMedia('(min-width: 861px) and (min-height: 34rem), (min-height: 43rem)');
const canvas = document.createElement('canvas'), mundo = calmo ? null : criarMundo(canvas, itens);
// Em telas: a queda da seda, o mergulho inteiro (o título fica um tempo sozinho antes dos aparelhos) e cada projeto
const QUEDA = 1.15, MERGULHO = 2.3, CADA = 1.45, FIM = MERGULHO + n * CADA + .3;
const cursor = { x: 0, y: 0, ax: 0, ay: 0 }, temaClaro = () => document.documentElement.dataset.tema === 'claro' ? 1 : 0;
let frente = 0, visto = 0, antes = 0, rodando = false, viva = false, claro = temaClaro(), lento = 0, alivios = 0;

function posicionar(tela) {
    const q = Math.max(0, Math.min(1, tela / QUEDA)), m = Math.max(0, Math.min(1, (tela - 1.32) / (MERGULHO - 1.32))), p = Math.max(0, Math.min(n - .001, (tela - MERGULHO) / CADA));
    const i = Math.floor(p), f = p - i;
    const aberto = suave(f, .12, .32) * (1 - suave(f, .52, .66));
    // Depois do último projeto a câmera segue em frente, para onde estão os sites
    const viagem = Math.max(0, Math.min(1, (f - .6) / .4));
    const onde = m < 1 ? -1.6 * (1 - m) ** 1.4 : i + viagem, texto = m < 1 ? onde * 4 : i + suave(viagem, 0, .9);

    topo.style.setProperty('--q', q.toFixed(4));
    topo.classList.toggle('passou', q >= .8);
    // O mascote só pousa onde já dá para ver, então é avisado quando isso muda
    if (topo.classList.contains('fora') !== q > .22 || palco.classList.contains('fora') !== m < .86) {
        topo.classList.toggle('fora', q > .22);
        palco.classList.toggle('fora', m < .86);
        cena.dispatchEvent(new Event('palco'));
    }
    palco.style.setProperty('--m', m.toFixed(4));
    palco.style.setProperty('--vem', suave(tela, .3, .85).toFixed(4));
    palco.style.setProperty('--vai', suave(tela, 1.15, 1.48).toFixed(4));
    palco.style.setProperty('--a', aberto.toFixed(4));
    palco.style.setProperty('--w', (i === n - 1 ? Math.min(1, viagem * 2) : Math.sin(viagem * Math.PI)).toFixed(4));
    itens.forEach((item, j) => {
        // O texto acompanha a câmera: entra pelo lado de onde o projeto vem e sai pelo oposto
        const d = Math.max(-1, Math.min(1, j - texto)), [dx, dy] = RUMOS[d > 0 ? j - 1 : j] ?? [0, 1];
        item.style.setProperty('--d', d.toFixed(4));
        item.style.setProperty('--dx', (d * dx).toFixed(4));
        item.style.setProperty('--dy', (d * dy).toFixed(4));
        item.style.setProperty('--a', j === i ? aberto.toFixed(4) : 0);
        item.classList.toggle('longe', Math.abs(j - texto) > .4);
    });
    const novo = Math.max(0, Math.min(n - 1, Math.round(texto)));
    if (novo !== frente) {
        frente = novo;
        cena.dispatchEvent(new Event('troca'));
    }
    [...passos.children].forEach((b, j) => {
        b.classList.toggle('agora', j === frente);
        if (j === frente) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    return { onde, aberto, frente: i };
}
const alvo = () => -cena.getBoundingClientRect().top / innerHeight;
function quadro(agora) {
    const falta = alvo() - visto, passou = Math.min(.05, (agora - antes) / 1000);
    antes = agora;
    // Pulos longos, como um clique no menu, não atravessam o corredor inteiro
    visto = Math.abs(falta) > 2.5 ? alvo() : visto + falta * (1 - Math.exp(-passou * 11));
    if (!viva) { rodando = false; return; }
    cursor.ax += (cursor.x - cursor.ax) * (1 - Math.exp(-passou * 5));
    cursor.ay += (cursor.y - cursor.ay) * (1 - Math.exp(-passou * 5));
    claro += (temaClaro() - claro) * (1 - Math.exp(-passou * 8));
    const estado = posicionar(visto);
    // Vários quadros seguidos abaixo de 40 por segundo: desenha com menos pixels, no máximo duas vezes
    lento = passou > .025 ? lento + 1 : Math.max(0, lento - 1);
    if (lento > 24 && alivios < 2) { alivios++; lento = 0; mundo.aliviar(); medir(); }
    if (visto > .02) mundo.desenhar({ ...estado, mx: cursor.ax, my: cursor.ay, tempo: agora / 1000 % 3600, claro });
    palco.classList.toggle('vazio', visto > FIM - .3);
    if (visto > FIM && alvo() > FIM) rodando = false;
    else requestAnimationFrame(quadro);
}
function acordar() {
    if (rodando || !viva || (visto > FIM && alvo() > FIM)) return;
    rodando = true;
    antes = performance.now();
    requestAnimationFrame(quadro);
}
const inicio = () => scrollY + cena.getBoundingClientRect().top;
const irPara = j => ir(alturaDoSistema(j));
// Onde parar para ver um projeto, e qual está à frente agora. Sem o 3D, a lista é comum e não há resposta
export const alturaDoSistema = j => viva ? inicio() + (MERGULHO + (j + .06) * CADA) * innerHeight : null;
export const sistemaNaTela = () => viva && alvo() > MERGULHO - .25 && alvo() < FIM - .6 ? frente : -1;
const medir = () => mundo.medir(palco.getBoundingClientRect(), itens[0].querySelector('.mostra').getBoundingClientRect());
function montar() {
    viva = cabe.matches && mundo !== null;
    document.documentElement.classList.toggle('viva', viva);
    for (const item of itens) {
        const [texto, pontos] = item.querySelector('.virada').children;
        item.style.setProperty('--falta', Math.max(0, pontos.offsetHeight - texto.offsetHeight) + 'px');
    }
    if (!viva) return;
    medir();
    visto = alvo();
    posicionar(visto);
    acordar();
}

cena.style.setProperty('--telas', MERGULHO + n * CADA);
canvas.className = 'mundo';
canvas.setAttribute('aria-hidden', 'true');
palco.prepend(canvas);
passos.className = 'passos';
itens.forEach((item, j) => {
    const passo = document.createElement('button');
    passo.type = 'button';
    passo.textContent = item.querySelector('h4').textContent;
    passo.addEventListener('click', () => irPara(j));
    passos.append(passo);
    // Com o teclado, chegar em um link traz o projeto dele para a frente
    item.addEventListener('focusin', () => { if (viva && (j !== frente || palco.classList.contains('fora'))) irPara(j); });
});
palco.querySelector('h3').after(passos);
passos.addEventListener('focusin', () => { if (viva && palco.classList.contains('fora')) irPara(frente); });
addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') Object.assign(cursor, { x: e.clientX / innerWidth * 2 - 1, y: e.clientY / innerHeight * 2 - 1 });
}, { passive: true });
addEventListener('scroll', acordar, { passive: true });
// Depois de um salto não há caminho a percorrer: a cena já aparece no lugar
addEventListener('salto', () => { if (viva) { visto = alvo(); posicionar(visto); acordar(); } });
addEventListener('resize', montar);
addEventListener('idioma', () => { mundo?.rotular(); montar(); });
document.fonts.ready.then(montar);
cabe.addEventListener('change', montar);
montar();
