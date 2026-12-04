/* Verified offline edition cffd8524512667e45efbb7411a31e107b502266a85279862f85cf09fa2833bb6. */
const CACHE = "sammu-cffd8524512667e45efbb7411a31e107b502266a85279862f85cf09fa2833bb6";
const EDITION = "cffd8524512667e45efbb7411a31e107b502266a85279862f85cf09fa2833bb6";
const BASE = "/sammu/";
const FILES = ["/sammu/assets/main-B8sU0Cf7.js","/sammu/assets/practice-CC_8shvY.css","/sammu/assets/practice-DMX8CP3E.js","/sammu/assets/routes-C2WPYiHc.js","/sammu/assets/routes-zQ8r4yRo.css","/sammu/assets/study-download-B4vqZ-k5.js","/sammu/assets/study-download-Crw_3OeY.css","/sammu/favicon.svg","/sammu/fonts/Atkinson-OFL.txt","/sammu/fonts/AtkinsonHyperlegibleNext.ttf","/sammu/fonts/NotoSerif-OFL.txt","/sammu/fonts/NotoSerif-Regular.ttf","/sammu/index.html","/sammu/practice.html","/sammu/routes.html"];
const INTEGRITY = {"/sammu/assets/main-B8sU0Cf7.js":"sha256-QkC+nh13DnW67VEqB1IdzUeJBYDW4MRcV5HOhbklHjA=","/sammu/assets/practice-CC_8shvY.css":"sha256-qCV44nY1cIiHI+lNWWLgTng9YA260WDW/fF+I/wRvjI=","/sammu/assets/practice-DMX8CP3E.js":"sha256-nk1CdK1+nuEa/ORjoz35QFlM7afLaA7ommpmuc7Ql+c=","/sammu/assets/routes-C2WPYiHc.js":"sha256-BpcyYUKwcN5yvT7Y/bXhlCDbGBxci7ss3N5yWb4jWYU=","/sammu/assets/routes-zQ8r4yRo.css":"sha256-WXIKzICCm8Z8Pcw2+HX31UOVmZSjRfTeMB9Kr+rOD1A=","/sammu/assets/study-download-B4vqZ-k5.js":"sha256-9hcyR0nVJryaiRvH+425XXKRla4HpKr2X0H5wJfSiBI=","/sammu/assets/study-download-Crw_3OeY.css":"sha256-dR5dGM1ChdWEWWXSqcAXJAnHipu7Ch/kaO/mA3v7GSU=","/sammu/favicon.svg":"sha256-fSU3UXohsAsJrKtoU0+tyoqGGSrsXhkUrM0+FigwPGc=","/sammu/fonts/Atkinson-OFL.txt":"sha256-rKakKFgJZdIpfRtxgELdQnwqlEPs47DQLXWOFh4MQDA=","/sammu/fonts/AtkinsonHyperlegibleNext.ttf":"sha256-WkVdHPoJm2AatwdRu5Zz6P4YVNxFAMgOGiINDXXjF0U=","/sammu/fonts/NotoSerif-OFL.txt":"sha256-zumJL58MyP6ILJ6VN+5qiWIdhu586vcLAuKyscJcBho=","/sammu/fonts/NotoSerif-Regular.ttf":"sha256-VHPS5DvdAY7hJKSt26gJH9CimJSxIcu3QQI69lSWYrY=","/sammu/index.html":"sha256-cD8Y+MwOiTbdgBAbmWfTK0Xn1coUapZFB5d/G+l/d6M=","/sammu/practice.html":"sha256-kmmk/NorJHNUGKmvoVBeO6Wpn8NXH1ZK3cwQjo05MmI=","/sammu/routes.html":"sha256-d1jEgImQ2GyhczyoVyh3amgWkVuIngyu7qbPnu0sLDw="};
const SIZES = {"/sammu/assets/main-B8sU0Cf7.js":10042,"/sammu/assets/practice-CC_8shvY.css":6047,"/sammu/assets/practice-DMX8CP3E.js":8807,"/sammu/assets/routes-C2WPYiHc.js":18094,"/sammu/assets/routes-zQ8r4yRo.css":4597,"/sammu/assets/study-download-B4vqZ-k5.js":66136,"/sammu/assets/study-download-Crw_3OeY.css":32489,"/sammu/favicon.svg":252,"/sammu/fonts/Atkinson-OFL.txt":4431,"/sammu/fonts/AtkinsonHyperlegibleNext.ttf":114552,"/sammu/fonts/NotoSerif-OFL.txt":4396,"/sammu/fonts/NotoSerif-Regular.ttf":444064,"/sammu/index.html":20270,"/sammu/practice.html":12066,"/sammu/routes.html":12148};
const TRANSFER_IDLE_MS = 15000;
const TRANSFER_TOTAL_MS = 180000;

