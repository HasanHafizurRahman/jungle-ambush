import { chromium } from "playwright-core";
import fs from "node:fs/promises";
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_BIN ||
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: [
    "--enable-unsafe-webgpu",
    "--ignore-gpu-blocklist",
    "--enable-unsafe-swiftshader",
  ],
});
try {
  const page = await browser.newPage({
      viewport: { width: 1200, height: 850 },
    }),
    errors = [];
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type()))
      console.log(m.type(), m.text().slice(0, 500));
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  await page.goto(process.env.SCENE_URL || "http://127.0.0.1:5173", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForFunction(() => window.__STAGE__, {}, { timeout: 90000 });
  await page.click("#play");
  await fs.mkdir("qa", { recursive: true });
  for (const [i, name] of ["overview", "trail", "ridge", "strata"].entries()) {
    await page.evaluate((i) => window.__STAGE__.setShot(i), i);
    await page.evaluate(
      () =>
        new Promise((ok) =>
          requestAnimationFrame(() => requestAnimationFrame(ok)),
        ),
    );
    await page.screenshot({
      path: "qa/" + name + ".jpg",
      quality: 88,
      timeout: 90000,
    });
  }
  await page.click("#audio");
  if ((await page.getAttribute("#audio", "aria-pressed")) !== "true")
    throw Error("Audio enable failed");
  await page.click("#audio");
  await page.click("#play");
  console.log(
    await page.evaluate(async () => {
      const r = window.__STAGE__.getRenderer(),
        samples = [];
      let prev = performance.now();
      for (let i = 0; i < 40; i++) {
        await new Promise(requestAnimationFrame);
        const t = performance.now();
        samples.push(t - prev);
        prev = t;
      }
      samples.sort((a, b) => a - b);
      return {
        backend: r.backend.constructor.name,
        medianFrameMs: samples[20],
        render: r.info.render,
      };
    }),
  );
  if (errors.length) throw Error(errors.join("\n"));
} finally {
  await browser.close();
}
