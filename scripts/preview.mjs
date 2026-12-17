// Prévia local do pge.html: simula a página Canvas do Elementor (só body vazio + o bloco colado)
// e oferece um webhook de teste em /webhook-teste. Uso: node scripts/preview.mjs
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { readFile, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const arquivo = fileURLToPath(new URL("../pge.html", import.meta.url));
// Cópia leve da VSL, só para a prévia (fora do Git); no site, vale CONFIG.videoYoutube
const arquivoVideo = fileURLToPath(new URL("../video/pge-hero-previa.mp4", import.meta.url));
const porta = Number(process.env.PORT ?? 3001);

const casca = (bloco) => `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Prévia PGE</title>
<style>
  /* Estilos típicos de tema WordPress, para conferir se o #pge resiste a eles */
  body { margin: 0; font-family: Georgia, serif; color: #333; }
  h1, h2, h3 { color: purple; font-family: Georgia, serif; text-transform: uppercase; margin: 1em 0; }
  a { color: green; }
  button, input, select { border: 3px solid red; background: yellow; padding: 20px; }
  p { margin-bottom: 2em; }
  .elementor-widget-container { max-width: 100%; }
</style>
<script>window.PGE_WEBHOOK_TESTE = "/webhook-teste"; window.PGE_VIDEO_TESTE = "/video.mp4";</script>
</head>
<body>
<div class="elementor-widget-container">
${bloco}
</div>
</body>
</html>`;

createServer(async (req, res) => {
  if (req.method === "POST" && req.url === "/webhook-teste") {
    let corpo = "";
    for await (const parte of req) corpo += parte;
    // Responde como o scripts/google-sheets.gs: descarta o que vier com o campo anti-spam
    const dados = Object.fromEntries(new URLSearchParams(corpo));
    console.log(dados.site ? "[webhook-teste] descartado (anti-spam)" : "[webhook-teste]", dados);
    res.writeHead(200, { "Content-Type": "application/json" }).end('{"ok":true}');
    return;
  }
  if (req.url === "/video.mp4") {
    const info = await stat(arquivoVideo).catch(() => null);
    if (!info) return void res.writeHead(404).end();
    // Responde por faixas para o player conseguir avançar e voltar
    const faixa = /^bytes=(\d+)-(\d*)/.exec(req.headers.range ?? "");
    const inicio = faixa ? Number(faixa[1]) : 0;
    const fim = faixa?.[2] ? Math.min(Number(faixa[2]), info.size - 1) : info.size - 1;
    if (inicio > fim) return void res.writeHead(416, { "Content-Range": `bytes */${info.size}` }).end();
    res.writeHead(faixa ? 206 : 200, {
      "Content-Type": "video/mp4",
      "Accept-Ranges": "bytes",
      "Content-Length": fim - inicio + 1,
      ...(faixa && { "Content-Range": `bytes ${inicio}-${fim}/${info.size}` }),
    });
    const leitura = createReadStream(arquivoVideo, { start: inicio, end: fim });
    res.on("close", () => leitura.destroy());
    leitura.pipe(res);
    return;
  }
  if (req.url === "/" || req.url?.startsWith("/?")) {
    const bloco = await readFile(arquivo, "utf8");
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }).end(casca(bloco));
    return;
  }
  res.writeHead(404).end();
}).listen(porta, () => console.log(`Prévia em http://localhost:${porta}`));
