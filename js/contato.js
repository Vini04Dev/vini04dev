import { mascote } from './companheiro.js';

// O mascote comemora quando alguém copia o e-mail
const botao = document.querySelector('.copiar'), email = document.querySelector('.email'), aviso = document.querySelector('.aviso');
let rotulo = '', volta;

botao.addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(email.textContent);
    } catch {
        // Sem permissão para copiar, deixa o e-mail selecionado
        getSelection().selectAllChildren(email);
        aviso.textContent = botao.dataset.selecionado;
        return;
    }
    if (!rotulo) rotulo = botao.textContent;
    aviso.textContent = botao.textContent = botao.dataset.copiado;
    mascote?.cutucar();
    clearTimeout(volta);
    volta = setTimeout(() => { botao.textContent = rotulo; rotulo = ''; }, 2200);
});
addEventListener('idioma', () => { clearTimeout(volta); rotulo = ''; });
