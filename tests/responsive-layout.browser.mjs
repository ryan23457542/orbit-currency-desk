import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";

const BASE_URL = "http://127.0.0.1:4173/";
const VIEWPORTS = [
  { width: 320, height: 640 },
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 600, height: 900 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 }
];
const LANGUAGES = [
  { code: "en", name: "English" },
  { code: "my", name: "Myanmar" },
];
let browser;

before(async () => {
  browser = await chromium.launch({ headless: true });
});

after(async () => {
  await browser?.close();
});

async function startApp(viewport, language, deviceScaleFactor = 1, timezoneId) {
  const context = await browser.newContext({ viewport, deviceScaleFactor, ...(timezoneId ? { timezoneId } : {}) });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
  await page.locator(`[data-language="${language}"]`).click();
  await page.locator("#appShell.ready").waitFor();
  // The app shell becomes ready before the two-frame companion placement pass.
  // Wait for its measured position so geometry checks and screenshots never
  // capture the unsafe CSS fallback corner during the initial transition.
  await page.locator('#virtualCompanionTrigger[data-position-ready="true"]').waitFor({ state: "attached" });
  return { context, page, pageErrors };
}

async function layoutMetrics(page) {
  return page.evaluate(() => {
    const navRect = document.querySelector("#appNav").getBoundingClientRect();
    return {
      viewportWidth: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      bodyWidth: document.body.scrollWidth,
      navLeft: navRect.left,
      navRight: navRect.right,
      activeScreenCount: document.querySelectorAll(".screen.active").length,
      overflowingElements: [...document.querySelectorAll("body *")].map(el => {
        const rect = el.getBoundingClientRect();
        return { tag: el.tagName, id: el.id, className: typeof el.className === "string" ? el.className : "", text: (el.textContent || "").trim().slice(0, 50), left: Math.round(rect.left), right: Math.round(rect.right), width: Math.round(rect.width) };
      }).filter(item => item.width > 0 && (item.left < -1 || item.right > window.innerWidth + 1)).slice(0, 12)
    };
  });
}

test("reflows without page-level horizontal scrolling at supported viewport sizes and languages", async t => {
  for (const viewport of VIEWPORTS) {
    for (const language of LANGUAGES) {
      await t.test(`${viewport.width}x${viewport.height} · ${language.name}`, async () => {
        const { context, page, pageErrors } = await startApp(viewport, language.code);
        try {
          const metrics = await layoutMetrics(page);
          assert.ok(metrics.documentWidth <= metrics.viewportWidth + 1,
            `document overflows horizontally: ${JSON.stringify(metrics)}`);
          assert.ok(metrics.bodyWidth <= metrics.viewportWidth + 1,
            `body overflows horizontally: ${JSON.stringify(metrics)}`);
          assert.ok(metrics.navLeft >= -1 && metrics.navRight <= metrics.viewportWidth + 1,
            `bottom navigation is outside the viewport: ${JSON.stringify(metrics)}`);
          assert.equal(metrics.activeScreenCount, 1);
          assert.deepEqual(pageErrors, []);
        } finally {
          await context.close();
        }
      });
    }
  }
});

test("home tool layout uses compact multi-column cards on phone and tablet widths", async () => {
  for (const width of [360, 390, 430, 600]) {
    const { context, page } = await startApp({ width, height: 844 }, "my");
    try {
      const moneyGroup = page.locator(".home-tool-group").filter({ has: page.locator("[data-go='converter']") });
      const columns = await moneyGroup.locator(".home-actions").evaluate(element =>
        getComputedStyle(element).gridTemplateColumns.split(" ").filter(Boolean).length
      );
      const homeCharacterImage = await page.locator(".home-character img").evaluate(image => ({
        width: image.getBoundingClientRect().width,
        height: image.getBoundingClientRect().height,
        decoded: image.complete && image.naturalWidth > 0
      }));
      assert.ok(homeCharacterImage.width > 0 && homeCharacterImage.width <= 68 &&
        homeCharacterImage.height > 0 && homeCharacterImage.height <= 68 && homeCharacterImage.decoded,
        `home character artwork must stay within its responsive display frame at ${width}px: ${JSON.stringify(homeCharacterImage)}`);
      assert.ok(columns >= 2, `home tools should show at least two columns at ${width}px; got ${columns}`);
      assert.equal(await page.locator(".home-action").count(), 8);
      assert.equal(await page.locator(".home-tool-group").count(), 4);
      assert.deepEqual(await page.locator(".home-tool-group").evaluateAll(groups => groups.map(group => group.dataset.toolGroup)), ["money", "personal", "time", "support"]);
      assert.equal(await moneyGroup.locator(".home-action").count(), 3);
      const personalGroup = page.locator(".home-tool-group").filter({ has: page.locator("[data-go='age']") });
      assert.equal(await personalGroup.locator(".home-action").count(), 2);
    } finally {
      await context.close();
    }
  }
});

test("keeps the interface usable when text is enlarged to 200% at 320 CSS pixels", async t => {
  for (const scale of [2]) {
    for (const language of LANGUAGES) {
      await t.test(`${scale * 100}% text · ${language.name}`, async () => {
        const { context, page } = await startApp({ width: 320, height: 640 }, language.code);
        try {
          await page.addStyleTag({ content: `html { font-size: ${scale * 100}% !important; }` });
          const metrics = await layoutMetrics(page);
          assert.ok(metrics.documentWidth <= metrics.viewportWidth + 1,
            `text enlargement caused horizontal overflow: ${JSON.stringify(metrics)}`);
          assert.ok(metrics.navLeft >= -1 && metrics.navRight <= metrics.viewportWidth + 1,
            `bottom navigation moved outside the viewport: ${JSON.stringify(metrics)}`);
          const converterAction = await page.locator("#homeConverter").boundingBox();
          assert.ok(converterAction && converterAction.width > 0,
            "home converter action is not visible after text enlargement");
        } finally {
          await context.close();
        }
      });
    }
  }
});

test("preserves 320 CSS-pixel reflow across high-density rendering", async t => {
  for (const dpr of [1, 2, 3, 4]) {
    for (const language of LANGUAGES) {
      await t.test(`DPR ${dpr} · ${language.name}`, async () => {
        const { context, page } = await startApp({ width: 320, height: 640 }, language.code, dpr);
        try {
          const metrics = await layoutMetrics(page);
          assert.equal(await page.evaluate(() => window.devicePixelRatio), dpr);
          assert.equal(metrics.viewportWidth, 320);
          assert.ok(metrics.documentWidth <= 321,
            `320 CSS-pixel reflow failed at DPR ${dpr}: ${JSON.stringify(metrics)}`);
          assert.ok(metrics.navLeft >= -1 && metrics.navRight <= 321,
            `bottom navigation is outside the CSS viewport: ${JSON.stringify(metrics)}`);
        } finally {
          await context.close();
        }
      });
    }
  }
});



