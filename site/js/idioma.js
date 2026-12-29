// Troca os textos no lugar, sem recarregar: a página continua onde a pessoa estava.
// As duas páginas saem do mesmo modelo, então os textos de uma e de outra vêm na mesma ordem
import { calmo } from './calmo.js';

const raiz = document.documentElement, botao = document.querySelector('.idioma'), paginas = {};
const ATRIBUTOS = ['aria-label', 'alt', 'data-copiado', 'data-selecionado', 'data-vivo', 'data-uso', 'data-contribuicoes'];
const TRECHOS = '.topo, .cena, .palco > article, .janelas article, .github, .area, .artigo, .trajetoria li, .saberes > div, .contato';
const buscar = url => paginas[url] ??= fetch(url).then(r => r.ok ? r.text() : Promise.reject(r.status)).then(t => new DOMParser().parseFromString(t, 'text/html'));

function textos(pagina) {
    const lista = [], nos = pagina.createTreeWalker(pagina.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (nos.nextNode()) {
        const no = nos.currentNode;
        if (no.nodeType === 3) { if (no.data.trim()) lista.push(no.data.trim()); }
        else for (const a of ATRIBUTOS) if (no.hasAttribute(a)) lista.push(no.getAttribute(a));
    }
    return lista;
}
function trocar(nova, pares) {
    const nos = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    while (nos.nextNode()) {
        const no = nos.currentNode;
        if (no.nodeType === 3) {
            const texto = no.data.trim();
            if (pares.has(texto)) no.data = no.data.replace(texto, () => pares.get(texto));
        } else for (const a of ATRIBUTOS) if (pares.has(no.getAttribute(a))) no.setAttribute(a, pares.get(no.getAttribute(a)));
    }
    const link = nova.querySelector('.idioma');
    for (const a of ['href', 'lang', 'hreflang']) botao.setAttribute(a, link.getAttribute(a));
    raiz.lang = nova.documentElement.lang;
    document.title = nova.title;
    document.querySelector('meta[name=description]').content = nova.querySelector('meta[name=description]').content;
    document.querySelector('.aviso').textContent = document.title;
    dispatchEvent(new Event('idioma'));
}
// O texto muda de tamanho entre as línguas: o trecho do meio da tela fica na mesma altura
function semSairDoLugar(mudar) {
    const meio = innerHeight / 2, noFim = scrollY + innerHeight > raiz.scrollHeight - 4;
    const longe = r => Math.max(r.top - meio, meio - r.bottom, 0);
    const perto = [...document.querySelectorAll(TRECHOS)].map(e => [e, e.getBoundingClientRect()]).filter(([e, r]) => r.height && !e.matches('.passou')).sort((a, b) => longe(a[1]) - longe(b[1]))[0];
    mudar();
    const top = noFim ? raiz.scrollHeight : scrollY + perto[0].getBoundingClientRect().top - perto[1].top;
    scrollTo({ top, behavior: 'instant' });
    dispatchEvent(new Event('resize'));
}

for (const evento of ['pointerenter', 'focus']) botao.addEventListener(evento, () => { buscar(botao.href).catch(() => {}); });
botao.addEventListener('click', async e => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const destino = botao.href;
    try {
        const [atual, nova] = await Promise.all([buscar(location.pathname), buscar(destino)]);
        const de = textos(atual), para = textos(nova);
        if (de.length !== para.length) throw new Error('As páginas não batem');
        const mudar = () => semSairDoLugar(() => trocar(nova, new Map(de.map((t, i) => [t, para[i]]))));
        if (document.startViewTransition && !calmo) await document.startViewTransition(mudar).updateCallbackDone;
        else mudar();
        history.replaceState(null, '', destino);
    } catch {
        // Sem a outra página à mão, vai até ela do jeito comum
        try { sessionStorage.semAbertura = 1; } catch { /* navegação privada */ }
        location.href = destino;
    }
});
