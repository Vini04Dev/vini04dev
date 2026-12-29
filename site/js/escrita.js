// Escreve e apaga as palavras da apresentação, como quem digita
const alvo = document.querySelector('.escrita');
const palavras = [...document.querySelectorAll('.palavras span')].map(s => s.textContent + '.');
const espera = ms => new Promise(pronto => setTimeout(pronto, ms));

alvo.textContent = palavras[0];
alvo.classList.add('parada');

async function escrever() {
    while (document.documentElement.classList.contains('abrindo')) await espera(200);
    for (let i = 1; ; i = (i + 1) % palavras.length) {
        await espera(2400);
        while (document.hidden) await espera(500);
        alvo.classList.remove('parada');
        for (let n = alvo.textContent.length; n >= 0; n--) { alvo.textContent = alvo.textContent.slice(0, n); await espera(26); }
        await espera(260);
        for (const letra of palavras[i]) { alvo.textContent += letra; await espera(48 + Math.random() * 55); }
        alvo.classList.add('parada');
    }
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) escrever();
