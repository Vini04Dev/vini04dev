// As miniaturas dos sites andam junto com a rolagem: cada uma é uma gravação da página de verdade, em quadros.
// O arquivo é uma lista de imagens: quantas são, o tamanho de cada uma e, em seguida, elas
import { calmo } from './calmo.js';

const PERTO = 5;
export function criarMiniatura(carta) {
    const quadro = carta.querySelector('picture'), nome = quadro.dataset.quadros;
    if (calmo || !nome || navigator.connection?.saveData) return () => {};
    const canvas = document.createElement('canvas'), tela = canvas.getContext('2d'), prontas = new Map();
    let imagens = [], alvo = 0, feito = -1, pedido = false;
    canvas.setAttribute('aria-hidden', 'true');

    async function abrir(i) {
        if (prontas.has(i) || !imagens[i]) return;
        prontas.set(i, null);
        const imagem = await createImageBitmap(imagens[i]).catch(() => null);
        // Enquanto abria, a rolagem pode ter passado longe
        if (!prontas.has(i)) return imagem?.close();
        prontas.set(i, imagem);
        pintar();
    }
    function pintar() {
        let melhor = -1;
        for (const [i, imagem] of prontas) if (imagem && (melhor < 0 || Math.abs(i - alvo) < Math.abs(melhor - alvo))) melhor = i;
        if (melhor < 0 || melhor === feito) return;
        const imagem = prontas.get(melhor);
        if (canvas.width !== imagem.width) { canvas.width = imagem.width; canvas.height = imagem.height; }
        tela.drawImage(imagem, 0, 0);
        feito = melhor;
        if (!canvas.isConnected) quadro.append(canvas);
    }
    // Só ficam abertas as imagens em volta da atual
    function andar(k) {
        alvo = Math.round(k * (imagens.length - 1));
        for (const [i, imagem] of prontas) if (Math.abs(i - alvo) > PERTO + 2 && i !== feito) { imagem?.close(); prontas.delete(i); }
        for (let d = 0; d <= PERTO; d++) { abrir(alvo + d); if (d) abrir(alvo - d); }
        pintar();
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
