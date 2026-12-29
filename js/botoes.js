// A luz do botão segue o mouse, e ele se inclina um pouco na direção dela
import { calmo } from './calmo.js';

for (const botao of document.querySelectorAll('.botao')) {
    botao.addEventListener('pointermove', e => {
        const r = botao.getBoundingClientRect(), x = e.clientX - r.x, y = e.clientY - r.y;
        botao.style.setProperty('--x', x + 'px');
        botao.style.setProperty('--y', y + 'px');
        if (!calmo && e.pointerType === 'mouse') botao.style.translate = `${(x / r.width - .5) * 8}px ${(y / r.height - .5) * 6}px`;
    });
    botao.addEventListener('pointerleave', () => { botao.style.translate = ''; });
}
