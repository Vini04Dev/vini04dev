// Alterna entre tema escuro e claro e lembra a escolha
const raiz = document.documentElement, botao = document.querySelector('.tema');
const cor = document.querySelector('meta[name=theme-color]');

function mostrar() {
    const claro = raiz.dataset.tema === 'claro';
    botao.setAttribute('aria-pressed', claro);
    cor.content = claro ? '#eceff3' : '#08090b';
}
function trocar() {
    raiz.dataset.tema = raiz.dataset.tema === 'claro' ? 'escuro' : 'claro';
    try { localStorage.tema = raiz.dataset.tema; } catch { /* navegação privada */ }
    mostrar();
}
// O tema novo se abre em círculo a partir do botão
botao.addEventListener('click', async () => {
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return trocar();
    const r = botao.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    raiz.classList.add('virando');
    const passagem = document.startViewTransition(trocar);
    try {
        await passagem.ready;
        raiz.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] }, { duration: 700, easing: 'cubic-bezier(.5, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' });
        await passagem.finished;
    } catch { /* outra troca começou antes de esta terminar */ }
    raiz.classList.remove('virando');
});
mostrar();
