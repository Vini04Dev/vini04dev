import { calmo } from './calmo.js';
import { criarMascote } from './mascote.js';

// O mascote acompanha a leitura: cada seção tem um poleiro e ele pula para o que está na tela.
// Entre um poleiro e outro, espera no canto.
const canvas = document.querySelector('.mascote'), canto = document.querySelector('.canto');
const assinatura = document.querySelector('.assinatura .poleiro');
const poleiros = [...document.querySelectorAll('.poleiro:not(.canto)')].filter(p => p !== assinatura);
export const mascote = criarMascote(canvas);
let aqui = canvas.parentElement, pulando = null, preso = false;

// Distância do poleiro até o meio da tela: 0 no meio, 1 na borda
const longe = p => {
    const r = p.getBoundingClientRect();
    return r.width && !p.closest('.fora') ? Math.abs((r.y + r.height / 2) / innerHeight - .5) * 2 : 9;
};
function pular(para) {
    const de = canvas.getBoundingClientRect();
    aqui = para;
    para.append(canvas);
    // Fora do topo ele é enfeite: não entra no nome do título em que pousa
    canvas.toggleAttribute('aria-hidden', false);
    if (!para.matches('.vaga')) canvas.setAttribute('aria-hidden', 'true');
    const ate = canvas.getBoundingClientRect(), escala = de.width / ate.width;
    const x = de.x + de.width / 2 - ate.x - ate.width / 2, y = de.y + de.height / 2 - ate.y - ate.height / 2;
    if (calmo || Math.abs(y) > innerHeight * 1.5) return;
    const altura = Math.min(170, 50 + Math.hypot(x, y) * .16);
    const quadros = Array.from({ length: 25 }, (_, i) => {
        const k = i / 24, m = k * k * (3 - 2 * k), falta = 1 - m, lado = Math.sign(-x) * Math.sin(k * Math.PI);
        return { transform: `translate(${x * falta}px, ${y * falta - Math.sin(k * Math.PI) * altura}px) rotate(${lado * 16}deg) scale(${escala * falta + m})` };
    });
    pulando = canvas.animate(quadros, { duration: 760 });
    pulando.onfinish = () => { pulando = null; mascote.pousar(); olhar(); };
}
// Vai para o lugar do topo sem ser visto; devolve quem o libera depois da chegada
export function mandarAoTopo() {
    preso = true;
    pulando?.cancel();
    pulando = null;
    const topo = document.querySelector('.vaga');
    if (aqui !== topo) { aqui = topo; topo.append(canvas); }
    canvas.removeAttribute('aria-hidden');
    document.documentElement.classList.add('chegando', 'na-barra');
    return () => {
        document.documentElement.classList.remove('chegando', 'espiando', 'na-barra');
        preso = false;
        olhar();
    };
}
function olhar() {
    if (pulando || preso) return;
    // No fim da página, ele completa a marca
    if (scrollY + innerHeight > document.documentElement.scrollHeight - 60) {
        if (aqui !== assinatura) pular(assinatura);
        return;
    }
    // A marca do rodapé fica atrás da página, então ali ele só está de verdade no fim
    if (aqui !== canto && aqui !== assinatura && longe(aqui) < .96) return;
    const perto = poleiros.map(p => [longe(p), p]).sort((a, b) => a[0] - b[0])[0];
    const destino = perto[0] < .9 ? perto[1] : canto;
    if (destino !== aqui) pular(destino);
}
// Na abertura ele espera a vez dele; quem chama é abertura.js
export function acompanhar() {
    if (!mascote) return;
    addEventListener('scroll', olhar, { passive: true });
    addEventListener('resize', olhar);
    addEventListener('salto', olhar);
    document.querySelector('.cena').addEventListener('palco', olhar);
    // Quando a câmera passa ao próximo projeto, ele salta junto
    document.querySelector('.cena').addEventListener('troca', () => {
        if (calmo || pulando || !aqui.closest('.cena')) return;
        canvas.animate([{ translate: '0 0' }, { translate: '0 -38%', easing: 'ease-in' }, { translate: '0 0' }], { duration: 620, easing: 'ease-out' }).onfinish = () => mascote.pousar();
    });
    olhar();
}
if (!document.documentElement.classList.contains('abrindo')) acompanhar();
