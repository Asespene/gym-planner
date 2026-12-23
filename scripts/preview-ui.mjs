import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const previewOutDir = path.join(rootDir, ".agents/previews");

function parseArgs(argv) {
  const opts = {
    route: "/dev/preview",
    name: null,
    width: 360,
    height: 800,
    port: 8089,
    url: null,
    selector: null,
    cards: true,
    fullPage: true,
    waitMs: 1200,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--route" && argv[i + 1]) opts.route = argv[++i];
    else if (arg === "--name" && argv[i + 1]) opts.name = argv[++i];
    else if (arg === "--width" && argv[i + 1]) opts.width = Number(argv[++i]);
    else if (arg === "--height" && argv[i + 1]) opts.height = Number(argv[++i]);
    else if (arg === "--port" && argv[i + 1]) opts.port = Number(argv[++i]);
    else if (arg === "--url" && argv[i + 1]) opts.url = argv[++i];
    else if (arg === "--selector" && argv[i + 1]) opts.selector = argv[++i];
    else if (arg === "--wait" && argv[i + 1]) opts.waitMs = Number(argv[++i]);
    else if (arg === "--no-cards") opts.cards = false;
    else if (arg === "--no-full-page") opts.fullPage = false;
  }

  if (!opts.name) {
    const cleanRoute = opts.route
      .replace(/^\/+/, "")
      .replace(/[^a-zA-Z0-9_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    opts.name = cleanRoute || "index";
  }

  return opts;
}

async function isServerReady(baseUrl) {
  try {
    const res = await fetch(baseUrl, { signal: AbortSignal.timeout(1500) });
    return res.ok || res.status < 500;
  } catch {
    return false;
  }
}

async function waitForServer(baseUrl, timeoutMs = 90000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isServerReady(baseUrl)) {
      return;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Timed out waiting for Expo web server at ${baseUrl}`);
}

function startExpoWeb(port) {
  const child = spawn(
    "npx",
    ["expo", "start", "--web", "--port", String(port)],
    {
      cwd: rootDir,
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        CI: "1",
        EXPO_NO_TELEMETRY: "1",
        BROWSER: "none",
      },
      detached: true,
    }
  );

  let logs = "";
  child.stdout.on("data", (chunk) => {
    logs += chunk.toString();
  });
  child.stderr.on("data", (chunk) => {
    logs += chunk.toString();
  });

  return {
    child,
    getLogs: () => logs,
    stop: () => {
      try {
        process.kill(-child.pid, "SIGTERM");
      } catch {
        try {
          child.kill("SIGTERM");
        } catch {
          // ignore
        }
      }
    },
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const baseUrl = opts.url ? opts.url.replace(/\/+$/, "") : `http://localhost:${opts.port}`;
  const targetUrl = `${baseUrl}${opts.route.startsWith("/") ? opts.route : `/${opts.route}`}`;

  let server = null;
  if (!(await isServerReady(baseUrl))) {
    console.log(`Starting Expo web server on ${baseUrl}...`);
    server = startExpoWeb(opts.port);
    try {
      await waitForServer(baseUrl);
    } catch (err) {
      server.stop();
      console.error(server.getLogs().slice(-2000));
      throw err;
    }
  } else {
    console.log(`Using running web server at ${baseUrl}`);
  }

  fs.mkdirSync(previewOutDir, { recursive: true });

  const consoleErrors = [];
  const pageErrors = [];
  let browser = null;

  try {
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: { width: opts.width, height: opts.height },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (err) => {
      pageErrors.push(err.message);
    });

    console.log(`Opening ${targetUrl} at ${opts.width}x${opts.height}...`);
    await page.goto(targetUrl, { waitUntil: "networkidle", timeout: 90000 });

    await page
      .waitForSelector('[data-testid="preview-ready"]', { timeout: 15000 })
      .catch(() => {});

    await page.evaluate(async () => {
      if (document.fonts && document.fonts.ready) {
        await document.fonts.ready;
      }
    });

    if (opts.waitMs > 0) {
      await page.waitForTimeout(opts.waitMs);
    }

    const overflow = await page.evaluate(() => {
      const doc = document.documentElement;
      return {
        scrollWidth: doc.scrollWidth,
        clientWidth: doc.clientWidth,
        hasOverflow: doc.scrollWidth > doc.clientWidth + 1,
      };
    });

    const written = [];

    if (opts.selector) {
      const el = page.locator(opts.selector).first();
      const outPath = path.join(previewOutDir, `${opts.name}.png`);
      await el.screenshot({ path: outPath });
      written.push(path.relative(rootDir, outPath));
    } else {
      const fullPath = path.join(previewOutDir, `${opts.name}.png`);
      await page.screenshot({ path: fullPath, fullPage: opts.fullPage });
      written.push(path.relative(rootDir, fullPath));

      if (opts.cards) {
        const cardLocators = page.locator('[data-testid^="preview-card-"]');
        const count = await cardLocators.count();
        for (let i = 0; i < count; i++) {
          const card = cardLocators.nth(i);
          const testId = await card.getAttribute("data-testid");
          if (!testId) continue;
          const cardSlug = testId.replace(/^preview-card-/, "");
          const cardPath = path.join(previewOutDir, `${cardSlug}.png`);
          await card.screenshot({ path: cardPath });
          written.push(path.relative(rootDir, cardPath));
        }
      }
    }

    console.log(`Captured ${written.length} UI preview PNG(s):`);
    for (const file of written) {
      console.log(`  ${file}`);
    }

    if (overflow.hasOverflow) {
      console.warn(
        `WARNING: Horizontal overflow at ${opts.width}dp (scrollWidth=${overflow.scrollWidth}, clientWidth=${overflow.clientWidth})`
      );
    } else {
      console.log(`Layout check (${opts.width}dp): 0 horizontal overflow.`);
    }

    if (consoleErrors.length > 0 || pageErrors.length > 0) {
      console.warn("Runtime warnings/errors detected:");
      for (const e of [...consoleErrors, ...pageErrors]) {
        console.warn(`  - ${e}`);
      }
    } else {
      console.log("Runtime check: 0 console/page errors.");
    }
  } finally {
    if (browser) await browser.close();
    if (server) server.stop();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
