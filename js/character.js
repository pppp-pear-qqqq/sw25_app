/*
 * キャラクター（コマ）データの読み込み・チャットパレット処理
 */
(function (global) {
  'use strict';

  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  const num = (v) => {
    const n = Number(String(v ?? '').trim());
    return Number.isFinite(n) ? n : 0;
  };

  function makePiece(p) {
    return {
      id: uid(),
      name: p.name || '名無し',
      side: p.side || 'ally',
      zone: p.zone || (p.side === 'enemy' ? 'enemyRear' : 'allyRear'),
      color: p.color || '',
      status: p.status || [],
      params: p.params || [],
      commands: p.commands || '',
      memo: p.memo || '',
      initiative: p.initiative || 0,
      url: p.url || '',
      source: p.source || 'manual',
    };
  }

  // ---------------- ココフォリア形式 ----------------
  function fromCcfolia(d, side) {
    const status = (d.status || []).map((s) => {
      const st = { label: String(s.label ?? ''), value: num(s.value) };
      if (s.max !== undefined && s.max !== null && String(s.max) !== '' && num(s.max) !== 0) st.max = num(s.max);
      return st;
    });
    const params = (d.params || []).map((p) => ({ label: String(p.label ?? ''), value: String(p.value ?? '') }));
    const memo = d.memo || '';
    let guessed = side;
    if (!guessed || guessed === 'auto') {
      guessed = /知名度|弱点|分類[:：]/.test(memo) && !/PL[:：]/.test(memo) ? 'enemy' : 'ally';
    }
    return makePiece({
      name: d.name,
      side: guessed,
      color: d.color || '',
      status,
      params,
      commands: d.commands || '',
      memo,
      initiative: num(d.initiative),
      url: d.externalUrl || '',
      source: 'ccfolia',
    });
  }

  // ---------------- ゆとシート 生JSON（PC） ----------------
  const CLASS_NAMES = {
    Fig: 'ファイター', Gra: 'グラップラー', Fen: 'フェンサー', Sho: 'シューター', Sor: 'ソーサラー', Con: 'コンジャラー',
    Pri: 'プリースト', Fai: 'フェアリーテイマー', Mag: 'マギテック', Sco: 'スカウト', Ran: 'レンジャー', Sag: 'セージ',
    Enh: 'エンハンサー', Bar: 'バード', Rid: 'ライダー', Alc: 'アルケミスト', War: 'ウォーリーダー', Mys: 'ミスティック',
    Dem: 'デーモンルーラー', Dru: 'ドルイド', Geo: 'ジオマンサー', Aby: 'アビスゲイザー', Dar: 'ダークハンター',
    Bat: 'バトルダンサー', Phy: 'フィジカルマスター', Gri: 'グリモワール', Art: 'アーティザン', Bib: 'ビブリオマンサー',
    Nin: 'ニンジャ', Sam: 'サムライ',
  };
  const PACK_NAMES = { Tec: '技巧', Agi: '運動', Obs: '観察', Kno: '知識', Int: '先制(知)' };
  const MAGIC_NAMES = {
    Sor: '真語魔法', Con: '操霊魔法', Wiz: '深智魔法', Pri: '神聖魔法', Fai: '妖精魔法', Mag: '魔動機術',
    Dem: '召異魔法', Dru: '森羅魔法', Gri: '秘奥魔法', Aby: 'アビスゲイザー', Bar: '呪歌', Alc: '賦術', Geo: '相域',
    Mys: '占瞳', Bib: 'ビブリオマンシー', Dar: '操気',
  };

  function unitStatusOf(d) {
    if (!Array.isArray(d.unitStatus)) return null;
    const res = [];
    for (const o of d.unitStatus) {
      for (const [label, val] of Object.entries(o || {})) {
        const m = /^\s*(-?\d+)\s*\/\s*(-?\d+)\s*$/.exec(String(val));
        if (m) res.push({ label, value: num(m[1]), max: num(m[2]) });
        else if (/^\s*-?\d+\s*$/.test(String(val))) res.push({ label, value: num(val) });
        // 「−」（該当なし）や「メモ」など数値でない項目は取り込まない
      }
    }
    return res.length ? res : null;
  }

  function fromYtPC(d, side) {
    const lv = num(d.level);
    const bonus = {
      器用: num(d.bonusDex), 敏捷: num(d.bonusAgi), 筋力: num(d.bonusStr),
      生命: num(d.bonusVit), 知力: num(d.bonusInt), 精神: num(d.bonusMnd),
    };
    const status = unitStatusOf(d) || [
      { label: 'HP', value: num(d.hpTotal), max: num(d.hpTotal) },
      { label: 'MP', value: num(d.mpTotal), max: num(d.mpTotal) },
      { label: '防護', value: num(d.defenseTotal1Def || d.defenseTotalAllDef) },
    ];
    const lines = ['### ■非戦闘系・先制'];
    for (const [k, b] of Object.entries(bonus)) lines.push(`2d+${lv}+${b} 冒険者＋${k}`);
    for (const key of Object.keys(d).sort()) {
      const m = /^pack([A-Z][a-z]{2})([A-Z][a-z]{2})$/.exec(key);
      if (!m || num(d[key]) <= 0 || num(d['lv' + m[1]]) <= 0) continue;
      const pack = m[1] === 'War' && m[2] === 'Agi' ? '先制' : PACK_NAMES[m[2]] || m[2];
      lines.push(`2d+${num(d[key])} ${CLASS_NAMES[m[1]] || m[1]}${pack}`);
    }
    if (num(d.monsterLore) > 0) lines.push(`2d+${num(d.monsterLore)} 魔物知識`);
    if (num(d.initiative) > 0) lines.push(`2d+${num(d.initiative)} 先制力`);

    const magic = [];
    for (const key of Object.keys(d)) {
      const m = /^magicPower([A-Z][a-z]{2})$/.exec(key);
      if (!m || num(d[key]) <= 0) continue;
      const name = MAGIC_NAMES[m[1]] || m[1];
      magic.push(`2d+${num(d[key])} ${name}行使`);
      magic.push(`k10[10]+${num(d[key])} ダメージ／${name}`);
      magic.push(`k10[13]+${num(d[key])}h 半減／${name}`);
    }
    if (magic.length) lines.push('', '### ■魔法系', ...magic);

    const weapons = [];
    for (let i = 1; i <= num(d.weaponNum || 1); i++) {
      if (!d[`weapon${i}Name`] && !d[`weapon${i}Rate`]) continue;
      const name = d[`weapon${i}Name`] || `武器${i}`;
      const usage = d[`weapon${i}Usage`] || '';
      weapons.push(`2d+${num(d[`weapon${i}AccTotal`])} 命中力／${name}${usage}`);
      weapons.push(`k${num(d[`weapon${i}Rate`])}[${num(d[`weapon${i}Crit`]) || 10}]+${num(d[`weapon${i}DmgTotal`])} ダメージ／${name}${usage}`);
    }
    if (weapons.length) lines.push('', '### ■武器攻撃系', ...weapons);

    const eva = d.defenseTotal1Eva ?? d.defenseTotalAllEva;
    lines.push('', '### ■抵抗回避', `2d+${num(d.vitResistTotal)} 生命抵抗力`, `2d+${num(d.mndResistTotal)} 精神抵抗力`);
    if (eva !== undefined) lines.push(`2d+${num(eva)} 回避力`);

    const params = [
      { label: '冒険者レベル', value: String(lv) },
      ...Object.entries({ 器用度: d.sttDex, 敏捷度: d.sttAgi, 筋力: d.sttStr, 生命力: d.sttVit, 知力: d.sttInt, 精神力: d.sttMnd })
        .filter(([, v]) => v !== undefined)
        .map(([label, v]) => ({ label, value: String(v) })),
    ];
    return makePiece({
      name: d.characterName || d.name || d.aka,
      side: side && side !== 'auto' ? side : 'ally',
      status,
      params,
      commands: lines.join('\n'),
      memo: [d.playerName ? `PL: ${d.playerName}` : '', d.race || '', d.sheetDescriptionS || ''].filter(Boolean).join('\n'),
      initiative: num(d.initiative),
      url: d.sheetURL || '',
      source: 'ytsheet',
    });
  }

  // ---------------- ゆとシート 生JSON（魔物） ----------------
  function fromYtMonster(d, side) {
    const n = Math.max(num(d.statusNum), 1);
    const unit = unitStatusOf(d);
    const status = unit || [];
    // unitStatus に防護が無ければ部位ごとの防護点を追加
    if (unit && !unit.some((s) => /防護/.test(s.label))) {
      for (let i = 1; i <= n; i++) {
        if (d[`status${i}Defense`] === undefined || !/^\s*-?\d+\s*$/.test(String(d[`status${i}Defense`]))) continue;
        const part = n > 1 ? String(d[`status${i}Style`] || `部位${i}`).replace(/^.*[（(](.+)[）)]\s*$/, '$1') : '';
        status.push({ label: part ? `${part}:防護` : '防護', value: num(d[`status${i}Defense`]) });
      }
    }
    const lines = [];
    const atk = [];
    const def = [];
    for (let i = 1; i <= n; i++) {
      const style = d[`status${i}Style`] || (n > 1 ? `部位${i}` : '');
      const suffix = style ? `／${style}` : '';
      if (!unit) {
        const sfx = n > 1 ? `:${style}` : '';
        if (d[`status${i}Hp`] !== undefined) status.push({ label: 'HP' + sfx, value: num(d[`status${i}Hp`]), max: num(d[`status${i}Hp`]) });
        if (/^\s*\d+\s*$/.test(String(d[`status${i}Mp`] ?? ''))) status.push({ label: 'MP' + sfx, value: num(d[`status${i}Mp`]), max: num(d[`status${i}Mp`]) });
        if (d[`status${i}Defense`] !== undefined) status.push({ label: '防護' + sfx, value: num(d[`status${i}Defense`]) });
      }
      if (d[`status${i}Accuracy`] !== undefined && d[`status${i}Accuracy`] !== '') atk.push(`2d+${num(d[`status${i}Accuracy`])} 命中力${suffix}`);
      if (d[`status${i}Damage`]) atk.push(`${String(d[`status${i}Damage`]).replace(/\s/g, '')} ダメージ${suffix}`);
      if (d[`status${i}Evasion`] !== undefined && d[`status${i}Evasion`] !== '') def.push(`2d+${num(d[`status${i}Evasion`])} 回避力${suffix}`);
    }
    if (atk.length) lines.push('### ■攻撃', ...atk, '');
    lines.push('### ■抵抗回避', `2d+${num(d.vitResist)} 生命抵抗力`, `2d+${num(d.mndResist)} 精神抵抗力`, ...def);
    const memo = [
      d.lv ? `レベル: ${d.lv}` : '',
      d.taxa ? `分類: ${d.taxa}` : '',
      d.reputation ? `知名度／弱点値: ${d.reputation}／${d['reputation+'] || ''}` : '',
      d.weakness ? `弱点: ${d.weakness}` : '',
      d.initiative ? `先制値: ${d.initiative}` : '',
      d.mobility ? `移動速度: ${d.mobility}` : '',
    ].filter(Boolean);
    return makePiece({
      name: d.monsterName || d.characterName || d.name,
      side: side && side !== 'auto' ? side : 'enemy',
      status,
      params: [{ label: 'レベル', value: String(d.lv || '') }],
      commands: lines.join('\n'),
      memo: memo.join('\n'),
      initiative: num(d.initiative),
      url: d.sheetURL || '',
      source: 'ytsheet',
    });
  }

  /** JSON（オブジェクト）からコマ配列を生成 */
  function importObject(obj, side) {
    if (!obj || typeof obj !== 'object') throw new Error('JSONの形式が不明です');
    if (Array.isArray(obj)) return obj.flatMap((o) => importObject(o, side));
    if (obj.kind === 'character' && obj.data) return [fromCcfolia(obj.data, side)];
    if (obj.monsterName !== undefined || (obj.statusNum !== undefined && obj.characterName === undefined)) return [fromYtMonster(obj, side)];
    if (obj.characterName !== undefined || obj.sheetURL !== undefined || obj.level !== undefined) return [fromYtPC(obj, side)];
    if (obj.name && (obj.status || obj.commands)) return [fromCcfolia(obj, side)];
    throw new Error('対応していないJSON形式です（ココフォリア形式またはゆとシートのJSONを指定してください）');
  }

  function importText(text, side) {
    text = String(text || '').trim();
    if (!text) return [];
    try {
      return importObject(JSON.parse(text), side);
    } catch (e) {
      // 複数のJSONが改行区切りで貼られた場合
      const chunks = text.split(/\n(?=\s*\{)/).map((s) => s.trim()).filter(Boolean);
      if (chunks.length > 1) return chunks.flatMap((c) => importObject(JSON.parse(c), side));
      if (e instanceof SyntaxError) throw new Error('JSONとして読み込めませんでした');
      throw e;
    }
  }

  // ---------------- チャットパレット ----------------
  /** パレットを表示用に分解: [{type:'header'|'cmd', text}] */
  function paletteItems(commands) {
    const items = [];
    for (const raw of String(commands || '').split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith('//')) continue;
      if (/^#{1,6}\s*/.test(line) && !/^#\d/.test(line)) items.push({ type: 'header', text: line.replace(/^#+\s*/, '') });
      else items.push({ type: 'cmd', text: line });
    }
    return items;
  }

  /** 変数表: パラメータ、ステータス、パレット内 //名前=値 */
  function variables(piece) {
    const vars = {};
    for (const p of piece.params || []) if (p.label) vars[p.label] = String(p.value);
    for (const s of piece.status || []) if (s.label) vars[s.label] = String(s.value);
    for (const raw of String(piece.commands || '').split(/\r?\n/)) {
      const m = /^\/\/([^=]+)=(.*)$/.exec(raw.trim());
      if (m) vars[m[1].trim()] = m[2].trim();
    }
    return vars;
  }

  function expand(text, piece) {
    if (!piece || !text.includes('{')) return text;
    const vars = variables(piece);
    let out = text;
    for (let i = 0; i < 20; i++) {
      const next = out.replace(/\{([^{}]+)\}/g, (all, name) => (Object.prototype.hasOwnProperty.call(vars, name) ? vars[name] : all));
      if (next === out) break;
      out = next;
    }
    return out;
  }

  // ---------------- テキスト編集用の相互変換 ----------------
  const statusToText = (st) => st.map((s) => `${s.label}=${s.value}${s.max !== undefined ? '/' + s.max : ''}`).join('\n');
  function textToStatus(t) {
    const res = [];
    for (const line of String(t).split(/\r?\n/)) {
      const m = /^\s*([^=]+?)\s*=\s*(-?\d+)(?:\s*\/\s*(-?\d+))?\s*$/.exec(line);
      if (!m) continue;
      const s = { label: m[1], value: num(m[2]) };
      if (m[3] !== undefined) s.max = num(m[3]);
      res.push(s);
    }
    return res;
  }
  const paramsToText = (ps) => ps.map((p) => `${p.label}=${p.value}`).join('\n');
  function textToParams(t) {
    const res = [];
    for (const line of String(t).split(/\r?\n/)) {
      const m = /^\s*([^=]+?)\s*=\s*(.*?)\s*$/.exec(line);
      if (m) res.push({ label: m[1], value: m[2] });
    }
    return res;
  }

  global.Character = {
    uid, makePiece, importObject, importText, paletteItems, variables, expand,
    statusToText, textToStatus, paramsToText, textToParams,
  };
})(typeof window !== 'undefined' ? window : globalThis);