test("shows a separate interactive 2.5D virtual companion alongside the static character gallery", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    const companion = page.locator("#virtualCompanion");
    const trigger = page.locator("#virtualCompanionTrigger");
    const card = page.locator("#virtualCompanionCard");
    await assert.doesNotReject(() => companion.waitFor({ state: "visible" }));
assert.equal(await page.locator("#virtualCompanionAvatar").getAttribute("src"),
      "assets/characters/Orbi/Orbi.webp");
    const styles = await trigger.evaluate(element => {
      const style = getComputedStyle(element);
      return { position: getComputedStyle(element.parentElement).position, zIndex: getComputedStyle(element.parentElement).zIndex,
        animation: getComputedStyle(element.querySelector("img")).animationName, transform: style.transform,
        borderWidth: style.borderWidth, backgroundColor: style.backgroundColor,
        imageWidth: element.querySelector("img").getBoundingClientRect().width,
        imageHeight: element.querySelector("img").getBoundingClientRect().height };
    });
    assert.equal(styles.position, "fixed");
    assert.ok(Number(styles.zIndex) >= 40);
    assert.equal(styles.animation, "none", "the companion should stay still while idle");
    assert.equal(styles.borderWidth, "0px", "the floating character must not sit inside a circular border");
    assert.equal(styles.backgroundColor, "rgba(0, 0, 0, 0)", "the character trigger must have no enclosing background");
    assert.ok(styles.imageHeight > styles.imageWidth, "the assistant artwork must show a full-body portrait, not a square avatar");
    const roleChecks = [
      { button: '#appNav [data-go="weight"]', role: "guide", image: "Milo.webp" },
      { button: '#appNav [data-go="settings"]', role: "help", image: "Tiko.webp" },
      { button: '#appNav [data-go="home"]', role: "welcome", image: "Orbi.webp" }
    ];
    for (const item of roleChecks) {
      await page.locator(item.button).click();
      await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.positionReady === "true");
      assert.equal(await companion.getAttribute("data-role"), item.role,
        `companion role did not update for ${item.button}`);
      assert.ok((await page.locator("#virtualCompanionAvatar").getAttribute("src")).endsWith(item.image),
        `companion artwork did not update for ${item.button}`);
      const geometry = await trigger.evaluate(element => {
        const r = element.getBoundingClientRect();
        const nav = document.querySelector("#appNav")?.getBoundingClientRect();
        return { right: r.right, bottom: r.bottom, navTop: nav?.top ?? innerHeight };
      });
      assert.ok(geometry.right <= 390, `companion exceeds viewport: ${JSON.stringify(geometry)}`);
      assert.ok(geometry.bottom < geometry.navTop,
        `companion overlaps bottom navigation: ${JSON.stringify(geometry)}`);
    }
    await trigger.click();
    await card.waitFor({ state: "visible" });
    assert.equal(await trigger.getAttribute("aria-expanded"), "true");
    assert.equal(await page.evaluate(() => document.activeElement.id), "virtualCompanionClose",
      "opening the assistant should move focus to its close control");
    await page.keyboard.press("Escape");
    await card.waitFor({ state: "hidden" });
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    assert.equal(await page.evaluate(() => document.activeElement.id), "virtualCompanionTrigger",
      "Escape should close the assistant and restore focus to its trigger");

    await trigger.click();
    assert.equal(await page.evaluate(() => document.activeElement.id), "virtualCompanionClose");
    await page.locator("#virtualCompanionClose").click();
    await card.waitFor({ state: "hidden" });
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    assert.equal(await page.evaluate(() => document.activeElement.id), "virtualCompanionTrigger",
      "closing the assistant should restore focus to its trigger");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});


test("floating companion uses one dialogue surface with role-specific Burmese copy while character artwork stays still", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    await page.locator('#appNav [data-go="converter"]').click();
    await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.positionReady === "true");
    assert.equal(await page.locator("#characterDock").evaluate(node => node.hidden), true,
      "the old in-flow message dock must stay hidden to avoid duplicate assistant cards");
    const trigger=page.locator("#virtualCompanionTrigger"),card=page.locator("#virtualCompanionCard");
    await page.locator("#amount").focus();
    await card.waitFor({state:"visible"});
    assert.equal(await page.locator("#virtualCompanionName").textContent(),"Milo");
    assert.match(await page.locator("#virtualCompanionText").textContent(),/Milo/);
    assert.equal(await page.locator("#virtualCompanion").getAttribute("data-action"),"listening");
    await page.waitForFunction(()=>!document.querySelector("#virtualCompanionAvatar").classList.contains("companion-enter"));
    assert.equal(await trigger.locator("img").evaluate(node=>getComputedStyle(node).animationName),"none",
      "character artwork must not inherit character-style listening motion");
    await page.locator("#amount").fill("100");
    assert.equal(await page.locator("#virtualCompanion").getAttribute("data-action"),"thinking");
    assert.equal(await trigger.locator("img").evaluate(node=>getComputedStyle(node).animationName),"none",
      "character artwork must remain still while calculating");
    await page.locator("#manualRate").fill("55");
    await page.waitForFunction(()=>document.querySelector("#converted").textContent.includes("5,500"));
    await page.waitForFunction(()=>document.querySelector("#virtualCompanion").dataset.role==="success"&&document.querySelector("#virtualCompanion").dataset.action==="result");
    assert.equal(await page.locator("#virtualCompanionName").textContent(),"Nora");
    assert.match(await page.locator("#virtualCompanionText").textContent(),/Nora/);
    assert.equal(await trigger.locator("img").evaluate(node=>getComputedStyle(node).animationName),"companion-enter-once",
      "a role change may use the one-time entrance, not a looping character motion");
    await page.waitForFunction(()=>!document.querySelector("#virtualCompanionAvatar").classList.contains("companion-enter"));
    assert.equal(await trigger.locator("img").evaluate(node=>getComputedStyle(node).animationName),"none",
      "character artwork must return to a still pose after its one-time entrance");
    assert.equal(await card.isVisible(),false,
      "the companion dialogue must close when a completed result is shown");
    assert.equal(await trigger.evaluate(node=>getComputedStyle(node).visibility),"hidden",
      "the companion artwork must not cover the completed result or worked calculation");
    const resultRect=await page.locator("#converted").boundingBox(),triggerRect=await trigger.boundingBox();
    assert.ok(resultRect&&triggerRect,"result and companion geometry should remain measurable");
    assert.deepEqual(pageErrors,[]);
    assert.deepEqual(pageErrors,[]);
  } finally { await context.close(); }
});

test("shows all four character artworks as static gallery images", async () => {
 const {context,page,pageErrors}=await startApp({width:390,height:844},"my");
 try {
  const images=page.locator(".character-gallery-image");
  assert.equal(await images.count(),4);
  const results=await images.evaluateAll(async nodes=>Promise.all(nodes.map(async image=>{
   image.loading="eager";await image.decode();const response=await fetch(image.currentSrc||image.src,{cache:"no-store"});
   return {name:image.alt,path:new URL(image.getAttribute("src"),document.baseURI).pathname,width:image.naturalWidth,height:image.naturalHeight,ok:response.ok,animation:getComputedStyle(image).animationName};
  })));
  assert.deepEqual(results.map(x=>x.name),["Orbi","Milo","Nora","Tiko"]);
  assert.deepEqual(results.map(x=>x.path.split("/").slice(-2).join("/")),["Orbi/Orbi.webp","Milo/Milo.webp","Nora/Nora.webp","Tiko/Tiko.webp"]);
  for(const item of results){assert.ok(item.ok&&item.width>0&&item.height>0,`character image failed: ${JSON.stringify(item)}`);assert.equal(item.animation,"none");}
  assert.deepEqual(pageErrors,[]);
 } finally {await context.close();}
});

