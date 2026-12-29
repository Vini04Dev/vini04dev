// Alterna entre tema escuro e claro e lembra a escolha
const raiz = document.documentElement, botao = document.querySelector('.tema');
const cor = document.querySelector('meta[name=theme-color]');

function mostrar() {
    const claro = raiz.dataset.tema === 'claro';
    botao.setAttribute('aria-pressed', claro);
    cor.content = claro ? '#eceff3' : '#08090b';
}
botao.addEventListener('click', () => {
    raiz.dataset.tema = raiz.dataset.tema === 'claro' ? 'escuro' : 'claro';
    try { localStorage.tema = raiz.dataset.tema; } catch { /* navegação privada */ }
    mostrar();
});
mostrar();
