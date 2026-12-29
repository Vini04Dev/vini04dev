// Passar por uma tecnologia, ou tocar nela, mostra para que ela foi usada
for (const area of document.querySelectorAll('.area')) {
    const aviso = area.querySelector('p');
    let fixa = null;
    const dizer = b => { aviso.textContent = b?.dataset.uso ?? ''; };
    for (const botao of area.querySelectorAll('button')) {
        botao.addEventListener('pointerenter', () => dizer(botao));
        botao.addEventListener('pointerleave', () => dizer(fixa));
        botao.addEventListener('focus', () => dizer(botao));
        botao.addEventListener('blur', () => dizer(fixa));
        botao.addEventListener('click', () => {
            fixa?.classList.remove('aqui');
            fixa = fixa === botao ? null : botao;
            fixa?.classList.add('aqui');
            dizer(fixa);
        });
    }
    addEventListener('idioma', () => dizer(fixa));
}
