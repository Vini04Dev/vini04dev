import { contribuicoes } from '../../contribuicoes.mjs';

// /api/github na Cloudflare: consulta o GitHub no máximo uma vez a cada 10 minutos
export async function onRequestGet({ request, waitUntil }) {
    const guardadas = caches.default, chave = new Request(new URL('/api/github', request.url));
    const pronta = await guardadas.match(chave);
    if (pronta) return pronta;
    try {
        const dados = await contribuicoes();
        const resposta = Response.json({ ...dados, em: new Date().toISOString() }, { headers: { 'Cache-Control': 'public, max-age=600' } });
        waitUntil(guardadas.put(chave, resposta.clone()));
        return resposta;
    } catch {
        return new Response(null, { status: 502 });
    }
}
