import { criarMascote } from './mascote.js';
import { criarSeda } from './seda.js';

const canvas = document.querySelector('.mascote');
criarSeda(document.querySelector('.seda'), canvas);
const mascote = criarMascote(canvas);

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
