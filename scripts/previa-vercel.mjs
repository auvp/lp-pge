// Gera previa/index.html (pge.html numa página limpa), para revisão interna na Vercel.
// Uso: node scripts/previa-vercel.mjs && vercel deploy previa
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const raiz = new URL("../", import.meta.url);

const pagina = (bloco, video) => `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta name="description" content="Prévia interna da página do PGE, Programa de Governança Empresarial da XR Advisor.">
<link rel="icon" href="data:,">
<title>Prévia PGE</title>
<style>body { margin: 0; }</style>
${video ? '<script>window.PGE_VIDEO_TESTE = "/video.mp4";</script>\n' : ""}</head>
<body>
${bloco}
</body>
</html>
`;

const bloco = await readFile(new URL("pge.html", raiz), "utf8");
await mkdir(new URL("previa/", raiz), { recursive: true });

// Enquanto não há vídeo no YouTube, a prévia leva a cópia leve do arquivo local
const destino = new URL("previa/video.mp4", raiz);
await rm(destino, { force: true });
let video = false;
if (/videoYoutube: ""/.test(bloco)) {
  video = await copyFile(new URL("video/pge-hero-previa.mp4", raiz), destino).then(() => true, () => false);
  if (!video) console.warn("Sem video/pge-hero-previa.mp4: a seção da VSL não aparece na prévia.");
}

await writeFile(new URL("previa/index.html", raiz), pagina(bloco, video));
console.log("Gerado:", fileURLToPath(new URL("previa/index.html", raiz)));
await writeFile(new URL("previa/robots.txt", raiz), "User-agent: *\nDisallow: /\n");