test("validates full-body character decoding, alpha transparency and offline caching", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    const characterResults = await page.evaluate(async () => {
      const images = [document.querySelector("#characterAvatar"), document.querySelector("#virtualCompanionAvatar")];
      return Promise.all(images.map(async image => {
        await image.decode();
        const response = await fetch(image.currentSrc || image.src, { cache: "no-store" });
        return { src: new URL(image.getAttribute("src"), document.baseURI).pathname,
          width: image.naturalWidth, height: image.naturalHeight,
          type: response.headers.get("content-type"), ok: response.ok };
      }));
    });
    assert.equal(characterResults.length, 2);
    for (const character of characterResults) {
      assert.ok(character.ok && character.width > 0 && character.height > character.width * 0.7,
        `full-body character failed to load: ${JSON.stringify(character)}`);
      assert.match(character.type, /image\/webp/);
    }
    const alphaChecks = await page.evaluate(async () => {
      const paths = ["Orbi/Orbi.webp", "Milo/Milo.webp", "Nora/Nora.webp", "Tiko/Tiko.webp"];
      return Promise.all(paths.map(async path => {
        const response = await fetch(new URL(`assets/characters/${path}`, document.baseURI));
        if (!response.ok) return { path, ok: false };
        const bitmap = await createImageBitmap(await response.blob());
        const canvas = document.createElement("canvas");
        canvas.width = bitmap.width; canvas.height = bitmap.height;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        context.drawImage(bitmap, 0, 0);
        const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
        let transparent = 0, opaque = 0;
        let minX = canvas.width, minY = canvas.height, maxX = -1, maxY = -1;
        for (let y = 0; y < canvas.height; y++) {
          for (let x = 0; x < canvas.width; x++) {
            const i = (y * canvas.width + x) * 4;
            const alpha = pixels[i + 3];
            if (alpha === 0) transparent++;
            if (alpha === 255) opaque++;
            if (alpha >= 8) {
              minX = Math.min(minX, x); minY = Math.min(minY, y);
              maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
            }
          }
        }
        bitmap.close();
        const bounds = maxX < minX ? null : {
          left: minX, top: minY, right: maxX, bottom: maxY,
          width: maxX - minX + 1, height: maxY - minY + 1,
          widthRatio: (maxX - minX + 1) / canvas.width,
          heightRatio: (maxY - minY + 1) / canvas.height
        };
        return { path, ok: true, width: canvas.width, height: canvas.height, transparent, opaque, alphaBounds: bounds };
      }));
    });
    console.log("[character-alpha-bounds]", JSON.stringify(alphaChecks));
    for (const alpha of alphaChecks) {
      assert.ok(alpha.ok && alpha.width > 0 && alpha.height > 0,
        `character alpha image failed to decode: ${JSON.stringify(alpha)}`);
      assert.ok(alpha.transparent > 0 && alpha.opaque > 0,
        `character image must contain both transparent and opaque pixels: ${JSON.stringify(alpha)}`);
    }

    const cachedCharacters = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      const cacheNames = await caches.keys();
      const appCacheName = cacheNames.find(name => name.startsWith("orbit-currency-desk-"));
      if (!appCacheName) return [];
      const cache = await caches.open(appCacheName);
      return Promise.all([
        ["Orbi.webp", "Orbi/Orbi.webp"],
        ["Milo.webp", "Milo/Milo.webp"],
        ["Nora.webp", "Nora/Nora.webp"],
        ["Tiko.webp", "Tiko/Tiko.webp"]
      ].map(async ([file, path]) => {
        const url = new URL(`assets/characters/${path}`, registration.scope).href;
        return { file, cached: Boolean(await cache.match(url)) };
      }));
    });
    assert.deepEqual(cachedCharacters, [
      { file: "Orbi.webp", cached: true },
      { file: "Milo.webp", cached: true },
      { file: "Nora.webp", cached: true },
      { file: "Tiko.webp", cached: true }
    ], "all four full-body character assets must be available offline");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("captures mobile and desktop review screenshots for core screens in all supported languages", async () => {
  const outputDir = "artifacts/responsive";
  await mkdir(outputDir, { recursive: true });
  for (const viewport of [
    { name: "mobile", width: 390, height: 844 },
    { name: "desktop", width: 1024, height: 768 }
  ]) {
    for (const language of LANGUAGES) {
      const { context, page } = await startApp({ width: viewport.width, height: viewport.height }, language.code);
      try {
        const captureScreen = async screen => {
          const suffix = `${viewport.name}-${language.code}-${screen}`;
          // Keep the long-page overview, but also capture real viewport geometry.
          await page.screenshot({ path: `${outputDir}/${suffix}.png`, fullPage: true });
          await page.evaluate(() => { document.documentElement.scrollTop = 0; });
          await page.screenshot({ path: `${outputDir}/${suffix}-top.png` });
          await page.evaluate(() => {
            // The app enables smooth scrolling globally; disable it for deterministic QA.
            document.documentElement.style.scrollBehavior = "auto";
            window.scrollTo(0, document.documentElement.scrollHeight);
          });
          await page.waitForFunction(() =>
            window.scrollY >= document.documentElement.scrollHeight - window.innerHeight - 1
          );
          const bottomCheck = await page.evaluate(() => {
            const content = document.querySelector(".screen.active");
            const nav = document.querySelector("#appNav");
            if (!content || !nav) return { contentFound: Boolean(content), navFound: Boolean(nav) };
            const contentRect = content.getBoundingClientRect();
            const navRect = nav.getBoundingClientRect();
            const footer = document.querySelector('body > p.foot[data-i18n="appFooter"]');
            const footerRect = footer?.getBoundingClientRect();
            return {
              contentFound: true,
              navFound: true,
              footerFound: Boolean(footerRect),
              contentBottom: Math.round(contentRect.bottom),
              footerTop: footerRect ? Math.round(footerRect.top) : null,
              footerBottom: footerRect ? Math.round(footerRect.bottom) : null,
              footerLeft: footerRect ? Math.round(footerRect.left) : null,
              footerRight: footerRect ? Math.round(footerRect.right) : null,
              navTop: Math.round(navRect.top),
              navBottom: Math.round(navRect.bottom),
              navLeft: Math.round(navRect.left),
              navRight: Math.round(navRect.right),
              footerNavIntersection: Boolean(footerRect &&
                footerRect.left < navRect.right && footerRect.right > navRect.left &&
                footerRect.top < navRect.bottom && footerRect.bottom > navRect.top),
              scrollY: Math.round(window.scrollY),
              maxScrollY: Math.round(document.documentElement.scrollHeight - window.innerHeight),
              viewportHeight: window.innerHeight,
              documentHeight: document.documentElement.scrollHeight
            };
          });
          console.log(`[footer-nav-geometry] ${suffix} ${JSON.stringify(bottomCheck)}`);
          assert.ok(bottomCheck.contentFound && bottomCheck.navFound,
            `missing scroll-end review target for ${suffix}: ${JSON.stringify(bottomCheck)}`);
          assert.ok(bottomCheck.contentBottom <= bottomCheck.navTop + 1,
            `fixed navigation covers the final ${screen} content at ${suffix}: ${JSON.stringify(bottomCheck)}`);
          assert.ok(bottomCheck.footerFound && !bottomCheck.footerNavIntersection,
            `fixed navigation overlaps the page footer at ${suffix}: ${JSON.stringify(bottomCheck)}`);
          await page.screenshot({ path: `${outputDir}/${suffix}-bottom.png` });
        };
        await captureScreen("home");
        for (const screen of ["converter", "weight", "trade"]) {
          await page.locator('#appNav [data-go="home"]').click();
          await page.locator(`[data-go="${screen}"]`).first().click();
          await page.locator(`#screen-${screen}.active`).waitFor();
          await captureScreen(screen);
        }
      } finally {
        await context.close();
      }
    }
  }
});

