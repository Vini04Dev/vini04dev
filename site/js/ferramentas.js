// Pílulas de tecnologia com peso: caem, empilham e podem ser arremessadas.
// Cada uma é um bastão com duas pontas; as colisões são entre bastões de cantos redondos
const caixa = document.querySelector('.caixa'), pilulas = [...caixa.querySelectorAll('button')];
const nome = document.querySelector('.uso b'), onde = document.querySelector('.uso span');
let escolhida = pilulas[0];

function escolher(p) {
    escolhida.setAttribute('aria-pressed', false);
    escolhida = p;
    p.setAttribute('aria-pressed', true);
    nome.textContent = p.textContent;
    onde.textContent = p.dataset.onde;
}
for (const p of pilulas) {
    p.addEventListener('click', () => escolher(p));
    p.addEventListener('focus', () => { if (p.matches(':focus-visible')) escolher(p); });
}
addEventListener('idioma', () => escolher(escolhida));
escolher(escolhida);

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const PASSO = 1 / 120, GRAVIDADE = 2600;
    let L = 0, A = 0, corpos = [], rodando = false, antes = 0, sobra = 0, quieto = 0, mexeu = 0, mao = null;
    caixa.classList.add('solta');

    const ponta = (x, y) => ({ x, y, ax: x, ay: y });
    function medir() {
        const largura = caixa.clientWidth;
        if (largura === L) return;
        L = largura; A = caixa.clientHeight;
        // Solta de cima, em fileiras, para não nascerem umas dentro das outras
        let x = 0, y = -40;
        corpos = pilulas.map((el, i) => {
            const w = el.offsetWidth, h = el.offsetHeight, r = h / 2, meio = (w - h) / 2;
            if (x + w > L) { x = (i * 37) % 60; y -= 90; }
            const cx = Math.min(x + w / 2, L - w / 2), torto = (i % 5 - 2) * 9;
            x += w + 14;
            return { el, r: r + 1, w, h, vao: meio * 2, a: ponta(cx - meio, y - torto), b: ponta(cx + meio, y + torto) };
        });
        acordar();
    }
    function acordar() {
        quieto = 0; mexeu = performance.now();
        if (rodando) return;
        rodando = true; antes = performance.now(); sobra = 0;
        requestAnimationFrame(quadro);
    }
    // Ponto de cada bastão mais perto do outro
    function perto(p, q) {
        const d1x = p.b.x - p.a.x, d1y = p.b.y - p.a.y, d2x = q.b.x - q.a.x, d2y = q.b.y - q.a.y, rx = p.a.x - q.a.x, ry = p.a.y - q.a.y;
        const a = d1x * d1x + d1y * d1y || 1e-6, e = d2x * d2x + d2y * d2y || 1e-6, f = d2x * rx + d2y * ry, c = d1x * rx + d1y * ry, b = d1x * d2x + d1y * d2y;
        const lim = v => Math.max(0, Math.min(1, v)), den = a * e - b * b;
        let s = den > 1e-4 * a * e ? lim((b * f - c * e) / den) : .5, t = (b * s + f) / e;
        if (t < 0) { t = 0; s = lim(-c / a); } else if (t > 1) { t = 1; s = lim((b - c) / a); }
        return [s, t];
    }
    const empurrar = (c, k, x, y) => {
        const n = (1 - k) ** 2 + k * k, u = (1 - k) / n, v = k / n;
        c.a.x += x * u; c.a.y += y * u; c.b.x += x * v; c.b.y += y * v;
    };
    function resolver() {
        for (const c of corpos) {
            // O bastão não estica
            const dx = c.b.x - c.a.x, dy = c.b.y - c.a.y, d = Math.hypot(dx, dy) || 1, f = (d - c.vao) / d / 2;
            c.a.x += dx * f; c.a.y += dy * f; c.b.x -= dx * f; c.b.y -= dy * f;
        }
        for (let i = 0; i < corpos.length; i++) for (let j = i + 1; j < corpos.length; j++) {
            const p = corpos[i], q = corpos[j], alcance = p.r + q.r;
            if (Math.min(p.a.y, p.b.y) - Math.max(q.a.y, q.b.y) > alcance || Math.min(q.a.y, q.b.y) - Math.max(p.a.y, p.b.y) > alcance) continue;
            const [s, t] = perto(p, q);
            const x = p.a.x + (p.b.x - p.a.x) * s - q.a.x - (q.b.x - q.a.x) * t, y = p.a.y + (p.b.y - p.a.y) * s - q.a.y - (q.b.y - q.a.y) * t;
            const d = Math.hypot(x, y) || .01;
            if (d >= alcance) continue;
            const f = (alcance - d) / d * .46;
            empurrar(p, s, x * f, y * f); empurrar(q, t, -x * f, -y * f);
        }
        if (mao) {
            const { c, k } = mao, x = c.a.x + (c.b.x - c.a.x) * k, y = c.a.y + (c.b.y - c.a.y) * k;
            empurrar(c, k, (mao.x - x) * .3, (mao.y - y) * .3);
        }
        for (const c of corpos) for (const p of [c.a, c.b]) {
            if (p.y > A - c.r) { p.y = A - c.r; p.ax += (p.x - p.ax) * .12; }
            p.x = Math.max(c.r, Math.min(L - c.r, p.x));
        }
    }
    function quadro(agora) {
        sobra += Math.min(.04, (agora - antes) / 1000);
        antes = agora;
        let maior = 0;
        for (; sobra >= PASSO; sobra -= PASSO) {
            for (const c of corpos) for (const p of [c.a, c.b]) {
                // O atrito do ar acalma a pilha; o limite evita que uma atravesse a outra
                const freio = Math.hypot(p.x - p.ax, p.y - p.ay) < .4 ? .75 : .992;
                const vx = Math.max(-26, Math.min(26, (p.x - p.ax) * freio)), vy = Math.max(-26, Math.min(26, (p.y - p.ay) * freio));
                p.ax = p.x; p.ay = p.y;
                p.x += vx; p.y += vy + GRAVIDADE * PASSO * PASSO;
            }
            for (let i = 0; i < 6; i++) resolver();
        }
        for (const c of corpos) {
            // A pílula é igual dos dois lados: se tombou de vez, o texto vira para continuar legível
            const lado = c.b.x - c.a.x;
            if (Math.abs(lado) > c.vao * .2) c.virada = lado < 0;
            const giro = Math.atan2(c.b.y - c.a.y, lado) + (c.virada ? Math.PI : 0);
            const x = (c.a.x + c.b.x) / 2 - c.w / 2, y = (c.a.y + c.b.y) / 2 - c.h / 2;
            maior = Math.max(maior, Math.abs(x - c.x), Math.abs(y - c.y), Math.abs(giro - c.giro) * c.w / 2);
            if (c.x === undefined) maior = 9;
            Object.assign(c, { x, y, giro });
            c.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${giro.toFixed(4)}rad)`;
        }
        // Assentada, a conta para e não gasta nada. Fora da tela ela termina de cair antes de parar
        quieto = maior < .25 && !mao ? quieto + 1 : 0;
        rodando = quieto < 40 && (mao || agora - mexeu < 9000);
        if (rodando) requestAnimationFrame(quadro);
    }

    // Pegar, arrastar e arremessar. No toque, só o arrasto de lado pega a pílula; para cima e para baixo a página rola
    caixa.addEventListener('pointerdown', e => {
        const c = corpos.find(c => c.el === e.target);
        if (!c || e.button) return;
        const r = caixa.getBoundingClientRect(), x = e.clientX - r.x, y = e.clientY - r.y, dx = c.b.x - c.a.x, dy = c.b.y - c.a.y;
        mao = { c, x, y, k: Math.max(0, Math.min(1, ((x - c.a.x) * dx + (y - c.a.y) * dy) / (dx * dx + dy * dy || 1))) };
        c.el.setPointerCapture(e.pointerId);
        acordar();
    });
    caixa.addEventListener('pointermove', e => {
        if (!mao) return;
        const r = caixa.getBoundingClientRect();
        mao.x = e.clientX - r.x; mao.y = Math.min(A, e.clientY - r.y);
        acordar();
    });
    for (const fim of ['pointerup', 'pointercancel']) caixa.addEventListener(fim, () => { mao = null; });

    new IntersectionObserver(avisos => {
        if (avisos.at(-1).isIntersecting) document.fonts.ready.then(medir);
    }, { threshold: .3 }).observe(caixa);
    addEventListener('resize', () => { if (corpos.length) medir(); });
}
