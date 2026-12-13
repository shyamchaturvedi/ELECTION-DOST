import { useCallback, useEffect, useState } from 'react';

const CANDIDATE = 'Ganthe Tiwari';
const PROMISES = ['RCC Sadak', 'Park', 'Ladkiyon ki Shaadi me ₹10,000', 'Needy Parivar Madad'];
const GPS = { 61937: { name: 'Shamaspur Bhikhari', households: 326 }, 61933: { name: 'Roshnabad', households: 587 } };
const PROBLEMS = ['Sadak', 'Peene ka paani', 'Naali / safai', 'Bijli', 'Awas', 'Ration', 'Pension', 'Naukri / rozgar', 'Khet / sinchai', 'Dusri'];

async function api(path, opts) {
  const r = await fetch(path, opts);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status));
  return j;
}
const esc = (s) => String(s ?? '');

function roleFromPath() {
  const seg = (window.location.pathname.split('/').filter(Boolean)[1] || '').toLowerCase();
  if (seg === 'agency') return 'agency';
  if (seg === 'candidate' || seg === 'ummeedwar') return 'admin';
  if (seg === 'janta' || seg === 'public') return 'janta';
  if (seg === 'worker' || seg === 'karyakarta') return 'survey';
  return 'agency';
}

export default function App() {
  const [tab, setTab] = useState(roleFromPath); // agency | admin | survey | janta (alag panels)
  const [gp, setGp] = useState(() => +(localStorage.getItem('candidate_gp') || 61937));
  const [agencyView, setAgencyView] = useState('dashboard');
  const [candidateView, setCandidateView] = useState('dashboard');
  const [workerView, setWorkerView] = useState('survey');
  const [stats, setStats] = useState(null);
  const [surveys, setSurveys] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [report, setReport] = useState('');
  const [agents, setAgents] = useState([]);
  const [modules, setModules] = useState([]);
  const [ground, setGround] = useState(null);
  const [wallet, setWallet] = useState(0);
  const [workerStats, setWorkerStats] = useState([]);
  const [toast, setToast] = useState('');
  const [out, setOut] = useState('');
  const [electionOut, setElectionOut] = useState('');
  const [topic, setTopic] = useState('sadak');
  const [content, setContent] = useState({ whatsapp: '', facebook: '' });
  const [candidate, setCandidate] = useState(null);
  const [auth, setAuth] = useState({ name: '', mobile: '', pin: '', loginMobile: '', loginPin: '' });
  const [areas, setAreas] = useState(null);
  const [regType, setRegType] = useState('gram_pradhan');
  const [regDistrict, setRegDistrict] = useState('Farrukhabad');
  const [regBlock, setRegBlock] = useState('Shamsabad');
  const [regGpName, setRegGpName] = useState('Shamaspur Bhikhari');
  const [regGpCode, setRegGpCode] = useState(61937);
  const [regAssembly, setRegAssembly] = useState('192-Kaimganj');
  const [regParliament, setRegParliament] = useState('Farrukhabad Lok Sabha');
  const [regSymbol, setRegSymbol] = useState('');
  const [regSymbolStatus, setRegSymbolStatus] = useState('pending');
  const [regPromises, setRegPromises] = useState('');
  const [epSymbol, setEpSymbol] = useState('');
  const [epSymbolStatus, setEpSymbolStatus] = useState('pending');
  const [epType, setEpType] = useState('gram_pradhan');
  const [epPromises, setEpPromises] = useState('');
  const [worker, setWorker] = useState({ name: '', mobile: '', mohalla: '', hasWhatsapp: 'haan', consent: false });
  const [myWorkers, setMyWorkers] = useState([]);
  const [candWallet, setCandWallet] = useState({ balance: 0, ledger: [] });
  const [myCampaigns, setMyCampaigns] = useState([]);
  const [campForm, setCampForm] = useState({ name: '', budget: '', dailyCap: '', adAccountId: '' });
  const [myAdAccounts, setMyAdAccounts] = useState([]);
  const [accForm, setAccForm] = useState({ platform: 'meta_ads', accountId: '', label: '' });
  const [allAdAccounts, setAllAdAccounts] = useState([]);
  const [candWallets, setCandWallets] = useState([]);
  const [form, setForm] = useState({ worker: localStorage.getItem('worker_name') || '', house: '', person: '', mobile: '', hasWa: 'haan', consent: false, problem: '', detail: '', meeting: 'Pata nahi' });
  const [janta, setJanta] = useState({ person: '', mobile: '', house: '', problem: '', detail: '', consent: false });
  // Voter-search flow (karyakarta app): khojo -> sadasya select -> auto-fill -> sirf mobile
  const [searchQ, setSearchQ] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selected, setSelected] = useState([]); // [{name, epic, house_no, age, gender, mobile, manual}]
  const [hhProblem, setHhProblem] = useState('');
  const [hhDetail, setHhDetail] = useState('');
  const [hhMeeting, setHhMeeting] = useState('Pata nahi');
  const [hhConsent, setHhConsent] = useState(false);
  const [hhHasWa, setHhHasWa] = useState('haan');
  const [busy, setBusy] = useState(false);
  const [settingsData, setSettingsData] = useState(null);
  const [settingsForm, setSettingsForm] = useState({});

  const say = (m) => { setToast(m); setTimeout(() => setToast(''), 4500); };

  async function loadMyWorkers(g) {
    try { setMyWorkers(await api('/api/workers/list?gp=' + (g || gp))); } catch { setMyWorkers([]); }
  }
  async function loadCandWallet(mobileArg, gpArg) {
    const tok = localStorage.getItem('candidate_token');
    if (!tok) return;
    try {
      const w = await api('/api/candidate/wallet', { headers: { Authorization: 'Bearer ' + tok } });
      setCandWallet(w);
      const camps = await api('/api/ads/campaigns?gp=' + (gpArg || gp) + '&owner=' + encodeURIComponent(mobileArg || ''));
      setMyCampaigns(camps || []);
      try { setMyAdAccounts(await api('/api/candidate/ads-accounts', { headers: { Authorization: 'Bearer ' + tok } })); } catch { setMyAdAccounts([]); }
    } catch { /* login nahi to khaali rahega */ }
  }

  const loadAll = useCallback(async () => {
    const [st, sv, tk, rp, ag, gd, md, wl, wk, cw, ca] = await Promise.allSettled([
      api('/api/stats?gp=' + gp), api('/api/surveys?gp=' + gp), api('/api/tickets?gp=' + gp),
      api('/api/report?gp=' + gp), api('/api/agents/status'), api('/api/ground?gp=' + gp),
      api('/api/modules'), api('/api/wallet'), api('/api/workers?gp=' + gp), api('/api/candidate-wallets'), api('/api/candidate-ad-accounts'),
    ]);
    if (st.status === 'fulfilled') setStats(st.value);
    if (sv.status === 'fulfilled') setSurveys(sv.value);
    if (tk.status === 'fulfilled') setTickets(tk.value);
    if (rp.status === 'fulfilled') setReport(rp.value.report || '');
    if (ag.status === 'fulfilled') setAgents(ag.value.agents || []);
    if (gd.status === 'fulfilled') setGround(gd.value);
    if (md.status === 'fulfilled') setModules(md.value.modules || []);
    if (wl.status === 'fulfilled') setWallet(wl.value.balance || 0);
    if (wk.status === 'fulfilled') setWorkerStats(wk.value || []);
    if (cw.status === 'fulfilled') setCandWallets(cw.value || []);
    if (ca.status === 'fulfilled') setAllAdAccounts(ca.value || []);
    const tok = localStorage.getItem('candidate_token');
    if (tok) {
      try { const me = await api('/api/auth/candidate/me', { headers: { Authorization: 'Bearer ' + tok } }); setCandidate(me.candidate); setEpSymbol(me.candidate.symbolName || ''); setEpSymbolStatus(me.candidate.symbolStatus || 'pending'); setEpType(me.candidate.electionType || 'gram_pradhan'); setEpPromises((me.candidate.promises || []).join('\n')); loadMyWorkers(me.candidate.gpLgdCode); loadCandWallet(me.candidate.mobile, me.candidate.gpLgdCode); }
      catch { localStorage.removeItem('candidate_token'); }
    }
  }, [gp]);

  useEffect(() => { loadAll(); }, [loadAll]);
  useEffect(() => { api('/api/areas').then(setAreas).catch(() => {}); }, []);
  useEffect(() => { api('/api/settings').then(setSettingsData).catch(() => {}); }, []);
  useEffect(() => { api('/api/content?topic=' + topic).then((c) => setContent({ whatsapp: c.whatsapp, facebook: c.facebook })).catch(() => {}); }, [topic]);

  async function submitSurvey(e) {
    e.preventDefault();
    if (!/^[6-9][0-9]{9}$/.test(form.mobile)) return say('❌ Sahi 10 ank ka mobile number dalo');
    if (!form.consent) return say('❌ Pehle haan (consent) tick karo');
    setBusy(true);
    try {
      const r = await api('/api/surveys', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([{ gpLgdCode: gp, worker: form.worker, house: form.house, person: form.person, mobile: form.mobile, hasWhatsapp: form.hasWa === 'haan', consent: true, problem: form.problem, detail: form.detail, meeting: form.meeting }]) });
      if (r.rejected && r.rejected.length) throw new Error(r.rejected[0].error);
      say('✅ Save ho gaya! Ticket Agent ne shikayat ticket bana diya hoga.');
      setForm({ ...form, house: '', person: '', mobile: '', detail: '', problem: '', consent: false });
      loadAll();
    } catch (err) { say('❌ ' + err.message); }
    setBusy(false);
  }

  async function doVoterSearch() {
    const q = searchQ.trim();
    if (q.length < 2) return say('2 akshar to likho khojne ke liye (naam, EPIC ya ghar number)');
    try {
      const r = await api('/api/voters/search?gp=' + gp + '&q=' + encodeURIComponent(q));
      setSearchResults(r.rows || []);
      say(r.count ? `🔍 ${r.count} voter mile — naam par tap karke select karo` : 'Is naam se voter nahi mila — Manual Add karo');
    } catch (e) { say('❌ ' + e.message); }
  }
  function selectVoter(v) {
    if (selected.some((s) => s.epic && s.epic === v.epic)) return say('Ye sadasya pehle se select hai');
    setSelected([...selected, { name: v.name, epic: v.epic || '', house_no: v.house_no || '', age: v.age || '', gender: v.gender || '', mobile: '', manual: false }]);
  }
  async function loadHouseMembers(houseNo) {
    try {
      const r = await api('/api/voters/search?gp=' + gp + '&house=' + encodeURIComponent(houseNo));
      const add = (r.rows || []).filter((v) => !selected.some((s) => s.epic && s.epic === v.epic))
        .map((v) => ({ name: v.name, epic: v.epic || '', house_no: v.house_no || '', age: v.age || '', gender: v.gender || '', mobile: '', manual: false }));
      setSelected([...selected, ...add]);
      say(`🏠 Ghar ${houseNo} ke ${r.count} sadasya mile — jo present hain unke mobile bharo`);
    } catch (e) { say('❌ ' + e.message); }
  }
  function addManualMember() { setSelected([...selected, { name: '', epic: '', house_no: selected[0]?.house_no || '', mobile: '', manual: true }]); }
  function removeMember(i) { setSelected(selected.filter((_, x) => x !== i)); }
  function setMemberMobile(i, v) { const c = [...selected]; c[i] = { ...c[i], mobile: v.replace(/[^0-9]/g, '').slice(0, 10) }; setSelected(c); }
  function setMemberName(i, v) { const c = [...selected]; c[i] = { ...c[i], name: v }; setSelected(c); }
  async function submitHousehold(e) {
    e.preventDefault();
    const workerName = localStorage.getItem('worker_name') || form.worker.trim();
    if (!workerName) return say('Upar apna naam (karyakarta) likho — ek baar likhoge to yaad rahega');
    if (!selected.length) return say('Pehle voter list se sadasya SELECT karo (khojo → tap karo)');
    if (!hhProblem) return say('Sabse badi problem chuno');
    if (!hhConsent) return say('❌ Sampark ki haan tick karo');
    const bad = selected.find((s) => s.mobile && !/^[6-9][0-9]{9}$/.test(s.mobile));
    if (bad) return say('❌ ' + (bad.name || 'Ek sadasya') + ' ka mobile galat hai');
    if (!selected.some((s) => s.mobile)) return say('❌ Kam se kam 1 sadasya ka sahi mobile dalo');
    if (selected.some((s) => s.manual && !s.name.trim())) return say('Manual sadasya ka naam likho');
    setBusy(true);
    try {
      localStorage.setItem('worker_name', workerName);
      const r = await api('/api/surveys/household', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ gpLgdCode: gp, worker: workerName, house_no: selected[0].house_no, problem: hhProblem, detail: hhDetail, meeting: hhMeeting, consent: true, hasWhatsapp: hhHasWa === 'haan', members: selected.map((s) => ({ epic: s.epic, name: s.name, mobile: s.mobile, house_no: s.house_no })) }) });
      say('✅ Ghar survey save! ' + selected.length + ' sadasya select the — ab Entries me dikhega.');
      setSelected([]); setSearchResults([]); setSearchQ(''); setHhProblem(''); setHhDetail(''); setHhConsent(false);
      loadAll();
    } catch (err) { say('❌ ' + err.message); }
    setBusy(false);
  }

  async function submitJanta(e) {
    e.preventDefault();
    if (!/^[6-9][0-9]{9}$/.test(janta.mobile)) return say('❌ Sahi 10 ank ka mobile number dalo');
    if (!janta.consent) return say('❌ Pehle haan tick karo — bina haan ke sampark nahi karenge');
    setBusy(true);
    try {
      const r = await api('/api/surveys', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify([{ gpLgdCode: gp, worker: 'JANTA WEB', house: janta.house || GPS[gp].name, person: janta.person, mobile: janta.mobile, hasWhatsapp: true, consent: true, problem: janta.problem, detail: janta.detail, meeting: 'Pata nahi', source: 'janta_web' }]) });
      if (r.rejected && r.rejected.length) throw new Error(r.rejected[0].error);
      say('🙏 Dhanyavaad! Aapki baat darj ho gayi. Karyakarta jald sampark karega.');
      setJanta({ person: '', mobile: '', house: '', problem: '', detail: '', consent: false });
      loadAll();
    } catch (err) { say('❌ ' + err.message); }
    setBusy(false);
  }

  async function doRegister() {
    try {
      const isGram = ['gram_pradhan', 'kshetra_bdc', 'zila_panchayat', 'nagar'].includes(regType);
      await api('/api/auth/candidate/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: auth.name, mobile: auth.mobile, pin: auth.pin, electionType: regType, gpLgdCode: isGram ? regGpCode : null, areaGpName: isGram ? regGpName : '', district: regDistrict, block: isGram ? regBlock : '', assembly: regType === 'vidhan_sabha' ? regAssembly : '', parliament: regType === 'lok_sabha' ? regParliament : '', symbolName: regSymbol, symbolStatus: regSymbolStatus, promisesText: regPromises }) });
      say('✅ Account ban gaya! Ab login karo.');
    } catch (e) { say('❌ ' + e.message); }
  }
  async function doLogin() {
    try {
      const r = await api('/api/auth/candidate/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mobile: auth.loginMobile, pin: auth.loginPin }) });
      localStorage.setItem('candidate_token', r.token); localStorage.setItem('candidate_gp', r.candidate.gpLgdCode);
      setCandidate(r.candidate); if (r.candidate.gpLgdCode) setGp(r.candidate.gpLgdCode); setEpSymbol(r.candidate.symbolName || ''); setEpSymbolStatus(r.candidate.symbolStatus || 'pending'); setEpType(r.candidate.electionType || 'gram_pradhan'); setEpPromises((r.candidate.promises || []).join('\n')); loadCandWallet(r.candidate.mobile, r.candidate.gpLgdCode); say('✅ Login ho gaya. Namaste ' + r.candidate.name);
    } catch (e) { say('❌ ' + e.message); }
  }
  async function candTopup() {
    const amt = prompt('Kitna top-up karna hai? (₹, ej. 1000)');
    const amount = Number(amt);
    if (!amount || amount < 10) return;
    const tok = localStorage.getItem('candidate_token');
    try {
      const r = await api('/api/candidate/wallet/topup', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ amount }) });
      setCandWallet({ balance: r.balance, ledger: r.ledger });
      say('✅ Ads Wallet me ₹' + amount + ' jud gaya (demo — asal Razorpay se hoga)');
      loadAll();
    } catch (e) { say('❌ ' + e.message); }
  }
  async function addAdAccount() {
    const tok = localStorage.getItem('candidate_token');
    try {
      const r = await api('/api/candidate/ads-accounts', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify(accForm) });
      if (r.duplicate) return say('Ye account pehle se juda hai');
      setMyAdAccounts(r.accounts || []); setAccForm({ platform: 'meta_ads', accountId: '', label: '' });
      say('✅ Ads account jud gaya!');
    } catch (e) { say('❌ ' + e.message); }
  }
  async function deleteAdAccount(id) {
    const tok = localStorage.getItem('candidate_token');
    try {
      const r = await api('/api/candidate/ads-accounts/delete', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ id }) });
      setMyAdAccounts(r.accounts || []); say('Account hata diya gaya.');
    } catch (e) { say('❌ ' + e.message); }
  }
  async function createCampaign() {
    const tok = localStorage.getItem('candidate_token');
    try {
      const r = await api('/api/ads/campaigns', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ gpLgdCode: gp, name: campForm.name, budget: Number(campForm.budget), dailyCap: Number(campForm.dailyCap) || undefined, platforms: ['meta'], adAccountId: campForm.adAccountId || undefined }) });
      say('✅ Campaign draft ban gaya: ' + r.campaign.id);
      setCampForm({ name: '', budget: '', dailyCap: '', adAccountId: '' });
      loadCandWallet(candidate?.mobile, gp);
    } catch (e) { say('❌ ' + e.message); }
  }
  async function spendCampaign(id) {
    const amt = prompt('Kitna kharcha dikhana hai? (daily cap ke andar, ej. 300)');
    const amount = Number(amt);
    if (!amount || amount <= 0) return;
    try {
      const r = await api('/api/ads/campaigns/spend', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, amount }) });
      say('✅ Kharcha record hua. Wallet balance: ₹' + r.walletBalanceAfter + ', campaign bacha: ₹' + r.remainingBudget);
      loadCandWallet(candidate?.mobile, gp); loadAll();
    } catch (e) { say('❌ ' + e.message); }
  }
  async function pauseCampaign(id, status) {
    try { await api('/api/ads/campaigns/status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) }); loadCandWallet(candidate?.mobile, gp); }
    catch (e) { say('❌ ' + e.message); }
  }
  async function saveProfile() {
    const tok = localStorage.getItem('candidate_token');
    try {
      const r = await api('/api/auth/candidate/profile', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ electionType: epType, symbolName: epSymbol, symbolStatus: epSymbolStatus, promisesText: epPromises }) });
      setCandidate(r.candidate); say('✅ Detail save ho gayi!');
    } catch (e) { say('❌ ' + e.message); }
  }
  function doLogout() { localStorage.removeItem('candidate_token'); localStorage.removeItem('candidate_gp'); setCandidate(null); say('Logout ho gaya.'); }
  async function addWorker() {
    if (!worker.consent) return say('❌ Pehle karyakarta ki haan tick karo');
    const tok = localStorage.getItem('candidate_token');
    try {
      const r = await api('/api/workers/import', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ gpLgdCode: gp, rows: [{ name: worker.name, mobile: worker.mobile, hasWhatsapp: worker.hasWhatsapp, mohalla: worker.mohalla, consent: 'haan' }] }) });
      if (r.rejected && r.rejected.length) throw new Error(r.rejected[0].error);
      say(r.added ? '✅ Karyakarta jud gaya!' : 'Pehle se juda hai.');
      setWorker({ name: '', mobile: '', mohalla: '', hasWhatsapp: 'haan', consent: false });
      loadMyWorkers(gp); loadAll();
    } catch (e) { say('❌ ' + e.message); }
  }
  async function ticketStatus(id, status) {
    try { await api('/api/tickets/status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status }) }); loadAll(); say('Ticket ' + id + ' update ho gaya.'); }
    catch (e) { say('❌ ' + e.message); }
  }
  async function runAgents() {
    setBusy(true);
    try { const r = await api('/api/agents/run', { method: 'POST' }); setOut('Agents run ho gaye ✅\n' + (r.actions || []).join('\n')); loadAll(); }
    catch (e) { setOut('Server band hai: ' + e.message); }
    setBusy(false);
  }
  async function sim(path, body) {
    try { const r = await api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }); setOut(r); loadAll(); }
    catch (e) { setOut({ error: e.message }); }
  }
  async function demoSeed() {
    try { const r = await api('/api/agents/demo-seed', { method: 'POST' }); setOut({ demoEntries: r.added, ticketsCreated: r.ticketsCreated }); loadAll(); }
    catch (e) { setOut({ error: e.message }); }
  }
  async function demoClear() {
    try { const r = await api('/api/agents/demo-clear', { method: 'POST' }); setOut(r); loadAll(); }
    catch (e) { setOut({ error: e.message }); }
  }
  async function topup(amount) {
    const pin = prompt('Admin PIN (server par laga hai to dalo, nahi to khaali):') || '';
    try { const r = await api('/api/wallet/topup', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin-Pin': pin }, body: JSON.stringify({ amount }) }); setWallet(r.balance); say('✅ Wallet me ₹' + amount + ' juda (demo).'); }
    catch (e) { say('❌ ' + e.message); }
  }
  async function saveSettings() {
    const values = {};
    Object.entries(settingsForm).forEach(([k, v]) => { if (v && String(v).trim()) values[k] = String(v).trim(); });
    if (!Object.keys(values).length) return say('Pehle koi key likho, phir Save karo');
    const pin = prompt('Admin PIN (server par laga hai to dalo, nahi to khaali):') || '';
    try {
      const r = await api('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin-Pin': pin }, body: JSON.stringify({ values }) });
      setSettingsData(r.settings); setSettingsForm({});
      say('✅ ' + r.saved.length + ' key save ho gayi — bots ka status Agents page par dekho');
      loadAll();
    } catch (e) { say('❌ ' + e.message); }
  }
  async function clearSetting(key) {
    const pin = prompt('Admin PIN (agar laga hai):') || '';
    try {
      const r = await api('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Admin-Pin': pin }, body: JSON.stringify({ clear: [key] }) });
      setSettingsData(r.settings); loadAll(); say('Key hata di gayi.');
    } catch (e) { say('❌ ' + e.message); }
  }
  async function electionDay() {
    try {
      const r = await api('/api/election-day?gp=' + gp);
      setElectionOut('Coverage: ' + r.coveragePercent + '% (' + r.surveyDone + ' survey)\n\n' + r.checklist.map((c) => '• ' + c).join('\n'));
    } catch (e) { setElectionOut('Server band hai: ' + e.message); }
  }

  const problems = stats ? Object.entries(stats.problems || {}).sort((a, b) => b[1] - a[1]) : [];
  const maxP = problems.length ? problems[0][1] : 1;

  const statsGrid = (
    <div className="grid grid4" style={{ marginBottom: 16 }}>
      <div className="stat s1"><div className="num">{stats ? stats.total : '—'}</div><div className="lbl">Kul Survey Entry</div></div>
      <div className="stat s2"><div className="num">{stats ? stats.whatsapp : '—'}</div><div className="lbl">WhatsApp Number</div></div>
      <div className="stat s3"><div className="num">{tickets.length}</div><div className="lbl">Shikayat Tickets</div></div>
      <div className="stat s4"><div className="num">{stats ? stats.coverPercent + '%' : '—'}</div><div className="lbl">{GPS[gp].households} Ghar (Census) Cover</div></div>
    </div>
  );

  const gpSelect = (
    <select value={gp} onChange={(e) => setGp(+e.target.value)} style={{ width: 'auto', padding: '9px 12px' }}>
      <option value={61937}>Shamaspur Bhikhari (61937)</option>
      <option value={61933}>Roshnabad (61933)</option>
    </select>
  );

  // ================= AGENCY PANEL (alag dashboard) =================
  function agencyPanel() {
    const side = [
      ['dashboard', '🏠 Dashboard'], ['agents', '🤖 AI Agents'], ['ground', '🏕️ Ground'], ['modules', '📋 16 Module'], ['wallet', '👛 Wallet & Team'], ['settings', '⚙️ API Settings'],
    ];
    return (
      <div className="shell">
        <aside className="sidebar">
          <div className="brand">🏢 ChunavSetu<br />Agency Panel</div>
          <div className="brandSub">Sab clients ek jagah se manage karo</div>
          {side.map(([k, label]) => (
            <button key={k} className={'sideBtn' + (agencyView === k ? ' active' : '')} onClick={() => setAgencyView(k)}>{label}</button>
          ))}
          <div style={{ marginTop: 'auto' }}>
            <div className="hint" style={{ color: '#bbf7d0', marginBottom: 6 }}>Dusre panel kholo:</div>
            <a className="sideLink" href="/react/candidate">👤 Ummeedwar Panel →</a>
            <a className="sideLink" href="/react/worker">📱 Karyakarta App →</a>
            <a className="sideLink" href="/react/janta">🙏 Janta App →</a>
          </div>
        </aside>
        <main className="panelMain">
          {toast && <div className="toast">{toast}</div>}
          <div className="panelHead">
            <div><h1>Agency Dashboard</h1><p>Saare client, team, wallet aur AI agents — ek nazar me</p></div>
            <div className="row">{gpSelect}<span className="tag on">{stats ? '🟢 Server live' : '⏳ Loading…'}</span></div>
          </div>

          {agencyView === 'dashboard' && (<>
            {statsGrid}
            <div className="card"><h3>🏢 Clients</h3><div className="grid grid2">
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14 }}>
                <span className="tag on">LIVE PILOT</span><h3 style={{ marginTop: 8 }}>{GPS[gp].name}</h3>
                <p className="hint">Farrukhabad • Shamsabad • GP {gp}<br />Survey: {stats ? stats.total : '—'} • Voter import: {ground ? ground.votersImported : '—'}</p>
                <a className="btn small" href="/react/candidate" style={{ textDecoration: 'none' }}>Iska Ummeedwar Panel →</a>
              </div>
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14 }}>
                <span className="tag sim">READY</span><h3 style={{ marginTop: 8 }}>Roshnabad</h3>
                <p className="hint">GP 61933 • 587 ghar (Census 2011)<br />Upar gaon badal kar iska hisaab bhi dekh sakte ho</p>
              </div>
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14 }}>
                <span className="tag wait">COMING</span><h3 style={{ marginTop: 8 }}>Gorakhpur Pilot</h3>
                <p className="hint">1,354 GP master data ready hai — pehla gaon chunna baki hai</p>
              </div>
              <div style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 14 }}>
                <span className="tag wait">PIPELINE</span><h3 style={{ marginTop: 8 }}>Farrukhabad baaki GP</h3>
                <p className="hint">594 GP master data ready — pilot jeetne ke baad block-wise badhenge</p>
              </div>
            </div></div>
          </>)}

          {agencyView === 'agents' && (<>
            <div className="card"><h3>🤖 AI Agents — 11 Bot</h3>
              <div className="row" style={{ marginBottom: 10 }}>
                <button className="btn" onClick={runAgents} disabled={busy}>▶ Saare Agents Chalao</button>
                <button className="btn blue" onClick={demoSeed}>Demo Data Bharo</button>
                <button className="btn ghost" onClick={demoClear}>Demo Saaf Karo</button>
              </div>
              {agents.length ? agents.map((a) => (
                <div className="agent" key={a.id}><b>{a.on ? '🟢' : '⚪'} {a.name}</b> <span className={'tag ' + (a.mode === 'simulation' ? 'sim' : a.on ? 'on' : 'wait')}>{a.mode}</span><br /><span className="hint">{a.kaam} • Kaam kiya: {a.done}</span></div>
              )) : <p className="hint">Loading… (server chalu hai?)</p>}
              {out !== '' && <pre className="out" style={{ marginTop: 12 }}>{typeof out === 'string' ? out : JSON.stringify(out, null, 2)}</pre>}
            </div>
            <div className="card"><h3>🧪 Bot Test (ek click)</h3><div className="row">
              <button className="btn small" onClick={() => sim('/api/agents/simulate-comment', { text: 'Ye sadak kab banegi? Bahut kharab haal hai!' })}>Comment Test</button>
              <button className="btn small" onClick={() => sim('/api/agents/simulate-whatsapp', { text: 'Mujhe sabha ki jaankari chahiye' })}>WhatsApp Test</button>
              <button className="btn small" onClick={() => sim('/api/agents/simulate-rumor', { text: 'Suna hai neta ji ne paisa kha liya, viral ho raha hai!' })}>Rumor Test</button>
              <button className="btn small" onClick={() => sim('/api/agents/simulate-call', { person: 'Ramesh', topic: 'sabha', response: 'haan, main aaunga' })}>Calling Bot Test</button>
            </div></div>
          </>)}

          {agencyView === 'ground' && (
            <div className="card"><h3>🏕️ Ground Taiyaari — {GPS[gp].name}</h3>
              {ground ? (<>
                <p>Voter import: <b>{ground.votersImported}</b> • Karyakarta register: <b>{ground.workersRegistered}</b> • Asal survey: <b>{ground.realSurveysDone}</b> • Ready: <b>{ground.readyForSurvey ? 'HAAN ✅' : 'NAHI — voter/worker baki'}</b></p>
                {ground.checklist.map((c, i) => <div key={i} style={{ padding: '5px 0' }}>{c.done ? '✅' : '⬜'} {c.item}</div>)}
              </>) : <p className="hint">Loading…</p>}
              <p className="hint" style={{ marginTop: 10 }}>Voter CSV format: name,house_no,epic · Karyakarta: naam, mobile (haan ke saath). Detail: ground/GROUND_CHECKLIST.md</p>
            </div>
          )}

          {agencyView === 'modules' && (
            <div className="card"><h3>📋 Complete Project — 16 Module Status</h3>
              {modules.length ? modules.map((m) => <div className="mod" key={m.n}><b>{m.n}. {m.name}</b> <span className="tag sim">{m.status}</span><div className="hint">{m.note}</div></div>) : <p className="hint">Loading…</p>}
            </div>
          )}

          {agencyView === 'wallet' && (<>
            <div className="card"><h3>👛 Wallet (Demo)</h3>
              <p>Balance: <b style={{ fontSize: 24 }}>₹{wallet}</b></p>
              <div className="row">
                <button className="btn orange" onClick={() => topup(1000)}>+ ₹1,000 Top-up</button>
                <button className="btn orange" onClick={() => topup(5000)}>+ ₹5,000 Top-up</button>
              </div>
              <p className="hint" style={{ marginTop: 8 }}>Asal top-up Razorpay judte hi UPI/Card se hoga. Ads ka paisa seedha Meta/Google ko jayega.</p>
            </div>
            <div className="card"><h3>💰 Saare Ummeedwaron ke Ads Wallet</h3>
              <p className="hint">Har ummeedwar apna top-up khud karta hai — balance usi ka, kharcha usi ka. Agency sirf nazar rakhegi.</p>
              {candWallets.length ? (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                  <thead><tr><th style={{ textAlign: 'left', padding: 8 }}>Ummeedwar</th><th style={{ textAlign: 'left', padding: 8 }}>Mobile</th><th style={{ textAlign: 'left', padding: 8 }}>Gaon</th><th style={{ textAlign: 'left', padding: 8 }}>Ads Balance</th></tr></thead>
                  <tbody>{candWallets.map((w, i) => (
                    <tr key={i}><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}><b>{esc(w.name)}</b></td><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>{esc(w.mobile)}</td><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>{esc(w.gpName || '—')}</td><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>₹{w.balance}</td></tr>
                  ))}</tbody>
                </table>
              ) : <p className="hint">Abhi koi ummeedwar account nahi bana. Candidate Panel se khud banayega to yahan dikhega.</p>}
            </div>
            <div className="card"><h3>🔗 Saare Ummeedwaron ke Jude Ads Accounts</h3>
              <p className="hint">Account ID yahan masked dikhegi (aakhiri 4 ank) — poori ID sirf ummeedwar ko apne panel me dikhegi.</p>
              {allAdAccounts.length ? (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                  <thead><tr><th style={{ textAlign: 'left', padding: 8 }}>Ummeedwar</th><th style={{ textAlign: 'left', padding: 8 }}>Platform</th><th style={{ textAlign: 'left', padding: 8 }}>Account</th><th style={{ textAlign: 'left', padding: 8 }}>Label</th></tr></thead>
                  <tbody>{allAdAccounts.map((a, i) => (
                    <tr key={i}><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}><b>{esc(a.candidateName || a.mobile)}</b></td><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>{esc(a.platform)}</td><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>{esc(a.accountIdMasked)}</td><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>{esc(a.label || '—')}</td></tr>
                  ))}</tbody>
                </table>
              ) : <p className="hint">Abhi kisi ummeedwar ne ads account nahi joda. Candidate Panel → Mere Ads se khud jodega to yahan dikhega.</p>}
            </div>
            <div className="card"><h3>👥 Team Kaam Board</h3>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
                <thead><tr><th style={{ textAlign: 'left', padding: 8 }}>Kaam</th><th style={{ textAlign: 'left', padding: 8 }}>Client</th><th style={{ textAlign: 'left', padding: 8 }}>Status</th></tr></thead>
                <tbody>
                  <tr><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>Ghar survey (Karyakarta App se)</td><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>{GPS[gp].name}</td><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>🟢 Shuru ho sakta hai</td></tr>
                  <tr><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>Voter list import</td><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>{GPS[gp].name}</td><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>{ground && ground.votersImported > 0 ? '✅ Ho gaya (' + ground.votersImported + ' voter)' : '⏳ Baki hai'}</td></tr>
                  <tr><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>WhatsApp number approval</td><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>Sab clients</td><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>⏳ Meta/BSP apply baki</td></tr>
                  <tr><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>Ummeedwar photo + poster print</td><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>{GPS[gp].name}</td><td style={{ padding: 8, borderTop: '1px solid #e2e8f0' }}>⏳ Photo baki</td></tr>
                </tbody>
              </table>
            </div>
          </>)}

          {agencyView === 'settings' && (
            <div className="card"><h3>⚙️ API Settings — Bots yahan se LIVE honge</h3>
              <p className="hint">Key yahan daalo aur Save karo — jis bot ki key set hogi woh <b>READY-API</b> ho jayega. Key kabhi poori wapis nahi dikhti, sirf aakhiri 4 ank dikhenge. Demo server par ye isi computer me save hoti hai; asal deployment par secret manager/env lagega.</p>
              {!settingsData ? <p className="hint">Loading settings… (server chalu hai?)</p> : Object.entries(settingsData.groups || {}).map(([group, fields]) => (
                <div key={group} style={{ marginTop: 16 }}>
                  <h3 style={{ color: '#14532d' }}>{group}</h3>
                  {fields.map((f) => (
                    <div key={f.key} style={{ display: 'grid', gridTemplateColumns: 'minmax(180px,1fr) 2fr auto', gap: 8, alignItems: 'center', marginBottom: 8 }}>
                      <span style={{ fontSize: 13.5 }}><b>{f.label}</b><br /><span className={'tag ' + (f.set ? 'on' : 'wait')}>{f.set ? 'SET ••••' + f.last4 : 'NOT SET'}</span></span>
                      <input type="password" value={settingsForm[f.key] || ''} onChange={(e) => setSettingsForm({ ...settingsForm, [f.key]: e.target.value })} placeholder={f.set ? 'Badalna ho to nayi key likho' : 'Yahan key dalo'} autoComplete="off" />
                      {f.set && <button className="btn ghost small" onClick={() => clearSetting(f.key)}>Hatao</button>}
                    </div>
                  ))}
                </div>
              ))}
              <button className="btn" style={{ marginTop: 16 }} onClick={saveSettings}>Save Karo ✓</button>
              <p className="hint" style={{ marginTop: 8 }}>Kaunsi key kis bot ke liye — Meta token (Comment/Post/Ads), WhatsApp 3 key (WhatsApp bot), Google Ads 2 key (Ads bot), X/News key (Rumor), Voice key (Calling), Gemini key (AI jawab), Razorpay (Wallet). Webhook verify token khud banao aur Meta/WhatsApp dashboard me wahi dalo.</p>
            </div>
          )}
        </main>
      </div>
    );
  }

  // ================= UMMEEDWAR PANEL (login ke baad apna dashboard) =================
  function candidatePanel() {
    if (!candidate) {
      return (
        <div className="loginShell">
          <div style={{ width: '100%', maxWidth: 860 }}>
            {toast && <div className="toast">{toast}</div>}
            <div className="hero" style={{ borderRadius: 18, marginBottom: 16 }}>
              <span className="badge">👤 UMMEEDWAR PANEL</span>
              <h1 style={{ fontSize: 26 }}>{GPS[gp].name}</h1>
              <p className="sub">Pehle apna account banao, phir login karke apne karyakarta add karo aur apna hisaab dekho.</p>
            </div>
            <div className="grid grid2">
              <div className="card">
                <h3>🆕 Naya Account Banao</h3>
                <label className="lbl">Ummeedwar ka naam</label><input value={auth.name} onChange={(e) => setAuth({ ...auth, name: e.target.value })} placeholder="Ej. Ganthe Tiwari" />
                <label className="lbl">Mobile number</label><input value={auth.mobile} maxLength="10" inputMode="numeric" onChange={(e) => setAuth({ ...auth, mobile: e.target.value })} placeholder="98XXXXXXXX" />
                <label className="lbl">PIN (4-6 ank apna rakho)</label><input type="password" value={auth.pin} maxLength="6" inputMode="numeric" onChange={(e) => setAuth({ ...auth, pin: e.target.value })} placeholder="****" />
                <label className="lbl">Chunav ka Prakar (kis cheez ka chunav hai?)</label>
                <select value={regType} onChange={(e) => setRegType(e.target.value)}>
                  <option value="gram_pradhan">Gram Panchayat Chunav (Pradhan)</option>
                  <option value="kshetra_bdc">Kshetra Panchayat (BDC)</option>
                  <option value="zila_panchayat">Zila Panchayat</option>
                  <option value="nagar">Nagar Nikay (Mayor / Chairman)</option>
                  <option value="vidhan_sabha">Vidhan Sabha — Vidhayak / MLA</option>
                  <option value="lok_sabha">Lok Sabha — MP</option>
                </select>
                <label className="lbl">Jila (Area)</label>
                <select value={regDistrict} onChange={(e) => { const d = e.target.value; setRegDistrict(d); const dd = (areas?.districts || []).find((x) => x.district === d); const firstBlock = dd?.blocks?.[0]; if (firstBlock) { setRegBlock(firstBlock.name); const f = firstBlock.gps?.[0]; if (f) { setRegGpName(f.name); setRegGpCode(f.code ? +f.code : null); } } if (d === 'Farrukhabad') { setRegAssembly('192-Kaimganj'); setRegParliament('Farrukhabad Lok Sabha'); } else { setRegAssembly('320-Campierganj'); setRegParliament('Gorakhpur Lok Sabha'); } }}>
                  <option>Farrukhabad</option><option>Gorakhpur</option>
                </select>
                {['gram_pradhan', 'kshetra_bdc', 'zila_panchayat', 'nagar'].includes(regType) && (<>
                  <label className="lbl">Block</label>
                  <select value={regBlock} onChange={(e) => { const b = e.target.value; setRegBlock(b); const bl = ((areas?.districts || []).find((x) => x.district === regDistrict)?.blocks || []).find((x) => x.name === b); const f = bl?.gps?.[0]; if (f) { setRegGpName(f.name); setRegGpCode(f.code ? +f.code : null); if (f.code === '61937' || f.code === 61937 || f.code === '61933' || f.code === 61933) setGp(+f.code); } }}>
                    {((areas?.districts || []).find((x) => x.district === regDistrict)?.blocks || []).map((b) => <option key={b.name} value={b.name}>{b.name}</option>)}
                  </select>
                  <label className="lbl">Gram Panchayat</label>
                  <select value={regGpName} onChange={(e) => { const n = e.target.value; setRegGpName(n); const bl = ((areas?.districts || []).find((x) => x.district === regDistrict)?.blocks || []).find((x) => x.name === regBlock); const f = (bl?.gps || []).find((g) => g.name === n); setRegGpCode(f?.code ? +f.code : null); if (f?.code === '61937' || f?.code === 61937 || f?.code === '61933' || f?.code === 61933) setGp(+f.code); }}>
                    {(((areas?.districts || []).find((x) => x.district === regDistrict)?.blocks || []).find((b) => b.name === regBlock)?.gps || []).map((g) => <option key={g.name} value={g.name}>{g.name}{g.code ? ' (' + g.code + ')' : ''}</option>)}
                  </select>
                </>)}
                {regType === 'vidhan_sabha' && (<>
                  <label className="lbl">Assembly Constituency (Vidhayak / MLA)</label>
                  <select value={regAssembly} onChange={(e) => setRegAssembly(e.target.value)}>
                    {(areas?.assemblies?.[regDistrict] || []).map((a) => <option key={a.no} value={`${a.no}-${a.name}`}>{a.no} – {a.name}</option>)}
                  </select>
                </>)}
                {regType === 'lok_sabha' && (<>
                  <label className="lbl">Lok Sabha Constituency (MP)</label>
                  <select value={regParliament} onChange={(e) => setRegParliament(e.target.value)}>
                    {(areas?.parliaments?.[regDistrict] || []).map((p) => <option key={p} value={p}>{p}</option>)}
                  </select>
                </>)}
                <label className="lbl">Chunav Chinha (Election Symbol)</label>
                <input value={regSymbol} onChange={(e) => setRegSymbol(e.target.value)} placeholder="Ej. Allot hua symbol likhein (abhi pata nahi to khaali)" />
                <label className="lbl">Chinha ki sthiti</label>
                <select value={regSymbolStatus} onChange={(e) => setRegSymbolStatus(e.target.value)}>
                  <option value="pending">Abhi allot nahi hua</option>
                  <option value="allotted">Allot ho gaya hai</option>
                  <option value="not_known">Pata nahi</option>
                </select>
                <label className="lbl">Aapke Vaade (har line me ek)</label>
                <textarea rows="3" value={regPromises} onChange={(e) => setRegPromises(e.target.value)} placeholder={'Ej.\nRCC sadak banna\nPark banna'} />
                <button className="btn" style={{ marginTop: 14, width: '100%' }} onClick={doRegister}>Account Banao ✓</button>
              </div>
              <div className="card">
                <h3>🔐 Login Karo</h3>
                <label className="lbl">Mobile number</label><input value={auth.loginMobile} maxLength="10" inputMode="numeric" onChange={(e) => setAuth({ ...auth, loginMobile: e.target.value })} placeholder="98XXXXXXXX" />
                <label className="lbl">PIN</label><input type="password" value={auth.loginPin} maxLength="6" inputMode="numeric" onChange={(e) => setAuth({ ...auth, loginPin: e.target.value })} placeholder="****" />
                <button className="btn blue" style={{ marginTop: 14, width: '100%' }} onClick={doLogin}>Login Karo →</button>
                <p className="hint" style={{ marginTop: 12 }}>Agency Panel: <a href="/react/agency">/react/agency</a> • Karyakarta App: <a href="/react/worker">/react/worker</a></p>
              </div>
            </div>
          </div>
        </div>
      );
    }
    const side = [
      ['dashboard', '🏠 Dashboard'], ['workers', '👥 Mere Karyakarta'], ['tickets', '🎫 Tickets'], ['content', '✍️ Post & Poster'], ['ads', '💰 Mere Ads'], ['account', '👤 Mera Account'],
    ];
    return (
      <div className="shell">
        <aside className="sidebar">
          <div className="brand">👤 {esc(candidate.name)}</div>
          <div className="brandSub">{esc(candidate.gpName)} • Ummeedwar Panel</div>
          {side.map(([k, label]) => (
            <button key={k} className={'sideBtn' + (candidateView === k ? ' active' : '')} onClick={() => setCandidateView(k)}>{label}</button>
          ))}
          <div style={{ marginTop: 'auto' }}>
            <a className="sideLink" href="/react/agency">🏢 Agency Panel →</a>
            <a className="sideLink" href="/react/worker">📱 Karyakarta App →</a>
            <a className="sideLink" href="/react/janta">🙏 Janta App →</a>
          </div>
        </aside>
        <main className="panelMain">
          {toast && <div className="toast">{toast}</div>}
          <div className="panelHead"><div><h1>Namaste, {esc(candidate.name)} 🙏</h1><p>{esc(candidate.gpName)} — aapke gaon ka hisaab ek nazar me</p></div></div>

          {candidateView === 'dashboard' && (<>
            {statsGrid}
            <div className="card"><h3>📊 Sabse Badi Problem</h3>
              {problems.length ? problems.map(([p, c]) => (
                <div key={p}><b>{esc(p)}</b> — {c} baar<div className="barwrap"><div className="bar" style={{ width: Math.round(c / maxP * 100) + '%' }} /></div></div>
              )) : <p className="hint">Survey aate hi yahan dikhega.</p>}
            </div>
            <div className="card"><h3>🤖 Aaj Ki Report</h3><pre className="report">{report || 'Loading…'}</pre>
              <button className="btn" onClick={electionDay}>🗳️ Election Day Taiyaari Dekho</button>
              {electionOut && <pre className="report" style={{ marginTop: 10 }}>{electionOut}</pre>}
            </div>
          </>)}

          {candidateView === 'workers' && (<>
            <div className="card"><h3>👥 Apna Karyakarta Add Karo</h3>
              <label className="lbl">Karyakarta ka naam</label><input value={worker.name} onChange={(e) => setWorker({ ...worker, name: e.target.value })} placeholder="Naam likhein" />
              <label className="lbl">Mobile (10 ank)</label><input value={worker.mobile} maxLength="10" inputMode="numeric" onChange={(e) => setWorker({ ...worker, mobile: e.target.value })} placeholder="98XXXXXXXX" />
              <label className="lbl">Mohalla</label><input value={worker.mohalla} onChange={(e) => setWorker({ ...worker, mohalla: e.target.value })} placeholder="Purvi / Paschimi…" />
              <label className="lbl">WhatsApp hai?</label>
              <select value={worker.hasWhatsapp} onChange={(e) => setWorker({ ...worker, hasWhatsapp: e.target.value })}><option value="haan">Haan</option><option value="nahi">Nahi</option></select>
              <label className="check"><input type="checkbox" checked={worker.consent} onChange={(e) => setWorker({ ...worker, consent: e.target.checked })} /> Uski haan li hai *</label>
              <button className="btn" style={{ marginTop: 12 }} onClick={addWorker}>Karyakarta Add Karo ✓</button>
            </div>
            <div className="card"><h3>Mere Karyakarta ({myWorkers.length})</h3>
              {myWorkers.length ? myWorkers.map((w, i) => <div className="entry" key={i}><b>{esc(w.name)}</b> • {esc(w.mobile)} <span className="hint">{esc(w.mohalla || '')}</span></div>) : <p className="hint">Abhi koi karyakarta nahi juda. Upar se pehla add karo.</p>}
            </div>
            <div className="card"><h3>🏆 Karyakarta Leaderboard (survey entries)</h3>
              {workerStats.length ? workerStats.map((w, i) => <div className="entry" key={i}>{i + 1}. <b>{esc(w.worker)}</b> — {w.entries} entries</div>) : <p className="hint">Survey aate hi leaderboard banega.</p>}
            </div>
          </>)}

          {candidateView === 'tickets' && (
            <div className="card"><h3>🎫 Shikayat Tickets (Ticket Agent auto banata hai)</h3>
              {tickets.length ? tickets.slice().reverse().map((t) => (
                <div className="ticket" key={t.id}><b>{esc(t.id)}</b> • {esc(t.title)}<br />
                  <span className="hint">{esc(t.status)} | {esc(t.person)} {esc(t.mobile)} | {esc(t.house)}</span>{' '}
                  <button className="btn ghost small" onClick={() => ticketStatus(t.id, 'in_progress')}>Kaam Shuru</button>{' '}
                  <button className="btn small" onClick={() => ticketStatus(t.id, 'done')}>Ho Gaya ✓</button>
                </div>
              )) : <p className="hint">Abhi koi ticket nahi.</p>}
            </div>
          )}

          {candidateView === 'content' && (
            <div className="card"><h3>✍️ Ready Post (Content Agent)</h3>
              <label className="lbl">Topic</label>
              <select value={topic} onChange={(e) => setTopic(e.target.value)} style={{ width: 'auto' }}>
                <option value="sadak">RCC Sadak</option><option value="park">Park</option><option value="shaadi">Ladkiyon ki shaadi me ₹10,000</option><option value="needy">Needy parivar madad</option><option value="general">Samanya baithak</option>
              </select>
              <label className="lbl">WhatsApp par bhejne ke liye</label><textarea rows="4" readOnly value={content.whatsapp} />
              <label className="lbl">Facebook par</label><textarea rows="2" readOnly value={content.facebook} />
              <p style={{ marginTop: 12 }}><a className="btn orange" href={'/api/poster.svg?topic=' + encodeURIComponent(topic)} download="poster-shamaspur.svg" style={{ textDecoration: 'none' }}>⬇ Poster Download Karo</a></p>
              <p className="hint">Asal post WhatsApp/Facebook par number+API approval ke baad isi panel se jayegi.</p>
            </div>
          )}

          {candidateView === 'ads' && (<>
            <div className="card" style={{ background: 'linear-gradient(135deg,#fff7ed,#ffffff)' }}>
              <h3>💰 Mera Ads Wallet — apna top-up khud karo</h3>
              <p>Balance: <b style={{ fontSize: 26 }}>₹{candWallet.balance || 0}</b></p>
              <button className="btn orange" onClick={candTopup}>+ Top-up Karo</button>
              <p className="hint" style={{ marginTop: 8 }}>Har ummeedwar ka wallet alag hota hai. Ads ka kharcha isi wallet se katega — balance khatm to ad ruk jayega. Asal me Razorpay (UPI/Card) judte hi top-up asal hoga; abhi demo hai.</p>
              {(candWallet.ledger || []).length > 0 && (
                <div style={{ marginTop: 10 }}>{candWallet.ledger.slice().reverse().slice(0, 8).map((l, i) => (
                  <div className="entry" key={i}>{esc(l.type)} • ₹{l.amount} • Balance ₹{l.balanceAfter}<br /><span className="hint">{esc(l.time || '')}</span></div>
                ))}</div>
              )}
            </div>
            <div className="card"><h3>🔗 Mere Ads Accounts — khud add karo</h3>
              <p className="hint">Apna Meta/Google ad account ID yahan jodo. Campaign isi account se judegi. Account ID secret nahi hota (token alag cheez hai, woh Agency Settings me rehti hai).</p>
              <label className="lbl">Platform</label>
              <select value={accForm.platform} onChange={(e) => setAccForm({ ...accForm, platform: e.target.value })}>
                <option value="meta_ads">Meta Ads Account (Facebook/Instagram ad)</option>
                <option value="google_ads">Google Ads Account</option>
                <option value="facebook_page">Facebook Page</option>
                <option value="instagram">Instagram Account</option>
                <option value="youtube">YouTube Channel</option>
                <option value="whatsapp">WhatsApp Business Number</option>
              </select>
              <label className="lbl">Account ID</label>
              <input value={accForm.accountId} onChange={(e) => setAccForm({ ...accForm, accountId: e.target.value })} placeholder="Ej. 123456789012345" />
              <label className="lbl">Label (yaad ke liye, optional)</label>
              <input value={accForm.label} onChange={(e) => setAccForm({ ...accForm, label: e.target.value })} placeholder="Ej. Shamaspur campaign wala" />
              <button className="btn" style={{ marginTop: 12 }} onClick={addAdAccount}>Account Add Karo ✓</button>
              <h3 style={{ marginTop: 18 }}>Jude Accounts ({myAdAccounts.length})</h3>
              {myAdAccounts.length ? myAdAccounts.map((a) => (
                <div className="entry" key={a.id}><b>{esc(a.platform)}</b> • {esc(a.accountId)}{a.label ? ' • ' + esc(a.label) : ''}<br />
                  <span className="hint">Juda: {esc(a.connectedAt || '')}</span>{' '}
                  <button className="btn ghost small" onClick={() => deleteAdAccount(a.id)}>Hatao</button></div>
              )) : <p className="hint">Abhi koi account nahi juda. Upar se pehla add karo.</p>}
            </div>
            <div className="card"><h3>🎯 Nayi Campaign Banao</h3>
              <label className="lbl">Campaign ka naam</label>
              <input value={campForm.name} onChange={(e) => setCampForm({ ...campForm, name: e.target.value })} placeholder="Ej. Sabha bulawa campaign" />
              <label className="lbl">Poora budget (₹)</label>
              <input inputMode="numeric" value={campForm.budget} onChange={(e) => setCampForm({ ...campForm, budget: e.target.value.replace(/[^0-9]/g, '') })} placeholder="Ej. 10000" />
              <label className="lbl">Roz ka cap (₹) — khaali chhoda to budget ÷ 30</label>
              <input inputMode="numeric" value={campForm.dailyCap} onChange={(e) => setCampForm({ ...campForm, dailyCap: e.target.value.replace(/[^0-9]/g, '') })} placeholder="Ej. 333" />
              <label className="lbl">Kis ads account se chalega?</label>
              <select value={campForm.adAccountId} onChange={(e) => setCampForm({ ...campForm, adAccountId: e.target.value })}>
                <option value="">(koi account nahi — sirf draft)</option>
                {myAdAccounts.map((a) => <option key={a.id} value={a.id}>{a.platform} • {a.accountId}{a.label ? ' (' + a.label + ')' : ''}</option>)}
              </select>
              <button className="btn" style={{ marginTop: 12 }} onClick={createCampaign}>Campaign Banao (Draft) ✓</button>
              <p className="hint" style={{ marginTop: 8 }}>Asal ad Meta/Google chunav verification + approval ke baad chalega. Draft abhi wallet hisaab ke liye hai.</p>
            </div>
            <div className="card"><h3>📋 Meri Campaigns</h3>
              {myCampaigns.length ? myCampaigns.map((c) => (
                <div className="entry" key={c.id}>
                  <b>{esc(c.id)} • {esc(c.name)}</b> <span className="tag sim">{esc(c.status)}</span><br />
                  <span className="hint">Budget ₹{c.budget} • Roz cap ₹{c.dailyCap} • Kharcha ₹{c.spentTotal || 0} • Bacha ₹{c.budget - (c.spentTotal || 0)}{c.adAccountId ? ' • Account: ' + esc(c.adAccountId) : ''}</span><br />
                  <span className="row" style={{ marginTop: 6 }}>
                    <button className="btn small" onClick={() => spendCampaign(c.id)}>₹ Kharcha Dikhao</button>
                    {c.status !== 'paused'
                      ? <button className="btn ghost small" onClick={() => pauseCampaign(c.id, 'paused')}>Pause Karo</button>
                      : <button className="btn ghost small" onClick={() => pauseCampaign(c.id, 'active')}>Chalu Karo</button>}
                  </span>
                </div>
              )) : <p className="hint">Abhi koi campaign nahi. Upar se pehli banao.</p>}
            </div>
          </>)}

          {candidateView === 'account' && (
            <div className="card"><h3>👤 Mera Account — Poori Detail</h3>
              <p>Naam: <b>{esc(candidate.name)}</b><br />Mobile: <b>{esc(candidate.mobile)}</b><br />
                Chunav ka Prakar: <b>{esc(candidate.electionTypeLabel || candidate.electionType)}</b><br />
                Chunav Chinha: <b>{candidate.symbolName ? esc(candidate.symbolName) : '—'} ({candidate.symbolStatus === 'allotted' ? 'Allot ho gaya' : candidate.symbolStatus === 'not_known' ? 'Pata nahi' : 'Abhi baki hai'})</b><br />
                Jila: <b>{esc(candidate.district || '—')}</b> • Block: <b>{esc(candidate.block || '—')}</b><br />
                {candidate.assembly && <>Assembly: <b>{esc(candidate.assembly)}</b><br /></>}
                {candidate.parliament && <>Lok Sabha: <b>{esc(candidate.parliament)}</b><br /></>}
                Gaon (GP): <b>{esc(candidate.gpName || '—')}</b>{candidate.gpLgdCode ? ` (GP ${candidate.gpLgdCode})` : ''}</p>
              {(candidate.promises || []).length > 0 && (<><b>Vaade:</b><ul style={{ marginTop: 4 }}>{candidate.promises.map((p, i) => <li key={i}>{esc(p)}</li>)}</ul></>)}
              <h3 style={{ marginTop: 18 }}>✏️ Detail Badlo / Bharo</h3>
              <label className="lbl">Chunav ka Prakar</label>
              <select value={epType} onChange={(e) => setEpType(e.target.value)}>
                <option value="gram_pradhan">Gram Panchayat Chunav (Pradhan)</option>
                <option value="kshetra_bdc">Kshetra Panchayat (BDC)</option>
                <option value="zila_panchayat">Zila Panchayat</option>
                <option value="nagar">Nagar Nikay (Mayor / Chairman)</option>
                <option value="vidhan_sabha">Vidhan Sabha — Vidhayak / MLA</option>
                <option value="lok_sabha">Lok Sabha — MP</option>
              </select>
              <label className="lbl">Chunav Chinha (Symbol)</label>
              <input value={epSymbol} onChange={(e) => setEpSymbol(e.target.value)} placeholder="Allot hua symbol likhein" />
              <label className="lbl">Chinha ki sthiti</label>
              <select value={epSymbolStatus} onChange={(e) => setEpSymbolStatus(e.target.value)}>
                <option value="pending">Abhi allot nahi hua</option>
                <option value="allotted">Allot ho gaya hai</option>
                <option value="not_known">Pata nahi</option>
              </select>
              <label className="lbl">Vaade (har line me ek)</label>
              <textarea rows="4" value={epPromises} onChange={(e) => setEpPromises(e.target.value)} />
              <div className="row" style={{ marginTop: 12 }}>
                <button className="btn" onClick={saveProfile}>Save Karo ✓</button>
                <button className="btn ghost" onClick={doLogout}>Logout Karo</button>
              </div>
              <p className="hint" style={{ marginTop: 10 }}>Area (jila/block/gaon) register ke time bhara gaya tha. Galti ho to agency se theek karwayein. PIN bhool gaye to agency se reset karwayein (asal deployment me OTP se reset hoga).</p>
            </div>
          )}
        </main>
      </div>
    );
  }

  // ================= KARYAKARTA APP (phone jaisa layout) =================
  function workerApp() {
    return (
      <div className="phoneShell">
        <div className="phoneHead">
          <h1>📱 Karyakarta App</h1>
          <p>{GPS[gp].name} • bina download, browser me chalta hai</p>
          <div className="row" style={{ marginTop: 10 }}>{gpSelect}</div>
        </div>
        <div className="phoneBody">
          {toast && <div className="toast">{toast}</div>}
          <div className="grid" style={{ gridTemplateColumns: 'repeat(3,1fr)', marginBottom: 14 }}>
            <div className="stat s1"><div className="num" style={{ fontSize: 22 }}>{stats ? stats.total : '—'}</div><div className="lbl">Entries</div></div>
            <div className="stat s2"><div className="num" style={{ fontSize: 22 }}>{stats ? stats.whatsapp : '—'}</div><div className="lbl">WhatsApp</div></div>
            <div className="stat s4"><div className="num" style={{ fontSize: 22 }}>{stats ? stats.coverPercent + '%' : '—'}</div><div className="lbl">Cover</div></div>
          </div>

          {workerView === 'survey' && (
            <form className="card" onSubmit={submitHousehold} style={{ marginBottom: 0 }}>
              <h3>📋 Ghar Sampark Survey — Voter List Se Select Karo</h3>
              <p className="hint">Naam-ghar baar-baar mat likho — pehle khojo, sadasya select karo, naam-ghar-number <b>auto-fill</b> hoga. Tumhe sirf <b>mobile lena</b> hai.</p>

              <label className="lbl">Karyakarta ka naam * (ek baar likho, yaad rahega)</label>
              <input required value={form.worker} onChange={(e) => { setForm({ ...form, worker: e.target.value }); localStorage.setItem('worker_name', e.target.value); }} placeholder="Apna naam likhein" />

              <label className="lbl">🔍 Voter Khojo (naam / EPIC / ghar number)</label>
              <div className="row">
                <input style={{ flex: 1 }} value={searchQ} onChange={(e) => setSearchQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); doVoterSearch(); } }} placeholder="Ej. Sanjesh, 17, EPIC no…" />
                <button type="button" className="btn small" onClick={doVoterSearch}>Khojo</button>
              </div>
              {searchResults.length > 0 && (
                <div style={{ marginTop: 8 }}>
                  {searchResults.map((v, i) => (
                    <div className="entry" key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span><b>{esc(v.name)}</b><br /><span className="hint">Ghar {esc(v.house_no)} • {esc(v.age ? v.age + ' saal ' : '')}{esc(v.gender || '')} • {esc(v.epic || '')}</span></span>
                      <button type="button" className="btn small" onClick={() => selectVoter(v)}>Select +</button>
                    </div>
                  ))}
                  <p className="hint">{searchResults.length} mile — poora ghar ek saath lene ke liye select ke baad neeche wala button dabao.</p>
                </div>
              )}

              {selected.length > 0 && (
                <>
                  <h3 style={{ marginTop: 16 }}>👨‍👩‍👧 Chune Sadasya ({selected.length}) — ghar {esc(selected[0].house_no || '')}</h3>
                  <button type="button" className="btn ghost small" onClick={() => loadHouseMembers(selected[0].house_no)}>🏠 Is ghar ke SABHI sadasya jodo</button>
                  {selected.map((s, i) => (
                    <div className="entry" key={i}>
                      <div className="row" style={{ justifyContent: 'space-between' }}>
                        <b>{s.manual ? `Manual ${i + 1}` : esc(s.name)}</b>
                        <button type="button" className="btn ghost small" onClick={() => removeMember(i)}>Hatao ✕</button>
                      </div>
                      <span className="hint">{esc(s.epic || 'bina EPIC')} {s.age ? '• ' + esc(s.age) + ' saal' : ''} {esc(s.gender || '')}</span>
                      {s.manual && <input style={{ marginTop: 6 }} value={s.name} onChange={(e) => setMemberName(i, e.target.value)} placeholder="Sadasya ka naam likhein" />}
                      <input style={{ marginTop: 6 }} inputMode="numeric" maxLength="10" value={s.mobile} onChange={(e) => setMemberMobile(i, e.target.value)} placeholder="Mobile — ho to dalo (na ho to khaali chhodo)" />
                    </div>
                  ))}
                  <button type="button" className="btn ghost small" onClick={addManualMember}>+ Manual sadasya jodo (list me nahi hai)</button>
                </>
              )}

              <label className="lbl">Sabse badi problem *</label>
              <select required value={hhProblem} onChange={(e) => setHhProblem(e.target.value)}>
                <option value="">Chunein</option>{PROBLEMS.map((p) => <option key={p}>{p}</option>)}
              </select>
              <label className="lbl">Detail</label>
              <textarea rows="2" value={hhDetail} onChange={(e) => setHhDetail(e.target.value)} placeholder="2 line me likhein" />
              <label className="lbl">Sabha me aana chahte hain?</label>
              <select value={hhMeeting} onChange={(e) => setHhMeeting(e.target.value)}><option>Pata nahi</option><option>Haan</option><option>Nahi</option></select>
              <label className="lbl">Main number par WhatsApp hai?</label>
              <select value={hhHasWa} onChange={(e) => setHhHasWa(e.target.value)}><option value="haan">Haan</option><option value="nahi">Nahi</option></select>
              <label className="check"><input type="checkbox" checked={hhConsent} onChange={(e) => setHhConsent(e.target.checked)} /> Sampark ki haan mili hai *</label>
              <button className="btn" style={{ width: '100%', marginTop: 16 }} disabled={busy}>{busy ? 'Save ho raha hai…' : 'Save Karo ✓'}</button>
              <p className="hint" style={{ marginTop: 8 }}>Kam se kam 1 sadasya ka sahi mobile zaroor dalo. Ek hi ghar dobara survey hua to record update hoga, duplicate nahi banega.</p>
            </form>
          )}

          {workerView === 'entries' && (
            <div className="card" style={{ marginBottom: 0 }}><h3>Meri Entries (gaon ki saari)</h3>
              {surveys.length ? surveys.slice().reverse().map((x, i) => (
                <div className="entry" key={i}><b>{esc(x.person)}</b> • {esc(x.mobile)}<br /><span className="hint">{esc(x.house)} | {esc(x.problem)} | {esc(x.worker)}{x.members ? ` | 👨‍👩‍👧 ${x.members.length} sadasya` : ''}</span></div>
              )) : <p className="hint">Abhi koi entry nahi hai. Survey tab se pehli entry bharo.</p>}
            </div>
          )}
        </div>
        <nav className="bottomNav">
          <button className={workerView === 'survey' ? 'active' : ''} onClick={() => setWorkerView('survey')}>📋 Survey</button>
          <button className={workerView === 'entries' ? 'active' : ''} onClick={() => setWorkerView('entries')}>📃 Entries</button>
          <button onClick={() => { window.location.href = '/react/candidate'; }}>👤 Ummeedwar</button>
          <button onClick={() => { window.location.href = '/react/janta'; }}>🙏 Janta</button>
        </nav>
      </div>
    );
  }

  // ================= JANTA APP (public page) =================
  function jantaApp() {
    return (
      <div className="phoneShell">
        <div className="phoneHead" style={{ background: 'linear-gradient(135deg,#9a3412,#14532d 150%)' }}>
          <h1>🙏 Namaste! Main hoon {CANDIDATE}</h1>
          <p>{GPS[gp].name} ke liye aapki awaaz, seedha hum tak</p>
          <div className="promises">
            {PROMISES.map((p) => <span className="promise" key={p}>✅ <b>{p}</b></span>)}
          </div>
          <div className="row" style={{ marginTop: 12 }}>{gpSelect}</div>
        </div>
        <div className="phoneBody">
          {toast && <div className="toast">{toast}</div>}
          <form className="card" onSubmit={submitJanta}>
            <h3>✍️ Apni Baat Likho — Shikayat ya Sampark</h3>
            <label className="lbl">Aapka naam *</label>
            <input required value={janta.person} onChange={(e) => setJanta({ ...janta, person: e.target.value })} placeholder="Poora naam likhein" />
            <label className="lbl">Mobile number (10 ank) *</label>
            <input required inputMode="numeric" maxLength="10" value={janta.mobile} onChange={(e) => setJanta({ ...janta, mobile: e.target.value.replace(/[^0-9]/g, '').slice(0, 10) })} placeholder="98XXXXXXXX" />
            <label className="lbl">Ghar number / Mohalla</label>
            <input value={janta.house} onChange={(e) => setJanta({ ...janta, house: e.target.value })} placeholder="Ej. 12, purvi mohalla" />
            <label className="lbl">Sabse badi problem *</label>
            <select required value={janta.problem} onChange={(e) => setJanta({ ...janta, problem: e.target.value })}>
              <option value="">Chunein</option>{PROBLEMS.map((p) => <option key={p}>{p}</option>)}
            </select>
            <label className="lbl">Detail (2 line me)</label>
            <textarea rows="2" value={janta.detail} onChange={(e) => setJanta({ ...janta, detail: e.target.value })} placeholder="Apni problem 2 line me likhein" />
            <label className="check"><input type="checkbox" checked={janta.consent} onChange={(e) => setJanta({ ...janta, consent: e.target.checked })} /> Haan, mujhe sampark karo *</label>
            <button className="btn orange" style={{ width: '100%', marginTop: 14 }} disabled={busy}>{busy ? 'Bhej rahe hain…' : 'Baat Bhejo 🙏'}</button>
            <p className="hint" style={{ marginTop: 8 }}>Bina aapki haan ke koi call/message nahi aayega.</p>
          </form>
          <div className="card"><h3>📢 Agli Baithak</h3>
            <p className="hint">Din, samay aur jagah {CANDIDATE} confirm karke yahan aur WhatsApp par batayenge. Upar form bhar do taaki bulawa mil jaye.</p>
            <p><a className="btn orange" href="/api/poster.svg?topic=Baithak" download="poster-shamaspur.svg" style={{ textDecoration: 'none' }}>⬇ Poster Dekho</a></p>
          </div>
          <p className="hint" style={{ textAlign: 'center' }}>Karyakarta ho? <a href="/react/worker">Karyakarta App kholo →</a></p>
        </div>
      </div>
    );
  }

  if (tab === 'agency') return agencyPanel();
  if (tab === 'admin') return candidatePanel();
  if (tab === 'survey') return workerApp();
  return jantaApp();
}
