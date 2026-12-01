import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const meta = JSON.parse(fs.readFileSync(path.join(frontendDir, '..', 'data', 'meta.json'), 'utf8'));
const publicDir = path.join(frontendDir, 'public');
const outPng = path.join(publicDir, 'og-image.png');
const tempHtml = path.join(publicDir, '.og-image-render.html');

const chromeCandidates = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];

const browser = chromeCandidates.find((p) => fs.existsSync(p));
if (!browser) {
  throw new Error(`No headless Chrome/Edge binary found in: ${chromeCandidates.join(', ')}`);
}

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      html, body {
        width: 1200px;
        height: 630px;
        overflow: hidden;
        background: #F7F4EE;
        color: #1A1815;
        font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
      }
      .frame {
        width: 1200px;
        height: 630px;
        padding: 48px 58px;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        background:
          radial-gradient(circle at 88% 14%, rgba(124, 29, 38, 0.12), transparent 42%),
          linear-gradient(180deg, #FAF8F3 0%, #EFEAE0 100%);
        border: 2px solid #D6CFC2;
      }
      .top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid #D6CFC2;
        padding-bottom: 18px;
      }
      .brand {
        font-size: 22px;
        font-weight: 700;
        color: #7C1D26;
        letter-spacing: -0.01em;
      }
      .pill {
        font-family: Consolas, monospace;
        font-size: 15px;
        color: #1F5E3B;
        border: 1px solid #1F5E3B;
        padding: 6px 12px;
        border-radius: 6px;
        background: #EEF6F1;
      }
      .title {
        font-family: Georgia, serif;
        font-size: 50px;
        line-height: 1.12;
        font-weight: 700;
        margin-bottom: 16px;
      }
      .sub {
        font-size: 22px;
        line-height: 1.4;
        color: #575148;
        max-width: 960px;
      }
      .stats {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 16px;
      }
      .card {
        background: #FFFFFF;
        border: 1px solid #D6CFC2;
        border-radius: 8px;
        padding: 18px 20px;
      }
      .num {
        font-family: Consolas, monospace;
        font-size: 30px;
        font-weight: 700;
        color: #7C1D26;
      }
      .lbl {
        margin-top: 4px;
        font-size: 14px;
        color: #575148;
      }
      .foot {
        font-family: Consolas, monospace;
        font-size: 14px;
        color: #575148;
        display: flex;
        justify-content: space-between;
      }
    </style>
  </head>
  <body>
    <div class="frame">
      <div class="top">
        <div class="brand">INDIA CRIMINAL LAW CROSSWALK API</div>
        <div class="pill">KEYLESS REST /v1 • CORS *</div>
      </div>
      <div>
        <div class="title">IPC↔BNS, CrPC↔BNSS &amp; IEA↔BSA</div>
        <div class="sub">Bidirectional section crosswalks, change classifications, and BPR&amp;D comparison summaries across India’s 2023 criminal laws.</div>
      </div>
      <div class="stats">
        <div class="card"><div class="num">${meta.total_mappings}</div><div class="lbl">Total Crosswalk Rows</div></div>
        <div class="card"><div class="num">${meta.counts_by_pair['ipc-bns']}</div><div class="lbl">IPC 1860 ↔ BNS 2023</div></div>
        <div class="card"><div class="num">${meta.counts_by_pair['crpc-bnss']}</div><div class="lbl">CrPC 1973 ↔ BNSS 2023</div></div>
        <div class="card"><div class="num">${meta.counts_by_pair['iea-bsa']}</div><div class="lbl">IEA 1872 ↔ BSA 2023</div></div>
      </div>
      <div class="foot">
        <span>Source: BPR&amp;D / CAPT Bhopal (bprd.mha.gov.in)</span>
        <span>GET /v1/lookup/:code/:section</span>
      </div>
    </div>
  </body>
</html>`;

fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(tempHtml, html);
try {
  execFileSync(browser, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--window-size=1200,630',
    `--screenshot=${outPng}`,
    `file://${tempHtml.replace(/\\/g, '/')}`,
  ], { stdio: 'pipe' });
  console.log(`[og-image] Generated ${outPng}`);
} finally {
  fs.rmSync(tempHtml, { force: true });
}
