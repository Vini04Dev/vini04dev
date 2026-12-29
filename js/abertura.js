import { calmo } from './calmo.js';
import { criarMascote } from './mascote.js';
import { mascote as titular, acompanhar } from './companheiro.js';

// Abertura: um mascote pequeno vem pulando enquanto a página carrega, faz força, cresce e vai para a barra.
// Depois o do topo espia pela beirada da tela e salta para o lugar dele.
const raiz = document.documentElement, tela = document.querySelector('.abertura'), canvas = tela.querySelector('canvas'), conta = tela.querySelector('p');
const espera = ms => new Promise(pronto => setTimeout(pronto, ms));
const animar = (alvo, quadros, opcoes) => alvo.animate(quadros, { fill: 'forwards', ...opcoes }).finished;
let pressa = false;

// Quanto da página já chegou, de 0 a 1: fontes, código e as imagens do começo; o resto chega conforme a rolagem
function carregar() {
    const imagens = [...document.querySelectorAll('.inicio img, .palco article:first-of-type img')].map(img => {
        img.loading = 'eager';
        return img.complete ? 0 : new Promise(pronto => { img.onload = img.onerror = pronto; });
    });
    const partes = [document.fonts.ready, ...imagens], estado = { feito: 0 };
    if (document.readyState !== 'complete') partes.push(new Promise(pronto => addEventListener('load', pronto, { once: true })));
    for (const parte of partes) Promise.resolve(parte).then(() => { estado.feito += 1 / partes.length; });
    // Com internet muito lenta, a página abre e o resto termina de chegar depois
    setTimeout(() => { estado.feito = 1; }, 4500);
    return estado;
}

const PEQUENO = .4, meio = () => ({ x: innerWidth / 2, y: innerHeight * .46 });
const lugar = (x, y, e, giro = 0) => `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${giro}deg) scale(${e})`;

function vir(ator, estado) {
    const PULO = 430, altura = Math.min(120, innerHeight * .13), chao = meio().y;
    let andou = 0, fase = 0, antes = performance.now();
    return new Promise(pronto => requestAnimationFrame(function passo(agora) {
        const dt = Math.max(0, Math.min(50, agora - antes));
        antes = agora;
        const inteiro = Math.floor(fase);
        fase += dt / PULO;
        andou = Math.min(estado.feito + .001, 1, andou + dt / (pressa ? 500 : 2000));
        const pousou = Math.floor(fase) > inteiro;
        if (pousou) ator?.pousar(.75);
        const fim = andou >= .999 && pousou, k = fim ? 0 : fase % 1;
        const x = -60 + (meio().x + 60) * andou;
        canvas.style.transform = lugar(x, chao - Math.sin(k * Math.PI) * altura, PEQUENO, fim ? 0 : 7 - 14 * k);
        conta.textContent = Math.round(Math.min(1, andou) * 100);
        if (fim) pronto(); else requestAnimationFrame(passo);
    }));
}

async function crescer(ator) {
    const { x, y } = meio(), e = .62, tremer = [];
    ator?.humor('forca');
    await espera(160);
    for (let i = 0; i <= 18; i++) {
        const k = i / 18, lado = i % 2 ? 1 : -1;
        tremer.push({ transform: lugar(x + lado * 8 * k, y, PEQUENO + (e - PEQUENO) * k, lado * (3 + 8 * k)) });
    }
    conta.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
    await animar(canvas, tremer, { duration: 900, easing: 'linear' });
    ator?.humor('alegre');
    ator?.pousar(1.6);
    await animar(canvas, [{ transform: lugar(x, y, e) }, { transform: lugar(x, y, 1.12), offset: .45 }, { transform: lugar(x, y, .96), offset: .72 }, { transform: lugar(x, y, 1) }], { duration: 520, easing: 'ease-out' });
    await espera(160);
}

