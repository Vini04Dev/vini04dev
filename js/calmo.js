// Movimento desligado: pelo sistema ou pelo botão do rodapé, que vale também na próxima visita
let escolha = null;
try { escolha = localStorage.calmo; } catch { /* navegação privada */ }
export const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches || escolha === '1';

const botao = document.querySelector('.pausar');
document.documentElement.classList.toggle('calmo', calmo);
// As páginas da marca usam o mascote, mas não têm o botão
if (botao) {
    // Se quem pede menos movimento é o próprio sistema, não há o que ligar
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) botao.hidden = true;
    botao.setAttribute('aria-pressed', calmo);
    botao.addEventListener('click', () => {
        try {
            localStorage.calmo = calmo ? '0' : '1';
            sessionStorage.semAbertura = 1;
        } catch { return; }
        location.reload();
    });
}
