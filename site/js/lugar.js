// Recarregar a página, ou pausar o movimento, devolve a pessoa ao trecho em que ela estava.
// O navegador faria isso antes de a página ter a altura final, e ela correria até o lugar certo
import { alturaDoSistema, sistemaNaTela } from './cena.js';
import { alturaDoSite } from './profundidade.js';
import { chegar } from './salto.js';
import { tela } from './tela.js';

const raiz = document.documentElement;
const trechos = [...document.querySelectorAll('.topo, .palco > article, .janelas > article, .por-dentro, .github, .area, .artigo, .trajetoria li, .saberes, .contato')];
const forma = () => [tela.largura, tela.altura, raiz.scrollHeight, raiz.classList.contains('viva')].join();

function anotar() {
    if (raiz.classList.contains('voltando')) return;
    const meio = innerHeight / 2, longe = r => Math.max(r.top - meio, meio - r.bottom, 0), projeto = sistemaNaTela();
    let i = trechos.findIndex(t => t.matches('.palco > article')) + projeto, parte = .5;
    if (projeto < 0) {
        const perto = trechos.map((t, j) => [t.getBoundingClientRect(), j]).filter(([r, j]) => r.height && !trechos[j].matches('.passou')).sort((a, b) => longe(a[0]) - longe(b[0]))[0];
        i = perto[1];
        parte = (meio - perto[0].top) / perto[0].height;
    }
    const fim = scrollY + innerHeight > raiz.scrollHeight - innerHeight * .25;
    try { sessionStorage.lugar = JSON.stringify({ y: scrollY, i, parte, fim, forma: forma() }); } catch { /* navegação privada */ }
}
function alturaDe({ y, i, parte, fim, forma: antiga }) {
    if (antiga === forma()) return y;
    if (fim) return raiz.scrollHeight;
    const trecho = trechos[i], irmaos = trecho.parentElement.querySelectorAll(':scope > article'), ordem = [...irmaos].indexOf(trecho);
    const pronta = trecho.matches('.palco > article') ? alturaDoSistema(ordem) : trecho.matches('.janelas > article') ? alturaDoSite(ordem) : null;
    if (pronta !== null) return pronta;
    const r = trecho.getBoundingClientRect();
    return scrollY + r.top + r.height * parte - innerHeight / 2;
}
async function voltar() {
    let guardado = null;
    try { guardado = JSON.parse(sessionStorage.lugar ?? 'null'); } catch { /* navegação privada */ }
    if (guardado && raiz.classList.contains('voltando')) {
        await Promise.race([document.fonts.ready, new Promise(pronto => setTimeout(pronto, 900))]);
        let mexeu = false;
        const parar = () => { mexeu = true; };
        for (const evento of ['wheel', 'touchstart', 'keydown', 'pointerdown']) addEventListener(evento, parar, { once: true, passive: true });
        const pousar = () => { if (!mexeu) chegar(alturaDe(guardado)); };
        pousar();
        // O que ainda muda de altura nos primeiros instantes não tira a pessoa do lugar
        const vigia = new ResizeObserver(pousar);
        vigia.observe(document.body);
        setTimeout(() => vigia.disconnect(), 1200);
        requestAnimationFrame(() => requestAnimationFrame(() => raiz.classList.remove('voltando')));
    } else raiz.classList.remove('voltando');
    addEventListener('pagehide', anotar);
    document.addEventListener('visibilitychange', () => { if (document.hidden) anotar(); });
}
voltar();
