import express, { Request, Response } from "express";
import http from "http";
import path from "path";
import { scrapeUrl } from "./scraper";
import { extrairAnuncios, Anuncio } from "./main";

const app = express();
const PORT = 3000;

app.use(express.json());
// process.cwd() aponta para o diretório onde o comando foi rodado (raiz do projeto)
// funciona tanto com ts-node quanto com node dist/server.js
app.use(express.static(path.join(process.cwd(), "public")));

app.post("/api/buscar", (req: Request, res: Response) => {
  const { query, precoMin, precoMax, kmMax, cor, motor, tipo } = req.body as {
    query?: string;
    precoMin?: number;
    precoMax?: number;
    kmMax?: number;
    cor?: string;
    motor?: string;
    tipo?: string;
  };

  const base =
    "https://www.olx.com.br/autos-e-pecas/carros-vans-e-utilitarios/estado-es";
  const params = new URLSearchParams();
  if (query?.trim()) params.set("q", query.trim());
  if (precoMin) params.set("ps", String(precoMin));
  if (precoMax) params.set("pe", String(precoMax));

  const url = params.toString() ? `${base}?${params}` : base;
  console.log(`[buscar] ${url}`);

  scrapeUrl(url)
    .then((html) => {
      let anuncios: Anuncio[] = extrairAnuncios(html);

      if (kmMax) {
        anuncios = anuncios.filter((a) => {
          const km = parseInt(a.quilometragem.replace(/\D/g, ""), 10);
          return isNaN(km) || km <= Number(kmMax);
        });
      }
      if (cor) {
        anuncios = anuncios.filter(
          (a) => a.cor.toLowerCase() === cor.toLowerCase()
        );
      }
      if (motor) {
        anuncios = anuncios.filter((a) => a.motor === motor);
      }
      if (tipo) {
        anuncios = anuncios.filter(
          (a) => a.tipo.toLowerCase() === tipo.toLowerCase()
        );
      }

      res.json({ sucesso: true, total: anuncios.length, anuncios });
    })
    .catch((err: Error) => {
      console.error("[erro]", err.message);
      res.status(500).json({ sucesso: false, erro: err.message });
    });
});

const server = http.createServer(app);

server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.error(`Porta ${PORT} já está em uso. Encerrando o processo anterior...`);
    process.exit(1);
  } else {
    console.error("[server error]", err.message);
  }
});

server.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
});