async function irParaBarra() {
    const casa = document.querySelector('.inicio img'), r = casa.getBoundingClientRect(), de = meio(), lado = canvas.offsetWidth;
    const ate = { x: r.x + r.width / 2, y: r.y + r.height * .52, e: r.width / (lado * .9) };
    const sobe = ate.y < de.y, quadros = Array.from({ length: 25 }, (_, i) => {
        const k = i / 24, m = k * k * (3 - 2 * k);
        return { transform: lugar(de.x + (ate.x - de.x) * m, de.y + (ate.y - de.y) * m - Math.sin(k * Math.PI) * (sobe ? 34 : 130), 1 + (ate.e - 1) * m, Math.sin(k * Math.PI) * -14) };
    });
    raiz.classList.replace('abrindo', 'chegando');
    await animar(canvas, quadros, { duration: 720, easing: 'linear' });
    raiz.classList.add('na-barra');
    casa.animate([{ scale: '1.35 .7' }, { scale: '.85 1.2' }, { scale: '1' }], { duration: 420, easing: 'ease-out' });
}

// O do topo aparece torto na beirada direita, olha em volta e salta
export async function espiar() {
    const alvo = document.querySelector('.mascote'), r = alvo.getBoundingClientRect();
    if (!titular || !alvo.closest('.vaga') || r.bottom < 0 || r.top > innerHeight) return;
    const fora = innerWidth - r.x - r.width / 2, x = fora - r.width * .2, y = -r.height * .12;
    const pose = (dx, dy, g, e = 1) => `translate(${dx}px, ${dy}px) rotate(${g}deg) scale(${e})`;
    titular.humor('espiando');
    alvo.style.transform = pose(fora + r.width, y, -20);
    raiz.classList.add('espiando');
    await animar(alvo, [{ transform: pose(fora + r.width, y, -20) }, { transform: pose(x, y, -38) }], { duration: 560, easing: 'cubic-bezier(.2, 1.3, .4, 1)' });
    await espera(950);
    await animar(alvo, [{ transform: pose(x, y, -38) }, { transform: pose(x + r.width * .08, y + 14, -44, .95) }], { duration: 200, easing: 'ease-in' });
    titular.humor('alegre');
    const de = x + r.width * .08, quadros = Array.from({ length: 25 }, (_, i) => {
        const k = i / 24, m = 1 - (1 - k) ** 1.6;
        return { transform: pose(de * (1 - m), (y + 14) * (1 - k) - Math.sin(k * Math.PI) * r.height * .34, -44 * (1 - k) + Math.sin(k * Math.PI) * 10) };
    });
    alvo.style.transform = '';
    await alvo.animate(quadros, { duration: 720 }).finished;
    for (const a of alvo.getAnimations()) a.cancel();
    titular.pousar(1.4);
    titular.humor('normal');
}

async function abrir() {
    const estado = carregar(), apressar = () => { pressa = true; };
    const segurar = e => e.preventDefault();
    addEventListener('pointerdown', apressar);
    addEventListener('keydown', apressar);
    addEventListener('wheel', segurar, { passive: false });
    addEventListener('touchmove', segurar, { passive: false });
    const ator = calmo ? null : criarMascote(canvas, { atento: false, olhar: [.6, 0] });
    try {
        if (ator) {
            await vir(ator, estado);
            await crescer(ator);
            await irParaBarra();
        } else {
            while (estado.feito < .999) { conta.textContent = Math.round(estado.feito * 100); await espera(60); }
        }
    } finally {
        raiz.classList.remove('abrindo');
        raiz.classList.add('na-barra');
        ator?.sair();
        removeEventListener('pointerdown', apressar);
        removeEventListener('keydown', apressar);
        removeEventListener('wheel', segurar);
        removeEventListener('touchmove', segurar);
    }
    if (ator) await espiar();
    raiz.classList.remove('chegando', 'espiando', 'na-barra');
    acompanhar();
}
if (raiz.classList.contains('abrindo')) abrir();
