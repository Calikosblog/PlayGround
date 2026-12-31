(() => {
  const COLORS = [
    { name: 'Red', hex: '#f56f7e', default: 'Ruby' },
    { name: 'Green', hex: '#65d5aa', default: 'Mint' },
    { name: 'Yellow', hex: '#f5c96f', default: 'Sunny' },
    { name: 'Blue', hex: '#72b9ee', default: 'Skye' },
  ];
  const TILE_COUNT = 60;
  const SHORTCUTS = [[11, 15], [23, 27], [35, 39], [47, 51]];
  const svg = document.querySelector('#gameBoard');
  const rollButton = document.querySelector('#rollButton');
  const setupDialog = document.querySelector('#setupDialog');
  const rulesDialog = document.querySelector('#rulesDialog');
  const playerSelect = document.querySelector('#playerSelect');
  playerSelect.value = '4';
  const nameFields = document.querySelector('#nameFields');
  const MAX_TURNS = 25;
  const state = { players: [], turn: 0, round: 1, turnsTaken: 0, busy: false, finished: false, events: [] };

  function tileCenter(number) {
    const index = number - 1;
    const row = Math.floor(index / 10);
    const inRow = index % 10;
    const col = row % 2 === 0 ? inRow : 9 - inRow;

    // A wider, gently spiraling 60-step route.
    const spread = Math.abs(4.5 - col) * 5.2;
    const x = 52 + col * 81.8 + (row % 2 === 0 ? -spread : spread);
    const y = 788 - row * 81.8;
    return { x: Math.max(34, Math.min(806, x)), y };
  }
  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    return el;
  }
  function buildBoard() {
    svg.innerHTML = '';
    const defs = svgEl('defs');
    defs.innerHTML = `<linearGradient id="tileBlue" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#84c8f0"/><stop offset="1" stop-color="#4e96d1"/></linearGradient><linearGradient id="tileGreen" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8be6bf"/><stop offset="1" stop-color="#48b996"/></linearGradient><linearGradient id="tileRed" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff9b9f"/><stop offset="1" stop-color="#e65a78"/></linearGradient><linearGradient id="tileGold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffe9b2"/><stop offset="1" stop-color="#d8a85f"/></linearGradient><filter id="tileShadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#100a20" flood-opacity=".42"/></filter><filter id="tokenShadow" x="-40%" y="-40%" width="180%" height="180%"><feDropShadow dx="0" dy="3" stdDeviation="2" flood-color="#130c20" flood-opacity=".6"/></filter>`;
    svg.appendChild(defs);
    const route = Array.from({ length: TILE_COUNT }, (_, i) => tileCenter(i + 1));
    const routeD = route.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ');
    svg.appendChild(svgEl('path', { d: routeD, fill: 'none', stroke: '#171329', 'stroke-width': 55, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: '.68' }));
    svg.appendChild(svgEl('path', { d: routeD, fill: 'none', stroke: '#8b74a3', 'stroke-width': 2, 'stroke-dasharray': '2 8', 'stroke-linecap': 'round', opacity: '.42' }));
    SHORTCUTS.forEach(([from, to], i) => {
      const a = tileCenter(from), b = tileCenter(to);
      const midX = (a.x + b.x) / 2;
      const curve = `M ${a.x} ${a.y} Q ${midX + (i % 2 ? -7 : 7)} ${a.y - 36} ${b.x} ${b.y}`;
      svg.appendChild(svgEl('path', { d: curve, fill: 'none', stroke: '#291c31', 'stroke-width': 10, 'stroke-linecap': 'round', opacity: '.85' }));
      svg.appendChild(svgEl('path', { d: curve, fill: 'none', stroke: '#f5d38d', 'stroke-width': 2.5, 'stroke-dasharray': '4 5', 'stroke-linecap': 'round', opacity: '.92' }));
      const label = svgEl('text', { x: midX, y: a.y - 20, 'text-anchor': 'middle', fill: '#ffe2a5', 'font-size': 10, 'font-family': 'DM Sans, sans-serif', 'font-weight': 800 });
      label.textContent = '✦'; svg.appendChild(label);
    });
    for (let n = 1; n <= TILE_COUNT; n++) {
      const { x, y } = tileCenter(n);
      const isStart = n === 1, isEnd = n === TILE_COUNT;
      const kind = n % 10 === 0 ? 'red' : n % 7 === 0 ? 'green' : 'blue';
      const group = svgEl('g', { class: 'tile', 'data-tile': n });
      const rect = svgEl('rect', { x: x - 29, y: y - 25, width: 58, height: 50, rx: 12, fill: `url(#tile${kind[0].toUpperCase()}${kind.slice(1)})`, stroke: isStart || isEnd ? '#ffe7ae' : 'rgba(255,255,255,.66)', 'stroke-width': isStart || isEnd ? 2 : 1.3, filter: 'url(#tileShadow)' });
      group.appendChild(rect);
      group.appendChild(svgEl('path', { d: `M ${x - 18} ${y - 16} Q ${x} ${y - 22} ${x + 17} ${y - 16}`, fill: 'none', stroke: 'rgba(255,255,255,.26)', 'stroke-width': 2, 'stroke-linecap': 'round' }));
      const text = svgEl('text', { x, y: y + 4, 'text-anchor': 'middle', 'dominant-baseline': 'middle', fill: '#fff', 'font-size': n > 9 ? 15 : 17, 'font-family': 'DM Sans, sans-serif', 'font-weight': 800, 'paint-order': 'stroke', stroke: 'rgba(29,36,64,.18)', 'stroke-width': 2 });
      text.textContent = n; group.appendChild(text);
      if (n % 7 === 0 && n !== TILE_COUNT) {
        const star = svgEl('text', { x: x + 20, y: y - 13, 'text-anchor': 'middle', fill: '#eafff3', 'font-size': 10 }); star.textContent = '✦'; group.appendChild(star);
      } else if (n % 10 === 0 && n !== TILE_COUNT) {
        const sour = svgEl('text', { x: x + 20, y: y - 13, 'text-anchor': 'middle', fill: '#fff0d6', 'font-size': 9 }); sour.textContent = '↶'; group.appendChild(sour);
      }
      if (isStart || isEnd) {
        const tag = svgEl('text', { x, y: y + 38, 'text-anchor': 'middle', fill: '#ffe3a2', 'font-size': 7, 'font-family': 'DM Sans, sans-serif', 'font-weight': 800, 'letter-spacing': 1.2 });
        tag.textContent = isStart ? 'BEGIN' : 'FINISH'; group.appendChild(tag);
      }
      svg.appendChild(group);
    }
    const tokens = svgEl('g', { id: 'tokens' });
    svg.appendChild(tokens);
  }
  function addEvent(html, icon = '✦', color = '#e5c27e') {
    const time = new Intl.DateTimeFormat([], { hour: 'numeric', minute: '2-digit' }).format(new Date());
    state.events.unshift({ html, icon, color, time });
    state.events = state.events.slice(0, 7);
    renderEvents();
  }
  function renderEvents() {
    const list = document.querySelector('#eventList');
    list.innerHTML = state.events.map(e => `<div class="event-row"><span class="event-icon" style="--event:${e.color}">${e.icon}</span><span>${e.html}</span><span class="event-time">${e.time}</span></div>`).join('');
  }
  function renderTokens() {
    const layer = document.querySelector('#tokens');
    if (!layer) return;
    layer.innerHTML = '';
    const at = new Map();
    state.players.forEach(p => { if (p.position > 0) { const a = at.get(p.position) || []; a.push(p); at.set(p.position, a); } });
    for (const [tile, players] of at) {
      const { x, y } = tileCenter(tile);
      players.forEach((p, i) => {
        const offsets = players.length === 1 ? [[0, 0]] : players.length === 2 ? [[-9, -9], [9, 9]] : [[-9, -9], [9, -9], [-9, 9], [9, 9]];
        const [dx, dy] = offsets[i] || [0, 0];
        const group = svgEl('g', { filter: 'url(#tokenShadow)' });
        group.appendChild(svgEl('circle', { cx: x + dx, cy: y + dy, r: 12.5, fill: p.color, stroke: '#fff8ec', 'stroke-width': 2 }));
        const letter = svgEl('text', { x: x + dx, y: y + dy + 4, 'text-anchor': 'middle', fill: '#fff', 'font-size': 11, 'font-family': 'DM Sans, sans-serif', 'font-weight': 800 });
        letter.textContent = p.name.slice(0, 1).toUpperCase(); group.appendChild(letter);
        layer.appendChild(group);
      });
    }
  }
  function renderPlayers() {
    document.querySelector('#playerCount').textContent = state.players.length;
    const list = document.querySelector('#playerList');
    list.innerHTML = state.players.map((p, i) => {
      const current = i === state.turn && !state.finished;
      const progress = Math.max(0, p.position);
      return `<div class="player-row ${current ? 'current' : ''}" style="--player:${p.color}"><span class="mini-avatar">${escapeHtml(p.name.slice(0, 1).toUpperCase())}</span><div class="row-name">${escapeHtml(p.name)}<div class="row-sub">${current ? 'Up next' : p.position ? 'On tile ' + p.position : 'At the entrance'}</div></div><div class="row-progress"><i style="width:${progress / TILE_COUNT * 100}%"></i></div><span class="row-tile">${p.position ? p.position + ' / ' + TILE_COUNT : 'START'}</span></div>`;
    }).join('');
    const active = state.players[state.turn];
    if (!active) return;
    document.querySelector('#activeName').textContent = active.name;
    document.querySelector('#activeAvatar').textContent = active.name.slice(0, 1).toUpperCase();
    document.querySelector('#activeAvatar').style.setProperty('--player', active.color);
    document.querySelector('#activeCaption').textContent = `Player ${state.turn + 1} · ${active.colorName}`;
    document.querySelector('#activePosition').textContent = active.position ? `TILE ${active.position}` : 'START';
    document.querySelector('#turnStatus').textContent = state.finished ? 'RACE COMPLETE' : `TURN ${state.turnsTaken + 1} OF ${MAX_TURNS}`;
    document.querySelector('#rollLabel').textContent = state.finished ? 'Game complete' : 'Roll the dice';
    rollButton.disabled = state.busy || state.finished;
  }
  function renderDice(a = 1, b = 1) {
    [a, b].forEach((value, dieIndex) => {
      const die = document.querySelector(dieIndex ? '#dieTwo' : '#dieOne');
      die.querySelectorAll('.pip').forEach(p => p.classList.remove('show'));
      const patterns = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };
      patterns[value].forEach(p => die.querySelector(`.p${p}`).classList.add('show'));
    });
  }
  function render() { renderPlayers(); renderTokens(); }
  function escapeHtml(s) { return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
  function setPlayers(count, names) {
    state.players = Array.from({ length: count }, (_, i) => ({ name: (names[i] || COLORS[i].default).trim() || COLORS[i].default, color: COLORS[i].hex, colorName: COLORS[i].name, position: 0 }));
    state.turn = 0; state.round = 1; state.turnsTaken = 0; state.busy = false; state.finished = false; state.events = [];
    document.querySelector('#winnerOverlay').hidden = true;
    document.querySelector('#diceCaption').textContent = 'Two dice · one sweet adventure';
    renderDice(1, 1); render();
    addEvent(`<b>${escapeHtml(state.players[0].name)}</b> and friends enter the cathedral.`, '✦', '#e5c27e');
  }
  function makeNameInputs() {
    const count = Number(playerSelect.value);
    nameFields.innerHTML = Array.from({ length: count }, (_, i) => `<div class="name-field"><label for="playerName${i}"><i class="name-color" style="--player:${COLORS[i].hex}"></i>Player ${i + 1} · ${COLORS[i].name}</label><input id="playerName${i}" maxlength="14" value="${COLORS[i].default}" autocomplete="off" /></div>`).join('');
  }
  function nextTurn() {
    state.turnsTaken += 1;
    if (state.turnsTaken >= MAX_TURNS) {
      finishByTurnLimit();
      return;
    }

    // Advance one seat at a time. The sequence wraps back to player 1 after
    // every player in the round has taken a turn.
    const nextTurnIndex = (state.turn + 1) % state.players.length;
    if (nextTurnIndex === 0) state.round += 1;
    state.turn = nextTurnIndex;
    render();
  }
  function settleOnTile(player, diceTotal) {
    if (player.position === TILE_COUNT) return { extra: false };
    if (player.position > 0 && player.position % 10 === 0) {
      const old = player.position;
      player.position = Math.max(1, player.position - diceTotal);
      addEvent(`<b>${escapeHtml(player.name)}</b> hit a sour spot and slid back to tile <b>${player.position}</b>.`, '↶', '#ff8794');
    } else if (player.position > 0 && player.position % 7 === 0) {
      addEvent(`<b>${escapeHtml(player.name)}</b> found a lucky green tile — roll again!`, '✧', '#78e1bb');
      return { extra: true };
    }
    const shortcut = SHORTCUTS.find(([from]) => player.position === from);
    if (shortcut) {
      player.position = shortcut[1];
      addEvent(`<b>${escapeHtml(player.name)}</b> dashed over the golden shortcut to tile <b>${player.position}</b>!`, '✦', '#ffdc91');
    }
    const opponent = state.players.find(p => p !== player && p.position === player.position && p.position > 0 && p.position < TILE_COUNT);
    if (opponent) {
      opponent.position = Math.max(1, opponent.position - 3);
      addEvent(`<b>${escapeHtml(player.name)}</b> bumped <b>${escapeHtml(opponent.name)}</b> back 3 tiles!`, '↗', '#d2a6f1');
    }
    return { extra: false };
  }
  function finishByTurnLimit() {
    state.finished = true;
    state.busy = false;
    const highest = Math.max(...state.players.map(p => p.position));
    const leaders = state.players.filter(p => p.position === highest);
    const winner = leaders.sort((a, b) => b.position - a.position)[0];
    document.querySelector('#diceCaption').textContent = `25 turns reached · ${winner.name} leads!`;
    document.querySelector('#winnerText').textContent = leaders.length === 1 ? `${winner.name} wins!` : `It's a tie!`;
    document.querySelector('#winnerOverlay').hidden = false;
    addEvent(leaders.length === 1
      ? `<b>${escapeHtml(winner.name)}</b> wins after 25 turns, leading on tile <b>${highest}</b>!`
      : `The race ends in a tie after 25 turns!`, '♛', '#ffdc91');
    renderPlayers();
  }

  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function takeTurn() {
    if (state.busy || state.finished) return;
    state.busy = true; renderPlayers();
    const current = state.players[state.turn];
    const dieEl = document.querySelector('#dieOne');
    const dieEls = [dieEl, document.querySelector('#dieTwo')];
    dieEls.forEach(d => d.style.display = 'none');
    dieEl.style.display = '';
    dieEl.classList.add('rolling');
    document.querySelector('#diceCaption').textContent = 'The dice are tumbling…';
    await wait(620);
    dieEl.classList.remove('rolling');
    const total = 1 + Math.floor(Math.random() * 6);
    renderDice(total, 1);
    document.querySelector('#dieTwo').style.display = 'none';
    const before = current.position;
    const intended = before + total;
    if (intended > TILE_COUNT) {
      addEvent(`<b>${escapeHtml(current.name)}</b> rolled ${total}, but needs an exact roll for tile ${TILE_COUNT}.`, '🎲', '#e5c27e');
      document.querySelector('#diceCaption').textContent = `Rolled ${total} · exact roll needed`;
      state.busy = false; nextTurn(); return;
    }
    current.position = intended;
    addEvent(`<b>${escapeHtml(current.name)}</b> rolled ${total} and moved to tile <b>${current.position}</b>.`, '🎲', current.color);
    const result = settleOnTile(current, total);
    render();
    if (current.position === TILE_COUNT) {
      state.finished = true; state.busy = false;
      document.querySelector('#diceCaption').textContent = `Rolled ${total} · sweet victory!`;
      document.querySelector('#winnerText').textContent = `${current.name} wins!`;
      document.querySelector('#winnerOverlay').hidden = false;
      addEvent(`<b>${escapeHtml(current.name)}</b> reached the finish and won the race!`, '♛', '#ffdc91');
      renderPlayers(); return;
    }
    document.querySelector('#diceCaption').textContent = `Rolled ${total}`;
    if (!result.extra) nextTurn();
    else { state.busy = false; renderPlayers(); }
  }
  document.querySelector('#rollButton').addEventListener('click', takeTurn);
  document.querySelector('#rulesButton').addEventListener('click', () => rulesDialog.showModal());
  document.querySelector('#newGameButton').addEventListener('click', () => { makeNameInputs(); setupDialog.showModal(); });
  document.querySelector('#playAgain').addEventListener('click', () => { setupDialog.showModal(); makeNameInputs(); });
  playerSelect.addEventListener('change', makeNameInputs);
  document.querySelector('#setupForm').addEventListener('submit', event => {
    event.preventDefault();
    const count = Number(playerSelect.value);
    const names = Array.from({ length: count }, (_, i) => document.querySelector(`#playerName${i}`).value);
    setupDialog.close(); setPlayers(count, names);
  });
  makeNameInputs();
  buildBoard();
  setPlayers(4, COLORS.map(color => color.default));
})();
