(function () {
  const STORAGE = {
    goal: 'myp_phe_goal',
    task1: 'myp_phe_task1',
    task3Analysis: 'myp_phe_task3_analysis',
    reflectProgress: 'myp_phe_reflect_progress',
    reflectStrengths: 'myp_phe_reflect_strengths',
    reflectWeaknesses: 'myp_phe_reflect_weaknesses',
    reflectImprove: 'myp_phe_reflect_improve',
    fitt: 'myp_phe_fitt',
    performance: 'myp_phe_performance',
    fitness: 'myp_phe_fitness',
    rubric: 'myp_phe_rubric'
  };

  function byId(id) { return document.getElementById(id); }
  function saveText(id, key) { const el = byId(id); if (el) localStorage.setItem(key, el.value); }
  function loadText(id, key) { const el = byId(id); if (!el) return; const value = localStorage.getItem(key); if (value !== null) el.value = value; }
  function showStatus(selector, text) { const el = document.querySelector(selector); if (!el) return; el.textContent = text; setTimeout(function () { if (el.textContent === text) el.textContent = ''; }, 1800); }

  function setupMenu() {
    const menuBtn = document.querySelector('[data-menu-toggle]');
    const nav = document.querySelector('[data-nav]');
    if (!menuBtn || !nav) return;
    menuBtn.addEventListener('click', function () { nav.classList.toggle('open'); });
    nav.querySelectorAll('a').forEach(function (link) { link.addEventListener('click', function () { nav.classList.remove('open'); }); });
  }

  function serializeTableInputs(tbodyId) {
    const body = byId(tbodyId);
    if (!body) return [];
    return Array.from(body.querySelectorAll('tr')).map(function (row) {
      return Array.from(row.querySelectorAll('input')).map(function (input) { return input.value; });
    });
  }

  function clearTableBody(tbodyId) { const body = byId(tbodyId); if (body) body.innerHTML = ''; }

  function makeInputCell(value, type) {
    const td = document.createElement('td');
    const input = document.createElement('input');
    input.type = type || 'text';
    input.value = value || '';
    td.appendChild(input);
    return td;
  }

  function addPerformanceRow(values) {
    const body = byId('performance-body');
    if (!body) return;
    const row = document.createElement('tr');
    const data = values || ['', '', '', '', ''];
    row.appendChild(makeInputCell(data[0], 'date'));
    row.appendChild(makeInputCell(data[1]));
    row.appendChild(makeInputCell(data[2]));
    row.appendChild(makeInputCell(data[3]));
    row.appendChild(makeInputCell(data[4]));
    body.appendChild(row);
  }

  function addFitnessRow(values) {
    const body = byId('fitness-body');
    if (!body) return;
    const row = document.createElement('tr');
    const data = values || ['', '', '', '', ''];
    row.appendChild(makeInputCell(data[0], 'date'));
    row.appendChild(makeInputCell(data[1], 'number'));
    row.appendChild(makeInputCell(data[2], 'number'));
    row.appendChild(makeInputCell(data[3], 'number'));
    row.appendChild(makeInputCell(data[4]));
    row.querySelectorAll('input').forEach(function (input) { input.addEventListener('input', drawFitnessChart); });
    body.appendChild(row);
  }

  function saveFitt() { localStorage.setItem(STORAGE.fitt, JSON.stringify(serializeTableInputs('fitt-body'))); }

  function loadFitt() {
    const raw = localStorage.getItem(STORAGE.fitt);
    if (!raw) return;
    const body = byId('fitt-body');
    if (!body) return;
    const data = JSON.parse(raw);
    Array.from(body.querySelectorAll('tr')).forEach(function (row, rowIndex) {
      const values = data[rowIndex] || [];
      Array.from(row.querySelectorAll('input')).forEach(function (input, colIndex) { input.value = values[colIndex] || ''; });
    });
  }

  function savePerformance() { localStorage.setItem(STORAGE.performance, JSON.stringify(serializeTableInputs('performance-body'))); showStatus('[data-performance-status]', 'Performance log saved'); }
  function loadPerformance() {
    const raw = localStorage.getItem(STORAGE.performance);
    if (!raw) { addPerformanceRow(); addPerformanceRow(); return; }
    clearTableBody('performance-body');
    const data = JSON.parse(raw);
    if (!data.length) { addPerformanceRow(); return; }
    data.forEach(function (row) { addPerformanceRow(row); });
  }

  function saveFitness() { localStorage.setItem(STORAGE.fitness, JSON.stringify(serializeTableInputs('fitness-body'))); showStatus('[data-fitness-status]', 'Fitness data saved'); drawFitnessChart(); }
  function loadFitness() {
    const raw = localStorage.getItem(STORAGE.fitness);
    if (!raw) { addFitnessRow(); addFitnessRow(); addFitnessRow(); return; }
    clearTableBody('fitness-body');
    const data = JSON.parse(raw);
    if (!data.length) { addFitnessRow(); return; }
    data.forEach(function (row) { addFitnessRow(row); });
  }

  function drawFitnessChart() {
    const canvas = byId('fitness-chart');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const points = Array.from(byId('fitness-body').querySelectorAll('tr')).map(function (row, index) {
      const inputs = row.querySelectorAll('input');
      return { xLabel: inputs[0].value || 'Session ' + (index + 1), y: Number(inputs[1].value) };
    }).filter(function (p) { return Number.isFinite(p.y) && p.y > 0; });

    const w = canvas.width, h = canvas.height;
    const pad = { top: 24, right: 18, bottom: 42, left: 48 };
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#d6e4df'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad.left, pad.top); ctx.lineTo(pad.left, h - pad.bottom); ctx.lineTo(w - pad.right, h - pad.bottom); ctx.stroke();
    ctx.fillStyle = '#4d5f59'; ctx.font = '12px Manrope'; ctx.fillText('Beep Test Score', 8, 16);

    if (points.length < 1) {
      ctx.fillStyle = '#6a7b75';
      ctx.fillText('Add beep test values in the table to render chart.', pad.left + 8, h / 2);
      return;
    }

    const maxY = Math.max.apply(null, points.map(function (p) { return p.y; }));
    const minY = Math.min.apply(null, points.map(function (p) { return p.y; }));
    const range = Math.max(1, maxY - minY);
    function scaleX(i) { return points.length === 1 ? pad.left + (w - pad.left - pad.right) / 2 : pad.left + (i / (points.length - 1)) * (w - pad.left - pad.right); }
    function scaleY(v) { return h - pad.bottom - ((v - minY) / range) * (h - pad.top - pad.bottom); }

    ctx.strokeStyle = '#0b6e66'; ctx.lineWidth = 2; ctx.beginPath();
    points.forEach(function (p, i) { const x = scaleX(i), y = scaleY(p.y); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); });
    ctx.stroke();

    points.forEach(function (p, i) {
      const x = scaleX(i), y = scaleY(p.y);
      ctx.fillStyle = '#0b6e66'; ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#455751'; ctx.font = '11px Manrope'; ctx.fillText(String(p.y), x - 8, y - 8);
      const label = p.xLabel.length > 10 ? p.xLabel.slice(0, 10) + '…' : p.xLabel;
      ctx.fillText(label, x - 22, h - 20);
    });
  }

  function saveGoal() {
    const goal = {
      specific: byId('goal-specific').value,
      measurable: byId('goal-measurable').value,
      achievable: byId('goal-achievable').value,
      relevant: byId('goal-relevant').value,
      timebound: byId('goal-timebound').value
    };
    localStorage.setItem(STORAGE.goal, JSON.stringify(goal));
    showStatus('[data-goal-status]', 'Goals saved locally');
  }

  function loadGoal() {
    const raw = localStorage.getItem(STORAGE.goal);
    if (!raw) return;
    const goal = JSON.parse(raw);
    byId('goal-specific').value = goal.specific || '';
    byId('goal-measurable').value = goal.measurable || '';
    byId('goal-achievable').value = goal.achievable || '';
    byId('goal-relevant').value = goal.relevant || '';
    byId('goal-timebound').value = goal.timebound || '';
  }

  function clearGoal() {
    ['goal-specific', 'goal-measurable', 'goal-achievable', 'goal-relevant', 'goal-timebound'].forEach(function (id) {
      const el = byId(id);
      if (el) el.value = '';
    });
    localStorage.removeItem(STORAGE.goal);
    showStatus('[data-goal-status]', 'Goals cleared');
  }

  function saveRubric() {
    const scores = Array.from(document.querySelectorAll('.score-input')).map(function (input) { return input.value; });
    localStorage.setItem(STORAGE.rubric, JSON.stringify(scores));
  }

  function loadRubric() {
    const raw = localStorage.getItem(STORAGE.rubric);
    if (!raw) return;
    const scores = JSON.parse(raw);
    document.querySelectorAll('.score-input').forEach(function (input, index) { input.value = scores[index] || ''; });
  }

  function wireEvents() {
    const saveGoalBtn = document.querySelector('[data-save-goal]');
    const clearGoalBtn = document.querySelector('[data-clear-goal]');
    const addPerformanceBtn = document.querySelector('[data-add-performance]');
    const savePerformanceBtn = document.querySelector('[data-save-performance]');
    const addFitnessBtn = document.querySelector('[data-add-fitness]');
    const saveFitnessBtn = document.querySelector('[data-save-fitness]');

    if (saveGoalBtn) saveGoalBtn.addEventListener('click', saveGoal);
    if (clearGoalBtn) clearGoalBtn.addEventListener('click', clearGoal);
    if (addPerformanceBtn) addPerformanceBtn.addEventListener('click', function () { addPerformanceRow(); });
    if (savePerformanceBtn) savePerformanceBtn.addEventListener('click', savePerformance);
    if (addFitnessBtn) addFitnessBtn.addEventListener('click', function () { addFitnessRow(); drawFitnessChart(); });
    if (saveFitnessBtn) saveFitnessBtn.addEventListener('click', saveFitness);

    byId('fitt-body').querySelectorAll('input').forEach(function (input) { input.addEventListener('change', saveFitt); });

    [
      ['task1-response', STORAGE.task1],
      ['task3-analysis', STORAGE.task3Analysis],
      ['reflect-progress', STORAGE.reflectProgress],
      ['reflect-strengths', STORAGE.reflectStrengths],
      ['reflect-weaknesses', STORAGE.reflectWeaknesses],
      ['reflect-improve', STORAGE.reflectImprove]
    ].forEach(function (item) {
      const id = item[0], key = item[1];
      const el = byId(id);
      if (!el) return;
      el.addEventListener('input', function () { saveText(id, key); });
    });

    document.querySelectorAll('.score-input').forEach(function (input) { input.addEventListener('input', saveRubric); });
  }

  function loadAll() {
    loadGoal();
    loadText('task1-response', STORAGE.task1);
    loadText('task3-analysis', STORAGE.task3Analysis);
    loadText('reflect-progress', STORAGE.reflectProgress);
    loadText('reflect-strengths', STORAGE.reflectStrengths);
    loadText('reflect-weaknesses', STORAGE.reflectWeaknesses);
    loadText('reflect-improve', STORAGE.reflectImprove);
    loadFitt();
    loadPerformance();
    loadFitness();
    loadRubric();
    drawFitnessChart();
  }

  setupMenu();
  wireEvents();
  loadAll();
})();
