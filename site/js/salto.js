// Ir de um ponto a outro da página. Perto, rola; longe, a tela se desfaz em uma e se refaz na outra,
// sem atravessar correndo tudo o que há no meio
import { calmo } from './calmo.js';

const raiz = document.documentElement;
export function chegar(y) {
    scrollTo({ top: y, behavior: 'instant' });
    dispatchEvent(new Event('salto'));
}
export async function ir(y, sempre = false) {
    y = Math.max(0, Math.min(raiz.scrollHeight - innerHeight, y));
    if (calmo) return chegar(y);
    if (!sempre && Math.abs(y - scrollY) < innerHeight * 1.6) return scrollTo({ top: y, behavior: 'smooth' });
    if (!document.startViewTransition) {
        const main = document.querySelector('main');
        await main.animate({ opacity: [1, 0] }, { duration: 170, fill: 'forwards' }).finished;
        chegar(y);
        main.getAnimations().forEach(a => a.cancel());
        main.animate({ opacity: [0, 1] }, 280);
        return;
    }
    raiz.classList.add('saltando');
    const passagem = document.startViewTransition(() => chegar(y));
    try { await passagem.finished; } catch { /* outro salto começou antes */ }
    raiz.classList.remove('saltando');
}
