import { criarSeda } from './seda.js';
import { mascote } from './companheiro.js';

const ler = (el, nome, padrao) => parseFloat(el.style.getPropertyValue(nome) || padrao);
const topo = document.querySelector('.topo'), rodape = document.querySelector('footer');
criarSeda(topo.querySelector('.seda'), document.querySelector('.vaga'), () => ler(topo, '--q', 0) / .78);
criarSeda(rodape.querySelector('.seda'), rodape.querySelector('.poleiro'), () => 1 - ler(rodape, '--s', 1));

// Sem ninguém mexer, ele cochila; quando a pessoa volta, espia antes de acordar
const SONO = 25000;
let dormindo = false, acordando = 0, espera;
function movimento() {
    clearTimeout(espera);
    espera = setTimeout(() => { dormindo = true; mascote.humor('dormindo'); }, SONO);
    if (!dormindo || acordando) return;
    mascote.piscadela();
    acordando = setTimeout(() => { dormindo = false; acordando = 0; mascote.humor('normal'); }, 1900);
}
if (mascote) {
    for (const evento of ['pointermove', 'pointerdown', 'keydown', 'scroll']) addEventListener(evento, movimento, { passive: true });
    movimento();
}
