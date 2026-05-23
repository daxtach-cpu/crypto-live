// ═══════════════════════════════════════════
//   MATRIX RAIN BACKGROUND
// ═══════════════════════════════════════════
(function() {
  const canvas = document.getElementById('matrix-canvas');
  const ctx = canvas.getContext('2d');
  let cols, drops;
  const chars = '01アイウエオカキクケコサシスセソタチツテトナニヌネノBCDEFGHIJKLMNOPQRSTUVWXYZ';

  function init() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const fs = 14;
    cols = Math.floor(canvas.width / fs);
    drops = Array(cols).fill(1);
  }

  function draw() {
    ctx.fillStyle = 'rgba(0,10,0,0.05)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#00ff41';
    ctx.font = '14px Share Tech Mono';
    for (let i = 0; i < drops.length; i++) {
      const c = chars[Math.floor(Math.random() * chars.length)];
      ctx.fillText(c, i * 14, drops[i] * 14);
      if (drops[i] * 14 > canvas.height && Math.random() > 0.975) drops[i] = 0;
      drops[i]++;
    }
  }

  init();
  setInterval(draw, 50);
  window.addEventListener('resize', init);
})();

// ═══════════════════════════════════════════
//   CLOCK
// ═══════════════════════════════════════════
function updateClock() {
  const n = new Date();
  document.getElementById('clock').textContent =
    String(n.getHours()).padStart(2,'0') + ':' +
    String(n.getMinutes()).padStart(2,'0') + ':' +
    String(n.getSeconds()).padStart(2,'0');
}
setInterval(updateClock, 1000);
updateClock();