const INSTANCE = crypto.randomUUID();
let sequence = 0;
let revision = 0;
let lastSignature = "";
let lastState;
let auditFlight;
let repairFlight;
let repairing = false;

async function valid(response, path) {
  if (!response || !response.ok) return false;
  try {
    const bytes = await response.clone().arrayBuffer();
    if (bytes.byteLength !== SIZES[path]) return false;
    const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    const value = "sha256-" + btoa(String.fromCharCode(...digest));
    return value === INTEGRITY[path];
  } catch { return false; }
}

async function publish(failures) {
  const signature = JSON.stringify({ failures, repairing });
  if (signature !== lastSignature) {
    lastSignature = signature;
    lastState = {
      type: "SAMMU_EDITION", edition: EDITION, instance: INSTANCE,
      sequence: ++sequence, complete: failures.length === 0, failures, repairing,
      entries: FILES.filter(path => path.endsWith(".html")),
    };
    const clients = await self.clients.matchAll({ type: "window" });
    for (const client of clients) client.postMessage(lastState);
  }
  return lastState;
}

function audit() {
  if (auditFlight) return auditFlight;
  auditFlight = (async () => {
    let failures;
    let started;
    do {
      started = revision;
      const cache = await caches.open(CACHE);
      failures = (await Promise.all(FILES.map(async path => {
        const response = await cache.match(path);
        if (!response) return { path, reason: "missing" };
        if (!await valid(response, path)) return { path, reason: "damaged" };
        return null;
      }))).filter(Boolean);
    } while (started !== revision);
    return publish(failures);
  })().finally(() => { auditFlight = undefined; });
  return auditFlight;
}

async function networkFile(path, outerSignal) {
  const controller = new AbortController();
  const abort = () => controller.abort(outerSignal.reason);
  if (outerSignal?.aborted) abort();
  else outerSignal?.addEventListener("abort", abort, { once: true });
  let idle;
  const progress = () => {
    clearTimeout(idle);
    idle = setTimeout(() => controller.abort(new Error("Offline transfer stopped progressing.")), TRANSFER_IDLE_MS);
  };
  const total = setTimeout(() => controller.abort(new Error("Offline transfer exceeded its total window.")), TRANSFER_TOTAL_MS);
  let reader;
  try {
    progress();
    // Native SRI can withhold the response until its entire body arrives. Read
    // bounded chunks ourselves so active transfer and body inactivity differ.
    const response = await fetch(new Request(path, { cache: "reload", signal: controller.signal }));
    if (!response.ok || !response.body) throw new Error("Unavailable offline file: " + path);
    reader = response.body.getReader();
    const chunks = [];
    let length = 0;
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (!value.length) continue;
      length += value.length;
      if (length > SIZES[path]) throw new Error("Oversized offline file: " + path);
      chunks.push(value);
      progress();
    }
    if (length !== SIZES[path]) throw new Error("Truncated offline file: " + path);
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
    const headers = new Headers(response.headers);
    headers.delete("content-encoding");
    headers.delete("content-length");
    const verified = new Response(bytes, { status: response.status, statusText: response.statusText, headers });
    if (!await valid(verified, path)) throw new Error("Unverified offline file: " + path);
    return verified;
  } finally {
    clearTimeout(idle);
    clearTimeout(total);
    outerSignal?.removeEventListener("abort", abort);
    controller.abort();
    if (reader) { void reader.cancel().catch(() => {}); reader.releaseLock(); }
  }
}