test("Myanmar calculator prompts, conversion, pair swap and currency picker work in the browser", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    await page.locator('#appNav [data-go="converter"]').click();
    await page.locator("#screen-converter.active").waitFor();
    assert.equal(await page.locator("#screen-converter .converter-intro").textContent(),
      "သင်တွက်ချင်သည့် ငွေပမာဏကို ပထမအကွက်တွင်ထည့်ပါ။ ငွေပမာဏထည့်လိုက်တာနဲ့ ရလဒ်ကို အလိုအလျောက်တွက်ပေးပါမယ်။");
    assert.equal(await page.locator("#amountLabel").textContent(), "ရူပီးငွေပမာဏ ထည့်ပါ");
    assert.equal(await page.locator("#amount").getAttribute("placeholder"), "ရူပီးငွေပမာဏ ထည့်ပါ");
    assert.equal(await page.locator("#manualRateLabel").textContent(), "ယနေ့ပေါက်ဈေး");
    assert.equal(await page.locator("#manualRate").getAttribute("placeholder"), "ယနေ့ပေါက်ဈေးထည့်ပါ");

    await page.locator("#amount").fill("100");
    await page.locator("#manualRate").fill("55");
    await page.waitForFunction(() => document.querySelector("#converted").textContent.includes("5,500"));
    assert.match(await page.locator("#converted").textContent(), /5,500\s+MMK/);

    await page.locator("#swapCurrencies").click();
    assert.equal(await page.locator("#amountLabel").textContent(), "မြန်မာကျပ်ငွေပမာဏ ထည့်ပါ");
    assert.equal(await page.locator("#manualRateLabel").textContent(), "ယနေ့ပေါက်ဈေး");
    await page.locator("#amount").fill("5500");
    await page.waitForFunction(() => document.querySelector("#converted").textContent.includes("100"));
    assert.match(await page.locator("#converted").textContent(), /100\s+INR/);

    await page.locator("#fromPicker").click();
    await page.locator('#currencyPicker[aria-hidden="false"]').waitFor();
    assert.equal(await page.evaluate(() => document.activeElement.id), "currencySearch");
    await page.locator("#closePicker").click();
    assert.equal(await page.locator("#currencyPicker").getAttribute("aria-hidden"), "true");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("kilogram calculator presents its inputs and totals horizontally in Myanmar", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    await page.locator('[data-go="weight"]').first().click();
    await page.locator("#screen-weight.active").waitFor();
    assert.equal(await page.locator("#weightManualRate").getAttribute("placeholder"), "ယနေ့ပေါက်ဈေးထည့်ပါ");
    assert.equal(await page.locator("#weightUnitPriceLabel").textContent(), "၁ ကီလိုဂရမ် (kg) ရောင်းဈေး");
    assert.equal(await page.locator("#weightGrams").getAttribute("placeholder"), "သင်ချိန်ထားသော ကီလိုဂရမ် (kg) အရေအတွက်ကို ထည့်ပါ");
    await page.locator("#weightUnit").selectOption("g");
    assert.equal(await page.locator("#weightUnitPriceLabel").textContent(), "၁ ဂရမ် (g) ရောင်းဈေး");
    assert.equal(await page.locator("#weightGrams").getAttribute("placeholder"), "သင်ချိန်ထားသော ဂရမ် (g) အရေအတွက်ကို ထည့်ပါ");
    await page.locator("#weightUnitPrice").fill("0.1");
    await page.locator("#weightGrams").fill("250");
    await page.waitForFunction(() => document.querySelector("#weightMMK").textContent.includes("25"));
    await page.locator("#weightUnit").selectOption("kg");
    assert.equal(await page.locator("#weightUnitPriceLabel").textContent(), "၁ ကီလိုဂရမ် (kg) ရောင်းဈေး");
    assert.equal(await page.locator("#weightCurrency option").count(), 2);
    await page.locator("#weightManualRate").fill("55");
    await page.locator("#weightUnitPrice").fill("100");
    await page.locator("#weightCurrency").selectOption("INR");
    await page.locator("#weightGrams").fill("2.5");
    await page.waitForFunction(() => document.querySelector("#weightINR").textContent.includes("250"));
    await page.waitForFunction(() => document.querySelector("#weightMMK").textContent.includes("13,750"));
    const totals = await page.locator(".weight-totals").evaluate(el => getComputedStyle(el).gridTemplateColumns);
    assert.equal(totals.split(" ").length, 2);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});


test("screen character hand-offs keep the legacy dock hidden and update the role", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    await page.waitForFunction(() => document.querySelector("#characterDock").hidden);
    assert.equal(await page.locator("#characterName").textContent(), "Orbi");
    await page.locator('[data-go="weight"]').first().click();
    assert.equal(await page.locator("#characterDock").evaluate(node => node.hidden), true);
    assert.equal(await page.locator("#characterDock").getAttribute("data-screen"), "weight");
    assert.equal(await page.locator("#characterName").textContent(), "Milo");
    assert.equal(await page.locator("#characterAvatar").getAttribute("src"), "assets/characters/Milo/Milo.webp");
    await page.locator('[data-go="settings"]').first().click();
    assert.equal(await page.locator("#characterName").textContent(), "Tiko");
    assert.equal(await page.locator("#characterDock").evaluate(node => node.hidden), true);
    await page.locator("#settingsLanguage").selectOption("en");
    assert.equal(await page.locator("#characterName").textContent(), "Tiko");
    assert.deepEqual(pageErrors, []);
  } finally { await context.close(); }
});

test("explains currency results from the active manual rate in both supported languages", async t => {
  for (const language of LANGUAGES) {
    await t.test(language.name, async () => {
      const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, language.code);
      try {
        const trigger = page.locator("#virtualCompanionTrigger");
    await page.waitForFunction(() => {
      const shell = document.querySelector("#appShell");
      const trigger = document.querySelector("#virtualCompanionTrigger");
      const rect = trigger.getBoundingClientRect();
      return shell.classList.contains("ready") && rect.width > 0 && rect.height > 0 &&
        Number.isFinite(rect.left) && rect.top < window.innerHeight;
    });
    const initialTrigger = await trigger.boundingBox();
    const headerBefore = await page.locator("header.top").boundingBox();
    assert.ok(initialTrigger && headerBefore &&
      !(initialTrigger.x < headerBefore.x + headerBefore.width && initialTrigger.x + initialTrigger.width > headerBefore.x &&
        initialTrigger.y < headerBefore.y + headerBefore.height && initialTrigger.y + initialTrigger.height > headerBefore.y),
      `companion must be placed after onboarding without covering the header: ${JSON.stringify({ initialTrigger, headerBefore })}`);
    await page.locator('[data-go="converter"]').first().click();
        await page.locator("#amount").fill("100");
        await page.locator("#manualRate").fill("55");
        await page.waitForFunction(() => document.querySelector("#converted").textContent.includes("5,500"));
        const explanation = page.locator("#currencyExplanation");
        assert.equal(await explanation.isVisible(), true);
        assert.equal(await explanation.locator("summary").isVisible(), true);
        await explanation.locator("summary").click();
        const normalText = await page.locator("#currencyExplanationText").textContent();
        assert.match(normalText, /100/);
        assert.match(normalText, /55/);
        assert.match(normalText, /5,500/);
        await page.locator("#swapCurrencies").click();
        await page.locator("#amount").fill("5500");
        await page.waitForFunction(() => document.querySelector("#converted").textContent.includes("100"));
        const reverseText = await page.locator("#currencyExplanationText").textContent();
        assert.match(reverseText, /÷/);
        assert.match(reverseText, /5,500/);
        assert.match(reverseText, /100/);
        await page.locator("#manualRate").fill("0");
        assert.equal(await explanation.isVisible(), false, "explanation must hide when the rate is invalid");
        assert.equal(await explanation.evaluate(node => node.open), false, "stale explanation must close when inputs become invalid");
        assert.deepEqual(pageErrors, []);
      } finally {
        await context.close();
      }
    });
  }
});

