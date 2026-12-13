// Shamaspur Bhikhari Pilot — API Server (Node.js, bina koi package install kiye chalta hai)
// Senior decision: election jaldi hai, isliye pehle chalta hua system (is file),
// baad me yahi routes NestJS + PostgreSQL par same contract ke saath migrate honge.
// Routes: GET /api/health | GET /api/stats | GET /api/surveys | POST /api/surveys (POST /surveys bhi — Expo app ke liye)
//         GET/POST /api/wallet | static pages: / (Survey App), /admin.html, /agency.html
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 8787;
const ROOT = path.join(__dirname, '..');
const APP_DIR = path.join(ROOT, 'app');
const DATA_FILE = path.join(__dirname, 'data.json');

const PILOT_GPS = {
  61937: { name: 'Shamaspur Bhikhari', households2011: 326 },
  61933: { name: 'Roshnabad', households2011: 587 },
};
const PROBLEMS = ['Sadak','Peene ka paani','Naali / safai','Bijli','Awas','Ration','Pension','Naukri / rozgar','Khet / sinchai','Dusri'];
const SETTING_DEFS = [
  { key: 'meta_app_id', label: 'Meta App ID', group: 'Meta / Facebook / Instagram' },
  { key: 'meta_app_secret', label: 'Meta App Secret', group: 'Meta / Facebook / Instagram' },
  { key: 'meta_access_token', label: 'Meta Access Token (FB/Insta/Ads post ke liye)', group: 'Meta / Facebook / Instagram' },
  { key: 'meta_verify_token', label: 'Meta Webhook Verify Token (khud rakho)', group: 'Meta / Facebook / Instagram' },
  { key: 'fb_page_id', label: 'Facebook Page ID', group: 'Meta / Facebook / Instagram' },
  { key: 'ig_user_id', label: 'Instagram User ID', group: 'Meta / Facebook / Instagram' },
  { key: 'whatsapp_access_token', label: 'WhatsApp Access Token', group: 'WhatsApp' },
  { key: 'whatsapp_phone_id', label: 'WhatsApp Phone Number ID', group: 'WhatsApp' },
  { key: 'whatsapp_verify_token', label: 'WhatsApp Webhook Verify Token (khud rakho)', group: 'WhatsApp' },
  { key: 'google_ads_developer_token', label: 'Google Ads Developer Token', group: 'Google Ads / YouTube' },
  { key: 'google_ads_customer_id', label: 'Google Ads Customer ID (MCC)', group: 'Google Ads / YouTube' },
  { key: 'youtube_api_key', label: 'YouTube Data API Key', group: 'Google Ads / YouTube' },
  { key: 'gemini_api_key', label: 'Gemini API Key (AI jawab/post)', group: 'AI' },
  { key: 'openai_api_key', label: 'OpenAI API Key (backup AI)', group: 'AI' },
  { key: 'voice_api_key', label: 'Voice API Key (Exotel/Twilio/MSG91)', group: 'Calling Bot' },
  { key: 'voice_provider', label: 'Voice Provider ka naam', group: 'Calling Bot' },
  { key: 'razorpay_key_id', label: 'Razorpay Key ID', group: 'Wallet / Payment' },
  { key: 'razorpay_key_secret', label: 'Razorpay Key Secret', group: 'Wallet / Payment' },
  { key: 'news_api_key', label: 'News/Search API Key (Rumor check)', group: 'Rumor / Listening' },
  { key: 'x_bearer_token', label: 'X (Twitter) Bearer Token', group: 'Rumor / Listening' },
  { key: 'telegram_bot_token', label: 'Telegram Bot Token', group: 'Telegram' },
];
function settingsView() {
  const groups = {};
  for (const d of SETTING_DEFS) {
    const v = (store.settings && store.settings[d.key]) || '';
    if (!groups[d.group]) groups[d.group] = [];
    groups[d.group].push({ key: d.key, label: d.label, set: !!v, last4: v ? v.slice(-4) : '' });
  }
  return { groups, demoNote: 'Demo server: keys isi file me save hoti hain. Asal deployment par env/secret manager use karna.' };
}
const MOBILE_RE = /^[6-9][0-9]{9}$/;