// ═══════════════════════════════════════════
//   TAB SWITCHING
// ═══════════════════════════════════════════
function switchModule(name) {
  document.querySelectorAll('.module').forEach(m => m.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById('mod-' + name).classList.add('active');
  document.getElementById('tab-' + name).classList.add('active');
  if (name === 'net' && !netStarted) startNet();
}

// ═══════════════════════════════════════════
//   TICKER SETUP
// ═══════════════════════════════════════════
function buildTicker(data) {
  const t = document.getElementById('ticker');
  const items = [
    ...data.map(d => `<span class="ticker-item"><span class="t-key">${d.symbol.toUpperCase()}/USD</span><span class="t-val">$${formatPrice(d.price)}</span> <span class="t-val" style="color:${d.change >= 0 ? 'var(--green)' : 'var(--red)'}">${d.change >= 0 ? '+' : ''}${d.change.toFixed(2)}%</span></span>`),
    `<span class="ticker-item"><span class="t-key">TERMINAL</span><span class="t-val">MH VISION v2.4.1</span></span>`,
    `<span class="ticker-item"><span class="t-key">SYSTÈME</span><span class="t-val">OPÉRATIONNEL</span></span>`,
    `<span class="ticker-item"><span class="t-key">NŒUDS ACTIFS</span><span class="t-val">${Math.floor(Math.random()*500+800)}</span></span>`,
  ];
  const full = items.join('') + items.join(''); // double for loop
  t.innerHTML = full;
}

// ═══════════════════════════════════════════
//   MODULE 1 — BENCHMARK
// ═══════════════════════════════════════════
let benchInterval = null, benchWorker = null;
let benchRunning = false;
let totalOps = 0, opsThisSec = 0, benchSeconds = 0;
const BENCH_DURATION = 60;

function benchLog(msg, type='') {
  const log = document.getElementById('bench-log');
  const line = document.createElement('div');
  line.className = 'log-line ' + type;
  const t = new Date();
  const ts = String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0')+':'+String(t.getSeconds()).padStart(2,'0');
  line.textContent = `[${ts}] ${msg}`;
  log.appendChild(line);
  log.scrollTop = log.scrollHeight;
}

function startBench() {
  if (benchRunning) return;
  benchRunning = true;
  totalOps = 0; opsThisSec = 0; benchSeconds = 0;
  document.getElementById('bench-start-btn').disabled = true;
  document.getElementById('bench-stop-btn').disabled = false;
  document.getElementById('score-display').style.display = 'none';
  document.getElementById('bench-log').innerHTML = '';
  benchLog('Initialisation du test de performance...', 'highlight');
  benchLog('Chargement des kernels mathématiques...');

  // Inline CPU stress (no Worker to avoid CSP issues)
  let lastTime = performance.now();
  let cycleOps = 0;

  function benchLoop() {
    if (!benchRunning) return;

    const start = performance.now();
    // Compute heavy math for ~50ms
    let x = Math.PI;
    let count = 0;
    while (performance.now() - start < 50) {
      x = Math.sin(x) * Math.cos(x) + Math.sqrt(Math.abs(x));
      x = Math.log(Math.abs(x) + 1) * Math.tan(x % (Math.PI/4));
      count++;
    }
    cycleOps += count;

    const now = performance.now();
    if (now - lastTime >= 1000) {
      opsThisSec = cycleOps;
      cycleOps = 0;
      totalOps += opsThisSec;
      benchSeconds++;
      lastTime = now;

      // Update UI
      document.getElementById('ops-val').textContent = formatNum(opsThisSec);
      document.getElementById('total-val').textContent = formatNum(totalOps);
      document.getElementById('time-val').textContent = BENCH_DURATION - benchSeconds;

      const load = Math.min(95, Math.floor(opsThisSec / 1000));
      document.getElementById('load-val').textContent = load;

      const pct = Math.round((benchSeconds / BENCH_DURATION) * 100);
      document.getElementById('bench-bar').style.width = pct + '%';
      document.getElementById('bench-pct').textContent = pct + '%';

      const perfPct = Math.min(100, Math.round(opsThisSec / 8000));
      document.getElementById('perf-bar').style.width = perfPct + '%';
      document.getElementById('perf-pct').textContent = perfPct + '%';

      // Animated pulse on metric boxes
      ['mb-ops','mb-total','mb-time','mb-load'].forEach(id => {
        const el = document.getElementById(id);
        el.classList.add('active-pulse');
        setTimeout(() => el.classList.remove('active-pulse'), 800);
      });

      if (benchSeconds % 10 === 0) {
        benchLog(`Phase ${benchSeconds/10} — ${formatNum(opsThisSec)} ops/s | Cumul: ${formatNum(totalOps)}`, 'highlight');
      }
      if (benchSeconds >= BENCH_DURATION) { finishBench(); return; }
    }

    requestAnimationFrame(benchLoop);
  }

  benchLog('Test démarré ! Ne changez pas d\'onglet.', 'highlight');
  setTimeout(() => requestAnimationFrame(benchLoop), 200);
}

function stopBench() {
  benchRunning = false;
  document.getElementById('bench-start-btn').disabled = false;
  document.getElementById('bench-stop-btn').disabled = true;
  benchLog('Test interrompu par l\'utilisateur.', 'warn');
}

function finishBench() {
  benchRunning = false;
  document.getElementById('bench-start-btn').disabled = false;
  document.getElementById('bench-stop-btn').disabled = true;

  // Score: total ops normalized
  const score = Math.round(totalOps / 1000);
  const rankThresholds = [
    [500000, 'QUANTUM MACHINE 🟢', '#00ff41'],
    [200000, 'ELITE RUNNER ⚡', '#00ff41'],
    [80000,  'NIVEAU AVANCÉ 🔵', '#00eeff'],
    [30000,  'STANDARD 🟡', '#ffb300'],
    [0,      'APPAREIL LIMITÉ 🔴', '#ff2442'],
  ];
  let rank = rankThresholds[rankThresholds.length - 1];
  for (const r of rankThresholds) {
    if (score >= r[0]) { rank = r; break; }
  }

  document.getElementById('score-number').textContent = formatNum(score);
  document.getElementById('score-rank').textContent = rank[1];
  document.getElementById('score-rank').style.color = rank[2];
  document.getElementById('score-display').style.display = 'block';
  document.getElementById('bench-bar').style.width = '100%';
  document.getElementById('bench-pct').textContent = '100%';
  benchLog('═══════════════════════════════════', 'highlight');
  benchLog(`TEST TERMINÉ — SCORE: ${formatNum(score)} pts`, 'highlight');
  benchLog(`CLASSEMENT: ${rank[1]}`, 'highlight');
  benchLog('═══════════════════════════════════', 'highlight');
}

// ═══════════════════════════════════════════
//   MODULE 2 — MATH DUEL
// ═══════════════════════════════════════════
let duelActive = false;
let duelScore = 0, duelStreak = 0, duelOpNum = 0;
let timerInterval = null, timerProgress = 1;
let currentAnswer = null;
let duelDiff = 'easy';
let timerDuration = 8000; // ms

const DIFFICULTIES = {
  easy:   { ops: ['+', '-'], range: 20,  time: 10000, pts: 10 },
  med:    { ops: ['+', '-', '*'], range: 50, time: 8000, pts: 20 },
  hard:   { ops: ['+', '-', '*', 'div'], range: 100, time: 6000, pts: 35 },
  expert: { ops: ['+', '-', '*', 'div', 'pow'], range: 50, time: 4000, pts: 60 },
};

function setDiff(d, btn) {
  duelDiff = d;
  document.querySelectorAll('.diff-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
}

function generateOp() {
  const cfg = DIFFICULTIES[duelDiff];
  const op = cfg.ops[Math.floor(Math.random() * cfg.ops.length)];
  let a, b, question, answer;
  a = Math.floor(Math.random() * cfg.range) + 1;
  b = Math.floor(Math.random() * cfg.range) + 1;

  switch(op) {
    case '+': question = `${a} + ${b}`; answer = a + b; break;
    case '-':
      if (b > a) [a,b] = [b,a];
      question = `${a} - ${b}`; answer = a - b; break;
    case '*':
      a = Math.floor(Math.random() * 20) + 1;
      b = Math.floor(Math.random() * 20) + 1;
      question = `${a} × ${b}`; answer = a * b; break;
    case 'div':
      answer = Math.floor(Math.random() * 20) + 1;
      b = Math.floor(Math.random() * 10) + 1;
      a = answer * b;
      question = `${a} ÷ ${b}`; break;
    case 'pow':
      a = Math.floor(Math.random() * 10) + 2;
      b = Math.floor(Math.random() * 3) + 2;
      question = `${a} ^ ${b}`; answer = Math.pow(a,b); break;
  }
  return { question, answer };
}

function duelStartOrSubmit() {
  const btn = document.getElementById('duel-btn');
  if (!duelActive) {
    // Start
    duelActive = true;
    duelScore = 0; duelStreak = 0; duelOpNum = 0;
    document.getElementById('d-score').textContent = '0';
    document.getElementById('d-streak').textContent = '0';
    document.getElementById('duel-history').innerHTML = '';
    btn.textContent = 'VALIDER';
    document.getElementById('answer-input').focus();
    nextOp();
  } else {
    submitAnswer();
  }
}

document.getElementById('answer-input').addEventListener('keydown', e => {
  if (e.key === 'Enter' && duelActive) submitAnswer();
});

function nextOp() {
  clearInterval(timerInterval);
  const cfg = DIFFICULTIES[duelDiff];
  timerDuration = cfg.time;
  const op = generateOp();
  currentAnswer = op.answer;
  duelOpNum++;
  document.getElementById('op-id').textContent = `[ OPÉRATION #${String(duelOpNum).padStart(4,'0')} ]`;
  document.getElementById('op-question').textContent = op.question + ' = ?';
  document.getElementById('d-opnum').textContent = duelOpNum;
  document.getElementById('answer-input').value = '';
  document.getElementById('duel-feedback').textContent = '';
  document.getElementById('duel-feedback').className = 'feedback';
  document.getElementById('answer-input').focus();

  timerProgress = 1;
  const bar = document.getElementById('timer-bar');
  bar.style.transition = 'none';
  bar.style.width = '100%';
  setTimeout(() => {
    bar.style.transition = `width ${timerDuration}ms linear`;
    bar.style.width = '0%';
  }, 50);

  timerInterval = setTimeout(() => {
    if (!duelActive) return;
    addHistory(document.getElementById('op-question').textContent.replace(' = ?',''), '⏱ TPS', currentAnswer, false, true);
    setFeedback('TEMPS ÉCOULÉ ! −' + cfg.pts + ' pts', 'timeout');
    duelScore = Math.max(0, duelScore - Math.floor(cfg.pts / 2));
    duelStreak = 0;
    document.getElementById('d-score').textContent = duelScore;
    document.getElementById('d-streak').textContent = duelStreak;
    setTimeout(nextOp, 1200);
  }, timerDuration);
}

function submitAnswer() {
  if (!duelActive) return;
  clearInterval(timerInterval);
  const cfg = DIFFICULTIES[duelDiff];
  const userAns = parseInt(document.getElementById('answer-input').value);
  const question = document.getElementById('op-question').textContent.replace(' = ?','');

  if (isNaN(userAns)) { document.getElementById('answer-input').focus(); return; }

  if (userAns === currentAnswer) {
    duelStreak++;
    const bonus = duelStreak > 4 ? Math.floor(cfg.pts * 0.5) : 0;
    const earned = cfg.pts + bonus;
    duelScore += earned;
    setFeedback(`✓ CORRECT ! +${earned} pts${bonus ? ' (SÉRIE ×' + duelStreak + ')' : ''}`, 'correct');
    addHistory(question, userAns, currentAnswer, true, false);
  } else {
    duelScore = Math.max(0, duelScore - Math.floor(cfg.pts / 2));
    setFeedback(`✗ ERREUR — Réponse : ${currentAnswer}`, 'wrong');
    addHistory(question, userAns, currentAnswer, false, false);
    duelStreak = 0;
  }

  document.getElementById('d-score').textContent = duelScore;
  document.getElementById('d-streak').textContent = duelStreak;
  setTimeout(nextOp, 1000);
}

function setFeedback(msg, cls) {
  const fb = document.getElementById('duel-feedback');
  fb.textContent = msg;
  fb.className = 'feedback ' + cls;
}

function addHistory(q, given, correct, ok, timeout) {
  const h = document.getElementById('duel-history');
  const line = document.createElement('div');
  line.className = 'hist-line';
  line.innerHTML = `
    <span style="color:var(--green-dim)">${q}</span>
    <span class="${ok ? 'correct' : 'wrong'}">${ok ? '✓' : timeout ? '⏱' : '✗'} ${given} → ${correct}</span>`;
  h.insertBefore(line, h.firstChild);
}

// ═══════════════════════════════════════════
//   MODULE 3 — RÉSEAU LIVE
// ═══════════════════════════════════════════
let netStarted = false;
let reqCount = 0, alertCount = 0;
let cryptoData = [];
let prevPrices = {};

const COINS = [
  { id: 'bitcoin',   symbol: 'BTC', name: 'Bitcoin' },
  { id: 'ethereum',  symbol: 'ETH', name: 'Ethereum' },
  { id: 'solana',    symbol: 'SOL', name: 'Solana' },
  { id: 'cardano',   symbol: 'ADA', name: 'Cardano' },
  { id: 'dogecoin',  symbol: 'DOGE', name: 'Dogecoin' },
  { id: 'chainlink', symbol: 'LINK', name: 'Chainlink' },
];

function startNet() {
  netStarted = true;
  fetchCrypto();
  simulateNetworkActivity();
  setInterval(fetchCrypto, 30000);
}

async function fetchCrypto() {
  const ids = COINS.map(c => c.id).join(',');
  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`;
  const t0 = performance.now();

  try {
    const res = await fetch(url);
    const data = await res.json();
    const ping = Math.round(performance.now() - t0);
    reqCount++;

    document.getElementById('api-ping').textContent = ping;
    document.getElementById('req-count').textContent = reqCount;

    cryptoData = COINS.map(c => ({
      id: c.id,
      symbol: c.symbol,
      name: c.name,
      price: data[c.id]?.usd ?? 0,
      change: data[c.id]?.usd_24h_change ?? 0,
      history: Array.from({length:20}, () => data[c.id]?.usd * (1 + (Math.random()-0.5)*0.004)),
    }));

    // Track max variation
    let maxVar = 0;
    cryptoData.forEach(c => { if (Math.abs(c.change) > Math.abs(maxVar)) maxVar = c.change; });
    document.getElementById('max-var').textContent = maxVar.toFixed(2);
    document.getElementById('max-var').style.color = maxVar >= 0 ? 'var(--green)' : 'var(--red)';

    renderCryptoGrid();
    buildTicker(cryptoData);
    addFeedLine('data', `Prix récupérés en ${ping}ms — ${COINS.length} paires actives`);

    // Check alerts (>3% change)
    cryptoData.forEach(c => {
      if (Math.abs(c.change) > 3) {
        alertCount++;
        document.getElementById('alert-count').textContent = alertCount;
        addFeedLine('alert', `ALERTE: ${c.symbol} ${c.change > 0 ? '▲' : '▼'} ${Math.abs(c.change).toFixed(2)}% sur 24h`);
      }
    });

    // Restart refresh bar animation
    const rb = document.getElementById('refresh-bar-fill');
    rb.style.animation = 'none';
    setTimeout(() => rb.style.animation = 'refresh-progress 30s linear infinite', 10);

  } catch (e) {
    addFeedLine('error', `Erreur API CoinGecko — Mode fallback activé`);
    renderFallbackCrypto();
    buildTicker(cryptoData.length ? cryptoData : COINS.map(c => ({symbol:c.symbol,price:0,change:0})));
  }
}

function renderCryptoGrid() {
  const grid = document.getElementById('crypto-grid');
  grid.innerHTML = '';
  cryptoData.forEach(c => {
    const prev = prevPrices[c.id];
    const dir = prev ? (c.price > prev ? 'up' : c.price < prev ? 'down' : '') : '';
    prevPrices[c.id] = c.price;

    const card = document.createElement('div');
    card.className = 'crypto-card';
    card.innerHTML = `
      <div class="crypto-top">
        <div>
          <div class="crypto-name">${c.symbol}</div>
          <div class="crypto-symbol">${c.name.toUpperCase()}</div>
        </div>
        <div style="text-align:right">
          <div class="crypto-price flash-${dir}" id="price-${c.id}">$${formatPrice(c.price)}</div>
          <div class="crypto-change ${c.change >= 0 ? 'up' : 'down'}">
            ${c.change >= 0 ? '▲' : '▼'} ${Math.abs(c.change).toFixed(2)}%
          </div>
        </div>
      </div>
      <svg class="crypto-sparkline" viewBox="0 0 100 36" preserveAspectRatio="none">
        ${buildSparkline(c.history, c.change >= 0)}
      </svg>`;
    grid.appendChild(card);
  });
}

function buildSparkline(history, positive) {
  const min = Math.min(...history);
  const max = Math.max(...history);
  const range = max - min || 1;
  const pts = history.map((v, i) => {
    const x = (i / (history.length - 1)) * 100;
    const y = 34 - ((v - min) / range) * 30;
    return `${x},${y}`;
  }).join(' ');
  const color = positive ? '#00ff41' : '#ff2442';
  return `<polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.5" opacity="0.8"/>`;
}

function renderFallbackCrypto() {
  const fallback = [
    {id:'bitcoin',symbol:'BTC',name:'Bitcoin',price:67420+Math.random()*200,change:(Math.random()-0.5)*4},
    {id:'ethereum',symbol:'ETH',name:'Ethereum',price:3812+Math.random()*50,change:(Math.random()-0.5)*4},
    {id:'solana',symbol:'SOL',name:'Solana',price:174+Math.random()*5,change:(Math.random()-0.5)*5},
    {id:'cardano',symbol:'ADA',name:'Cardano',price:0.48+Math.random()*0.02,change:(Math.random()-0.5)*3},
    {id:'dogecoin',symbol:'DOGE',name:'Dogecoin',price:0.18+Math.random()*0.01,change:(Math.random()-0.5)*5},
    {id:'chainlink',symbol:'LINK',name:'Chainlink',price:18.4+Math.random()*0.5,change:(Math.random()-0.5)*4},
  ];
  fallback.forEach(c => c.history = Array.from({length:20}, () => c.price * (1 + (Math.random()-0.5)*0.008)));
  cryptoData = fallback;
  renderCryptoGrid();
  addFeedLine('alert', 'Mode démo actif — données simulées (API indisponible)');
}

function simulateNetworkActivity() {
  const types = ['data','data','data','alert','error'];
  const messages = [
    'Paquets reçus du nœud distant',
    'Synchronisation blockchain validée',
    'Handshake TLS établi',
    'Latence réseau stable',
    'Cache invalidé — rechargement',
    'Connexion pair-à-pair établie',
    'Routage BGP mis à jour',
    'Certificat SSL vérifié',
    'Débit entrant: ' + (Math.random()*50+10).toFixed(1) + ' MB/s',
    'Paquets perdus: 0.0%',
  ];
  setInterval(() => {
    const type = types[Math.floor(Math.random() * types.length)];
    const msg = messages[Math.floor(Math.random() * messages.length)];
    addFeedLine(type, msg);
  }, 2500 + Math.random() * 2000);
}

function addFeedLine(type, msg) {
  const feed = document.getElementById('activity-feed');
  const line = document.createElement('div');
  line.className = 'feed-line';
  const t = new Date();
  const ts = String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0')+':'+String(t.getSeconds()).padStart(2,'0');
  line.innerHTML = `
    <span class="feed-time">${ts}</span>
    <span class="feed-type ${type}">[${type.toUpperCase()}]</span>
    <span class="feed-msg">${msg}</span>`;
  feed.insertBefore(line, feed.firstChild);
  // Limit 100 lines
  while (feed.children.length > 100) feed.removeChild(feed.lastChild);
}

// ═══════════════════════════════════════════
//   UTILS
// ═══════════════════════════════════════════
function formatNum(n) {
  if (n >= 1e9) return (n/1e9).toFixed(2) + 'G';
  if (n >= 1e6) return (n/1e6).toFixed(2) + 'M';
  if (n >= 1e3) return (n/1e3).toFixed(1) + 'K';
  return n.toString();
}

function formatPrice(p) {
  if (!p) return '---';
  if (p >= 1000) return p.toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
  if (p >= 1)    return p.toFixed(4);
  return p.toFixed(6);
}

// Init ticker with placeholder
buildTicker(COINS.map(c => ({symbol:c.symbol,price:0,change:0})));
