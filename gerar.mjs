// Monta as páginas em inglês e português: modelo.html + textos/*.json -> publico/
// node gerar.mjs gera uma vez; com --servir, gera a cada visita em http://localhost:5095
// Com --base=pasta, os endereços apontam para uma pasta do domínio, como no GitHub Pages
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contribuicoes } from './contribuicoes.mjs';
import { meses } from './site/js/calendario.js';

const raiz = fileURLToPath(new URL('.', import.meta.url)), publico = join(raiz, 'publico');

// {{chave}} vira o texto; {{#lista}}...{{/lista}} repete o trecho para cada item
function preencher(trecho, dados, lingua) {
    const ler = chave => {
        if (!(chave in dados)) throw new Error(`Falta "${chave}" em textos/${lingua}.json`);
        return dados[chave];
    };
    return trecho
        .replace(/{{#(\w+)}}([\s\S]*?){{\/\1}}/g, (_, chave, miolo) => ler(chave)
            .map(item => preencher(miolo, typeof item === 'object' ? { ...dados, ...item } : { ...dados, item }, lingua)).join(''))
        .replace(/{{(\w+)}}/g, (_, chave) => ler(chave));
}

function gerar() {
    cpSync(join(raiz, 'site'), publico, { recursive: true });
    const modelo = readFileSync(join(raiz, 'modelo.html'), 'utf8');
    const github = JSON.parse(readFileSync(join(raiz, 'textos/github.json'), 'utf8'));
    for (const lingua of ['en', 'pt']) {
        const textos = JSON.parse(readFileSync(join(raiz, 'textos', lingua + '.json'), 'utf8'));
        // Link com url vazia ainda não tem botão: o site mostra "em breve" até ela ser preenchida
        textos.sites = textos.sites.map(s => {
            const links = s.links.filter(l => l.url);
            return { ...s, links, video: existsSync(join(raiz, `site/video/${s.imagem}.mp4`)) ? s.imagem : '', espera: links.length ? [] : [textos.embreve] };
        });
        // O detalhe de cada sistema aproveita o papel e os links que já estão no projeto
        textos.porDentro = textos.porDentro.map((d, i, todos) => {
            const { papel, links } = textos.sistemas.find(s => s.nome === d.nome), proximo = todos[(i + 1) % todos.length];
            return { papel, ...d, links, proximoId: proximo.id, proximoNome: proximo.nome };
        });
        const dataGithub = new Date(github.dias.at(-1).dia).toLocaleDateString(textos.idioma, { timeZone: 'UTC' });
        const pagina = preencher(modelo, { ...textos, ...github, meses: meses(github.dias, textos.idioma), dataGithub }, lingua);
        const pasta = join(publico, textos.caminho);
        mkdirSync(pasta, { recursive: true });
        writeFileSync(join(pasta, 'index.html'), pagina);
    }
}

// Só os endereços que começam na raiz do site: /img, /js, /video, /api, /pt e a própria raiz
function mudarBase(base) {
    for (const nome of readdirSync(publico, { recursive: true }).filter(n => /\.(html|js|css)$/.test(n))) {
        const arquivo = join(publico, nome);
        writeFileSync(arquivo, readFileSync(arquivo, 'utf8').replace(/((?:href|src|poster|data-filme)="|(?:fetch|url)\(['"`]?)\/(?!\/)/g, `$1/${base}/`));
    }
}

// Começa do zero, para um arquivo tirado do site não continuar publicado
rmSync(publico, { recursive: true, force: true });
gerar();
const base = process.argv.find(a => a.startsWith('--base='))?.slice(7);
if (base) mudarBase(base);
if (process.argv.includes('--servir')) {
    const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.webp': 'image/webp', '.mp4': 'video/mp4' };
    createServer(async (pedido, resposta) => {
        if (pedido.url === '/api/github') {
            const dados = await contribuicoes().catch(() => null);
            if (!dados) return resposta.writeHead(502).end();
            return resposta.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ ...dados, em: new Date() }));
        }
        let caminho = normalize(decodeURIComponent(new URL(pedido.url, 'http://local').pathname));
        if (/[\\/]$/.test(caminho)) {
            try { gerar(); } catch (erro) { return resposta.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' }).end(erro.message); }
            caminho = join(caminho, 'index.html');
        }
        const arquivo = join(publico, caminho);
        if (!arquivo.startsWith(publico) || !existsSync(arquivo) || !extname(arquivo)) return resposta.writeHead(404).end();
        resposta.writeHead(200, { 'Content-Type': TIPOS[extname(arquivo)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
        resposta.end(readFileSync(arquivo));
    }).listen(5095, '127.0.0.1', () => console.log('http://localhost:5095'));
}