function loadStore() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  catch { return { surveys: [], walletBalance: 0, tickets: [], audit: [], posts: [], accounts: [], campaigns: [], voters: [], calls: [], walletLedger: [] }; }
}
function saveStore(store) { fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2)); }
let store = loadStore();
store.surveys = store.surveys || [];
store.tickets = store.tickets || [];
store.audit = store.audit || [];
store.walletBalance = store.walletBalance || 0;
store.posts = store.posts || [];
store.accounts = store.accounts || [];
store.campaigns = store.campaigns || [];
store.voters = store.voters || [];
store.calls = store.calls || [];
store.walletLedger = store.walletLedger || [];
store.votes = store.votes || [];
store.workers = store.workers || [];
store.settings = store.settings || {};
store.webhookEvents = store.webhookEvents || [];
store.candidateWallets = store.candidateWallets || {};
store.candidateAdAccounts = store.candidateAdAccounts || {};
store.candidates = store.candidates || [];
store.sessions = store.sessions || [];
const hashPin = (salt, pin) => crypto.createHash('sha256').update(salt + ':' + pin).digest('hex');
const hashToken = (t) => crypto.createHash('sha256').update(t).digest('hex');
function candidateByToken(req) {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return null;
  const th = hashToken(h.slice(7));
  const s = store.sessions.find((x) => x.tokenHash === th && new Date(x.expiresAt) > new Date());
  if (!s) return null;
  return store.candidates.find((c) => c.mobile === s.mobile) || null;
}
const ELECTION_TYPES = {
  gram_pradhan: 'Gram Panchayat Chunav (Pradhan)',
  kshetra_bdc: 'Kshetra Panchayat (BDC)',
  zila_panchayat: 'Zila Panchayat',
  nagar: 'Nagar Nikay (Mayor / Chairman)',
  vidhan_sabha: 'Vidhan Sabha (Vidhayak / MLA)',
  lok_sabha: 'Lok Sabha (MP)',
};
function publicCandidate(c) {
  return {
    name: c.name, mobile: c.mobile, gpLgdCode: c.gpLgdCode || null,
    gpName: c.areaGpName || (PILOT_GPS[c.gpLgdCode] ? PILOT_GPS[c.gpLgdCode].name : ''),
    electionType: c.electionType || 'gram_pradhan',
    electionTypeLabel: ELECTION_TYPES[c.electionType || 'gram_pradhan'] || c.electionType || '',
    symbolName: c.symbolName || '', symbolStatus: c.symbolStatus || 'pending',
    district: c.district || '', block: c.block || '', assembly: c.assembly || '', parliament: c.parliament || '',
    promises: c.promises || [],
    walletBalance: (store.candidateWallets[c.mobile] || {}).balance || 0,
  };
}
function parseCsvLine(line) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) { const ch = line[i]; if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { out.push(cur.trim()); cur = ''; } else cur += ch; }
  out.push(cur.trim()); return out;
}
let AREAS_CACHE = null;
function loadAreas() {
  if (AREAS_CACHE) return AREAS_CACHE;
  const mk = (file, district, codeIdx, nameIdx, blockIdx) => {
    const blocks = {};
    try {
      const txt = fs.readFileSync(path.join(__dirname, '..', '..', 'data', file), 'utf8');
      const lines = txt.split(/\r?\n/).filter((l) => l.trim());
      for (const line of lines.slice(1)) {
        const c = parseCsvLine(line);
        const block = c[blockIdx] || '—';
        if (!blocks[block]) blocks[block] = [];
        blocks[block].push({ name: c[nameIdx] || '', code: codeIdx >= 0 ? (c[codeIdx] || null) : null });
      }
    } catch (e) { /* file na mile to khaali */ }
    return { district, blocks: Object.entries(blocks).map(([name, gps]) => ({ name, gps })) };
  };
  AREAS_CACHE = {
    districts: [
      mk('farrukhabad_gram_panchayats_lgd_codes.csv', 'Farrukhabad', 2, 1, 3),
      mk('gorakhpur_gram_panchayats_nic.csv', 'Gorakhpur', -1, 2, 1),
    ],
    assemblies: {
      Farrukhabad: [{ no: 192, name: 'Kaimganj' }, { no: 193, name: 'Amritpur' }, { no: 194, name: 'Farrukhabad' }, { no: 195, name: 'Bhojpur' }],
      Gorakhpur: [{ no: 320, name: 'Campierganj' }, { no: 321, name: 'Pipraich' }, { no: 322, name: 'Gorakhpur Urban' }, { no: 323, name: 'Gorakhpur Rural' }, { no: 324, name: 'Sahjanwa' }, { no: 325, name: 'Khajni' }, { no: 326, name: 'Chauri Chaura' }, { no: 327, name: 'Bansgaon' }, { no: 328, name: 'Chillupar' }],
    },
    parliaments: { Farrukhabad: ['Farrukhabad Lok Sabha'], Gorakhpur: ['Gorakhpur Lok Sabha', 'Bansgaon Lok Sabha'] },
    electionTypes: ELECTION_TYPES,
  };
  return AREAS_CACHE;
}
const agents = require('./agents');
const escXml = (s) => String(s).replace(/[<>&"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > 1024 * 1024) req.destroy(); });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
const clean = (v, max = 500) => String(v ?? '').trim().slice(0, max);

// Server-side validation — client par bharosa mat karo (senior rule)
function validateSurvey(raw) {
  const gp = Number(raw.gpLgdCode ?? raw.gp_lgd_code ?? 61937);
  if (!PILOT_GPS[gp]) return { error: 'GP pilot list me nahi hai' };
  const mobile = clean(raw.mobile, 10);
  if (!MOBILE_RE.test(mobile)) return { error: 'Galat mobile number' };
  if (raw.consent !== true) return { error: 'Bina haan (consent) ke save nahi hoga' };
  if (!PROBLEMS.includes(raw.problem)) return { error: 'Problem list me nahi hai' };
  if (!clean(raw.worker, 80) || !clean(raw.person, 120)) return { error: 'Karyakarta/naam zaroori hai' };
  return {
    value: {
      gpLgdCode: gp,
      worker: clean(raw.worker, 80),
      house: clean(raw.house, 120),
      person: clean(raw.person, 120),
      mobile,
      hasWhatsapp: raw.hasWhatsapp === true || raw.hasWa === 'haan',
      consent: true,
      problem: raw.problem,
      detail: clean(raw.detail, 500),
      meeting: ['Haan','Nahi','Pata nahi'].includes(raw.meeting) ? raw.meeting : 'Pata nahi',
      source: clean(raw.source, 40) || 'worker_survey',
      createdAt: clean(raw.createdAt, 40) || new Date().toISOString(),
    },
  };
}

function statsFor(gp) {
  const rows = store.surveys.filter((s) => s.gpLgdCode === gp);
  const problems = {};
  rows.forEach((r) => { problems[r.problem] = (problems[r.problem] || 0) + 1; });
  const hh = PILOT_GPS[gp].households2011;
  return {
    gpLgdCode: gp,
    gpName: PILOT_GPS[gp].name,
    total: rows.length,
    optin: rows.filter((r) => r.consent).length,
    whatsapp: rows.filter((r) => r.hasWhatsapp).length,
    households2011: hh,
    coverPercent: Math.min(100, Math.round((rows.length / hh) * 100)),
    problems,
    topProblem: Object.entries(problems).sort((a, b) => b[1] - a[1])[0]?.[0] || null,
  };
}

const STATIC = { '/': 'index.html', '/index.html': 'index.html', '/admin.html': 'admin.html', '/agency.html': 'agency.html' };

const postHits = new Map(); // simple rate-limit: 1 IP se 1 minute me max 120 POST (spam rokne ke liye)
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const route = url.pathname;
  const pinOk = () => !process.env.ADMIN_PIN || req.headers['x-admin-pin'] === process.env.ADMIN_PIN;

  if (req.method === 'OPTIONS') return sendJson(res, 204, {});
  if (req.method === 'POST') {
    const ip = req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const win = (postHits.get(ip) || []).filter((t) => now - t < 60000);
    win.push(now); postHits.set(ip, win);
    if (win.length > 120) return sendJson(res, 429, { error: 'Bahut zyada request — thoda ruko' });
  }

  if (route === '/api/health') return sendJson(res, 200, { ok: true, service: 'shamaspur-pilot-api', gp: PILOT_GPS['61937'], time: new Date().toISOString() });

  if (route === '/api/stats') {
    const gp = Number(url.searchParams.get('gp') || 61937);
    if (!PILOT_GPS[gp]) return sendJson(res, 400, { error: 'GP pilot list me nahi hai' });
    return sendJson(res, 200, statsFor(gp));
  }

  if (route === '/api/surveys' && req.method === 'GET') {
    const gp = Number(url.searchParams.get('gp') || 61937);
    return sendJson(res, 200, store.surveys.filter((s) => s.gpLgdCode === gp));
  }

  if ((route === '/api/surveys' || route === '/surveys') && req.method === 'POST') {
    let body;
    try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const list = Array.isArray(body) ? body : (body.surveys || [body]);
    let saved = 0, updated = 0; const rejected = [];
    for (const raw of list) {
      const { value, error } = validateSurvey(raw || {});
      if (error) { rejected.push({ mobile: clean(raw?.mobile, 20), error }); continue; }
      const i = store.surveys.findIndex((s) => s.gpLgdCode === value.gpLgdCode && s.mobile === value.mobile);
      if (i >= 0) { store.surveys[i] = { ...store.surveys[i], ...value, updatedAt: new Date().toISOString() }; updated++; }
      else { store.surveys.push({ ...value, synced: true }); saved++; }
    }
    // Ticket Agent har survey par turant chale — shikayat aayi, ticket ban gaya (automatic)
    agents.runTicketAgent(store);
    saveStore(store);
    const gp = Number((list[0] && (list[0].gpLgdCode ?? list[0].gp_lgd_code)) || 61937);
    return sendJson(res, 200, { saved, updated, rejected, stats: statsFor(PILOT_GPS[gp] ? gp : 61937) });
  }

  // ---- AI AGENTS (Module 14 — local rule agents, API judte hi smart honge) ----
  if (route === '/api/agents/status') return sendJson(res, 200, agents.agentStatus(store));
  if (route === '/api/agents/run' && req.method === 'POST') {
    const result = agents.runAllAgents(store);
    saveStore(store);
    return sendJson(res, 200, { ...result, status: agents.agentStatus(store) });
  }
  if (route === '/api/tickets' && req.method === 'GET') {
    const gp = Number(url.searchParams.get('gp') || 61937);
    return sendJson(res, 200, store.tickets.filter((t) => t.gpLgdCode === gp));
  }
  if (route === '/api/tickets/status' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const t = store.tickets.find((x) => x.id === body.id);
    if (!t) return sendJson(res, 404, { error: 'Ticket nahi mila' });
    if (!['open','in_progress','done','closed'].includes(body.status)) return sendJson(res, 400, { error: 'Status galat hai' });
    t.status = body.status; saveStore(store);
    return sendJson(res, 200, { ticket: t });
  }
  if (route === '/api/report') {
    const gp = Number(url.searchParams.get('gp') || 61937);
    if (!PILOT_GPS[gp]) return sendJson(res, 400, { error: 'GP pilot list me nahi hai' });
    const text = agents.generateReport(store, gp, PILOT_GPS[gp].households2011);
    return sendJson(res, 200, { gp, report: text, followups: agents.followupList(store, gp), stats: statsFor(gp) });
  }
  if (route === '/api/content') {
    return sendJson(res, 200, agents.generateContent(url.searchParams.get('topic') || 'general'));
  }
  // ---- Simulation / Demo endpoints (Agency Panel ke test buttons) ----
  if (route === '/api/agents/demo-seed' && req.method === 'POST') {
    const r = agents.demoSeed(store);
    saveStore(store);
    return sendJson(res, 200, { ...r, status: agents.agentStatus(store) });
  }
  if (route === '/api/agents/demo-clear' && req.method === 'POST' && !pinOk()) return sendJson(res, 403, { error: 'PIN galat hai (ADMIN_PIN set hai to sahi PIN bhejo)' });
  if (route === '/api/agents/demo-clear' && req.method === 'POST') {
    const r = agents.demoClear(store);
    saveStore(store);
    return sendJson(res, 200, { ...r, status: agents.agentStatus(store) });
  }
  if (route === '/api/agents/simulate-comment' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    agents.bumpSim(store, 'comment'); saveStore(store);
    return sendJson(res, 200, agents.simulateComment(body.text));
  }
  if (route === '/api/agents/simulate-whatsapp' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    agents.bumpSim(store, 'whatsapp'); saveStore(store);
    return sendJson(res, 200, agents.simulateWhatsApp(body.text));
  }
  if (route === '/api/agents/simulate-rumor' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    agents.bumpSim(store, 'rumor'); saveStore(store);
    return sendJson(res, 200, agents.simulateRumor(body.text));
  }
  if (route === '/api/agents/ads-simulation') {
    agents.bumpSim(store, 'ads'); saveStore(store);
    return sendJson(res, 200, agents.adsSimulation(url.searchParams.get('budget')));
  }
  if (route === '/api/agents/simulate-call' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    agents.bumpSim(store, 'calling'); saveStore(store);
    return sendJson(res, 200, agents.simulateCall(body));
  }
  if (route === '/api/agents/booth-readiness') {
    const gp = Number(url.searchParams.get('gp') || 61937);
    if (!PILOT_GPS[gp]) return sendJson(res, 400, { error: 'GP pilot list me nahi hai' });
    return sendJson(res, 200, agents.boothReadiness(store, gp, PILOT_GPS[gp].households2011));
  }

  // ---- COMPLETE PROJECT MODULES (PLAN Module 1-16 — local code, external API wale simulation me) ----
  if (route === '/api/modules') {
    return sendJson(res, 200, { modules: [
      { n: 1, name: 'Command Center', status: 'local-live', note: 'Admin + Agency dashboard' },
      { n: 2, name: 'Content Factory / Poster', status: 'local-live', note: 'Poster SVG + Content Agent' },
      { n: 3, name: 'Multi-platform Post Scheduler', status: 'simulation', note: 'Queue ready, Meta API se LIVE hoga' },
      { n: 4, name: 'WhatsApp Automation', status: 'simulation', note: 'Broadcast list + chatbot ready, number approval se LIVE' },
      { n: 5, name: 'Comment/DM Auto-reply', status: 'simulation', note: 'Sentiment + draft ready, Meta API se LIVE' },
      { n: 6, name: 'Rumor War Room', status: 'simulation', note: 'Risk check ready, listening API se LIVE' },
      { n: 7, name: 'Sampark CRM / Leads', status: 'local-live', note: 'Survey = lead, search ke saath' },
      { n: 8, name: 'Booth / Worker App', status: 'local-live', note: 'Web app + Expo skeleton, coverage hisaab' },
      { n: 9, name: 'Election Day Mode', status: 'local-live', note: 'Checklist + templates taiyaar' },
      { n: 10, name: 'Daily Report', status: 'local-live', note: 'Report Agent' },
      { n: 11, name: 'Ads Manager (Meta+Google)', status: 'simulation', note: 'Campaign + cap ready, verification se LIVE' },
      { n: 12, name: 'Wallet / Top-up', status: 'simulation', note: 'Demo ledger ready, Razorpay se LIVE' },
      { n: 13, name: 'Account Network 50-1000', status: 'local-live', note: 'Connect + ek-click publish (simulation post)' },
      { n: 14, name: 'AI Bots Fauj', status: 'local-live+simulation', note: '6 local agents chalte hain, 5 simulation' },
      { n: 15, name: 'Jan Data Sangrah / Voter Bank', status: 'local-live', note: 'Survey + voter import ready' },
      { n: 16, name: 'Calling Bot (AI Voice)', status: 'simulation', note: 'Script + queue ready, voice API se LIVE' },
    ]});
  }
  if (route === '/api/poster.svg') {
    const topic = url.searchParams.get('topic') || 'RCC Sadak, Park, Needy Parivar Madad';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080"><rect width="1080" height="1080" fill="#14532d"/><rect x="40" y="40" width="1000" height="1000" fill="#ffffff" rx="24"/><text x="540" y="150" font-size="52" font-family="Arial" font-weight="bold" fill="#14532d" text-anchor="middle">Namaste Shamaspur Bhikhari</text><text x="540" y="220" font-size="34" font-family="Arial" fill="#334155" text-anchor="middle">Apne gaon ki baat, seedha hum tak</text><text x="120" y="330" font-size="40" font-family="Arial" fill="#17233b">Hamare vaade:</text><text x="120" y="400" font-size="38" font-family="Arial" fill="#17233b">RCC sadak banna</text><text x="120" y="465" font-size="38" font-family="Arial" fill="#17233b">Park banna</text><text x="120" y="530" font-size="38" font-family="Arial" fill="#17233b">Ladkiyon ki shaadi me Rs 10,000 madad</text><text x="120" y="595" font-size="38" font-family="Arial" fill="#17233b">Needy parivaro ki madad</text><text x="540" y="720" font-size="36" font-family="Arial" fill="#5b6b82" text-anchor="middle">Apni problem QR scan karke batayein</text><rect x="390" y="760" width="300" height="60" rx="12" fill="#dcfce7"/><text x="540" y="800" font-size="26" font-family="Arial" fill="#14532d" text-anchor="middle">QR YAHAN AAYEGA</text><text x="540" y="920" font-size="48" font-family="Arial" font-weight="bold" fill="#14532d" text-anchor="middle">Ganthe Tiwari</text><text x="540" y="975" font-size="28" font-family="Arial" fill="#5b6b82" text-anchor="middle">Shamsabad Block, Farrukhabad | ${escXml(topic)}</text></svg>`;
    res.writeHead(200, { 'Content-Type': 'image/svg+xml; charset=utf-8' });
    return res.end(svg);
  }
  if (route === '/api/posts' && req.method === 'GET') { const gp = Number(url.searchParams.get('gp') || 61937); return sendJson(res, 200, store.posts.filter((p) => p.gpLgdCode === gp)); }
  if (route === '/api/posts' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const gp = Number(body.gpLgdCode || 61937);
    if (!PILOT_GPS[gp]) return sendJson(res, 400, { error: 'GP pilot list me nahi hai' });
    if (!clean(body.content, 2000)) return sendJson(res, 400, { error: 'Post text zaroori hai' });
    const post = { id: 'P' + (store.posts.length + 1), gpLgdCode: gp, platform: clean(body.platform, 30) || 'whatsapp', content: clean(body.content, 2000), status: body.scheduledAt ? 'scheduled' : 'draft', scheduledAt: clean(body.scheduledAt, 40) || null, createdAt: new Date().toISOString() };
    store.posts.push(post); saveStore(store);
    return sendJson(res, 200, { post, note: 'Simulation mode: asal post Meta API approval ke baad jayegi' });
  }
  if (route === '/api/posts/publish-simulated' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const gp = Number(body.gpLgdCode || 61937);
    const accounts = store.accounts.filter((a) => a.gpLgdCode === gp && a.status === 'active').length;
    let published = 0;
    store.posts.forEach((p) => { if (p.gpLgdCode === gp && (p.status === 'draft' || p.status === 'scheduled')) { p.status = 'posted_simulated'; p.publishedToAccounts = accounts; published++; } });
    saveStore(store);
    return sendJson(res, 200, { published, accountsConnected: accounts, note: accounts ? 'Simulation publish ho gaya in accounts par' : 'Pehle accounts connect karo (Module 13)' });
  }
  if (route === '/api/accounts' && req.method === 'GET') { const gp = Number(url.searchParams.get('gp') || 61937); return sendJson(res, 200, store.accounts.filter((a) => a.gpLgdCode === gp)); }
  if (route === '/api/accounts/connect' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const gp = Number(body.gpLgdCode || 61937);
    if (!PILOT_GPS[gp]) return sendJson(res, 400, { error: 'GP pilot list me nahi hai' });
    if (body.consent !== true) return sendJson(res, 400, { error: 'Bina account wale ki haan ke connect nahi hoga' });
    if (!clean(body.handle, 120)) return sendJson(res, 400, { error: 'Account handle/Page naam zaroori hai' });
    const acc = { id: 'A' + (store.accounts.length + 1), gpLgdCode: gp, platform: clean(body.platform, 30) || 'facebook', handle: clean(body.handle, 120), worker: clean(body.worker, 80), status: 'active', connectedAt: new Date().toISOString() };
    if (!store.accounts.some((a) => a.gpLgdCode === gp && a.handle === acc.handle)) store.accounts.push(acc);
    saveStore(store);
    return sendJson(res, 200, { account: acc, totalConnected: store.accounts.filter((a) => a.gpLgdCode === gp).length });
  }
  if (route === '/api/whatsapp/broadcast-simulated' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const gp = Number(body.gpLgdCode || 61937);
    const recipients = store.surveys.filter((s) => s.gpLgdCode === gp && s.consent && s.hasWhatsapp);
    return sendJson(res, 200, { simulation: true, template: clean(body.template, 60) || 'sabha_bulawa', recipients: recipients.length, list: recipients.map((r) => ({ name: r.person, mobile: r.mobile })), note: 'Asal broadcast Meta WhatsApp number approval ke baad jayega — bina opt-in koi nahi jata' });
  }
  if (route === '/api/ads/campaigns' && req.method === 'GET') { const gp = Number(url.searchParams.get('gp') || 61937); const owner = url.searchParams.get('owner') || ''; return sendJson(res, 200, store.campaigns.filter((c) => c.gpLgdCode === gp && (!owner || c.ownerMobile === owner))); }
  if (route === '/api/ads/campaigns' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const preCand = candidateByToken(req);
    const gp = Number(body.gpLgdCode || (preCand && preCand.gpLgdCode) || 61937);
    const budget = Number(body.budget), dailyCap = Number(body.dailyCap || 0);
    if (!PILOT_GPS[gp]) return sendJson(res, 400, { error: 'GP pilot list me nahi hai' });
    if (!budget || budget <= 0) return sendJson(res, 400, { error: 'Budget sahi dalo' });
    if (dailyCap && dailyCap > budget) return sendJson(res, 400, { error: 'Daily cap budget se zyada nahi ho sakta' });
    const cand = candidateByToken(req);
    const adAccountId = clean(body.adAccountId, 40);
    if (cand && adAccountId) {
      const mine = store.candidateAdAccounts[cand.mobile] || [];
      if (!mine.some((a) => a.id === adAccountId)) return sendJson(res, 400, { error: 'Ye ads account aapka nahi hai — pehle apna account add karo' });
    }
    const camp = { id: 'CAMP' + (store.campaigns.length + 1), gpLgdCode: gp, ownerMobile: cand ? cand.mobile : '', adAccountId, name: clean(body.name, 120) || 'Chunav Campaign', budget, dailyCap: dailyCap || Math.max(100, Math.round(budget / 30)), platforms: Array.isArray(body.platforms) ? body.platforms : ['meta'], status: 'draft', spentTotal: 0, createdAt: new Date().toISOString() };
    store.campaigns.push(camp); saveStore(store);
    return sendJson(res, 200, { campaign: camp, note: 'Draft taiyaar hai — asal ad Meta/Google verification + approval ke baad chalega' });
  }
  if (route === '/api/ads/campaigns/status' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const c = store.campaigns.find((x) => x.id === body.id);
    if (!c) return sendJson(res, 404, { error: 'Campaign nahi mili' });
    if (!['draft','active','paused'].includes(body.status)) return sendJson(res, 400, { error: 'Status galat hai' });
    c.status = body.status; saveStore(store);
    return sendJson(res, 200, { campaign: c });
  }
  if (route === '/api/voters/import' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const gp = Number(body.gpLgdCode || 61937);
    if (!PILOT_GPS[gp]) return sendJson(res, 400, { error: 'GP pilot list me nahi hai' });
    const rows = Array.isArray(body.rows) ? body.rows : [];
    let added = 0, skipped = 0;
    for (const r of rows) {
      const name = clean(r.name, 120), epic = clean(r.epic, 30).toUpperCase();
      if (!name) { skipped++; continue; }
      const key = epic || (name + '|' + clean(r.house_no, 40));
      if (store.voters.some((v) => v.gpLgdCode === gp && v.dedupeKey === key)) { skipped++; continue; }
      store.voters.push({ gpLgdCode: gp, name, house_no: clean(r.house_no, 40), epic, dedupeKey: key, source: 'voter_list_import' });
      added++;
    }
    saveStore(store);
    return sendJson(res, 200, { added, skipped, totalVoters: store.voters.filter((v) => v.gpLgdCode === gp).length });
  }
  if (route === '/api/voters') { const gp = Number(url.searchParams.get('gp') || 61937); const rows = store.voters.filter((v) => v.gpLgdCode === gp); return sendJson(res, 200, { count: rows.length, rows: rows.slice(0, 100) }); }
  if (route === '/api/crm/leads') {
    const gp = Number(url.searchParams.get('gp') || 61937);
    const q = String(url.searchParams.get('q') || '').toLowerCase();
    const rows = store.surveys.filter((s) => s.gpLgdCode === gp && (!q || s.person.toLowerCase().includes(q) || s.mobile.includes(q) || s.problem.toLowerCase().includes(q)));
    return sendJson(res, 200, rows);
  }
  if (route === '/api/workers') {
    const gp = Number(url.searchParams.get('gp') || 61937);
    const by = {};
    store.surveys.filter((s) => s.gpLgdCode === gp).forEach((s) => { by[s.worker] = (by[s.worker] || 0) + 1; });
    return sendJson(res, 200, Object.entries(by).map(([worker, entries]) => ({ worker, entries })).sort((a, b) => b.entries - a.entries));
  }
  if (route === '/api/calls/queue' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const gp = Number(body.gpLgdCode || 61937);
    const topic = clean(body.topic, 30) || 'sabha';
    const targets = store.surveys.filter((s) => s.gpLgdCode === gp && s.consent);
    let queued = 0;
    for (const s of targets) {
      if (!store.calls.some((c) => c.gpLgdCode === gp && c.mobile === s.mobile && c.topic === topic)) {
        store.calls.push({ id: 'CALL' + (store.calls.length + 1), gpLgdCode: gp, person: s.person, mobile: s.mobile, topic, status: 'queued_simulation', createdAt: new Date().toISOString() });
        queued++;
      }
    }
    saveStore(store);
    return sendJson(res, 200, { queued, totalQueue: store.calls.filter((c) => c.gpLgdCode === gp).length, note: 'Simulation queue hai — asal call voice API + caller number se hogi' });
  }
  if (route === '/api/calls') { const gp = Number(url.searchParams.get('gp') || 61937); return sendJson(res, 200, store.calls.filter((c) => c.gpLgdCode === gp)); }
  if (route === '/api/election-day') {
    const gp = Number(url.searchParams.get('gp') || 61937);
    if (!PILOT_GPS[gp]) return sendJson(res, 400, { error: 'GP pilot list me nahi hai' });
    const st = statsFor(gp);
    return sendJson(res, 200, {
      gp, coveragePercent: st.coverPercent, surveyDone: st.total,
      checklist: ['Subah 7 baje: opt-in walo ko voting reminder (WhatsApp simulation taiyaar)', 'Booth-wise turnout: voter list judte hi har 2 ghante alert', 'Kam vote booth par karyakarta ko turant bhejna', 'Vote dekar photo bhejne walo ko dhanyavaad + Selfie Wall', 'Shaam ko summary: Admin Panel report'],
      templates: { voteReminder: 'Namaste {{name}} ji, aaj voting hai. Apna vote zaroor dein. — Ganthe Tiwari', thankYou: 'Vote dene ke liye dhanyavaad {{name}} ji. Photo bhej dein to Selfie Wall par lagayenge.' },
    });
  }
  // ---- CYCLE 1 IMPROVEMENTS: info, export, vote-marking, call status, ads spend ----
  if (route === '/api/backup') {
    res.writeHead(200, { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="chunav-backup.json"' });
    return res.end(JSON.stringify(store, null, 2));
  }
  if (route === '/api/info') {
    return sendJson(res, 200, {
      version: 'pilot-2.0', uptimeSec: Math.round(process.uptime()), time: new Date().toISOString(),
      counts: { surveys: store.surveys.length, tickets: store.tickets.length, voters: store.voters.length, posts: store.posts.length, accounts: store.accounts.length, campaigns: store.campaigns.length, calls: store.calls.length, votesMarked: store.votes.filter((v) => v.voted).length },
      walletBalanceDemo: store.walletBalance,
      note: 'Pilot server — asal deployment par PostgreSQL + login ayega',
    });
  }
  if (route === '/api/export/surveys.csv') {
    const gp = Number(url.searchParams.get('gp') || 61937);
    const rows = store.surveys.filter((s) => s.gpLgdCode === gp);
    const esc = (v) => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const csv = ['gp_lgd_code,worker,house,person,mobile,has_whatsapp,consent,problem,detail,meeting,source,created_at',
      ...rows.map((s) => [s.gpLgdCode, s.worker, s.house, s.person, s.mobile, s.hasWhatsapp, s.consent, s.problem, s.detail, s.meeting, s.source, s.createdAt].map(esc).join(','))].join('\n');
    res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="surveys-gp61937.csv"' });
    return res.end(csv);
  }
  if (route === '/api/surveys/delete' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const gp = Number(body.gpLgdCode || 61937), mobile = clean(body.mobile, 10);
    const before = store.surveys.length;
    store.surveys = store.surveys.filter((s) => !(s.gpLgdCode === gp && s.mobile === mobile));
    store.tickets = store.tickets.filter((t) => !(t.gpLgdCode === gp && t.mobile === mobile));
    saveStore(store);
    return sendJson(res, 200, { removed: before - store.surveys.length });
  }
  if (route === '/api/votes/mark' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const gp = Number(body.gpLgdCode || 61937), mobile = clean(body.mobile, 10);
    if (!PILOT_GPS[gp]) return sendJson(res, 400, { error: 'GP pilot list me nahi hai' });
    if (!MOBILE_RE.test(mobile)) return sendJson(res, 400, { error: 'Galat mobile number' });
    if (typeof body.voted !== 'boolean') return sendJson(res, 400, { error: 'voted true/false hona chahiye' });
    let v = store.votes.find((x) => x.gpLgdCode === gp && x.mobile === mobile);
    if (v) { v.voted = body.voted; v.updatedAt = new Date().toISOString(); }
    else { v = { gpLgdCode: gp, mobile, voted: body.voted, markedAt: new Date().toISOString() }; store.votes.push(v); }
    saveStore(store);
    const marked = store.votes.filter((x) => x.gpLgdCode === gp && x.voted).length;
    return sendJson(res, 200, { vote: v, totalVotedMarked: marked });
  }
  if (route === '/api/votes') {
    const gp = Number(url.searchParams.get('gp') || 61937);
    const rows = store.votes.filter((v) => v.gpLgdCode === gp);
    return sendJson(res, 200, { totalMarked: rows.filter((v) => v.voted).length, rows });
  }
  if (route === '/api/calls/status' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const c = store.calls.find((x) => x.id === body.id);
    if (!c) return sendJson(res, 404, { error: 'Call nahi mili' });
    if (!['queued_simulation','done_simulation','callback_needed','opted_out'].includes(body.status)) return sendJson(res, 400, { error: 'Status galat hai' });
    c.status = body.status; saveStore(store);
    return sendJson(res, 200, { call: c });
  }
  if (route === '/api/ads/campaigns/spend' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const c = store.campaigns.find((x) => x.id === body.id);
    if (!c) return sendJson(res, 404, { error: 'Campaign nahi mili' });
    const amount = Number(body.amount);
    if (!amount || amount <= 0) return sendJson(res, 400, { error: 'Amount sahi dalo' });
    if (amount > c.dailyCap) return sendJson(res, 400, { error: 'Ye kharcha daily cap (Rs' + c.dailyCap + ') se zyada hai — cap badhao ya chhota kharcha karo' });
    if ((c.spentTotal || 0) + amount > c.budget) return sendJson(res, 400, { error: 'Poora budget khatm hone wala hai — kharcha roka gaya' });
    // Campaign ka malik ummeedwar hai to usi ke apne Ads Wallet se katega
    let walletBalanceAfter = null;
    if (c.ownerMobile) {
      const w = store.candidateWallets[c.ownerMobile] || { balance: 0, ledger: [] };
      if (amount > w.balance) return sendJson(res, 400, { error: 'Wallet me paisa kam hai (balance Rs' + w.balance + ') — pehle apne Ads Wallet me top-up karo' });
      store.candidateWallets[c.ownerMobile] = w;
      w.balance -= amount;
      w.ledger.push({ time: new Date().toISOString(), type: 'spend_ads_demo', amount, balanceAfter: w.balance, campaignId: c.id });
      walletBalanceAfter = w.balance;
    }
    c.spentTotal = (c.spentTotal || 0) + amount;
    saveStore(store);
    return sendJson(res, 200, { campaign: c, remainingBudget: c.budget - c.spentTotal, walletBalanceAfter, note: 'Simulation kharcha — asal ad kharcha Meta/Google se ayega, yahan uska hisaab hai' });
  }
  // ---- UMMEEDWAR ACCOUNT (khud register + login, PIN hashed store hota hai) ----
  if (route === '/api/areas') return sendJson(res, 200, loadAreas());
  if (route === '/api/auth/candidate/register' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const name = clean(body.name, 80), mobile = clean(body.mobile, 10), pin = clean(body.pin, 12);
    const electionType = ELECTION_TYPES[clean(body.electionType, 30)] ? clean(body.electionType, 30) : 'gram_pradhan';
    const gpRaw = (body.gpLgdCode === null || body.gpLgdCode === '' || body.gpLgdCode === undefined) ? null : Number(body.gpLgdCode);
    const gp = gpRaw && !isNaN(gpRaw) ? gpRaw : null;
    const district = clean(body.district, 60) || (gp === 61937 ? 'Farrukhabad' : '');
    const block = clean(body.block, 80);
    let areaGpName = clean(body.areaGpName || body.gpName, 120);
    if (!areaGpName && gp && PILOT_GPS[gp]) areaGpName = PILOT_GPS[gp].name;
    const assembly = clean(body.assembly, 120), parliament = clean(body.parliament, 120);
    const symbolName = clean(body.symbolName, 120);
    const symbolStatus = ['allotted', 'pending', 'not_known'].includes(body.symbolStatus) ? body.symbolStatus : (symbolName ? 'allotted' : 'pending');
    let promises = [];
    if (Array.isArray(body.promises)) promises = body.promises.map((p) => clean(p, 200)).filter(Boolean).slice(0, 8);
    else if (body.promisesText) promises = String(body.promisesText).split('\n').map((p) => clean(p, 200)).filter(Boolean).slice(0, 8);
    if (!name) return sendJson(res, 400, { error: 'Ummeedwar ka naam zaroori hai' });
    if (!MOBILE_RE.test(mobile)) return sendJson(res, 400, { error: 'Sahi 10 ank mobile dalo' });
    if (!/^[0-9]{4,6}$/.test(pin)) return sendJson(res, 400, { error: 'PIN 4-6 ank ka rakho' });
    if (['gram_pradhan', 'kshetra_bdc', 'zila_panchayat', 'nagar'].includes(electionType) && !areaGpName && !gp) return sendJson(res, 400, { error: 'Apni Gram Panchayat / area chuno' });
    if (electionType === 'vidhan_sabha' && !assembly) return sendJson(res, 400, { error: 'Assembly constituency chuno (MLA/Vidhayak ke liye)' });
    if (electionType === 'lok_sabha' && !parliament) return sendJson(res, 400, { error: 'Lok Sabha constituency chuno (MP ke liye)' });
    if (store.candidates.some((c) => c.mobile === mobile)) return sendJson(res, 400, { error: 'Is mobile se account pehle bana hai — login karo' });
    const salt = crypto.randomBytes(8).toString('hex');
    const cand = { name, mobile, gpLgdCode: gp, salt, pinHash: hashPin(salt, pin), electionType, symbolName, symbolStatus, district, block, assembly, parliament, areaGpName, promises, createdAt: new Date().toISOString() };
    store.candidates.push(cand); saveStore(store);
    return sendJson(res, 200, { ok: true, candidate: publicCandidate(cand), pilotActive: !!PILOT_GPS[gp], note: 'Account ban gaya — ab login karo' });
  }
  if (route === '/api/auth/candidate/login' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const mobile = clean(body.mobile, 10), pin = clean(body.pin, 12);
    const cand = store.candidates.find((c) => c.mobile === mobile);
    if (!cand || cand.pinHash !== hashPin(cand.salt, pin)) return sendJson(res, 401, { error: 'Mobile ya PIN galat hai' });
    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString();
    store.sessions.push({ tokenHash: hashToken(token), mobile, expiresAt });
    saveStore(store);
    return sendJson(res, 200, { token, expiresAt, candidate: publicCandidate(cand) });
  }
  if (route === '/api/auth/candidate/me') {
    const cand = candidateByToken(req);
    if (!cand) return sendJson(res, 401, { error: 'Login nahi hai ya session khatm' });
    return sendJson(res, 200, { candidate: publicCandidate(cand) });
  }
  if (route === '/api/auth/candidate/profile' && req.method === 'POST') {
    const cand = candidateByToken(req);
    if (!cand) return sendJson(res, 401, { error: 'Pehle login karo' });
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    if (body.name && clean(body.name, 80)) cand.name = clean(body.name, 80);
    if (body.electionType && ELECTION_TYPES[clean(body.electionType, 30)]) cand.electionType = clean(body.electionType, 30);
    if (body.symbolName !== undefined) cand.symbolName = clean(body.symbolName, 120);
    if (['allotted', 'pending', 'not_known'].includes(body.symbolStatus)) cand.symbolStatus = body.symbolStatus;
    if (body.district !== undefined) cand.district = clean(body.district, 60);
    if (body.block !== undefined) cand.block = clean(body.block, 80);
    if (body.assembly !== undefined) cand.assembly = clean(body.assembly, 120);
    if (body.parliament !== undefined) cand.parliament = clean(body.parliament, 120);
    if (body.areaGpName !== undefined && clean(body.areaGpName, 120)) cand.areaGpName = clean(body.areaGpName, 120);
    if (body.gpLgdCode !== undefined) { const g = Number(body.gpLgdCode); if (!isNaN(g)) { cand.gpLgdCode = g; if (PILOT_GPS[g] && !cand.areaGpName) cand.areaGpName = PILOT_GPS[g].name; } }
    if (Array.isArray(body.promises)) cand.promises = body.promises.map((p) => clean(p, 200)).filter(Boolean).slice(0, 8);
    else if (body.promisesText !== undefined) cand.promises = String(body.promisesText).split('\n').map((p) => clean(p, 200)).filter(Boolean).slice(0, 8);
    cand.updatedAt = new Date().toISOString();
    saveStore(store);
    return sendJson(res, 200, { candidate: publicCandidate(cand) });
  }

  // ---- HAR UMMEEDWAR KA APNA ADS WALLET (top-up khud karega, paisa alag-alag) ----
  if (route === '/api/candidate/wallet' && req.method === 'GET') {
    const cand = candidateByToken(req);
    if (!cand) return sendJson(res, 401, { error: 'Pehle login karo' });
    const w = store.candidateWallets[cand.mobile] || { balance: 0, ledger: [] };
    return sendJson(res, 200, { balance: w.balance, ledger: w.ledger.slice(-20), note: 'Demo wallet — asal Razorpay top-up judte hi UPI/Card chalega. Ads ka asal kharcha Meta/Google ko jayega, yahan uski seema aur hisaab rahega.' });
  }
  if (route === '/api/candidate/wallet/topup' && req.method === 'POST') {
    const cand = candidateByToken(req);
    if (!cand) return sendJson(res, 401, { error: 'Pehle login karo' });
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const amount = Number(body.amount);
    if (!amount || amount < 10 || amount > 100000) return sendJson(res, 400, { error: 'Amount ₹10 se ₹1,00,000 ke beech hona chahiye' });
    if (!store.candidateWallets[cand.mobile]) store.candidateWallets[cand.mobile] = { balance: 0, ledger: [] };
    const w = store.candidateWallets[cand.mobile];
    w.balance += amount;
    w.ledger.push({ time: new Date().toISOString(), type: 'topup_demo', amount, balanceAfter: w.balance, source: 'candidate_panel' });
    saveStore(store);
    return sendJson(res, 200, { balance: w.balance, added: amount, ledger: w.ledger.slice(-20) });
  }
  if (route === '/api/candidate-wallets') {
    // Agency ke liye: saare ummeedwaron ke balance ek table me (demo mode; PIN env laga ho to Agency UI pin bhejti hai via X-Admin-Pin — yahan sirf ADMIN_PIN check topup jaisa side-effect nahi hai isliye list demo me khuli hai, asal deployment me role-check ayega)
    const rows = store.candidates.map((c) => ({
      name: c.name, mobile: c.mobile, gpName: c.areaGpName || (PILOT_GPS[c.gpLgdCode] ? PILOT_GPS[c.gpLgdCode].name : ''),
      electionType: c.electionType || 'gram_pradhan',
      balance: (store.candidateWallets[c.mobile] || {}).balance || 0,
    }));
    return sendJson(res, 200, rows);
  }

  // ---- UMMEEDWAR KE APNE ADS ACCOUNTS (khud add karega, campaign usi se judega) ----
  const AD_PLATFORMS = ['meta_ads', 'google_ads', 'facebook_page', 'instagram', 'youtube', 'whatsapp'];
  if (route === '/api/candidate/ads-accounts' && req.method === 'GET') {
    const cand = candidateByToken(req);
    if (!cand) return sendJson(res, 401, { error: 'Pehle login karo' });
    return sendJson(res, 200, store.candidateAdAccounts[cand.mobile] || []);
  }
  if (route === '/api/candidate/ads-accounts' && req.method === 'POST') {
    const cand = candidateByToken(req);
    if (!cand) return sendJson(res, 401, { error: 'Pehle login karo' });
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const platform = clean(body.platform, 30);
    const accountId = clean(body.accountId, 80);
    if (!AD_PLATFORMS.includes(platform)) return sendJson(res, 400, { error: 'Platform sahi chuno (meta_ads / google_ads / facebook_page / instagram / youtube / whatsapp)' });
    if (!/^[A-Za-z0-9._-]{3,80}$/.test(accountId)) return sendJson(res, 400, { error: 'Account ID sahi dalo (sirf number/akshar, kam se kam 3)' });
    const list = store.candidateAdAccounts[cand.mobile] || (store.candidateAdAccounts[cand.mobile] = []);
    const existing = list.find((a) => a.platform === platform && a.accountId === accountId);
    if (existing) return sendJson(res, 200, { added: false, duplicate: true, account: existing, accounts: list });
    const acc = { id: 'ACC' + (Object.values(store.candidateAdAccounts).flat().length + 1), platform, accountId, label: clean(body.label, 100), connectedAt: new Date().toISOString() };
    list.push(acc); saveStore(store);
    return sendJson(res, 200, { added: true, account: acc, accounts: list });
  }
  if (route === '/api/candidate/ads-accounts/delete' && req.method === 'POST') {
    const cand = candidateByToken(req);
    if (!cand) return sendJson(res, 401, { error: 'Pehle login karo' });
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const list = store.candidateAdAccounts[cand.mobile] || [];
    const before = list.length;
    store.candidateAdAccounts[cand.mobile] = list.filter((a) => a.id !== body.id);
    saveStore(store);
    return sendJson(res, 200, { removed: before - store.candidateAdAccounts[cand.mobile].length, accounts: store.candidateAdAccounts[cand.mobile] });
  }
  if (route === '/api/candidate-ad-accounts') {
    // Agency ke liye saare ummeedwaron ke jude accounts (ID masked — poori ID sirf owner ko dikhegi)
    const rows = [];
    for (const [mobile, list] of Object.entries(store.candidateAdAccounts)) {
      const cand = store.candidates.find((c) => c.mobile === mobile);
      for (const a of list) rows.push({ candidateName: cand ? cand.name : '', mobile, platform: a.platform, accountIdMasked: '••••' + String(a.accountId).slice(-4), label: a.label || '', connectedAt: a.connectedAt });
    }
    return sendJson(res, 200, rows);
  }

  // ---- GROUND MODE: voter CSV import, karyakarta register, ground readiness ----
  // ---- VOTER SEARCH (Karyakarta App: naam/EPIC/ghar khojo, sadasya chuno) ----
  const normNum = (s) => String(s || '').replace(/[०-९]/g, (d) => '०१२३४५६७८९'.indexOf(d));
  if (route === '/api/voters/search') {
    const gp = Number(url.searchParams.get('gp') || 61937);
    const q = String(url.searchParams.get('q') || '').trim().toLowerCase();
    const houseQ = normNum(url.searchParams.get('house') || '').trim();
    let rows = store.voters.filter((v) => v.gpLgdCode === gp);
    if (houseQ) rows = rows.filter((v) => normNum(v.house_no) === houseQ);
    else if (q) rows = rows.filter((v) => v.name.toLowerCase().includes(q) || (v.epic || '').toLowerCase().includes(q) || normNum(v.house_no).includes(normNum(q)));
    return sendJson(res, 200, { count: rows.length, rows: rows.slice(0, 60), truncated: rows.length > 60 });
  }
  // ---- HOUSEHOLD SURVEY (ek ghar ke chune sadasya, auto-fill naam/ghar, sirf mobile lena hai) ----
  if (route === '/api/surveys/household' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const gp = Number(body.gpLgdCode || 61937);
    if (!PILOT_GPS[gp]) return sendJson(res, 400, { error: 'GP pilot list me nahi hai' });
    const workerName = clean(body.worker, 80);
    if (!workerName) return sendJson(res, 400, { error: 'Karyakarta ka naam zaroori hai' });
    if (body.consent !== true) return sendJson(res, 400, { error: 'Bina haan (consent) ke save nahi hoga' });
    if (!PROBLEMS.includes(body.problem)) return sendJson(res, 400, { error: 'Problem list me nahi hai' });
    const membersIn = Array.isArray(body.members) ? body.members : [];
    if (!membersIn.length) return sendJson(res, 400, { error: 'Kam se kam 1 sadasya chuno (voter list se select karo)' });
    const members = [];
    for (const rawM of membersIn) {
      const epic = clean(rawM.epic, 30).toUpperCase();
      const voter = epic ? store.voters.find((v) => v.gpLgdCode === gp && (v.epic || '').toUpperCase() === epic) : null;
      const name = clean(voter ? voter.name : rawM.name, 120);
      if (!name) return sendJson(res, 400, { error: 'Ek sadasya ka naam khaali hai' });
      const mob = clean(rawM.mobile, 10);
      if (mob && !MOBILE_RE.test(mob)) return sendJson(res, 400, { error: `Sadasya ${name} ka mobile galat hai` });
      members.push({ name, epic, house_no: voter ? voter.house_no : clean(rawM.house_no, 40), age: voter?.age || '', gender: voter?.gender || '', relation: voter?.relation || clean(rawM.relation, 120), mobile: mob, fromVoterList: !!voter });
    }
    const main = members.find((m) => m.mobile) || members[0];
    if (!main.mobile) return sendJson(res, 400, { error: 'Kam se kam 1 sadasya ka sahi mobile dalo (main sampark)' });
    const houseNo = normNum(clean(body.house_no || main.house_no, 40));
    if (!houseNo) return sendJson(res, 400, { error: 'Ghar number zaroori hai (voter select karne par auto aata hai)' });
    const entry = {
      gpLgdCode: gp, worker: workerName, house: houseNo, person: main.name, mobile: main.mobile,
      hasWhatsapp: body.hasWhatsapp === true, consent: true, problem: body.problem,
      detail: clean(body.detail, 500), meeting: ['Haan','Nahi','Pata nahi'].includes(body.meeting) ? body.meeting : 'Pata nahi',
      source: 'household_survey', members, epic: main.epic || '',
    };
    const idxHouse = store.surveys.findIndex((s) => s.gpLgdCode === gp && normNum(s.house) === houseNo && s.source === 'household_survey');
    let result;
    if (idxHouse >= 0) {
      const old = store.surveys[idxHouse];
      const merged = new Map();
      (old.members || []).forEach((m) => merged.set(m.epic || (m.name + '|' + m.mobile), m));
      members.forEach((m) => merged.set(m.epic || (m.name + '|' + m.mobile), m));
      store.surveys[idxHouse] = { ...old, ...entry, members: [...merged.values()], updatedAt: new Date().toISOString() };
      result = { updated: true, survey: store.surveys[idxHouse] };
    } else {
      store.surveys.push({ ...entry, createdAt: new Date().toISOString() });
      result = { created: true, survey: entry };
    }
    agents.runTicketAgent(store);
    saveStore(store);
    return sendJson(res, 200, { ...result, stats: statsFor(gp), note: 'Household survey save — naam/ghar voter list se auto aaye, mobile karyakarta ne liya' });
  }

  if (route === '/api/voters/import-csv' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const gp = Number(body.gpLgdCode || 61937);
    if (!PILOT_GPS[gp]) return sendJson(res, 400, { error: 'GP pilot list me nahi hai' });
    const parseLine = (line) => { const out = []; let cur = '', q = false; for (let i = 0; i < line.length; i++) { const ch = line[i]; if (q) { if (ch === '"') { if (line[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"') q = true; else if (ch === ',') { out.push(cur.trim()); cur = ''; } else cur += ch; } out.push(cur.trim()); return out; };
    const lines = String(body.csv || '').split(/\r?\n/).filter((l) => l.trim());
    if (!lines.length) return sendJson(res, 400, { error: 'CSV khaali hai — pehli line header honi chahiye: name,house_no,epic' });
    const header = parseLine(lines[0]).map((h) => h.toLowerCase());
    const idx = (names) => header.findIndex((h) => names.includes(h));
    const iName = idx(['name', 'voter_name', 'naam']), iHouse = idx(['house_no', 'house', 'house_number', 'ghar']), iEpic = idx(['epic', 'epic_no', 'voter_id']);
    const iAge = idx(['age', 'umar']), iGender = idx(['gender', 'ling']), iRelation = idx(['relation', 'relation_name']);
    if (iName < 0) return sendJson(res, 400, { error: 'CSV header me name column nahi mila (sahi header: name,house_no,epic)' });
    let added = 0, skipped = 0;
    for (const line of lines.slice(1)) {
      const cells = parseLine(line);
      const name = clean(cells[iName], 120);
      const epic = iEpic >= 0 ? clean(cells[iEpic], 30).toUpperCase() : '';
      const house = iHouse >= 0 ? clean(cells[iHouse], 40) : '';
      if (!name) { skipped++; continue; }
      const key = epic || (name + '|' + house);
      const existing = store.voters.find((v) => v.gpLgdCode === gp && v.dedupeKey === key);
      if (existing) {
        // Dobara import par age/gender/relation bhar do (pehle wale import me ye field nahi the)
        if (iAge >= 0 && !existing.age) existing.age = clean(cells[iAge], 10);
        if (iGender >= 0 && !existing.gender) existing.gender = clean(cells[iGender], 20);
        if (iRelation >= 0 && !existing.relation) existing.relation = clean(cells[iRelation], 120);
        skipped++; continue;
      }
      store.voters.push({ gpLgdCode: gp, name, house_no: house, epic, age: iAge >= 0 ? clean(cells[iAge], 10) : '', gender: iGender >= 0 ? clean(cells[iGender], 20) : '', relation: iRelation >= 0 ? clean(cells[iRelation], 120) : '', dedupeKey: key, source: 'voter_csv_import' });
      added++;
    }
    saveStore(store);
    return sendJson(res, 200, { added, skipped, totalVoters: store.voters.filter((v) => v.gpLgdCode === gp).length });
  }
  if (route === '/api/workers/list') { const gp = Number(url.searchParams.get('gp') || 61937); return sendJson(res, 200, store.workers.filter((w) => w.gpLgdCode === gp)); }
  if (route === '/api/workers/import' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const gp = Number(body.gpLgdCode || 61937);
    if (!PILOT_GPS[gp]) return sendJson(res, 400, { error: 'GP pilot list me nahi hai' });
    // Ummeedwar apne hi GP me worker add karega; bina token ke sirf demo mode (bina ADMIN_PIN) chalega
    const cand = candidateByToken(req);
    if (cand && cand.gpLgdCode !== gp) return sendJson(res, 403, { error: 'Aap sirf apne gaon me karyakarta add kar sakte ho' });
    if (!cand && !pinOk()) return sendJson(res, 403, { error: 'Pehle login karo, ya sahi Admin PIN bhejo' });
    const rows = Array.isArray(body.rows) ? body.rows : (body.workers || []);
    let added = 0, skipped = 0; const rejected = [];
    for (const r of rows) {
      const mobile = clean(r.mobile, 10);
      if (!MOBILE_RE.test(mobile)) { rejected.push({ mobile, error: 'galat mobile' }); continue; }
      if (r.consent !== true && String(r.consent) !== 'haan') { rejected.push({ mobile, error: 'bina haan ke register nahi hoga' }); continue; }
      if (store.workers.some((w) => w.gpLgdCode === gp && w.mobile === mobile)) { skipped++; continue; }
      store.workers.push({ gpLgdCode: gp, name: clean(r.name, 80), mobile, hasWhatsapp: r.hasWhatsapp === true || String(r.hasWhatsapp) === 'haan', mohalla: clean(r.mohalla, 80), role: clean(r.role, 30) || 'worker', consent: true, addedByCandidate: cand ? cand.mobile : '', addedAt: new Date().toISOString() });
      added++;
    }
    saveStore(store);
    return sendJson(res, 200, { added, skipped, rejected, totalWorkers: store.workers.filter((w) => w.gpLgdCode === gp).length });
  }
  if (route === '/api/ground') {
    const gp = Number(url.searchParams.get('gp') || 61937);
    if (!PILOT_GPS[gp]) return sendJson(res, 400, { error: 'GP pilot list me nahi hai' });
    const voters = store.voters.filter((v) => v.gpLgdCode === gp).length;
    const workers = store.workers.filter((w) => w.gpLgdCode === gp).length;
    const surveys = store.surveys.filter((s) => s.gpLgdCode === gp && s.source !== 'demo_seed').length;
    const hh = PILOT_GPS[gp].households2011;
    return sendJson(res, 200, {
      gp, gpName: PILOT_GPS[gp].name, households2011: hh,
      votersImported: voters, workersRegistered: workers, realSurveysDone: surveys,
      readyForSurvey: voters > 0 && workers > 0,
      daysEstimate: workers > 0 ? Math.ceil(hh / (workers * 50)) : null,
      checklist: [
        { item: 'Voter list import (ECI PDF → CSV → /api/voters/import-csv)', done: voters > 0 },
        { item: 'Karyakarta register (naam-mobile-haan)', done: workers > 0 },
        { item: 'Ummeedwar photo + poster print', done: false },
        { item: 'Ghar-ghar survey shuru', done: surveys > 0 },
        { item: 'Roz shaam supervisor 10% check call', done: surveys >= 20 },
      ],
    });
  }
  // ---- API SETTINGS (Agency Panel) — keys masked dikhengi, plaintext kabhi nahi ----
  if (route === '/api/settings' && req.method === 'GET') return sendJson(res, 200, settingsView());
  if (route === '/api/settings' && req.method === 'POST') {
    if (!pinOk()) return sendJson(res, 403, { error: 'PIN galat hai (ADMIN_PIN set hai to sahi PIN bhejo)' });
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const known = new Set(SETTING_DEFS.map((d) => d.key));
    const saved = [], cleared = [];
    for (const [k, v] of Object.entries(body.values || {})) {
      if (!known.has(k)) continue;
      const val = clean(v, 600);
      if (val) { store.settings[k] = val; saved.push(k); }
    }
    for (const k of (body.clear || [])) { if (known.has(k)) { delete store.settings[k]; cleared.push(k); } }
    saveStore(store);
    return sendJson(res, 200, { saved, cleared, settings: settingsView(), agents: agents.agentStatus(store).agents });
  }
  // ---- WEBHOOKS (Meta/WhatsApp asal events yahan aayenge — verify + process) ----
  if (route === '/api/webhooks/meta' && req.method === 'GET') {
    const mode = url.searchParams.get('hub.mode'), tok = url.searchParams.get('hub.verify_token'), ch = url.searchParams.get('hub.challenge');
    const expected = store.settings.meta_verify_token || store.settings.whatsapp_verify_token;
    if (mode === 'subscribe' && expected && tok === expected) { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end(ch || ''); }
    return sendJson(res, 403, { error: 'Verify token galat hai — pehle Agency Settings me verify token dalo' });
  }
  if (route === '/api/webhooks/meta' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    let processed = 0;
    for (const entry of (body.entry || [])) {
      for (const ch of (entry.changes || [])) {
        for (const cm of ((ch.value || {}).comments || [])) {
          const text = cm.text || '';
          if (!text) continue;
          const r = agents.simulateComment(text);
          agents.bumpSim(store, 'comment');
          store.audit.push({ time: new Date().toISOString(), action: `WEBHOOK comment (${r.sentiment}): ${r.action}` });
          store.webhookEvents.push({ time: new Date().toISOString(), type: 'meta_comment', text: text.slice(0, 200), sentiment: r.sentiment, action: r.action });
          processed++;
        }
      }
      for (const msg of (entry.messaging || [])) {
        const text = (msg.message || {}).text || '';
        if (!text) continue;
        const r = agents.simulateComment(text);
        agents.bumpSim(store, 'comment');
        store.audit.push({ time: new Date().toISOString(), action: `WEBHOOK DM (${r.sentiment}): ${r.action}` });
        store.webhookEvents.push({ time: new Date().toISOString(), type: 'meta_dm', text: text.slice(0, 200), sentiment: r.sentiment, action: r.action });
        processed++;
      }
    }
    store.webhookEvents = store.webhookEvents.slice(-50);
    saveStore(store);
    return sendJson(res, 200, { received: true, processed });
  }
  if (route === '/api/webhooks/whatsapp' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    let processed = 0;
    for (const entry of (body.entry || [])) {
      for (const ch of (entry.changes || [])) {
        for (const m of (((ch.value || {}).messages) || [])) {
          const text = (m.text || {}).body || '';
          if (!text) continue;
          const r = agents.simulateWhatsApp(text);
          agents.bumpSim(store, 'whatsapp');
          store.audit.push({ time: new Date().toISOString(), action: `WEBHOOK WhatsApp (${r.intent}): ${r.action}` });
          store.webhookEvents.push({ time: new Date().toISOString(), type: 'whatsapp', text: text.slice(0, 200), intent: r.intent, action: r.action });
          processed++;
        }
      }
    }
    store.webhookEvents = store.webhookEvents.slice(-50);
    saveStore(store);
    return sendJson(res, 200, { received: true, processed });
  }
  if (route === '/api/webhooks/events') return sendJson(res, 200, store.webhookEvents.slice(-20));
  // ---- Asal FB post try (token+page set ho to Graph API, nahi to simulation) ----
  if (route === '/api/posts/publish' && req.method === 'POST') {
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const post = store.posts.find((p) => p.id === body.id);
    if (!post) return sendJson(res, 404, { error: 'Post nahi mila' });
    const tok = store.settings.meta_access_token, page = store.settings.fb_page_id;
    if (!tok || !page) return sendJson(res, 200, { mode: 'simulation', note: 'Token/page set nahi hai — pehle Agency Settings me Meta token + Page ID dalo' });
    try {
      const form = new URLSearchParams({ message: post.content, access_token: tok });
      const r = await fetch(`https://graph.facebook.com/v21.0/${encodeURIComponent(page)}/feed`, { method: 'POST', body: form, signal: AbortSignal.timeout(12000) });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.id) { post.status = 'posted_live'; post.externalId = j.id; saveStore(store); return sendJson(res, 200, { mode: 'live', post }); }
      post.lastError = ((j.error || {}).message || ('HTTP ' + r.status)).slice(0, 300); saveStore(store);
      return sendJson(res, 200, { mode: 'live-attempt-failed', error: post.lastError, hint: 'Token/Page ID sahi karo ya permission review karao' });
    } catch (e) {
      return sendJson(res, 200, { mode: 'live-attempt-failed', error: String(e.message || e).slice(0, 300) });
    }
  }
  if (route === '/api/wallet/ledger') return sendJson(res, 200, store.walletLedger);

  if (route === '/api/wallet') return sendJson(res, 200, { balance: store.walletBalance, note: 'DEMO wallet — asal Razorpay judte hi live hoga' });
  if (route === '/api/wallet/topup' && req.method === 'POST') {
    if (!pinOk()) return sendJson(res, 403, { error: 'PIN galat hai (ADMIN_PIN set hai to sahi PIN bhejo)' });
    let body; try { body = await readBody(req); } catch { return sendJson(res, 400, { error: 'Galat JSON' }); }
    const amount = Number(body.amount);
    if (!amount || amount <= 0 || amount > 100000) return sendJson(res, 400, { error: 'Amount 1 se 100000 ke beech hona chahiye' });
    store.walletBalance += amount;
    store.walletLedger.push({ time: new Date().toISOString(), type: 'topup_demo', amount, balanceAfter: store.walletBalance });
    saveStore(store);
    return sendJson(res, 200, { balance: store.walletBalance, added: amount });
  }

  // React app (web/dist) — /react/ par live, purane panels fallback ke liye waise hi rahenge
  if ((route === '/react' || route.startsWith('/react/')) && req.method === 'GET') {
    const distDir = path.join(__dirname, '..', 'web', 'dist');
    let rel = route === '/react' ? 'index.html' : decodeURIComponent(route.slice('/react/'.length));
    if (!rel) rel = 'index.html';
    let file = path.join(distDir, rel);
    if (!file.startsWith(distDir)) return sendJson(res, 403, { error: 'Galat path' });
    try {
      const st = fs.statSync(file);
      if (st.isDirectory()) file = path.join(distDir, 'index.html');
    } catch { file = path.join(distDir, 'index.html'); }
    return fs.readFile(file, (err, data) => {
      if (err) return sendJson(res, 404, { error: 'React build nahi mili — web/ me npm run build chalao' });
      const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json' };
      res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  }

  if (STATIC[route] && req.method === 'GET') {
    const file = path.join(APP_DIR, STATIC[route]);
    fs.readFile(file, (err, data) => {
      if (err) return sendJson(res, 404, { error: 'Page nahi mila' });
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(data);
    });
    return;
  }
  return sendJson(res, 404, { error: 'Route nahi mila: ' + route });
});

server.listen(PORT, () => {
  console.log(`Shamaspur pilot server chalu: http://localhost:${PORT}`);
  console.log('  Survey App  -> http://localhost:' + PORT + '/');
  console.log('  Admin Panel -> http://localhost:' + PORT + '/admin.html');
  console.log('  Agency Panel-> http://localhost:' + PORT + '/agency.html');
});