test("explains weight totals and INR / MMK conversion from active inputs in both supported languages", async t => {
  for (const language of LANGUAGES) {
    await t.test(language.name, async () => {
      const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, language.code);
      try {
        await page.locator('[data-go="weight"]').first().click();
        const explanation = page.locator("#weightExplanation");
        await page.locator("#weightUnit").selectOption("kg");
        await page.locator("#weightCurrency").selectOption("INR");
        await page.locator("#weightUnitPrice").fill("100");
        await page.locator("#weightGrams").fill("2.5");
        await page.waitForFunction(() => document.querySelector("#weightINR").textContent.includes("250") || document.querySelector("#weightMMK").textContent.includes("250"));
        assert.equal(await explanation.isVisible(), true);
        await explanation.locator("summary").click();
        const baseText = await page.locator("#weightExplanationText").textContent();
        assert.match(baseText, /100/);
        assert.match(baseText, /2.5/);
        assert.match(baseText, /250/);
        assert.match(baseText, /INR|MMK/);
        await page.locator("#weightManualRate").fill("55");
        await page.waitForFunction(() => document.querySelector("#weightMMK").textContent.includes("13,750"));
        const convertedText = await page.locator("#weightExplanationText").textContent();
        assert.match(convertedText, /55/);
        assert.match(convertedText, /13,750/);
        assert.match(convertedText, /250/);
        await page.locator("#weightUnitPrice").fill("");
        assert.equal(await explanation.isVisible(), false, "explanation must hide when the price is incomplete");
        assert.equal(await explanation.evaluate(node => node.open), false, "stale explanation must close when inputs are incomplete");
        await page.locator("#weightUnitPrice").fill("100");
        await page.locator("#weightGrams").fill("2.5");
        await page.waitForFunction(() => document.querySelector("#weightExplanation").hidden === false);
        await page.locator("#weightReset").click();
        assert.equal(await explanation.isVisible(), false, "reset must hide the old explanation");
        assert.equal(await explanation.evaluate(node => node.open), false);
        assert.deepEqual(pageErrors, []);
      } finally {
        await context.close();
      }
    });
  }
});

test("explains profit and loss from active buy, sell and quantity inputs in both supported languages", async t => {
  for (const language of LANGUAGES) {
    await t.test(language.name, async () => {
      const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, language.code);
      try {
        await page.locator('[data-go="trade"]').first().click();
        const explanation = page.locator("#tradeExplanation");
        await page.locator("#buyRate").fill("100");
        await page.locator("#sellRate").fill("120");
        await page.locator("#tradeAmount").fill("3");
        await page.waitForFunction(() => document.querySelector("#plAmount").textContent.includes("60"));
        assert.equal(await explanation.isVisible(), true);
        await explanation.locator("summary").click();
        let detail = await page.locator("#tradeExplanationText").textContent();
        assert.match(detail, /120/);
        assert.match(detail, /100/);
        assert.match(detail, /3/);
        assert.match(detail, /60/);
        assert.match(detail, /20/);
        await page.locator("#sellRate").fill("90");
        await page.waitForFunction(() => document.querySelector("#plAmount").textContent.includes("-30"));
        detail = await page.locator("#tradeExplanationText").textContent();
        assert.match(detail, /-30/);
        assert.match(detail, /-10/);
        await page.locator("#sellRate").fill("");
        assert.equal(await explanation.isVisible(), false, "explanation must hide when trade inputs are incomplete");
        assert.equal(await explanation.evaluate(node => node.open), false, "stale explanation must close when trade inputs are incomplete");
        assert.deepEqual(pageErrors, []);
      } finally {
        await context.close();
      }
    });
  }
});


test("age calculator handles calendar dates in both supported languages", async t => {
  for (const language of LANGUAGES) {
    await t.test(language.name, async () => {
      const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, language.code);
      try {
        await page.locator('[data-go="age"]').click();
        await page.locator("#screen-age.active").waitFor();
        await page.locator("#ageBirth").fill("2000-01-15");
        await page.locator("#ageAsOf").fill("2024-03-20");
        await page.waitForFunction(() => document.querySelector("#ageOutput").textContent.includes("24"));
        const result = await page.locator("#ageOutput").textContent();
        assert.match(result, /24/);
        assert.match(result, /2/);
        assert.match(result, /5/);
        await page.locator("#ageBirth").fill("2030-01-01");
        assert.equal(await page.locator("#ageOutput").textContent(), "—");
        assert.notEqual(await page.locator("#ageStatus").textContent(), "");
        await page.locator("#ageReset").click();
        assert.equal(await page.locator("#ageBirth").inputValue(), "");
        assert.deepEqual(pageErrors, []);
      } finally {
        await context.close();
      }
    });
  }
});


test("calendar month and date difference work in all supported languages",async t=>{
 for(const language of LANGUAGES){
  await t.test(language.name,async()=>{
   const {context,page,pageErrors}=await startApp({width:390,height:844},language.code);
   try{
    await page.locator('[data-go="calendar"]').click();
    await page.locator("#screen-calendar.active").waitFor();
    assert.equal(await page.locator("#calendarDays .calendar-day").count(),42);
    const calendarTable=page.locator(".calendar-table");
    assert.equal(await calendarTable.getAttribute("role"),"table");
    assert.equal(await calendarTable.getAttribute("aria-labelledby"),"calendarTitle");
    assert.equal(await page.locator("#calendarWeekdays [role=columnheader]").count(),7);
    assert.equal(await page.locator("#calendarDays > [role=row]").count(),6);
    assert.equal(await page.locator("#calendarDays [role=cell]").count(),42);
    for(const row of await page.locator("#calendarDays > [role=row]").all()){
     assert.equal(await row.locator('[role="cell"]').count(),7);
    }
    const before=await page.locator("#calendarMonthTitle").textContent();
    await page.locator("#calendarNext").click();
    const after=await page.locator("#calendarMonthTitle").textContent();
    assert.notEqual(after,before);
    await page.locator("#calendarFrom").fill("2024-02-28");
    await page.locator("#calendarTo").fill("2024-03-01");
    const result=await page.locator("#calendarDifferenceOutput").textContent();
    assert.match(result,/2|၂|२/);
    await page.locator("#calendarFrom").fill("");
    assert.notEqual(await page.locator("#calendarDifferenceStatus").textContent(),"");
    assert.deepEqual(pageErrors,[]);
   }finally{await context.close()}
  });
 }
});
test("local date and time utility displays the device clock in all languages", async t => {
  for (const language of LANGUAGES) {
    await t.test(language.name, async () => {
      const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, language.code);
      try {
        await page.locator('[data-go="datetime"]').click();
        await page.locator("#screen-datetime.active").waitFor();
        await page.waitForFunction(() => /^\d{2}:\d{2}:\d{2}$/.test(document.querySelector("#localClock").textContent.trim()));
        assert.notEqual((await page.locator("#localDate").textContent()).trim(), "—");
        assert.notEqual((await page.locator("#localTimeZone").textContent()).trim(), "—");
        assert.deepEqual(pageErrors, []);
      } finally {
        await context.close();
      }
    });
  }
});


