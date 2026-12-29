// Escreve e apaga as palavras da apresentação, como quem digita
const alvo = document.querySelector('.escrita');
const ler = i => document.querySelectorAll('.palavras span')[i].textContent + '.', total = document.querySelectorAll('.palavras span').length;
let vez = 0;
const espera = ms => new Promise(pronto => setTimeout(pronto, ms));

alvo.textContent = ler(0);
alvo.classList.add('parada');

async function escrever() {
    while (document.documentElement.classList.contains('abrindo')) await espera(200);
    for (;;) {
        await espera(2400);
        while (document.hidden) await espera(500);
        alvo.classList.remove('parada');
        for (let n = alvo.textContent.length; n >= 0; n--) { alvo.textContent = alvo.textContent.slice(0, n); await espera(26); }
        await espera(260);
        vez = (vez + 1) % total;
        for (const letra of ler(vez)) { alvo.textContent += letra; await espera(48 + Math.random() * 55); }
        alvo.classList.add('parada');
    }
}
// Trocou o idioma: mostra a mesma frase na outra língua
addEventListener('idioma', () => { alvo.textContent = ler(vez); });
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) escrever();
