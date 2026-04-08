import puppeteer from "puppeteer";
import * as fs from "fs";

const URL_OLX_BASE =
  "https://www.olx.com.br/autos-e-pecas/carros-vans-e-utilitarios/estado-es";

export async function scrapeUrl(url: string): Promise<string> {
  const browser = await puppeteer.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  try {
    const page = await browser.newPage();

    await page.setUserAgent(
      "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
    );

    console.error(`Acessando: ${url}`);
    await page.goto(url, { waitUntil: "networkidle2", timeout: 30000 });
    await page.waitForSelector("section.olx-adcard", { timeout: 15000 });

    const html = await page.content();
    console.error(`HTML capturado (${html.length} bytes).`);
    return html;
  } finally {
    await browser.close();
  }
}

async function scrape(): Promise<string> {
  return scrapeUrl(URL_OLX_BASE);
}

async function main() {
  try {
    const html = await scrape();


    // Se passou um arquivo de saída como argumento, salva nele
    const arquivo = process.argv[2];
    if (arquivo) {
      fs.writeFileSync(arquivo, html, "utf-8");
      console.error(`HTML salvo em: ${arquivo}`);
    } else {
      // Envia para stdout para pipe direto com main.ts
      process.stdout.write(html);
    }
  } catch (err) {
    console.error("Erro:", (err as Error).message);
    process.exit(1);
  }
}

if (require.main === module) main();
