import * as fs from "fs";
import * as readline from "readline";

export interface Anuncio {
  titulo: string;
  url: string;
  preco: string;
  localizacao: string;
  quilometragem: string;
  cor: string;
  motor: string;
  tipo: string;
  badges: string[];
  imagem: string;
}

// Navega recursivamente em um objeto buscando uma chave
function findKey<T>(obj: unknown, key: string): T | undefined {
  if (!obj || typeof obj !== "object") return undefined;
  if (key in (obj as Record<string, unknown>)) {
    return (obj as Record<string, unknown>)[key] as T;
  }
  for (const val of Object.values(obj as Record<string, unknown>)) {
    const found = findKey<T>(val, key);
    if (found !== undefined) return found;
  }
  return undefined;
}

interface OlxAd {
  subject?: string;
  title?: string;
  url?: string;
  friendlyUrl?: string;
  price?: string;
  priceValue?: number;
  location?: string;
  images?: { original?: string; originalWebp?: string }[];
  tags?: { label: string }[];
  vehicleTags?: { label: string }[];
  properties?: { name: string; value: string; label?: string }[];
  carSpecificData?: Record<string, unknown>;
}

export function extrairAnuncios(html: string): Anuncio[] {
  // Extrai o bloco __NEXT_DATA__ embutido na página
  const match = html.match(
    /id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/
  );
  if (!match) throw new Error("Bloco __NEXT_DATA__ não encontrado no HTML.");

  const nextData = JSON.parse(match[1]);
  const ads = findKey<OlxAd[]>(nextData, "ads");
  if (!ads || !Array.isArray(ads) || ads.length === 0) {
    throw new Error("Lista de anúncios não encontrada no __NEXT_DATA__.");
  }

  return ads.map((ad) => {
    const props: Record<string, string> = {};
    (ad.properties ?? []).forEach((p) => {
      props[p.name] = p.value;
    });

    const quilometragem = props["mileage"]
      ? `${Number(props["mileage"]).toLocaleString("pt-BR")} km`
      : "";

    const imagem =
      ad.images?.[0]?.originalWebp ??
      ad.images?.[0]?.original ??
      "";

    const badges = [
      ...(ad.tags ?? []).map((t) => t.label),
      ...(ad.vehicleTags ?? []).map((t) => t.label),
    ].filter(Boolean);

    return {
      titulo: ad.subject ?? ad.title ?? "",
      url: ad.url ?? ad.friendlyUrl ?? "",
      preco: ad.price ?? (ad.priceValue ? `R$ ${ad.priceValue}` : ""),
      localizacao: (ad.location ?? "").replace(/ - DDD \d+$/, ""),
      quilometragem,
      cor: props["carcolor"] ?? "",
      motor: props["motorpower"] ?? "",
      tipo: props["cartype"] ?? "",
      badges,
      imagem,
    };
  });
}

async function lerHtmlDeEntrada(): Promise<string> {
  if (process.argv[2]) {
    const caminho = process.argv[2];
    if (!fs.existsSync(caminho)) {
      throw new Error(`Arquivo não encontrado: ${caminho}`);
    }
    return fs.readFileSync(caminho, "utf-8");
  }

  if (process.stdin.isTTY) {
    throw new Error(
      "Uso:\n  npx ts-node main.ts <arquivo.html>\n  cat pagina.html | npx ts-node main.ts"
    );
  }

  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin });
    const linhas: string[] = [];
    rl.on("line", (linha) => linhas.push(linha));
    rl.on("close", () => resolve(linhas.join("\n")));
  });
}

async function main() {
  try {
    const html = await lerHtmlDeEntrada();
    const anuncios = extrairAnuncios(html);
    console.error(`${anuncios.length} anúncio(s) encontrado(s).\n`);
    console.log(JSON.stringify(anuncios, null, 2));
  } catch (err) {
    console.error("Erro:", (err as Error).message);
    process.exit(1);
  }
}

if (require.main === module) main();
