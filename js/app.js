/*
 * SW2.5 セッションボード: UI
 */
(function () {
  'use strict';

  const STORAGE_KEY = 'sw25-session-board:v1';
  const LOG_LIMIT = 2000;
  const ZONES = ['enemyRear', 'melee', 'allyRear'];
  const GM = '__gm__';
  const GM_COLOR = '#cfd5e3';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) =>
    String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  // ------------------------------------------------------------------
  // 状態（localStorage に自動保存）
  // ------------------------------------------------------------------
  const defaultState = () => ({ pieces: [], log: [], speaker: GM });
  const isState = (s) => s && Array.isArray(s.pieces) && Array.isArray(s.log);
  let state = load();

  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(STORAGE_KEY));
      if (isState(s)) return Object.assign(defaultState(), s);
    } catch (e) {
      /* 破損時は初期化 */
    }
    return defaultState();
  }

  // 連続した変更は 150ms まとめて書き込む。ページを離れるときは即書き込み。
  let saveTimer = null;
  function writeNow() {
    clearTimeout(saveTimer);
    saveTimer = null;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      toast('保存に失敗しました（容量不足の可能性）');
    }
  }
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(writeNow, 150);
  }
  const flushSave = () => saveTimer !== null && writeNow();
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flushSave());

  /** コマを変更したあとの共通処理: 保存して盤面と開いているシートを更新 */
  function commit() {
    save();
    renderBoard();
    refreshSheetStatus();
  }

  const pieceById = (id) => state.pieces.find((p) => p.id === id);
  const pieceColor = (p) => p.color || (p.side === 'enemy' ? '#ef5a5a' : '#4f8cff');
  const sideClass = (p) => (p.side === 'enemy' ? 'enemy' : 'ally');
  const sideName = (p) => (p.side === 'enemy' ? '敵' : '味方');
  const chipHTML = (label, value) => `<span class="chip">${esc(label)} <b>${esc(value)}</b></span>`;
  const changeText = (p, s, before) => `[ ${p.name} ] ${s.label} : ${before} → ${s.value}`;

  // ------------------------------------------------------------------
  // 盤面
  // ------------------------------------------------------------------
  function barHTML(s) {
    const r = s.value / s.max;
    const pct = Math.max(0, Math.min(100, r * 100));
    let cls = 'bar';
    if (/HP/i.test(s.label)) cls += r <= 0.25 ? ' crit' : r <= 0.5 ? ' low' : '';
    if (/MP/i.test(s.label)) cls += ' mp';
    return (
      `<div class="${cls}"><div class="bar-fill" style="width:${pct}%"></div>` +
      `<div class="bar-text"><span>${esc(s.label)}</span><span>${s.value}/${s.max}</span></div></div>`
    );
  }

  function pieceHTML(p) {
    const status = p.status || [];
    // 最大値のあるステータスはバー、ないものはチップ
    const bars = status.filter((s) => s.max > 0).map(barHTML);
    const chips = status.filter((s) => !(s.max > 0)).map((s) => chipHTML(s.label, s.value));
    const hp = status.find((s) => /HP/i.test(s.label));
    const down = hp && hp.value <= 0 ? ' down' : '';
    return (
      `<div class="piece ${sideClass(p)}${down}" data-id="${p.id}" style="--pc:${pieceColor(p)}">` +
      `<div class="piece-head"><div class="piece-name">${esc(p.name)}</div>` +
      `<span class="side-badge" title="${sideName(p)}">${sideName(p)}</span></div>` +
      `<div class="piece-stats">${bars.join('')}` +
      (chips.length ? `<div class="chips">${chips.join('')}</div>` : '') +
      `</div></div>`
    );
  }

  function renderBoard() {
    for (const zone of ZONES) {
      const list = state.pieces.filter((p) => p.zone === zone);
      $(`.zone[data-zone="${zone}"] .zone-body`).innerHTML = list.length
        ? list.map(pieceHTML).join('')
        : '<div class="zone-empty">ここにコマをドラッグ</div>';
    }
    $$('.piece-stats').forEach(updateStatsFade);
    renderSpeakers();
  }

  // コマのステータス欄: 下にまだ続きがあるときだけ下端をフェード
  function updateStatsFade(el) {
    el.classList.toggle('more', el.scrollTop + el.clientHeight < el.scrollHeight - 1);
  }
  $('#board').addEventListener('scroll', (e) => e.target.classList?.contains('piece-stats') && updateStatsFade(e.target), true);

  // 発言者の選択肢（GM＋全コマ）
  function renderSpeakers() {
    const sel = $('#speaker');
    sel.innerHTML =
      `<option value="${GM}">GM</option>` + state.pieces.map((p) => `<option value="${p.id}">${esc(p.name)}</option>`).join('');
    if (state.speaker !== GM && !pieceById(state.speaker)) state.speaker = GM;
    sel.value = state.speaker;
    renderSpeakerStatus();
  }

  // 発言者のステータス要約と、設定色のライン
  function renderSpeakerStatus() {
    const p = state.speaker !== GM ? pieceById(state.speaker) : null;
    $('#speakerStatus').innerHTML = p
      ? p.status.map((s) => chipHTML(s.label, s.value + (s.max !== undefined ? '/' + s.max : ''))).join('')
      : '';
    $('#btnSpeakerPalette').disabled = !p;
    const form = $('#chatForm');
    if (p) form.style.setProperty('--speaker', pieceColor(p));
    else form.style.removeProperty('--speaker');
  }

  // ------------------------------------------------------------------
  // ドラッグ&ドロップ（Pointer Events: マウス・タッチ共通）
  // 動かさずに離したらクリック扱いでコマンドパレットを開く
  // ------------------------------------------------------------------
  const DRAG_THRESHOLD = 6;
  let drag = null;

  $('#board').addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.piece');
    if (!el || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { id: el.dataset.id, el, startX: e.clientX, startY: e.clientY, pointerId: e.pointerId, active: false };
    el.setPointerCapture(e.pointerId);
  });

  $('#board').addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pointerId) return;
    if (!drag.active) {
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < DRAG_THRESHOLD) return;
      drag.active = true;
      const rect = drag.el.getBoundingClientRect();
      drag.offX = drag.startX - rect.left;
      drag.offY = drag.startY - rect.top;
      drag.ghost = drag.el.cloneNode(true);
      drag.ghost.classList.add('ghost');
      drag.ghost.style.width = rect.width + 'px';
      document.body.appendChild(drag.ghost);
      drag.el.classList.add('dragging');
    }
    e.preventDefault();
    drag.ghost.style.left = e.clientX - drag.offX + 'px';
    drag.ghost.style.top = e.clientY - drag.offY + 'px';
    const zoneEl = zoneAt(e.clientX, e.clientY);
    $$('.zone').forEach((z) => z.classList.toggle('drop-target', z === zoneEl));
    // 盤面の上下端に近づいたら自動スクロール
    const board = $('#board');
    const r = board.getBoundingClientRect();
    if (e.clientY < r.top + 30) board.scrollTop -= 10;
    else if (e.clientY > r.bottom - 30) board.scrollTop += 10;
  });

  function zoneAt(x, y) {
    const el = document.elementFromPoint(x, y);
    return el ? el.closest('.zone') : null;
  }

  function endDrag(e, cancelled) {
    if (!drag || e.pointerId !== drag.pointerId) return;
    const d = drag;
    drag = null;
    $$('.zone').forEach((z) => z.classList.remove('drop-target'));
    if (d.ghost) d.ghost.remove();
    d.el.classList.remove('dragging');
    if (cancelled) return;
    if (!d.active) return openSheet(d.id);
    const zoneEl = zoneAt(e.clientX, e.clientY);
    if (zoneEl) movePiece(d.id, zoneEl, e.clientX, e.clientY);
  }
  $('#board').addEventListener('pointerup', (e) => endDrag(e, false));
  $('#board').addEventListener('pointercancel', (e) => endDrag(e, true));

  /** コマをゾーンへ移動。並び順はドロップ位置で決める */
  function movePiece(id, zoneEl, x, y) {
    const piece = pieceById(id);
    if (!piece) return;
    const zone = zoneEl.dataset.zone;
    // 挿入位置: ポインタより後ろにある最初のコマの前
    const before = $$('.piece', zoneEl).find((c) => {
      if (c.dataset.id === id) return false;
      const r = c.getBoundingClientRect();
      return y < r.top || (y <= r.bottom && x < r.left + r.width / 2);
    });
    state.pieces = state.pieces.filter((p) => p !== piece);
    piece.zone = zone;
    let idx = before ? state.pieces.findIndex((p) => p.id === before.dataset.id) : -1;
    if (idx < 0) {
      // ゾーン内の最後のコマの直後（ゾーンが空なら末尾）
      const last = state.pieces.map((p) => p.zone).lastIndexOf(zone);
      idx = last < 0 ? state.pieces.length : last + 1;
    }
    state.pieces.splice(idx, 0, piece);
    save();
    renderBoard();
  }

  // ------------------------------------------------------------------
  // チャット
  // ------------------------------------------------------------------
  function timeStr(t) {
    const d = new Date(t);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  function diceHTML(r) {
    const kind = r.critical ? ' critical' : r.fumble ? ' fumble' : r.success ? ' success' : r.failure ? ' failure' : '';
    if (r.error) return `<div class="msg-dice${kind}">${esc(r.text)}</div>`;
    // 最後の「＞」以降（最終結果）を強調
    const text = esc(r.text).replace(/＞ ([^＞\n]*)$/, '＞ <span class="total">$1</span>');
    return `<div class="msg-dice${kind}">${esc(r.system || Dice.SYSTEM_NAME)} : ${text}</div>`;
  }

  function msgHTML(m) {
    return (
      `<div class="msg${m.system ? ' system' : ''}" data-id="${m.id}">` +
      `<div class="msg-head"><span class="msg-name" style="color:${esc(m.color || GM_COLOR)}">${esc(m.name)}</span>` +
      `<span class="msg-time">${timeStr(m.time)}</span></div>` +
      (m.text ? `<div class="msg-text">${esc(m.text)}</div>` : '') +
      (m.dice ? diceHTML(m.dice) : '') +
      `</div>`
    );
  }

  function renderLog() {
    const log = $('#log');
    log.innerHTML = state.log.map(msgHTML).join('');
    log.scrollTop = log.scrollHeight;
  }

  /** ログに1件追加。own（自分の発言）か最下部付近を見ているときは最下部へスクロール */
  function pushLog(entry) {
    entry.id = Character.uid();
    entry.time = Date.now();
    state.log.push(entry);
    if (state.log.length > LOG_LIMIT) state.log.splice(0, state.log.length - LOG_LIMIT);
    const log = $('#log');
    const nearBottom = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
    log.insertAdjacentHTML('beforeend', msgHTML(entry));
    if (log.children.length > LOG_LIMIT) log.firstElementChild.remove();
    if (nearBottom || entry.own) log.scrollTop = log.scrollHeight;
    save();
    return entry;
  }

  const systemLog = (text) => pushLog({ name: 'システム', system: true, text });

  function speakerInfo(id) {
    const p = id && id !== GM ? pieceById(id) : null;
    return p ? { piece: p, name: p.name, color: pieceColor(p) } : { piece: null, name: 'GM', color: GM_COLOR };
  }

  /** ステータス変更「:HP-5」「:HP+2d6」「:HP=10」。該当しなければ false */
  function tryStatusChange(text, sp) {
    const m = /^[:：]\s*([^+\-=＋－＝\s]+)\s*([+\-=＋－＝])\s*(.+)$/.exec(text);
    if (!m) return false;
    const p = sp.piece;
    if (!p) {
      systemLog('ステータス変更はコマを発言者に選んで行ってください');
      return true;
    }
    const label = Dice.toHalfWidth(m[1]);
    const st =
      p.status.find((s) => s.label === label) || p.status.find((s) => s.label.toUpperCase() === label.toUpperCase());
    if (!st) {
      systemLog(`${p.name} にステータス「${label}」はありません`);
      return true;
    }
    const op = Dice.toHalfWidth(m[2]);
    const expr = Dice.toHalfWidth(m[3]).trim();
    // 数式で計算できなければダイスとして振る
    let value = Dice.evalArithString(expr);
    let dice = null;
    if (value === null) {
      dice = Dice.exec(expr);
      if (!dice || typeof dice.total !== 'number') return false;
      value = dice.total;
    }
    const before = st.value;
    st.value = op === '=' ? value : op === '+' ? before + value : before - value;
    pushLog({ name: sp.name, color: sp.color, own: true, text: changeText(p, st, before), dice });
    commit();
    return true;
  }

  /**
   * 発言を送信する。
   * ダイスは「/」で始まるスラッシュコマンドのときだけ振る（例: /2d+5 命中）。
   * パレットからの実行も paletteLine() で「/」付きにそろえてから送る。
   */
  function send(rawText, speakerId) {
    const text = String(rawText || '').trim();
    if (!text) return null;
    const sp = speakerInfo(speakerId);
    if (tryStatusChange(text, sp)) return null;
    const expanded = Character.expand(text, sp.piece);
    let dice = null;
    if (/^[/／]/.test(expanded)) {
      dice = Dice.exec(expanded.replace(/^[/／]\s*/, '')) || { text: 'コマンドを解釈できませんでした', failure: true, error: true };
    }
    return pushLog({ name: sp.name, color: sp.color, text: expanded, dice, speaker: speakerId, own: true });
  }

  // ---- 入力欄 ----
  const chatInput = $('#chatInput');
  function setSpeaker(id) {
    state.speaker = id;
    save();
    renderSpeakers();
  }
  function submitChat() {
    send(chatInput.value, $('#speaker').value);
    chatInput.value = '';
  }
  $('#chatForm').addEventListener('submit', (e) => {
    e.preventDefault();
    submitChat();
  });
  // Enter: 改行 / Shift+Enter: 送信（IME変換中は除く）
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault();
      submitChat();
    }
  });
  $('#speaker').addEventListener('change', (e) => setSpeaker(e.target.value));

  // 発言者ステータス: 横スクロール（マウスホイールの縦回転も横移動に変換）
  $('#speakerStatus').addEventListener(
    'wheel',
    (e) => {
      const el = e.currentTarget;
      if (el.scrollWidth <= el.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY;
    },
    { passive: false }
  );

  // ---- チャット欄の幅（PC のみ）。左端のつまみをドラッグで変更、ダブルクリックで既定に戻す ----
  const CHAT_W_KEY = 'sw25-session-board:chatWidth';
  const CHAT_W_DEFAULT = 400;
  const CHAT_W_MIN = 280;
  const BOARD_MIN = 320; // 盤面に最低限残す幅
  const clampChatWidth = (w) => Math.round(Math.max(CHAT_W_MIN, Math.min(w, window.innerWidth - BOARD_MIN)));
  let chatWidth = Number(localStorage.getItem(CHAT_W_KEY)) || CHAT_W_DEFAULT;
  function applyChatWidth() {
    document.documentElement.style.setProperty('--chat-w', clampChatWidth(chatWidth) + 'px');
  }
  applyChatWidth();
  window.addEventListener('resize', applyChatWidth);

  const resizer = $('#chatResizer');
  resizer.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    resizer.setPointerCapture(e.pointerId);
    resizer.classList.add('active');
    document.body.classList.add('resizing-chat');
  });
  resizer.addEventListener('pointermove', (e) => {
    if (!resizer.hasPointerCapture(e.pointerId)) return;
    chatWidth = clampChatWidth(window.innerWidth - e.clientX);
    applyChatWidth();
  });
  const endResize = () => {
    resizer.classList.remove('active');
    document.body.classList.remove('resizing-chat');
    localStorage.setItem(CHAT_W_KEY, chatWidth);
  };
  resizer.addEventListener('pointerup', endResize);
  resizer.addEventListener('pointercancel', endResize);
  resizer.addEventListener('dblclick', () => {
    chatWidth = CHAT_W_DEFAULT;
    applyChatWidth();
    localStorage.setItem(CHAT_W_KEY, chatWidth);
  });

  // ---- 入力欄下のツールバー ----
  $$('[data-quick]').forEach((b) => b.addEventListener('click', () => send(b.dataset.quick, $('#speaker').value)));
  $('#btnSpeakerPalette').addEventListener('click', () => state.speaker !== GM && openSheet(state.speaker));
  $('#btnHelp').addEventListener('click', () => $('#helpDialog').showModal());

  // ------------------------------------------------------------------
  // コマ詳細シート（ステータス・コマンドパレット・編集・メモ）
  // ------------------------------------------------------------------
  let sheetId = null;
  const sheetPiece = () => (sheetId ? pieceById(sheetId) : null);

  function openSheet(id) {
    if (!pieceById(id)) return;
    flushEdit();
    sheetId = id;
    $('#sheet').hidden = false;
    $('#sheetBackdrop').hidden = false;
    $('#sheetLast').hidden = true;
    $('#paletteFilter').value = '';
    fillSheet();
    selectTab('palette');
  }

  function closeSheet() {
    flushEdit();
    sheetId = null;
    $('#sheet').hidden = true;
    $('#sheetBackdrop').hidden = true;
  }

  // 見出し（名前・色・陣営）
  function fillSheetHead(p) {
    $('#sheetName').textContent = p.name;
    $('#sheetSwatch').style.background = pieceColor(p);
    $('#sheet').style.setProperty('--pc', pieceColor(p));
    const side = $('#sheetSide');
    side.textContent = sideName(p);
    side.classList.toggle('enemy', p.side === 'enemy');
    side.classList.toggle('ally', p.side !== 'enemy');
  }

  function fillSheet() {
    const p = sheetPiece();
    if (!p) return closeSheet();
    fillSheetHead(p);
    refreshSheetStatus();
    renderPalette();
    const f = $('#editForm');
    f.name.value = p.name;
    f.color.value = /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : pieceColor(p);
    f.status.value = Character.statusToText(p.status);
    f.params.value = Character.paramsToText(p.params);
    f.commands.value = p.commands;
    $('#memo').value = p.memo || '';
    const url = $('#sheetUrl');
    url.hidden = !/^https?:\/\//.test(p.url || '');
    url.href = url.hidden ? '#' : p.url;
  }

  // ステータス欄（±ボタンと数値入力）。入力中の欄は書き換えない
  function refreshSheetStatus() {
    const p = sheetPiece();
    if (!p) return;
    const stText = $('#editForm').status;
    if (document.activeElement !== stText && editTimer === null) stText.value = Character.statusToText(p.status);
    const box = $('#sheetStatus');
    const focused = box.contains(document.activeElement) ? document.activeElement.dataset.idx : null;
    box.innerHTML = p.status
      .map(
        (s, i) =>
          `<div class="stat"><span class="stat-label">${esc(s.label)}</span>` +
          `<button type="button" data-act="dec" data-idx="${i}" aria-label="${esc(s.label)}を1減らす">−</button>` +
          `<input inputmode="numeric" data-idx="${i}" value="${s.value}">` +
          `<button type="button" data-act="inc" data-idx="${i}" aria-label="${esc(s.label)}を1増やす">＋</button>` +
          (s.max !== undefined ? `<span class="max">/${s.max}</span>` : '') +
          `</div>`
      )
      .join('');
    if (focused != null) box.querySelector(`input[data-idx="${focused}"]`)?.focus();
  }

  const sheetStatusAt = (el) => {
    const p = sheetPiece();
    return p && { p, s: p.status[+el.dataset.idx] };
  };
  $('#sheetStatus').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    const t = b && sheetStatusAt(b);
    if (!t || !t.s) return;
    t.s.value += b.dataset.act === 'inc' ? 1 : -1;
    commit();
  });
  // 「-5」「+3」は相対変更、それ以外は数式として評価。変化したらログに残す
  $('#sheetStatus').addEventListener('change', (e) => {
    const inp = e.target.closest('input[data-idx]');
    const t = inp && sheetStatusAt(inp);
    if (!t || !t.s) return;
    const { p, s } = t;
    const raw = Dice.toHalfWidth(inp.value.trim());
    let v;
    if (/^[+-]/.test(raw)) {
      const d = Dice.evalArithString(raw.slice(1));
      v = d === null ? null : raw[0] === '+' ? s.value + d : s.value - d;
    } else v = Dice.evalArithString(raw);
    if (v !== null && v !== s.value) {
      const before = s.value;
      s.value = v;
      pushLog({ name: p.name, color: pieceColor(p), text: changeText(p, s, before) });
    }
    commit();
  });

  /**
   * パレットの1行を、チャットと同じ書式（ダイスなら先頭に「/」）にそろえる。
   * ゆとシート等のパレットは「/」なしで書かれているため、ダイスとして解釈できる行にだけ付ける。
   */
  function paletteLine(text, piece) {
    if (/^[/／:：]/.test(text)) return text;
    return Dice.isCommand(Character.expand(text, piece)) ? '/' + text : text;
  }

  function renderPalette() {
    const p = sheetPiece();
    if (!p) return;
    const q = $('#paletteFilter').value.trim().toLowerCase();
    const out = [];
    let header = null; // 見出しは、その下に表示する行があるときだけ出す
    Character.paletteItems(p.commands).forEach((it, i) => {
      if (it.type === 'header') return void (header = it.text);
      if (q && !it.text.toLowerCase().includes(q)) return;
      if (header !== null) out.push(`<div class="palette-header">${esc(header)}</div>`);
      header = null;
      const line = paletteLine(it.text, p);
      const [, head, tail] = /^(\S*)(.*)$/s.exec(line); // 先頭のコマンド部分を色分け
      out.push(
        `<div class="palette-item"><button type="button" class="palette-run" data-i="${i}">` +
          `<span class="cmd">${esc(head)}</span>${esc(tail)}</button>` +
          `<button type="button" class="palette-edit" data-i="${i}" title="入力欄に送る" aria-label="入力欄に送る">✎</button></div>`
      );
    });
    $('#palette').innerHTML = out.length
      ? out.join('')
      : '<div class="palette-empty">チャットパレットがありません（編集タブで追加できます）</div>';
  }

  $('#paletteFilter').addEventListener('input', renderPalette);
  $('#palette').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-i]');
    const p = sheetPiece();
    const it = b && p && Character.paletteItems(p.commands)[+b.dataset.i];
    if (!it) return;
    const line = paletteLine(it.text, p);
    if (b.classList.contains('palette-edit')) {
      // 入力欄に写して、そのコマを発言者にする
      setSpeaker(p.id);
      chatInput.value = line;
      closeSheet();
      chatInput.focus();
      return;
    }
    const entry = send(line, p.id);
    if (entry) {
      const last = $('#sheetLast');
      last.hidden = false;
      last.innerHTML = `<div>${esc(entry.text)}</div>` + (entry.dice ? diceHTML(entry.dice) : '');
    }
  });

  function selectTab(name) {
    $$('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
    $$('.tab-panel').forEach((pnl) => (pnl.hidden = pnl.dataset.panel !== name));
  }
  $$('.tab').forEach((t) => t.addEventListener('click', () => selectTab(t.dataset.tab)));

  $('#sheetClose').addEventListener('click', closeSheet);
  $('#sheetBackdrop').addEventListener('click', closeSheet);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && sheetId && !$('dialog[open]')) closeSheet();
  });
  $('#sheetSide').addEventListener('click', () => {
    const p = sheetPiece();
    p.side = p.side === 'enemy' ? 'ally' : 'enemy';
    commit();
    fillSheet(); // 既定色が変わるので編集タブの色欄も更新
  });

  // 編集タブ: 変更したらすぐ保存（入力中の連続変更は 300ms まとめて反映）
  let editTimer = null;
  function applyEdit() {
    clearTimeout(editTimer);
    editTimer = null;
    const p = sheetPiece();
    if (!p) return;
    const f = $('#editForm');
    const name = f.name.value.trim();
    if (name) p.name = name;
    // 既定色のままなら色は未設定のままにする（陣営を変えたとき既定色が追従するように）
    if (f.color.value.toLowerCase() !== pieceColor(p).toLowerCase()) p.color = f.color.value;
    p.status = Character.textToStatus(f.status.value);
    p.params = Character.textToParams(f.params.value);
    p.commands = f.commands.value;
    commit();
    fillSheetHead(p);
    renderPalette();
  }
  function flushEdit() {
    if (editTimer !== null) applyEdit();
  }
  $('#editForm').addEventListener('submit', (e) => e.preventDefault());
  $('#editForm').addEventListener('input', () => {
    clearTimeout(editTimer);
    editTimer = setTimeout(applyEdit, 300);
  });
  $('#editForm').addEventListener('change', flushEdit);
  $('#colorReset').addEventListener('click', () => {
    sheetPiece().color = '';
    commit();
    fillSheet();
  });
  $('#memo').addEventListener('input', (e) => {
    const p = sheetPiece();
    if (!p) return;
    p.memo = e.target.value;
    save();
  });
  $('#btnDelete').addEventListener('click', () => {
    const p = sheetPiece();
    if (!p || !confirm(`「${p.name}」を削除しますか？`)) return;
    state.pieces = state.pieces.filter((x) => x !== p);
    closeSheet();
    save();
    renderBoard();
  });
  $('#btnDuplicate').addEventListener('click', () => {
    const p = sheetPiece();
    if (!p) return;
    const copy = Object.assign(JSON.parse(JSON.stringify(p)), { id: Character.uid(), name: nextCopyName(p.name) });
    state.pieces.splice(state.pieces.indexOf(p) + 1, 0, copy);
    save();
    renderBoard();
    toast(`「${copy.name}」を追加しました`);
  });

  // 「ゴブリン」→「ゴブリン B」→「ゴブリン C」…
  function nextCopyName(name) {
    const base = name.replace(/\s*[A-Z]$/, '');
    for (let c = 66; c <= 90; c++) {
      const n = `${base} ${String.fromCharCode(c)}`;
      if (!state.pieces.some((p) => p.name === n)) return n;
    }
    return name + '(複製)';
  }

  // ------------------------------------------------------------------
  // コマの読み込み・追加
  // ------------------------------------------------------------------
  const importDialog = $('#importDialog');
  $('#btnImport').addEventListener('click', () => {
    $('#importError').hidden = true;
    $('#importFile').value = '';
    $('#importText').value = '';
    importDialog.showModal();
  });
  $('#importCancel').addEventListener('click', () => importDialog.close());
  $('#importDo').addEventListener('click', async () => {
    const side = new FormData($('#importForm')).get('side') || 'auto';
    const sources = [];
    for (const file of $('#importFile').files) sources.push([file.name, await file.text()]);
    if ($('#importText').value.trim()) sources.push(['貼り付け', $('#importText').value]);
    const errors = [];
    const added = [];
    for (const [name, text] of sources) {
      try {
        added.push(...Character.importText(text, side));
      } catch (err) {
        errors.push(`${name}: ${err.message}`);
      }
    }
    if (!added.length && !errors.length) errors.push('ファイルを選ぶか、JSONを貼り付けてください');
    $('#importError').textContent = errors.join('\n');
    $('#importError').hidden = !errors.length;
    if (added.length) {
      state.pieces.push(...added);
      save();
      renderBoard();
      toast(`${added.map((p) => p.name).join('、')} を配置しました`);
      if (!errors.length) importDialog.close();
    }
  });

  $('#btnAdd').addEventListener('click', () => {
    const p = Character.makePiece({
      name: '新しいコマ',
      side: 'enemy',
      status: [
        { label: 'HP', value: 10, max: 10 },
        { label: 'MP', value: 10, max: 10 },
        { label: '防護', value: 0 },
      ],
      commands: '### ■判定\n2d+0 命中力\n2d+0 回避力\n2d+0 生命抵抗力\n2d+0 精神抵抗力\n2d+0 ダメージ',
    });
    state.pieces.push(p);
    save();
    renderBoard();
    openSheet(p.id);
    selectTab('edit');
  });

  // ------------------------------------------------------------------
  // メニュー
  // ------------------------------------------------------------------
  const menu = $('#menuDialog');
  $('#btnMenu').addEventListener('click', () => menu.showModal());
  $('#menuClose').addEventListener('click', () => menu.close());

  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 1000);
  }
  const stamp = () => new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');


  $('#mExport').addEventListener('click', () => {
    download(`sw25-session-${stamp()}.json`, JSON.stringify(state, null, 1), 'application/json');
  });
  $('#mRestore').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const s = JSON.parse(await file.text());
      if (!isState(s)) throw new Error('形式が違います');
      if (!confirm('現在の盤面とログを置き換えます。よろしいですか？')) return;
      state = Object.assign(defaultState(), s);
      save();
      closeSheet();
      renderBoard();
      renderLog();
      menu.close();
      toast('復元しました');
    } catch (err) {
      alert('復元に失敗しました: ' + err.message);
    } finally {
      e.target.value = '';
    }
  });
  $('#mLogExport').addEventListener('click', () => {
    const lines = state.log.map((m) => {
      let s = `[${new Date(m.time).toLocaleDateString()} ${timeStr(m.time)}] ${m.name}: ${m.text || ''}`;
      if (m.dice) s += `\n    ${m.dice.system || Dice.SYSTEM_NAME} : ${m.dice.text.replace(/\n/g, '\n    ')}`;
      return s;
    });
    download(`sw25-log-${stamp()}.txt`, lines.join('\n'), 'text/plain');
  });
  $('#mHelp').addEventListener('click', () => {
    menu.close();
    $('#helpDialog').showModal();
  });
  $('#helpClose').addEventListener('click', () => $('#helpDialog').close());
  $('#mClearLog').addEventListener('click', () => {
    if (!confirm('チャットログをすべて消去しますか？')) return;
    state.log = [];
    save();
    renderLog();
    menu.close();
  });
  $('#mClearBoard').addEventListener('click', () => {
    if (!confirm('盤面のコマをすべて削除しますか？')) return;
    state.pieces = [];
    closeSheet();
    save();
    renderBoard();
    menu.close();
  });

  // ダイアログの外側クリックで閉じる
  $$('dialog').forEach((d) => d.addEventListener('click', (e) => e.target === d && d.close()));

  // ------------------------------------------------------------------
  let toastTimer = null;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 2200);
  }

  // 初期描画
  renderBoard();
  renderLog();

  // デバッグ・テスト用
  window.SW25App = { get state() { return state; }, send, openSheet };
})();
