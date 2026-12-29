// As miniaturas dos sites andam junto com a rolagem: cada uma é uma gravação da página de verdade, em quadros.
// O arquivo é uma lista de imagens: quantas são, o tamanho de cada uma e, em seguida, elas
import { calmo } from './calmo.js';

// Quantas imagens ficam abertas atrás e à frente da atual
const ATRAS = 5, FRENTE = 14;
export function criarMiniatura(carta) {
    const quadro = carta.querySelector('picture'), nome = quadro.dataset.quadros;
    if (calmo || !nome || navigator.connection?.saveData) return () => {};
    const canvas = document.createElement('canvas'), tela = canvas.getContext('2d'), prontas = new Map();
    let imagens = [], alvo = 0, lugar = 0, feito = '', rumo = 1, antes = 0, andando = false, pedido = false;
    canvas.setAttribute('aria-hidden', 'true');

    async function abrir(i) {
        if (prontas.has(i) || !imagens[i]) return;
        prontas.set(i, null);
        const imagem = await createImageBitmap(imagens[i]).catch(() => null);
        // Enquanto abria, a rolagem pode ter passado longe
        if (!prontas.has(i)) return imagem?.close();
        prontas.set(i, imagem);
        if (!andando) pintar();
    }
    // Entre um quadro e outro os dois se misturam, e o movimento não anda aos trancos
    function pintar() {
        let i = Math.floor(lugar), mistura = lugar - i;
        if (!prontas.get(i)) {
            mistura = 0;
            i = [...prontas].filter(([, imagem]) => imagem).reduce((m, [k]) => Math.abs(k - lugar) < Math.abs(m - lugar) ? k : m, Infinity);
            if (i === Infinity) return;
        }
        const imagem = prontas.get(i), seguinte = mistura > .02 ? prontas.get(i + 1) : null, este = i + (seguinte ? mistura.toFixed(2) : '');
        if (este === feito) return;
        feito = este;
        if (canvas.width !== imagem.width) { canvas.width = imagem.width; canvas.height = imagem.height; }
        tela.globalAlpha = 1;
        tela.drawImage(imagem, 0, 0);
        if (seguinte) { tela.globalAlpha = mistura; tela.drawImage(seguinte, 0, 0); }
        if (!canvas.isConnected) quadro.append(canvas);
    }
    function separar() {
        const i = Math.round(lugar), de = i - (rumo > 0 ? ATRAS : FRENTE), ate = i + (rumo > 0 ? FRENTE : ATRAS);
        for (const [k, imagem] of prontas) if (k < de - 2 || k > ate + 2) { imagem?.close(); prontas.delete(k); }
        for (let d = 0; d <= FRENTE; d++) for (const k of [i + d, i - d]) if (k >= de && k <= ate) abrir(k);
    }
    // A roda do mouse anda em degraus; a gravação desliza de um até o outro e para em um quadro inteiro
    function passo(agora) {
        const falta = alvo - lugar;
        lugar = Math.abs(falta) < .02 || Math.abs(falta) > 60 ? alvo : lugar + falta * (1 - Math.exp(-Math.min(.05, (agora - antes) / 1000) * 9));
        antes = agora;
        separar();
        pintar();
        andando = lugar !== alvo;
        if (andando) requestAnimationFrame(passo);
    }
    function andar(k) {
        const novo = Math.round(k * (imagens.length - 1));
        if (novo !== alvo) rumo = Math.sign(novo - alvo);
        alvo = novo;
        if (andando) return;
        andando = true;
        antes = performance.now();
        requestAnimationFrame(passo);
    }
    async function buscar() {
        if (pedido) return;
        pedido = true;
        const larga = quadro.offsetWidth * Math.min(devicePixelRatio, 2) > 640;
        try {
            const resposta = await fetch(`/img/quadros/${nome}${larga ? '' : '-p'}.bin`);
            if (!resposta.ok) return;
            const dados = await resposta.arrayBuffer(), total = new DataView(dados).getUint32(0, true), tamanhos = new Uint32Array(dados, 4, total);
            let onde = 4 + total * 4;
            imagens = Array.from(tamanhos, t => {
                onde += t;
                return new Blob([new Uint8Array(dados, onde - t, t)], { type: 'image/webp' });
            });
            andar(parseFloat(carta.passeio) || 0);
        } catch { /* sem a gravação, fica a imagem parada */ }
    }
    new IntersectionObserver(avisos => { if (avisos.at(-1).isIntersecting) buscar(); }, { rootMargin: '160% 0%' }).observe(carta);
    return k => { if (imagens.length) andar(k); };
}