test("normalizes the visible full-body size of all four floating characters", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    const cases = [
      { button: '#appNav [data-go="home"]', file: "Orbi.webp" },
      { button: '#appNav [data-go="converter"]', file: "Milo.webp" },
      { button: '#appNav [data-go="settings"]', file: "Tiko.webp" }
    ];
    const sizes = [];
    for (const item of cases) {
      await page.locator(item.button).click();
      await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.positionReady === "true");
      const avatar = page.locator("#virtualCompanionAvatar");
      await page.waitForFunction(file => {
        const image = document.querySelector("#virtualCompanionAvatar");
        return image.complete && image.dataset.visualFit === "ready" && image.dataset.visualFitSrc?.endsWith(file) && image.src.endsWith(file);
      }, item.file);
      if (item.file === "Tiko.webp" && sizes.some(size => size.file === "Tiko.webp")) continue;
      const metrics = await avatar.evaluate(image => {
        const box = { width: image.offsetWidth, height: image.offsetHeight };
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        ctx.drawImage(image, 0, 0);
        const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
        let left = canvas.width, top = canvas.height, right = -1, bottom = -1;
        for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
          if (data[(y * canvas.width + x) * 4 + 3] > 20) {
            left = Math.min(left, x); top = Math.min(top, y);
            right = Math.max(right, x); bottom = Math.max(bottom, y);
          }
        }
        const scaleX = box.width / image.naturalWidth, scaleY = box.height / image.naturalHeight;
        return {
          width: (right - left + 1) * scaleX,
          height: (bottom - top + 1) * scaleY,
          fitBoxWidth: Number(image.dataset.visualFitBoxWidth),
          fitBoxHeight: Number(image.dataset.visualFitBoxHeight),
          actualBoxWidth: image.parentElement.clientWidth,
          actualBoxHeight: image.parentElement.clientHeight
        };
      });
      sizes.push({ file: item.file, ...metrics });
    }
    await page.locator("#virtualCompanionAvatar").evaluate(image => {
      image.src = "assets/characters/Nora/Nora.webp";
    });
    await page.waitForFunction(() => {
      const image = document.querySelector("#virtualCompanionAvatar");
      return image.complete && image.dataset.visualFit === "ready" && image.dataset.visualFitSrc?.endsWith("Nora.webp") && image.src.endsWith("Nora.webp");
    });
    const nora = await page.locator("#virtualCompanionAvatar").evaluate(image => {
      const box = { width: image.offsetWidth, height: image.offsetHeight };
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(image, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let left = canvas.width, top = canvas.height, right = -1, bottom = -1;
      for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
        if (data[(y * canvas.width + x) * 4 + 3] > 20) {
          left = Math.min(left, x); top = Math.min(top, y);
          right = Math.max(right, x); bottom = Math.max(bottom, y);
        }
      }
      return { file: "Nora.webp", width: (right-left+1)*box.width/image.naturalWidth,
        height: (bottom-top+1)*box.height/image.naturalHeight,
        fitBoxWidth: Number(image.dataset.visualFitBoxWidth),
        fitBoxHeight: Number(image.dataset.visualFitBoxHeight),
        actualBoxWidth: image.parentElement.clientWidth,
        actualBoxHeight: image.parentElement.clientHeight };
    });
    sizes.push(nora);
    const unique = [...new Map(sizes.map(item => [item.file, item])).values()];
    assert.equal(unique.length, 4, "expected to measure Orbi, Milo, Tiko and Nora");
    const heights = unique.map(item => item.height);
    assert.ok(unique.every(item => item.fitBoxWidth === item.actualBoxWidth && item.fitBoxHeight === item.actualBoxHeight),
      `each character must be fitted using the visible trigger's measured box: ${JSON.stringify(unique)}`);
    assert.ok(Math.max(...heights) - Math.min(...heights) <= 3,
      `visible character heights should be normalized within 3px: ${JSON.stringify(unique)}`);
    const visualWidthLimit = await page.locator("#virtualCompanionTrigger").evaluate(trigger => trigger.clientWidth * .90);
    assert.ok(unique.every(item => item.width <= visualWidthLimit + 1),
      `no character should exceed 90% of the available visual width (${visualWidthLimit}px): ${JSON.stringify(unique)}`);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("character gallery and virtual companion reference only character artwork", async () => {
 const {context,page,pageErrors}=await startApp({width:390,height:844},"en");
 try {
  const result=await page.evaluate(()=>{const images=[...document.querySelectorAll(".character-gallery-image")];return {count:images.length,sources:images.map(x=>new URL(x.getAttribute("src"),location.href).pathname),companion:new URL(document.querySelector("#virtualCompanionAvatar").getAttribute("src"),location.href).pathname,animations:images.map(x=>getComputedStyle(x).animationName)};});
  assert.equal(result.count,4);
  assert.deepEqual(result.sources.map(x=>x.split("/").pop()),["Orbi.webp","Milo.webp","Nora.webp","Tiko.webp"]);
  assert.ok(result.sources.every(x=>x.includes("/assets/characters/")));
  assert.ok(result.companion.includes("/assets/characters/"));
  assert.ok(result.animations.every(x=>x==="none"));
  assert.deepEqual(pageErrors,[]);
 } finally {await context.close();}
});

test("virtual companion avoids home actions and trade form controls", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    const trigger = page.locator("#virtualCompanionTrigger");
    const overlaps = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
    const homeActions = await page.locator("#screen-home .home-action").all();
    const triggerBounds = await trigger.boundingBox();
    for (const action of homeActions) {
      const bounds = await action.boundingBox();
      assert.ok(bounds && triggerBounds && !overlaps(triggerBounds, bounds), `companion must avoid home action ${await action.innerText()}`);
    }
    await page.locator('[data-go="trade"]').first().click();
    await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.positionReady === "true");
    await page.locator("#tradeAmount").focus();
    const triggerVisibleAfterTrade = await trigger.evaluate(node => getComputedStyle(node).visibility === "visible");
    if (triggerVisibleAfterTrade) {
      const triggerBoundsAfterTrade = await trigger.boundingBox();
      for (const selector of ["#screen-trade .result", "#buyRate", "#sellRate", "#tradeAmount",
        "#buyRateLabel", "#sellRateLabel", "#tradeAmountLabel", "#tradePairHint", "#spreadLine"]) {
        const bounds = await page.locator(selector).evaluate(node => {
          const range = node.tagName === "LABEL" ? document.createRange() : null;
          if (range) range.selectNodeContents(node);
          const rects = range ? [...range.getClientRects()] : [node.getBoundingClientRect()];
          return rects.filter(rect => rect.width > 0 && rect.height > 0).map(rect => ({
            x: rect.x, y: rect.y, width: rect.width, height: rect.height
          }));
        });
        assert.ok(bounds.length && triggerBoundsAfterTrade &&
          bounds.every(rect => !overlaps(triggerBoundsAfterTrade, rect)),
          `companion must avoid visible content in \${selector} after screen navigation: \${JSON.stringify(bounds)}`);
      }
    }
    const card = page.locator("#virtualCompanionCard");
    if (await card.isVisible()) {
      const cardBounds = await card.boundingBox();
      for (const selector of ["#buyRate", "#sellRate", "#tradeAmount", "#buyRateLabel", "#sellRateLabel", "#tradeAmountLabel"]) {
        const bounds = await page.locator(selector).evaluate(node => {
          const range = node.tagName === "LABEL" ? document.createRange() : null;
          if (range) range.selectNodeContents(node);
          const rects = range ? [...range.getClientRects()] : [node.getBoundingClientRect()];
          return rects.filter(rect => rect.width > 0 && rect.height > 0).map(rect => ({
            x: rect.x, y: rect.y, width: rect.width, height: rect.height
          }));
        });
        assert.ok(bounds.length && cardBounds && bounds.every(rect => !overlaps(cardBounds, rect)),
          `dialogue card must avoid visible content in \${selector}`);
      }
    }
    assert.deepEqual(pageErrors, []);
  } finally { await context.close(); }
});

test("handles a viewport with no safe companion position without runtime errors", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    await page.evaluate(() => {
      const header = document.querySelector("header.top");
      header.style.cssText += ";position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none";
    });
    await page.locator('[data-go="age"]').click();
    await page.locator("#ageBirth").fill("2000-01-15");
    await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.positionReady === "true");
    assert.equal(await page.locator("#virtualCompanionTrigger").evaluate(node => getComputedStyle(node).visibility), "hidden",
      "the companion must remain hidden when every candidate position is obstructed");
    assert.deepEqual(pageErrors, [], "missing safe positions must not cause null-reference errors");
  } finally {
    await context.close();
  }
});

