import { mascote } from './companheiro.js';

// O mascote comemora quando alguém copia o e-mail
const botao = document.querySelector('.email button'), email = document.querySelector('.email a');
const rotulo = botao.textContent;
let volta;

botao.addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(email.textContent);
    } catch {
        // Sem permissão para copiar, deixa o e-mail selecionado
        getSelection().selectAllChildren(email);
        return;
    }
    botao.textContent = botao.dataset.copiado;
    mascote?.cutucar();
    clearTimeout(volta);
    volta = setTimeout(() => { botao.textContent = rotulo; }, 2200);
});
