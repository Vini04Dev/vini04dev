// As miniaturas dos sites são gravações da página de verdade. Cada uma toca uma vez, quando a carta está
// inteira na tela, e no fim volta para a imagem de capa
import { calmo } from './calmo.js';

export function criarMiniatura(carta) {
    const quadro = carta.querySelector('picture'), nome = quadro.dataset.video;
    if (calmo || !nome || navigator.connection?.saveData) return () => {};
    let video, espera, naVez = false, tocou = false;

    // O arquivo vem inteiro antes de tocar, para não parar no meio esperando a rede
    async function preparar() {
        const larga = quadro.offsetWidth * Math.min(devicePixelRatio, 2) > 800;
        const resposta = await fetch(`/vini04dev/video/${nome}${larga ? '' : '-p'}.mp4`).catch(() => null);
        if (!resposta?.ok) return;
        const endereco = URL.createObjectURL(await resposta.blob());
        video = document.createElement('video');
        Object.assign(video, { muted: true, playsInline: true, preload: 'auto', src: endereco });
        video.setAttribute('aria-hidden', 'true');
        video.tabIndex = -1;
        // Só cobre a capa quando já tem o que mostrar
        video.addEventListener('loadeddata', () => { quadro.append(video); tocar(); }, { once: true });
        video.addEventListener('ended', () => { tocou = true; video.classList.add('fim'); });
        video.addEventListener('transitionend', () => { video.remove(); URL.revokeObjectURL(endereco); });
    }
    function tocar() {
        clearTimeout(espera);
        if (tocou || !video?.isConnected) return;
        if (!naVez) return video.pause();
        // Quem só está passando não dispara a gravação
        espera = setTimeout(() => video.play().catch(erro => { if (erro.name === 'NotAllowedError') { tocou = true; video.remove(); } }), 120);
    }
    const olheiro = new IntersectionObserver(avisos => {
        if (!avisos.at(-1).isIntersecting) return;
        olheiro.disconnect();
        preparar();
    }, { rootMargin: '150% 0%' });
    olheiro.observe(carta);
    return agora => { if (agora !== naVez) { naVez = agora; tocar(); } };
}