function repair() {
  if (repairFlight) return repairFlight;
  repairing = true;
  ++revision;
  repairFlight = (async () => {
    try {
      await audit();
      const cache = await caches.open(CACHE);
      await Promise.all(FILES.map(async path => {
        const response = await cache.match(path);
        if (await valid(response, path)) return;
        if (response) { await cache.delete(path); ++revision; }
        try {
          const fresh = await networkFile(path);
          await cache.put(path, fresh);
          ++revision;
        } catch { /* Keep the incomplete inventory visible; a later repair can retry. */ }
      }));
    } finally {
      repairing = false;
      ++revision;
    }
    return audit();
  })().finally(() => { repairFlight = undefined; });
  return repairFlight;
}

async function retained(path, allowNetwork) {
  const cache = await caches.open(CACHE);
  const response = await cache.match(path);
  if (await valid(response, path)) return response;
  if (response) await cache.delete(path);
  ++revision;
  await audit();
  if (allowNetwork) {
    try {
      const fresh = await networkFile(path);
      await cache.put(path, fresh.clone());
      ++revision;
      await audit();
      return fresh;
    } catch { /* Never return missing or damaged bytes as this edition's file. */ }
  }
  return Response.error();
}

self.addEventListener("install", event => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TRANSFER_TOTAL_MS);
  event.waitUntil((async () => {
    try {
      // Publish no partial edition: every bounded response must verify before
      // any entries are written, and a failed write removes the incomplete copy.
      const responses = await Promise.all(FILES.map(path => networkFile(path, controller.signal)));
      const cache = await caches.open(CACHE);
      await Promise.all(FILES.map((path, i) => cache.put(path, responses[i])));
      await self.skipWaiting();
    } catch (error) {
      controller.abort();
      await caches.delete(CACHE);
      throw error;
    } finally { clearTimeout(timer); }
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith("sammu-") && key !== CACHE)
    .map(key => caches.delete(key))))
    .then(() => self.clients.claim()).then(() => audit()));
});

self.addEventListener("message", event => {
  const data = event.data;
  if (!event.ports[0] || !["SAMMU_INSPECT", "SAMMU_REPAIR"].includes(data?.type)) return;
  const reply = event.ports[0];
  event.waitUntil((async () => {
    // Old open pages may inspect the new worker, but cannot invalidate or
    // repair it using the previous edition's assumptions.
    const sameEdition = data.edition === EDITION;
    if (data.claim) await self.clients.claim();
    if (sameEdition && data.invalidate) ++revision;
    const state = sameEdition && data.type === "SAMMU_REPAIR" ? await repair() : await audit();
    reply.postMessage(state);
  })().catch(() => reply.postMessage({
    type: "SAMMU_EDITION", edition: EDITION, instance: INSTANCE,
    sequence: ++sequence, complete: false, failures: [], repairing: false,
  })));
});

self.addEventListener("fetch", event => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin || !url.pathname.startsWith(BASE)) return;
  const path = url.pathname === BASE ? BASE + "index.html" : url.pathname;
  if (!FILES.includes(path)) return;
  if (event.request.mode === "navigate") {
    // A controlled navigation belongs to this complete, verified edition.
    // Network-first accepted maintenance bodies and could wait forever after
    // headers or mid-body. Registering/updating sw.js installs the next edition;
    // it must finish before its entry pages and asset hashes can be used together.
    event.respondWith(retained(path, true));
  } else event.respondWith(retained(path, true));
});