test("virtual companion follows focused and edited fields with a helpful calculator role", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    await page.locator('[data-go="converter"]').first().click();
    await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.positionReady === "true");
    const amount = page.locator("#amount");
    await amount.focus();
    try {
      await page.waitForFunction(() => {
        const card = document.querySelector("#virtualCompanionCard");
        return card && !card.classList.contains("hidden");
      }, null, { timeout: 3000 });
    } catch {
      // Capture the actual placement state below so a missing dialogue has actionable geometry.
    }
    const focusPlacement = await page.evaluate(() => {
      const rect = element => {
        const r = element?.getBoundingClientRect();
        return r ? { left: Math.round(r.left), top: Math.round(r.top), right: Math.round(r.right), bottom: Math.round(r.bottom), width: Math.round(r.width), height: Math.round(r.height) } : null;
      };
      const card = document.querySelector("#virtualCompanionCard");
      const trigger = document.querySelector("#virtualCompanionTrigger");
      const amountField = document.querySelector("#amount");
      return {
        cardHidden: card.classList.contains("hidden"),
        collisionSafe: card.dataset.collisionSafe ?? null,
        collisionCount: card.dataset.collisionCount ?? null,
        expanded: trigger.getAttribute("aria-expanded"),
        activeScreen: document.querySelector(".screen.active")?.id ?? null,
        activeElement: document.activeElement?.id ?? document.activeElement?.tagName ?? null,
        amount: rect(amountField),
        trigger: rect(trigger),
        card: rect(card),
        viewport: { width: innerWidth, height: innerHeight },
        visibleObstacles: [...document.querySelectorAll("header.top,.screen.active h2,.screen.active .result,.screen.active .status,.screen.active .home-action,#appNav,.screen.active input,.screen.active select,.screen.active textarea,.screen.active label,#amountLabel,#manualRateLabel,#buyRateLabel,#sellRateLabel,#tradeAmountLabel,#tradePairHint,#spreadLine")]
          .filter(node => !node.closest("#virtualCompanion") && !node.disabled && node.getClientRects().length)
          .map(node => {
            const range = node.tagName === "LABEL" ? document.createRange() : null;
            if (range) range.selectNodeContents(node);
            const bounds = range?.getBoundingClientRect();
            return { selector: node.id ? "#" + node.id : node.tagName.toLowerCase() + (node.className && typeof node.className === "string" ? "." + node.className.trim().replace(/\s+/g, ".") : ""),
              rect: rect(bounds?.width && bounds?.height ? { getBoundingClientRect: () => bounds } : node) };
          })
      };
    });
    assert.equal(focusPlacement.cardHidden, false,
      `focused calculator field should open the companion dialogue: ${JSON.stringify(focusPlacement)}`);
    assert.equal(focusPlacement.collisionSafe, "true",
      `dialogue placement should avoid visible controls: ${JSON.stringify(focusPlacement)}`);
    const cardBounds = await page.locator("#virtualCompanionCard").boundingBox();
    const headerBounds = await page.locator("header.top").boundingBox();
    assert.ok(cardBounds && headerBounds &&
      !(cardBounds.x < headerBounds.x + headerBounds.width && cardBounds.x + cardBounds.width > headerBounds.x &&
        cardBounds.y < headerBounds.y + headerBounds.height && cardBounds.y + cardBounds.height > headerBounds.y),
      `dialogue card must not cover the header: ${JSON.stringify({ cardBounds, headerBounds })}`);
    const protectedSelectors = ["#screen-converter h2", "#amountLabel", "#manualRateLabel", "#screen-converter .result"];
    const protectedBounds = await page.evaluate(selectors => selectors.map(selector => {
      const element = document.querySelector(selector);
      const range = element?.tagName === "LABEL" ? document.createRange() : null;
      if (range) range.selectNodeContents(element);
      const rects = range ? [...range.getClientRects()] : element ? [element.getBoundingClientRect()] : [];
      return { selector, rects: rects.filter(rect => rect.width > 0 && rect.height > 0).map(rect => ({
        left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom
      })) };
    }), protectedSelectors);
    for (const item of protectedBounds) {
      assert.ok(item.rects.length, `expected visible calculator obstacle: \${item.selector}`);
      for (const obstacle of item.rects) {
        assert.ok(!(cardBounds.x < obstacle.right && cardBounds.x + cardBounds.width > obstacle.left &&
          cardBounds.y < obstacle.bottom && cardBounds.y + cardBounds.height > obstacle.top),
          `dialogue card must not cover calculator content: \${JSON.stringify({ selector: item.selector, cardBounds, obstacle })}`);
      }
    }

    assert.equal(await page.locator("#virtualCompanionName").textContent(), "Milo");
    assert.match(await page.locator("#virtualCompanionText").textContent(), /လိုက်ကြည့်ပေးနေပါတယ်/);
    await amount.fill("100");
    assert.match(await page.locator("#virtualCompanionText").textContent(), /ကိန်းဂဏန်းလေးတွေ စစ်ပြီး တွက်ကြည့်နေပါတယ်/);
    assert.equal(await page.locator("#virtualCompanion").getAttribute("data-action"), "thinking");
    await page.locator("#manualRate").fill("55");
    await page.waitForFunction(() => document.querySelector("#converted").textContent.includes("5,500"));
    await page.waitForFunction(() => document.querySelector("#virtualCompanion").dataset.action === "result");
    assert.match(await page.locator("#virtualCompanionText").textContent(), /တွက်ချက်ပြီးပါပြီ/);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("virtual companion can be dragged without blocking calculator inputs", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    await page.locator('#appNav [data-go="converter"]').click();
    await page.waitForFunction(() => document.querySelector("#virtualCompanionTrigger").dataset.positionReady === "true");
    const trigger = page.locator("#virtualCompanionTrigger");
    const input = page.locator("#amount");
    const start = await trigger.boundingBox();
    const target = await input.boundingBox();
    assert.ok(start && target, "companion and calculator input should be visible");
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
    await page.mouse.down();
    await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 8 });
    await page.mouse.up();
    await page.waitForFunction(() => {
      const companion = document.querySelector("#virtualCompanionTrigger");
      if (getComputedStyle(companion).visibility === "hidden") return true;
      const bounds = companion.getBoundingClientRect();
      const field = document.querySelector("#amount").getBoundingClientRect();
      return !(bounds.left < field.right && bounds.right > field.left &&
        bounds.top < field.bottom && bounds.bottom > field.top);
    }, null, { timeout: 5000 });
    const remainsVisible = await trigger.evaluate(node => getComputedStyle(node).visibility !== "hidden");
    if (remainsVisible) {
      const moved = await trigger.boundingBox();
      const header = await page.locator("header.top").boundingBox();
      assert.ok(moved && header && !(moved.x < header.x + header.width && moved.x + moved.width > header.x &&
        moved.y < header.y + header.height && moved.y + moved.height > header.y),
        `visible companion must not cover the app header: ${JSON.stringify({ moved, header })}`);
    }
    await input.fill("100");
    await page.locator("#manualRate").fill("55");
    await page.waitForFunction(() => document.querySelector("#converted").textContent.includes("5,500"));
    assert.match(await page.locator("#converted").textContent(), /5,500\s+MMK/);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("currency picker exposes a modal dialog, traps keyboard focus, and restores focus on close", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "my");
  try {
    await page.locator('#appNav [data-go="converter"]').click();
    const trigger = page.locator("#fromPicker");
    const dialog = page.locator("#currencyPicker");
    await trigger.focus();
    await trigger.click();
    await dialog.waitFor({ state: "visible" });
    assert.equal(await dialog.getAttribute("role"), "dialog");
    assert.equal(await dialog.getAttribute("aria-modal"), "true");
    assert.equal(await dialog.getAttribute("aria-hidden"), "false");
    assert.equal(await trigger.getAttribute("aria-expanded"), "true");
    assert.equal(await page.evaluate(() => document.activeElement.id), "currencySearch");

    // Shift+Tab moves from search to close, then wraps to the last currency option.
    await page.keyboard.press("Shift+Tab");
    assert.equal(await page.evaluate(() => document.activeElement.id), "closePicker");
    await page.keyboard.press("Shift+Tab");
    assert.ok(await page.evaluate(() => document.querySelector("#currencyPicker").contains(document.activeElement)),
      "focus should remain inside the dialog when moving backwards from its first control");

    // Tab from the final option wraps back to the close control.
    await page.keyboard.press("Tab");
    assert.equal(await page.evaluate(() => document.activeElement.id), "closePicker");

    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await dialog.getAttribute("aria-hidden"), "true");
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    assert.equal(await page.evaluate(() => document.activeElement.id), "fromPicker");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("keeps the installed PWA usable after the browser goes offline", async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  try {
    await page.goto(BASE_URL, { waitUntil: "domcontentloaded" });
    await page.locator('[data-language="en"]').click();
    await page.locator("#appShell.ready").waitFor();
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.ready;
      if (!registration.active) throw new Error("service worker is not active");
      const cacheName = (await caches.keys()).find(name => name.startsWith("orbit-currency-desk-"));
      if (!cacheName) throw new Error("ORBIT app-shell cache was not created");
      const cache = await caches.open(cacheName);
      const required = ["./", "./index.html", "./styles.css", "./manifest.webmanifest"];
      const missing = [];
      for (const path of required) {
        if (!await cache.match(new URL(path, registration.scope).href)) missing.push(path);
      }
      if (missing.length) throw new Error("missing app-shell cache entries: " + missing.join(", "));
    });

    await context.setOffline(true);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#appShell.ready").waitFor();
    assert.equal(await page.locator("#onboarding").evaluate(element => getComputedStyle(element).display), "none",
      "saved language selection should survive an offline reload");

    await page.locator('#appNav [data-go="converter"]').click();
    await page.locator("#amount").fill("100");
    await page.locator("#manualRate").fill("55");
    await page.waitForFunction(() => document.querySelector("#converted").textContent.includes("5,500"));
    assert.match(await page.locator("#converted").textContent(), /5,500\s+MMK/,
      "currency calculation should remain functional offline");

    await page.locator('#appNav [data-go="home"]').click();
    await page.locator('#screen-home [data-go="age"]').click();
    await page.locator("#ageBirth").fill("2000-01-01");
    await page.locator("#ageAsOf").fill("2020-01-01");
    assert.match(await page.locator("#ageOutput").textContent(), /20/);

    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});


