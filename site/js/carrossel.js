// Os ícones dos sistemas giram em um anel: arrastar, setas, teclado ou um toque em outro ícone
import { calmo } from './calmo.js';

const secao = document.querySelector('.por-dentro'), anel = secao.querySelector('.anel');
const placas = [...anel.querySelectorAll('.placa')], legendas = [...secao.querySelectorAll('.legenda')], n = placas.length;
const CAMADAS = 9;
let lugar = 0, alvo = 0, ritmo = 0, antes = 0, rodando = false, arrasto = null, frente = -1;
let inclina = [0, 0], quer = [0, 0];

// A espessura é uma cópia escurecida do ícone, repetida para trás
for (const placa of placas) {
    const face = placa.firstElementChild;
    for (let i = CAMADAS; i > 0; i--) {
        const fundo = face.cloneNode();
        fundo.src = `/img/sistemas/borda-${placa.dataset.id}.webp`;
        fundo.className = 'borda';
        fundo.style.setProperty('--k', i);
        placa.prepend(fundo);
    }
}
const resto = (a, b) => ((a % b) + b) % b;
// Distância até a frente, pelo lado mais curto
const volta = o => resto(o + n / 2, n) - n / 2;

function desenhar() {
    placas.forEach((placa, i) => {
        const o = volta(i - lugar), a = o * Math.PI * 2 / n, perto = Math.max(0, 1 - Math.abs(o));
        placa.style.setProperty('--sen', Math.sin(a).toFixed(4));
        placa.style.setProperty('--fundo-do-anel', (1 - Math.cos(a)).toFixed(4));
        placa.style.setProperty('--gx', (inclina[1] * perto).toFixed(2) + 'deg');
        placa.style.setProperty('--gy', (Math.sin(a) * 34 + inclina[0] * perto + Math.max(-26, Math.min(26, ritmo * 7))).toFixed(2) + 'deg');
    });
    const agora = resto(Math.round(lugar), n);
    if (agora === frente) return;
    frente = agora;
    placas.forEach((placa, i) => {
        placa.toggleAttribute('data-frente', i === frente);
        // No teclado, um só ponto de parada; as setas trocam o sistema
        placa.tabIndex = i === frente ? 0 : -1;
    });
    legendas.forEach((l, i) => { l.inert = i !== frente; l.classList.toggle('atual', i === frente); });
}
function quadro(agora) {
    const passou = Math.min(.034, (agora - antes) / 1000);
    antes = agora;
    if (!arrasto) {
        // Mola com um pequeno balanço na chegada
        ritmo += ((alvo - lugar) * 90 - ritmo * 14) * passou;
        lugar += ritmo * passou;
    } else ritmo *= Math.exp(-passou * 6);
    for (const e of [0, 1]) inclina[e] += (quer[e] - inclina[e]) * (1 - Math.exp(-passou * 9));
    const parou = !arrasto && Math.abs(alvo - lugar) < .0006 && Math.abs(ritmo) < .004 && Math.abs(quer[0] - inclina[0]) + Math.abs(quer[1] - inclina[1]) < .04;
    if (parou) { lugar = alvo; ritmo = 0; inclina = [...quer]; rodando = false; }
    desenhar();
    if (!parou) requestAnimationFrame(quadro);
}
function acordar() {
    if (calmo) { lugar = alvo; ritmo = 0; return desenhar(); }
    if (rodando) return;
    rodando = true;
    antes = performance.now();
    requestAnimationFrame(quadro);
}
export function girar(passos) { alvo = Math.round(alvo) + passos; acordar(); }
export const placaDe = id => placas.find(p => p.dataset.id === id);
// Traz um sistema para a frente; de uma vez quando ninguém está vendo
export function trazer(id, jaPronto = false) {
    alvo += volta(placas.indexOf(placaDe(id)) - alvo);
    if (jaPronto) { lugar = alvo; ritmo = 0; desenhar(); } else acordar();
}

const setas = secao.querySelectorAll('.seta');
setas[0].addEventListener('click', () => girar(-1));
setas[1].addEventListener('click', () => girar(1));
secao.addEventListener('keydown', e => {
    const passo = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!passo) return;
    e.preventDefault();
    const noAnel = anel.contains(document.activeElement);
    girar(passo);
    if (noAnel) placas[resto(alvo, n)].focus({ preventScroll: true });
});

const largura = () => placas[0].offsetWidth * 1.5;
let moveu = false;
anel.addEventListener('pointerdown', e => {
    if (e.button) return;
    moveu = false;
    arrasto = { x: e.clientX, de: lugar, ultimo: e.clientX, em: e.timeStamp, id: e.pointerId };
});
addEventListener('pointermove', e => {
    if (!arrasto || e.pointerId !== arrasto.id) return;
    const andou = e.clientX - arrasto.x;
    if (!moveu && Math.abs(andou) < 6) return;
    if (!moveu) { moveu = true; anel.setPointerCapture(e.pointerId); anel.classList.add('puxando'); }
    const tempo = Math.max(1, e.timeStamp - arrasto.em) / 1000, veloz = -(e.clientX - arrasto.ultimo) / largura() / tempo;
    ritmo += (Math.max(-6, Math.min(6, veloz)) - ritmo) * .35;
    Object.assign(arrasto, { ultimo: e.clientX, em: e.timeStamp });
    alvo = lugar = arrasto.de - andou / largura();
    if (calmo) desenhar(); else acordar();
});
function soltar(e) {
    if (!arrasto || e.pointerId !== arrasto.id) return;
    const { de } = arrasto;
    arrasto = null;
    anel.classList.remove('puxando');
    if (!moveu) return;
    // Um puxão rápido passa ao próximo mesmo sem chegar à metade
    alvo = Math.round(lugar + Math.max(-.6, Math.min(.6, ritmo * .16)));
    if (alvo === Math.round(de) && Math.abs(lugar - de) > .22) alvo += Math.sign(lugar - de);
    acordar();
}
addEventListener('pointerup', soltar);
addEventListener('pointercancel', soltar);
anel.addEventListener('click', e => {
    const placa = e.target.closest('.placa');
    if (moveu) { moveu = false; return; }
    if (!placa) return;
    if (placa.hasAttribute('data-frente')) placa.dispatchEvent(new CustomEvent('abrir', { bubbles: true }));
    else trazer(placa.dataset.id);
});
if (!calmo && matchMedia('(hover: hover)').matches) {
    secao.addEventListener('pointermove', e => {
        const r = anel.getBoundingClientRect();
        quer = [Math.max(-1, Math.min(1, (e.clientX - r.x - r.width / 2) / 380)) * 20, Math.max(-1, Math.min(1, (e.clientY - r.y - r.height / 2) / 380)) * -16];
        acordar();
    });
    secao.addEventListener('pointerleave', () => { quer = [0, 0]; acordar(); });
}
desenhar();
