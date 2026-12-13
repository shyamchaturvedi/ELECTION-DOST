// AI Agents — Shamaspur Bhikhari Pilot
// Senior note: Abhi ye LOCAL RULE AGENTS hain (bina koi AI API key ke chalte hain).
// LLM API (Gemini/GPT) judte hi yahi agents smart jawab likhenge — routes aur data same rahega.
// Har agent: trigger -> check -> action -> audit log. Galat kaam ho to sab record me dikhega.

const config = require('../config.json');
const CANDIDATE = (config.candidate && config.candidate.name_display) || 'Ganthe Tiwari';
const PROMISES = (config.candidate && config.candidate.promises_hindi) || [];

function gpRows(store, gp) { return store.surveys.filter((s) => s.gpLgdCode === gp); }

function countsByProblem(rows) {
  const c = {};
  rows.forEach((r) => { c[r.problem] = (c[r.problem] || 0) + 1; });
  return c;
}

// ---- Ticket Agent: har survey se uski problem ka ticket (duplicate nahi banayega) ----
function runTicketAgent(store) {
  let created = 0;
  const actions = [];
  store.ticketSeq = store.ticketSeq || 0;
  for (const s of store.surveys) {
    const exists = store.tickets.some((t) => t.gpLgdCode === s.gpLgdCode && t.mobile === s.mobile);
    if (exists) continue;
    store.ticketSeq += 1;
    const ticket = {
      id: 'T' + String(store.ticketSeq).padStart(4, '0'),
      gpLgdCode: s.gpLgdCode,
      mobile: s.mobile,
      person: s.person,
      house: s.house,
      category: s.problem,
      title: `${s.problem} — ${s.person} (${s.house})`,
      detail: s.detail || '',
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    store.tickets.push(ticket);
    created += 1;
    actions.push(`Ticket ${ticket.id} bana: ${ticket.title}`);
  }
  return { created, actions };
}

// ---- Report Agent: roz ki report text (Admin Panel + WhatsApp ke liye) ----
function generateReport(store, gp, households2011) {
  const rows = gpRows(store, gp);
  const counts = countsByProblem(rows);
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const wa = rows.filter((r) => r.hasWhatsapp).length;
  const meetingYes = rows.filter((r) => r.meeting === 'Haan').length;
  const openTickets = store.tickets.filter((t) => t.gpLgdCode === gp && t.status === 'open').length;
  const lines = [
    `Namaste 🙏 ${CANDIDATE} — Shamaspur Bhikhari aaj ki report`,
    `• Kul survey: ${rows.length} ghar (Census 326 ghar me ${households2011 ? Math.min(100, Math.round(rows.length / households2011 * 100)) : 0}%)`,
    `• Haan wale (sampark ke liye): ${rows.length}`,
    `• WhatsApp number: ${wa}`,
    `• Sabha me aana chahta hai: ${meetingYes} log`,
    `• Khuli shikayatein (tickets): ${openTickets}`,
    `• Sabse badi problem: ${top.length ? top.map(([p, c]) => `${p} (${c})`).join(', ') : '—'}`,
    `Agla kadam: sabse badi problem par karyakarta dobara jayein, sabha bulawa bhejein.`,
  ];
  return lines.join('\n');
}

// ---- Content Agent: ready post (WhatsApp/FB/Insta) topic ke hisaab se ----
function generateContent(topicRaw) {
  const topic = String(topicRaw || 'general').toLowerCase();
  const pack = {
    sadak: {
      title: 'RCC Sadak',
      whatsapp: `🙏 Namaste Shamaspur Bhikhari!\nHamara vaada: gaon me RCC sadak banna.\nAapki sadak ki problem humein WhatsApp par likhein, ticket banega aur karyakarta aapko update dega.\n— ${CANDIDATE}`,
      facebook: `Shamaspur Bhikhari ke liye pakki baat: RCC sadak banegi. Aapki gali-mohalle ki sadak kaisi hai? Comment me likhein, hum sunenge. #ShamaspurBhikhari #Farrukhabad`,
      instagram: `RCC sadak, pakka vaada 🛣️\nShamaspur Bhikhari badlega, saath me.\n— ${CANDIDATE}`,
    },
    park: {
      title: 'Park',
      whatsapp: `🌳 Shamaspur Bhikhari me park banna hamara vaada hai — bachchon ke khelne aur bado ke baithne ki jagah.\nPark kahan banna chahiye? Apni jagah WhatsApp par batayein.\n— ${CANDIDATE}`,
      facebook: `Gaon me park — bachche khelenge, buzurg baithenge. Aap batayein park kahan ho? #ShamaspurBhikhari`,
      instagram: `Park banna pakka 🌳 Shamaspur Bhikhari ke liye hariyali aur suvidha.`,
    },
    shaadi: {
      title: 'Ladkiyon ki shaadi me madad',
      whatsapp: `🙏 Needy parivaro ki ladkiyon ki shaadi me ₹10,000 ki madad — ye hamara vaada hai.\nYogyata ki jaankari ke liye WhatsApp par "SHAADI" likhein, team sampark karegi.\n— ${CANDIDATE}`,
      facebook: `Needy parivaro ki betiyon ki shaadi me ₹10,000 ki madad. Jaankari ke liye sampark karein. #ShamaspurBhikhari`,
      instagram: `Betiyon ki shaadi me sahyog — needy parivaro ke saath khade hain.`,
    },
    needy: {
      title: 'Needy parivar madad',
      whatsapp: `🙏 Gram Panchayat me sabhi zarooratmand parivaro ki madad hamari pehchan hai.\nAgar aapko madad chahiye to WhatsApp par apni problem likhein — ticket banega.\n— ${CANDIDATE}`,
      facebook: `Koi parivar peeche nahi rahega. Zarooratmand parivaro ki madad ke liye sampark karein.`,
      instagram: `Sabka saath, sabki madad — Shamaspur Bhikhari.`,
    },
  };
  const key = Object.keys(pack).find((k) =>
    topic.includes(k) || topic.includes({ sadak: 'road' }[k] || k));
  const item = pack[key] || {
    title: 'Samanya baithak',
    whatsapp: `🙏 Namaste Shamaspur Bhikhari!\n${CANDIDATE} aapke beech aayenge. Hamare vaade: RCC sadak, park, ladkiyon ki shaadi me ₹10,000 ki madad, needy parivaro ki madad.\nBaithak ki jaankari ke liye HAAN likh dein.\n— ${CANDIDATE}`,
    facebook: `Shamaspur Bhikhari me badlav ki baat — ${CANDIDATE} ke saath. Comment me apni problem likhein.`,
    instagram: `Shamaspur Bhikhari badlega — ${CANDIDATE} ke saath.`,
  };
  return { topic: item.title, promises: PROMISES, candidate: CANDIDATE, ...item };
}

// ---- Follow-up Agent: sabha ke liye HAAN bolne walo ki list ----
function followupList(store, gp) {
  return gpRows(store, gp)
    .filter((r) => r.meeting === 'Haan')
    .map((r) => ({ name: r.person, mobile: r.mobile, house: r.house, problem: r.problem }));
}

// ---- NAYE AGENTS (missing the, ab jode gaye) ----
const GP_HOUSEHOLDS = { 61937: 326, 61933: 587 };
function runPostingAgent(store) {
  let n = 0;
  store.posts.forEach((p) => { if (p.status === 'draft' || p.status === 'scheduled') { p.status = 'posted_simulated'; n++; } });
  return { done: n, actions: [`Posting Agent: ${n} post queue se published (simulation — asal post Meta API se)`] };
}
function runLeadAgent(store) {
  const leads = store.surveys.filter((s) => s.consent).length;
  const noMobile = store.surveys.filter((s) => !s.mobile).length;
  return { done: leads, actions: [`Lead/CRM Agent: ${leads} opt-in lead hain${noMobile ? `, ${noMobile} me mobile baki hai — follow-up karo` : ''}`] };
}
function runWorkerMonitorAgent(store) {
  const inactive = (store.workers || []).filter((w) => !store.surveys.some((s) => s.worker === w.name));
  return { done: (store.workers || []).length, actions: [`Worker Monitor Agent: ${inactive.length} registered karyakarta ne abhi survey nahi kiya${inactive.length ? ' — ' + inactive.map((w) => w.name).slice(0, 3).join(', ') : ''}`] };
}
function runElectionDayAgent(store) {
  const voted = (store.votes || []).filter((v) => v.voted).length;
  return { done: voted, actions: [`Election Day Agent: ${voted} vote marked hain — subah reminder list taiyaar (opt-in ${store.surveys.filter((s) => s.consent).length})`] };
}
function runWalletAgent(store) {
  const low = store.walletBalance < 1000;
  return { done: (store.walletLedger || []).length, actions: [`Wallet Agent: balance ₹${store.walletBalance}${low && store.walletLedger.length ? ' — LOW BALANCE, top-up karo' : ' — theek hai'}`] };
}
function runAccountHealthAgent(store) {
  const active = (store.accounts || []).filter((a) => a.status === 'active').length;
  return { done: active, actions: [`Account Health Agent: ${active} account active jude hain`] };
}
function runDataCleanAgent(store) {
  const seen = new Set(); let dup = 0;
  (store.voters || []).forEach((v) => { if (v.epic) { if (seen.has(v.epic)) dup++; seen.add(v.epic); } });
  const noEpic = (store.voters || []).filter((v) => !v.epic).length;
  return { done: (store.voters || []).length, actions: [`Data Clean Agent: ${(store.voters || []).length} voter check hue, duplicate EPIC ${dup}${noEpic ? `, bina EPIC ${noEpic}` : ''}`] };
}
function runQaAgent(store) {
  const sample = store.surveys.filter((_, i) => i % 10 === 0);
  return { done: sample.length, actions: [`QA Agent: ${sample.length} survey supervisor check-call ke liye select hui (har 10vi entry)`] };
}

// ---- Saare agents ek saath chalao (Agency Panel ka "Run All" button yahi karega) ----
function runAllAgents(store) {
  const actions = [];
  const t = runTicketAgent(store);
  actions.push(`Ticket Agent: ${t.created} naye ticket banaye`);
  actions.push(...t.actions);
  const followups = store.surveys.filter((s) => s.meeting === 'Haan').length;
  actions.push(`Follow-up Agent: ${followups} log sabha ke liye HAAN bole — list taiyaar`);
  actions.push(`Report Agent: har GP ki roz report taiyaar (Admin Panel me dikhegi)`);
  actions.push(`Content Agent: RCC sadak / park / shaadi madad / needy madad par ready post taiyaar`);
  actions.push(`Insight Agent: sabse badi problem auto-count ho rahi hai`);
  [runPostingAgent, runLeadAgent, runWorkerMonitorAgent, runElectionDayAgent, runWalletAgent, runAccountHealthAgent, runDataCleanAgent, runQaAgent].forEach((fn) => {
    try { actions.push(...fn(store).actions); } catch (e) { actions.push(`Ek agent me dikkat: ${e.message}`); }
  });
  actions.push(`Audit Agent: saare actions is run me record ho gaye`);
  const now = new Date().toISOString();
  store.lastAgentRun = now;
  actions.forEach((a) => store.audit.push({ time: now, action: a }));
  return { ranAt: now, ticketsCreated: t.created, actions };
}

function agentStatus(store) {
  const totalSurveys = store.surveys.length;
  const openTickets = store.tickets.filter((t) => t.status === 'open').length;
  const S = store.settings || {};
  const has = (...ks) => ks.every((k) => !!S[k]);
  const modeFor = (keys) => (has(...keys) ? 'ready-api' : 'simulation');
  const agents = [
    { id: 'ticket', name: 'Ticket Agent', kaam: 'Survey se shikayat ticket banata hai', on: true, mode: 'local-rule', done: store.tickets.length },
    { id: 'report', name: 'Report Agent', kaam: 'Roz ki report banata hai', on: true, mode: 'local-rule', done: totalSurveys ? 1 : 0 },
    { id: 'content', name: 'Content Agent', kaam: 'Vaado par ready WhatsApp/FB post banata hai', on: true, mode: 'local-rule', done: 4 },
    { id: 'followup', name: 'Follow-up Agent', kaam: 'Sabha HAAN walo ki list banata hai', on: true, mode: 'local-rule', done: store.surveys.filter((s) => s.meeting === 'Haan').length },
    { id: 'insight', name: 'Insight Agent', kaam: 'Sabse badi problem ginata hai', on: true, mode: 'local-rule', done: totalSurveys },
    { id: 'posting', name: 'Posting/Scheduler Agent', kaam: 'Post queue se sab accounts par bhejta hai', on: true, mode: 'local-rule', done: (store.posts || []).filter((p) => p.status === 'posted_simulated' || p.status === 'posted_live').length },
    { id: 'lead', name: 'Lead/CRM Agent', kaam: 'Opt-in leads ginata hai, bina mobile walo par nazar', on: true, mode: 'local-rule', done: store.surveys.filter((s) => s.consent).length },
    { id: 'workermonitor', name: 'Worker Monitor Agent', kaam: 'Register karyakarta me se kisne survey nahi kiya, dikhata hai', on: true, mode: 'local-rule', done: (store.workers || []).length },
    { id: 'electionday', name: 'Election Day Agent', kaam: 'Vote marking ginata hai, reminder list taiyaar', on: true, mode: 'local-rule', done: (store.votes || []).filter((v) => v.voted).length },
    { id: 'walletagent', name: 'Wallet Agent', kaam: 'Balance kam ho to top-up alert', on: true, mode: 'local-rule', done: (store.walletLedger || []).length },
    { id: 'accounthealth', name: 'Account Health Agent', kaam: 'Jude accounts ki sehat (active kitne)', on: true, mode: 'local-rule', done: (store.accounts || []).filter((a) => a.status === 'active').length },
    { id: 'dataclean', name: 'Data Clean Agent', kaam: 'Voter/survey duplicate aur kami check', on: true, mode: 'local-rule', done: (store.voters || []).length },
    { id: 'qa', name: 'QA Supervisor Agent', kaam: 'Har 10vi entry check-call ke liye select karta hai', on: true, mode: 'local-rule', done: store.surveys.filter((_, i) => i % 10 === 0).length },
    { id: 'comment', name: 'Comment/DM Agent', kaam: 'FB/Insta comment ka jawab — key set hai to READY, nahi to simulation', on: true, mode: modeFor(['meta_access_token', 'fb_page_id']), done: (store.simCounts && store.simCounts.comment) || 0 },
    { id: 'whatsapp', name: 'WhatsApp Agent', kaam: 'Chatbot + broadcast — key set hai to READY, nahi to simulation', on: true, mode: modeFor(['whatsapp_access_token', 'whatsapp_phone_id', 'whatsapp_verify_token']), done: (store.simCounts && store.simCounts.whatsapp) || 0 },
    { id: 'ads', name: 'Ads Agent', kaam: 'Ad budget baantna — key set hai to READY, nahi to simulation', on: true, mode: modeFor(['meta_access_token', 'google_ads_developer_token', 'google_ads_customer_id']), done: (store.simCounts && store.simCounts.ads) || 0 },
    { id: 'rumor', name: 'Rumor Agent', kaam: 'Jhooti khabar check — key set hai to READY, nahi to simulation', on: true, mode: (has('x_bearer_token') || has('news_api_key')) ? 'ready-api' : 'simulation', done: (store.simCounts && store.simCounts.rumor) || 0 },
    { id: 'booth', name: 'Booth Agent', kaam: 'Coverage hisaab — survey data se chalta hai, turnout voter list se', on: totalSurveys > 0, mode: totalSurveys > 0 ? 'local-active' : 'waiting-data', done: totalSurveys },
    { id: 'calling', name: 'Calling Bot (AI Voice)', kaam: 'Sabha/vote reminder call — key set hai to READY, nahi to simulation', on: true, mode: modeFor(['voice_api_key']), done: (store.simCounts && store.simCounts.calling) || 0 },
  ];
  return { agents, openTickets, totalTickets: store.tickets.length, totalSurveys, lastAgentRun: store.lastAgentRun || null, candidate: CANDIDATE };
}

// ---- SIMULATION AGENTS (Demo/Test ke liye — asal API judte hi yahi logic live data par chalega) ----
function bumpSim(store, key) { store.simCounts = store.simCounts || {}; store.simCounts[key] = (store.simCounts[key] || 0) + 1; }

function simulateComment(textRaw) {
  const text = String(textRaw || '');
  const t = text.toLowerCase();
  let sentiment = 'neutral', draft, action;
  if (/viral|jhoothi khabar|afwah|paisa kha|ghotala|suna hai/.test(t)) {
    sentiment = 'rumor';
    draft = `Namaste, ye jaankari sahi nahi lagti. Sahi jaankari ke liye humse sampark karein, hum saboot ke saath batayenge. — ${CANDIDATE}`;
    action = 'HUMAN_APPROVE — rumor hai, bina jaanch jawab mat bhejo, IT cell ko alert';
  } else if (/kharab|bewakoof|chor|jhooth|bakwas|ganda|nafrat|kab hoga|kab banega/.test(t) || /kya|kab|kaise/.test(t) && text.includes('?')) {
    sentiment = /kharab|chor|jhooth|bakwas|ganda/.test(t) ? 'negative' : 'question';
    draft = sentiment === 'question'
      ? `Namaste, sawal ke liye dhanyavaad. Is par hum sahi jaankari lekar aapko jawab denge. — ${CANDIDATE}`
      : `Namaste, aapki baat humne suni. Kaam me deri hui to maafi chahenge — ab kaam hoga, ticket bana kar update denge. — ${CANDIDATE}`;
    action = 'HUMAN_APPROVE — draft taiyaar hai, IT cell ek click me bhejega';
  } else if (/dhanyavaad|shukriya|badhai|shandar|accha|bahut badhiya/.test(t)) {
    sentiment = 'positive';
    draft = `Dhanyavaad aapka 🙏 Aapka saath hi hamari taakat hai. — ${CANDIDATE}`;
    action = 'AUTO_SAFE — ye wala jawab khud bhej sakte hain';
  } else {
    draft = `Namaste, comment ke liye dhanyavaad. Apni problem likhein, ticket banega. — ${CANDIDATE}`;
    action = 'HUMAN_APPROVE — draft taiyaar hai';
  }
  return { simulation: true, input: text, sentiment, draftReply: draft, action };
}

function simulateWhatsApp(textRaw) {
  const text = String(textRaw || '');
  const t = text.toLowerCase();
  let intent = 'menu', reply;
  if (/sabha|baithak|meeting/.test(t)) {
    intent = 'sabha';
    reply = `Agli baithak ki jaankari jald milegi. Aane ke liye HAAN likh dein, hum yaad dila denge. — ${CANDIDATE} team`;
  } else if (/shaadi|madad|10000|10,000|10k/.test(t)) {
    intent = 'shaadi_madad';
    reply = `Needy parivaro ki ladkiyon ki shaadi me ₹10,000 ki madad hamara vaada hai. Apna naam, gaon aur mobile bhej dein, team sampark karegi. — ${CANDIDATE} team`;
  } else if (/sadak|paani|naali|bijli|shikayat|problem|kharab/.test(t)) {
    intent = 'shikayat';
    reply = `Shikayat darj karne ke liye dhanyavaad. Ticket ban gaya hai, karyakarta jald sampark karega aur update dega. — ${CANDIDATE} team`;
  } else if (/follow|update|kab hoga|status/.test(t)) {
    intent = 'followup';
    reply = `Apne ticket ka number bhej dein, hum turant sthiti batayenge. — ${CANDIDATE} team`;
  } else {
    reply = `Namaste 🙏 Main ${CANDIDATE} ki team se hoon (Shamaspur Bhikhari).\n1 Sabha ki jaankari  2 Shikayat  3 Shaadi me madad  4 Team se baat\nNumber ya shabd likhein.`;
  }
  return { simulation: true, input: text, intent, botReply: reply, action: 'LIVE me yahi jawab WhatsApp API se jayega (number approval baki)' };
}

function simulateRumor(textRaw) {
  const text = String(textRaw || '');
  const t = text.toLowerCase();
  const hits = ['jhooth', 'fake', 'viral', 'afwah', 'ghotala', 'paisa kha', 'scam', 'suna hai'].filter((k) => t.includes(k));
  const risk = hits.length >= 2 ? 'HIGH' : hits.length === 1 ? 'MEDIUM' : 'LOW';
  return {
    simulation: true, input: text, riskWords: hits, risk,
    draftJawab: `Namaste, is baat ki jaankari galat hai. Sahi baat ye hai: ${PROMISES.join('; ')}. Agar saboot chahiye to hum denge. — ${CANDIDATE}`,
    action: risk === 'LOW' ? 'Alert ki zaroorat nahi' : 'IT CELL ALERT — pehle jaanch karo, phir upar wala draft bhejo',
  };
}

function adsSimulation(budgetRaw) {
  const budget = Math.max(0, Number(budgetRaw) || 10000);
  return {
    simulation: true, budget,
    split: { meta_facebook_instagram: Math.round(budget * 0.8), google_youtube_search: Math.round(budget * 0.2) },
    dailyCapSuggestion: Math.max(100, Math.round(budget / 30)),
    note: 'Gaon level par Meta (5-10 km radius) sabse asardar hai, isliye 80/20 rakha hai. Ye simulation hai — asal ad Meta/Google verification ke baad chalega, kharcha wallet se katega aur daily cap lagega.',
  };
}

function boothReadiness(store, gp, households2011) {
  const rows = gpRows(store, gp);
  const done = rows.length;
  const left = Math.max(0, households2011 - done);
  return {
    gpLgdCode: gp, surveyDone: done, households2011, coveragePercent: Math.min(100, Math.round(done / households2011 * 100)),
    workersNeededApprox: Math.ceil(left / 50) || 0,
    note: 'Ek karyakarta roz ~50 ghar cover kare to itne worker-kitne din lagenge is hisaab se. Asal turnout voter list (booth-wise) judte hi milega.',
    status: done === 0 ? 'waiting-data' : done >= households2011 ? 'ready' : 'in-progress',
  };
}

// ---- DEMO SEED (sirf test ke liye, source='demo_seed' se saaf ho jata hai) ----
const DEMO_ROWS = [
  { gpLgdCode: 61937, worker: 'Demo Karyakarta', house: '10, purvi mohalla', person: 'Demo Vyakti 1', mobile: '9000000001', hasWhatsapp: true, consent: true, problem: 'Sadak', detail: 'DEMO: sadak kharab hai', meeting: 'Haan', source: 'demo_seed' },
  { gpLgdCode: 61937, worker: 'Demo Karyakarta', house: '22, paschimi', person: 'Demo Vyakti 2', mobile: '9000000002', hasWhatsapp: true, consent: true, problem: 'Peene ka paani', detail: 'DEMO: handpump band', meeting: 'Pata nahi', source: 'demo_seed' },
  { gpLgdCode: 61937, worker: 'Demo Karyakarta', house: '5, beech mohalla', person: 'Demo Vyakti 3', mobile: '9000000003', hasWhatsapp: false, consent: true, problem: 'Naali / safai', detail: 'DEMO: naali band', meeting: 'Haan', source: 'demo_seed' },
  { gpLgdCode: 61937, worker: 'Demo Karyakarta', house: '31, uttari', person: 'Demo Vyakti 4', mobile: '9000000004', hasWhatsapp: true, consent: true, problem: 'Bijli', detail: 'DEMO: bijli nahi aati', meeting: 'Nahi', source: 'demo_seed' },
  { gpLgdCode: 61933, worker: 'Demo Karyakarta', house: '8, Roshnabad', person: 'Demo Vyakti 5', mobile: '9000000005', hasWhatsapp: true, consent: true, problem: 'Sadak', detail: 'DEMO: Roshnabad sadak', meeting: 'Haan', source: 'demo_seed' },
  { gpLgdCode: 61933, worker: 'Demo Karyakarta', house: '14, Roshnabad', person: 'Demo Vyakti 6', mobile: '9000000006', hasWhatsapp: true, consent: true, problem: 'Pension', detail: 'DEMO: pension baki', meeting: 'Pata nahi', source: 'demo_seed' },
];
function demoSeed(store) {
  let added = 0;
  for (const r of DEMO_ROWS) {
    if (!store.surveys.some((s) => s.mobile === r.mobile)) { store.surveys.push({ ...r, createdAt: new Date().toISOString() }); added++; }
  }
  const t = runTicketAgent(store);
  const now = new Date().toISOString();
  store.audit.push({ time: now, action: `DEMO DATA bhara gaya: ${added} entries, ${t.created} tickets bane` });
  return { added, ticketsCreated: t.created };
}
function demoClear(store) {
  const demoMobiles = new Set(DEMO_ROWS.map((r) => r.mobile));
  const before = store.surveys.length;
  store.surveys = store.surveys.filter((s) => s.source !== 'demo_seed' && !demoMobiles.has(s.mobile));
  store.tickets = store.tickets.filter((tk) => !demoMobiles.has(tk.mobile));
  return { removedSurveys: before - store.surveys.length };
}

// ---- CALLING BOT (AI Voice — simulation; asal call ke liye Exotel/Twilio/MSG91 Voice + caller number chahiye) ----
function simulateCall(inputRaw) {
  const input = inputRaw || {};
  const person = String(input.person || 'Dost').slice(0, 60).replace(/\s*ji$/i, '');
  const topic = String(input.topic || 'sabha').toLowerCase();
  const response = String(input.response || 'haan').toLowerCase();

  const scripts = {
    sabha: `Namaste ${person} ji, main ${CANDIDATE} ki team se bol raha hoon — Shamaspur Bhikhari gaon se.\n${CANDIDATE} ki baithak me aapko bulaya hai. Hamare vaade: RCC sadak, park, ladkiyon ki shaadi me ₹10,000 madad, needy parivaro ki madad.\nKya aap baithak me aayenge? HAAN ke liye 1 dabayein, naam ke liye wait karein.`,
    vote: `Namaste ${person} ji, aaj voting hai. Apna vote zaroor dein — ye aapka adhikar hai.\nVote dekar photo bhej dein to ${CANDIDATE} ki team dhanyavaad kahegi. Dhanyavaad!`,
    followup: `Namaste ${person} ji, ${CANDIDATE} ki team se. Aapki shikayat par kaam chal raha hai, karyakarta jald update dega.\nAur koi problem ho to 1 dabayein, team call karegi.`,
  };
  const script = scripts[topic] || scripts.sabha;

  let outcome, action;
  if (/kab|kya|kaise|plan|sawal|\?/.test(response)) {
    outcome = 'Sawal pucha'; action = 'Karyakarta callback ticket bana — insaan khud baat karega (bot sawal ka galat jawab nahi dega)';
  } else if (/nahi|nahin/.test(response) || /^na\b/.test(response) || /\bno\b/.test(response)) {
    outcome = 'NAHI bola'; action = 'Dhanyavaad bola, zabardasti nahi — record me NAHI mark, dobara call nahi';
  } else if (/haan|yes|aunga|aaungi|aayenge|bilkul|zaroor|^\s*1\b/.test(response)) {
    outcome = 'HAAN bola'; action = 'Confirm note kar liya — WhatsApp par reminder jayega, karyakarta follow-up karega';
  } else {
    outcome = 'Sawal pucha'; action = 'Karyakarta callback ticket bana — insaan khud baat karega (bot sawal ka galat jawab nahi dega)';
  }
  return {
    simulation: true,
    note: 'Ye simulation hai — asal call ke liye voice API (Exotel/Twilio/MSG91), caller number aur sirf OPT-IN numbero ki list chahiye. AI awaaz ki pehchan call me batana zaroori hai.',
    topic, person, calledScript: script, voterResponse: input.response || 'haan', outcome, action,
  };
}

module.exports = { runAllAgents, runTicketAgent, agentStatus, generateReport, generateContent, followupList, simulateComment, simulateWhatsApp, simulateRumor, adsSimulation, boothReadiness, demoSeed, demoClear, bumpSim, simulateCall };