test("keeps saved history visible and reports storage failures for delete and clear", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    const sample = {
      date: "2026-12-29T06:00:00.000Z",
      from: "USD",
      to: "MMK",
      rate: 4500,
      source: "Manual"
    };
    await page.evaluate(value => localStorage.setItem("orbit-rates", JSON.stringify([value])), sample);
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.locator("#appShell.ready").waitFor();
    await page.locator('#appNav [data-go="history"]').click();
    await page.locator("#history [data-del]").waitFor();
    assert.equal(await page.locator("#history tr").count(), 1);

    await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === "orbit-rates") throw new DOMException("Storage is full", "QuotaExceededError");
        return original.call(this, key, value);
      };
    });
    await page.locator("#history [data-del]").click();
    assert.equal(await page.locator("#history tr").count(), 1,
      "failed deletion must not remove the visible saved record");
    assert.notEqual((await page.locator("#historyStatus").textContent()).trim(), "",
      "failed deletion must announce the storage error");

    page.once("dialog", dialog => dialog.accept());
    await page.locator("#clearHistory").click();
    assert.equal(await page.locator("#history tr").count(), 1,
      "failed clear must preserve the visible saved record");
    assert.notEqual((await page.locator("#historyStatus").textContent()).trim(), "",
      "failed clear must announce the storage error");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("deleting a filtered history row removes the matching original record only", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    const records = [
      { date: "2026-12-27T10:00:00.000Z", from: "USD", to: "MMK", rate: 55, source: "Manual" },
      { date: "2026-12-28T10:00:00.000Z", from: "INR", to: "MMK", rate: 56, source: "Manual" },
      { date: "2026-12-29T10:00:00.000Z", from: "EUR", to: "MMK", rate: 57, source: "Manual" }
    ];
    await page.evaluate(records => localStorage.setItem("orbit-rates", JSON.stringify(records)), records);
    await page.locator('#appNav [data-go="history"]').click();
    await page.locator("#historySearch").fill("INR");
    assert.equal(await page.locator("#history tr").count(), 1);
    assert.match(await page.locator("#history tr").textContent(), /INR/);
    await page.locator("#history [data-del]").click();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("orbit-rates")));
    assert.deepEqual(saved.map(item => item.from), ["USD", "EUR"]);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("age, calendar and local clock follow the device timezone", async t => {
  for (const timezoneId of ["Asia/Kolkata", "America/Los_Angeles", "Pacific/Kiritimati"]) {
    await t.test(timezoneId, async () => {
      const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en", 1, timezoneId);
      try {
        const expected = await page.evaluate(() => {
          const now = new Date();
          const date = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
          return {
            date,
            day: String(now.getDate()),
            formattedDate: new Intl.DateTimeFormat("en-IN", { weekday: "long", year: "numeric", month: "long", day: "numeric" }).format(now),
            timezone: new Intl.DateTimeFormat("en-IN", { timeZoneName: "long" }).formatToParts(now).find(part => part.type === "timeZoneName")?.value
          };
        });
        assert.equal(await page.locator("#ageAsOf").inputValue(), expected.date);
        await page.locator('[data-go="calendar"]').first().click();
        await page.locator("#screen-calendar.active").waitFor();
        assert.equal(await page.locator('#calendarDays [aria-current="date"]').textContent(), expected.day);
        await page.locator('#appNav [data-go="home"]').click();
        await page.locator("#screen-home.active").waitFor();
        await page.locator('#screen-home [data-go="datetime"]').click();
        await page.locator("#screen-datetime.active").waitFor();
        assert.equal(await page.locator("#localDate").textContent(), expected.formattedDate);
        assert.equal(await page.locator("#localTimeZone").textContent(), expected.timezone);
        assert.deepEqual(pageErrors, []);
      } finally {
        await context.close();
      }
    });
  }
});

test("screen navigation moves keyboard focus to the destination heading", async () => {
  const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, "en");
  try {
    await page.locator('#screen-home [data-go="converter"]').click();
    assert.equal(await page.evaluate(() => document.activeElement === document.querySelector("#screen-converter h2")), true,
      "opening a tool should move focus to its heading");
    assert.equal(await page.locator("#screen-converter h2").getAttribute("tabindex"), "-1");

    await page.locator('#appNav [data-go="settings"]').click();
    assert.equal(await page.evaluate(() => document.activeElement === document.querySelector("#screen-settings h2")), true,
      "bottom navigation should move focus to the destination heading");
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
});

test("localizes virtual companion controls in English and Myanmar", async t => {
  const expected = [
    { code: "en", open: "Open ORBIT virtual assistant", close: "Close" },
    { code: "my", open: "ORBIT အကူအညီပေးသူကို ဖွင့်ရန်", close: "ပိတ်ရန်" },
  ];
  for (const language of expected) {
    await t.test(language.code, async () => {
      const { context, page, pageErrors } = await startApp({ width: 390, height: 844 }, language.code);
      try {
        const trigger = page.locator("#virtualCompanionTrigger");
        const card = page.locator("#virtualCompanionCard");
        assert.equal(await trigger.getAttribute("aria-label"), language.open);
        await trigger.click();
        await card.waitFor({ state: "visible" });
        assert.equal(await trigger.getAttribute("aria-expanded"), "true");
        assert.equal(await page.locator("#virtualCompanionClose").getAttribute("aria-label"), language.close);
        await page.locator("#virtualCompanionClose").click();
        await card.waitFor({ state: "hidden" });
        assert.equal(await trigger.getAttribute("aria-expanded"), "false");
        assert.equal(await page.evaluate(() => document.activeElement.id), "virtualCompanionTrigger");
        assert.deepEqual(pageErrors, []);
      } finally {
        await context.close();
      }
    });
  }
});
