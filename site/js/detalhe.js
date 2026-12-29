// O detalhe de cada sistema. Cada um tem endereço próprio (#no-corre), e o voltar do navegador fecha
import { calmo } from './calmo.js';
import { vestir } from './capa.js';
import { iconeDe, placaDe, trazer } from './carrossel.js';

const raiz = document.documentElement, detalhes = [...document.querySelectorAll('.detalhe')];
const pedido = () => detalhes.find(d => '#' + d.id === location.hash);
let aberto = null, porAqui = false;

/* Mapa: as linhas saem da posição real das caixas, na horizontal ou na vertical */
const NS = 'http://www.w3.org/2000/svg';
const criar = (tag, dados, pai) => {
    const el = document.createElementNS(NS, tag);
    for (const k in dados) el.setAttribute(k, dados[k]);
    return pai.appendChild(el);
};
function ligar(mapa) {
    const svg = mapa.querySelector('svg'), base = mapa.getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${base.width} ${base.height}`);
    svg.replaceChildren();
    const caixa = nome => {
        const r = mapa.querySelector(`[data-no="${nome}"]`).getBoundingClientRect();
        return { x: r.x - base.x, y: r.y - base.y, l: r.width, a: r.height };
    };
    const emPe = getComputedStyle(mapa).flexDirection === 'column';
    mapa.dataset.ligacoes.split('; ').forEach((texto, i) => {
        const [, de, para, rotulo] = texto.match(/^(\w+)>(\w+)(?::(.+))?$/), a = caixa(de), b = caixa(para);
        const juntos = emPe ? Math.abs(a.y - b.y) < 9 : Math.abs(a.x + a.l / 2 - b.x - b.l / 2) < 9;
        // Entre colunas a linha corre no sentido do mapa; na mesma coluna, vai direto
        const vertical = emPe !== juntos;
        let p, q;
        if (vertical) {
            const s = b.y > a.y ? 1 : 0;
            p = [a.x + a.l / 2, a.y + a.a * s]; q = [b.x + b.l / 2, b.y + b.a * (1 - s)];
        } else {
            const s = b.x > a.x ? 1 : 0;
            p = [a.x + a.l * s, a.y + a.a / 2]; q = [b.x + b.l * (1 - s), b.y + b.a / 2];
        }
        const meio = vertical ? (p[1] + q[1]) / 2 : (p[0] + q[0]) / 2;
        const d = vertical ? `M${p}C${p[0]},${meio} ${q[0]},${meio} ${q}` : `M${p}C${meio},${p[1]} ${meio},${q[1]} ${q}`;
        const g = criar('g', { 'data-de': de, 'data-para': para }, svg);
        criar('path', { d }, g);
        if (!calmo) criar('path', { d, class: 'pulso', pathLength: 1, style: `animation-delay: ${(i * .55 - 6).toFixed(2)}s` }, g);
        if (rotulo) {
            const t = criar('text', { x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2 }, g);
            t.textContent = rotulo;
        }
    });
}
const vigia = new ResizeObserver(lista => { for (const { target } of lista) if (target.offsetWidth) ligar(target); });

/* Landing: um vídeo com um quadro para cada ponto da rolagem. Quem anda é a mão de quem rola */
function projetar(filme) {
    const visor = filme.parentElement, video = filme.firstElementChild;
    let alvo = 0, feito = -1, vivo = false, chamado = false;
    const ler = () => { alvo = visor.scrollTop / Math.max(1, visor.scrollHeight - visor.clientHeight); };
    visor.addEventListener('scroll', ler, { passive: true });
    let ponto = 0;
    function quadro() {
        if (!vivo) return;
        ponto = calmo ? alvo : ponto + (alvo - ponto) * .16;
        const quando = Math.round(ponto * (video.duration * 30 - 1)) / 30;
        // Só pede o próximo quadro quando o anterior chegou
        if (quando !== feito && !video.seeking) { feito = quando; video.currentTime = quando + .008; }
        requestAnimationFrame(quadro);
    }
    async function carregar() {
        chamado = true;
        try {
            const menor = innerWidth < 860 && filme.dataset.filme.endsWith('carioca-acai') ? '-p' : '';
            const resposta = await fetch(filme.dataset.filme + menor + '.mp4');
            if (!resposta.ok) throw new Error(resposta.status);
            // Inteiro na memória, cada busca responde na hora
            video.src = URL.createObjectURL(await resposta.blob());
            video.preload = 'auto';
            await new Promise((ok, falha) => { video.onloadeddata = ok; video.onerror = falha; video.load(); video.play().then(() => video.pause(), () => {}); });
            video.pause();
            filme.classList.add('pronto');
            if (vivo) requestAnimationFrame(quadro);
        } catch { chamado = false; /* fica a primeira tela */ }
    }
    return {
        abrir() {
            vivo = true;
            visor.scrollTop = 0;
            ponto = alvo = 0;
            feito = -1;
            if (!chamado) carregar(); else if (filme.classList.contains('pronto')) requestAnimationFrame(quadro);
        },
        fechar() { vivo = false; },
    };
}

for (const d of detalhes) {
    const mapa = d.querySelector('.mapa'), filme = d.querySelector('.filme');
    if (filme) d.filme = projetar(filme);
    vigia.observe(mapa);
    // Passar por uma caixa acende só o que se liga a ela
    for (const no of mapa.querySelectorAll('.no')) {
        no.addEventListener('pointerenter', () => {
            const nome = no.dataset.no, ligados = new Set([nome]);
            for (const g of mapa.querySelectorAll('g')) {
                const toca = g.dataset.de === nome || g.dataset.para === nome;
                g.classList.toggle('aceso', toca);
                if (toca) ligados.add(g.dataset.de).add(g.dataset.para);
            }
            for (const outro of mapa.querySelectorAll('.no')) outro.classList.toggle('aceso', ligados.has(outro.dataset.no));
            mapa.classList.add('focado');
        });
        no.addEventListener('pointerleave', () => mapa.classList.remove('focado'));
    }
    d.querySelector('.fechar').addEventListener('click', fechar);
    d.addEventListener('click', e => { if (e.target === d) fechar(); });
    d.addEventListener('cancel', e => { e.preventDefault(); fechar(); });
}

function fechar() {
    // Quem chegou direto pelo endereço continua no site ao fechar
    if (porAqui) history.back();
    else { history.replaceState(null, '', location.pathname + location.search); atualizar(); }
}
// O ícone do carrossel cresce até virar a capa, e volta ao fechar
async function trocar(mudar, de, para) {
    if (calmo || !document.startViewTransition) return mudar();
    raiz.classList.add('abrindo-detalhe');
    // O ícone do carrossel é desenhado no canvas; na passagem quem aparece é a imagem
    for (const el of [de, para]) if (el) el.style.visibility = 'visible';
    if (de) de.style.viewTransitionName = 'sistema';
    const passagem = document.startViewTransition(() => {
        if (de) de.style.viewTransitionName = '';
        mudar();
        if (para) para.style.viewTransitionName = 'sistema';
    });
    try { await passagem.finished; } catch { /* outra troca começou antes */ }
    if (para) para.style.viewTransitionName = '';
    for (const el of [de, para]) if (el) el.style.visibility = '';
    if (!document.querySelector(':active-view-transition')) raiz.classList.remove('abrindo-detalhe');
}
function atualizar() {
    const novo = pedido(), velho = aberto;
    if (novo === velho || (!novo && !velho)) return;
    aberto = novo ?? null;
    const capa = d => d.querySelector('.capa'), visivel = velho && velho.scrollTop < capa(velho).offsetHeight ? capa(velho) : null;
    if (novo) {
        const placa = velho ? visivel : iconeDe(novo.id);
        const mudar = () => {
            velho?.close();
            velho?.filme?.fechar();
            novo.showModal();
            novo.scrollTop = 0;
            novo.querySelector('.visor').scrollTop = 0;
            vestir(capa(novo), novo.id);
            novo.filme?.abrir();
            novo.querySelector('h2').focus({ preventScroll: true });
            trazer(novo.id, true);
        };
        const imagens = [...capa(novo).querySelectorAll('img')].map(i => { i.loading = 'eager'; return i.decode().catch(() => {}); });
        Promise.all(imagens).then(() => { if (aberto === novo) trocar(mudar, placa, capa(novo)); });
    } else {
        const placa = placaDe(velho.id);
        trocar(() => { velho.close(); velho.filme?.fechar(); vestir(null); placa.focus({ preventScroll: true }); }, visivel, iconeDe(velho.id));
    }
}
// Os links para um detalhe trocam só o endereço; a página não rola
document.addEventListener('click', e => {
    const link = e.target.closest('a[href^="#"]'), d = link && detalhes.find(x => '#' + x.id === link.hash);
    if (!d || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    abrir(d.id);
}, true);
function abrir(id) {
    // De um detalhe para o outro o endereço é trocado, e um voltar só já fecha
    if (aberto) history.replaceState(null, '', '#' + id);
    else { history.pushState(null, '', '#' + id); porAqui = true; }
    atualizar();
}
addEventListener('popstate', () => { if (!pedido()) porAqui = false; atualizar(); });
if (pedido()) {
    document.querySelector('.por-dentro').scrollIntoView({ block: 'center', behavior: 'instant' });
    atualizar();
}
document.addEventListener('abrir', e => abrir(e.target.dataset.id));
