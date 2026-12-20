/*
 * ソード・ワールド2.5 ダイスエンジン（BCDice SwordWorld2.5 互換）
 * BCDice (https://github.com/bcdice/BCDice) の SwordWorld / SwordWorld2_0 / SwordWorld2_5 を参考に移植。
 */
(function (global) {
  'use strict';

  const SYSTEM_NAME = 'SwordWorld2.5';

  // ---- 威力表（キーナンバー 0〜100、出目 2〜12） ----
  const RATING_SRC = [
    '*,0,0,0,1,2,2,3,3,4,4', '*,0,0,0,1,2,3,3,3,4,4', '*,0,0,0,1,2,3,4,4,4,4', '*,0,0,1,1,2,3,4,4,4,5',
    '*,0,0,1,2,2,3,4,4,5,5', '*,0,1,1,2,2,3,4,5,5,5', '*,0,1,1,2,3,3,4,5,5,5', '*,0,1,1,2,3,4,4,5,5,6',
    '*,0,1,2,2,3,4,4,5,6,6', '*,0,1,2,3,3,4,4,5,6,7', '*,1,1,2,3,3,4,5,5,6,7',
    '*,1,2,2,3,3,4,5,6,6,7', '*,1,2,2,3,4,4,5,6,6,7', '*,1,2,3,3,4,4,5,6,7,7', '*,1,2,3,4,4,4,5,6,7,8',
    '*,1,2,3,4,4,5,5,6,7,8', '*,1,2,3,4,4,5,6,7,7,8', '*,1,2,3,4,5,5,6,7,7,8', '*,1,2,3,4,5,6,6,7,7,8',
    '*,1,2,3,4,5,6,7,7,8,9', '*,1,2,3,4,5,6,7,8,9,10',
    '*,1,2,3,4,6,6,7,8,9,10', '*,1,2,3,5,6,6,7,8,9,10', '*,2,2,3,5,6,7,7,8,9,10', '*,2,3,4,5,6,7,7,8,9,10',
    '*,2,3,4,5,6,7,8,8,9,10', '*,2,3,4,5,6,8,8,9,9,10', '*,2,3,4,6,6,8,8,9,9,10', '*,2,3,4,6,6,8,9,9,10,10',
    '*,2,3,4,6,7,8,9,9,10,10', '*,2,4,4,6,7,8,9,10,10,10',
    '*,2,4,5,6,7,8,9,10,10,11', '*,3,4,5,6,7,8,10,10,10,11', '*,3,4,5,6,8,8,10,10,10,11', '*,3,4,5,6,8,9,10,10,11,11',
    '*,3,4,5,7,8,9,10,10,11,12', '*,3,5,5,7,8,9,10,11,11,12', '*,3,5,6,7,8,9,10,11,12,12', '*,3,5,6,7,8,10,10,11,12,13',
    '*,4,5,6,7,8,10,11,11,12,13', '*,4,5,6,7,9,10,11,11,12,13',
    '*,4,6,6,7,9,10,11,12,12,13', '*,4,6,7,7,9,10,11,12,13,13', '*,4,6,7,8,9,10,11,12,13,14', '*,4,6,7,8,10,10,11,12,13,14',
    '*,4,6,7,9,10,10,11,12,13,14', '*,4,6,7,9,10,10,12,13,13,14', '*,4,6,7,9,10,11,12,13,13,15', '*,4,6,7,9,10,12,12,13,13,15',
    '*,4,6,7,10,10,12,12,13,14,15', '*,4,6,8,10,10,12,12,13,15,15',
    '*,5,7,8,10,10,12,12,13,15,15', '*,5,7,8,10,11,12,12,13,15,15', '*,5,7,9,10,11,12,12,14,15,15', '*,5,7,9,10,11,12,13,14,15,16',
    '*,5,7,10,10,11,12,13,14,16,16', '*,5,8,10,10,11,12,13,15,16,16', '*,5,8,10,11,11,12,13,15,16,17', '*,5,8,10,11,12,12,13,15,16,17',
    '*,5,9,10,11,12,12,14,15,16,17', '*,5,9,10,11,12,13,14,15,16,18',
    '*,5,9,10,11,12,13,14,16,17,18', '*,5,9,10,11,13,13,14,16,17,18', '*,5,9,10,11,13,13,15,17,17,18', '*,5,9,10,11,13,14,15,17,17,18',
    '*,5,9,10,12,13,14,15,17,18,18', '*,5,9,10,12,13,15,15,17,18,19', '*,5,9,10,12,13,15,16,17,19,19', '*,5,9,10,12,14,15,16,17,19,19',
    '*,5,9,10,12,14,16,16,17,19,19', '*,5,9,10,12,14,16,17,18,19,19',
    '*,5,9,10,13,14,16,17,18,19,20', '*,5,9,10,13,15,16,17,18,19,20', '*,5,9,10,13,15,16,17,19,20,21', '*,6,9,10,13,15,16,18,19,20,21',
    '*,6,9,10,13,16,16,18,19,20,21', '*,6,9,10,13,16,17,18,19,20,21', '*,6,9,10,13,16,17,18,20,21,22', '*,6,9,10,13,16,17,19,20,22,23',
    '*,6,9,10,13,16,18,19,20,22,23', '*,6,9,10,13,16,18,20,21,22,23',
    '*,6,9,10,13,17,18,20,21,22,23', '*,6,9,10,14,17,18,20,21,22,24', '*,6,9,11,14,17,18,20,21,23,24', '*,6,9,11,14,17,19,20,21,23,24',
    '*,6,9,11,14,17,19,21,22,23,24', '*,7,10,11,14,17,19,21,22,23,25', '*,7,10,12,14,17,19,21,22,24,25', '*,7,10,12,14,18,19,21,22,24,25',
    '*,7,10,12,15,18,19,21,22,24,26', '*,7,10,12,15,18,19,21,23,25,26',
    '*,7,11,13,15,18,19,21,23,25,26', '*,7,11,13,15,18,20,21,23,25,27', '*,8,11,13,15,18,20,22,23,25,27', '*,8,11,13,16,18,20,22,23,25,28',
    '*,8,11,14,16,18,20,22,23,26,28', '*,8,11,14,16,19,20,22,23,26,28', '*,8,12,14,16,19,20,22,24,26,28', '*,8,12,15,16,19,20,22,24,27,28',
    '*,8,12,15,17,19,20,22,24,27,29', '*,8,12,15,18,19,20,22,24,27,30',
  ];
  const KEY_MAX = RATING_SRC.length - 1;
  // RATES[出目][キーナンバー]
  const RATES = (() => {
    const rows = RATING_SRC.map((s) => s.split(','));
    const r = [];
    for (let d = 0; d <= 12; d++) r[d] = rows.map((row) => (d < 3 ? 0 : parseInt(row[d - 2], 10)));
    return r;
  })();

  const TABLES = {
    growth: ['器用度', '敏捷度', '筋力', '生命力', '知力', '精神力'],
    fumble: [
      'この表を2回振り、その両方を適用する。（同じ出目による影響は累積しない）。この自動失敗により得られる経験点は、+50点される',
      'ダメージに、攻撃者を強化している「剣のかけら」の数が追加される',
      'ダメージに、攻撃者の「レベル」が追加される',
      'ダメージ決定を2回行い、より高い方を採用する',
      '合算ダメージを2倍する',
      '防護点無効',
    ],
    tangle: [
      '頭や顔：牙や噛みつきなどにおける命中力判定及び、魔法の行使やブレスに-2のペナルティ修正を受ける',
      '武器や盾：武器の使用不可、又は盾の回避力修正及び防護点を無効化する',
      '腕や手：武器や爪などにおける命中力判定に-2のペナルティ修正、盾を持つ腕方の腕ならその盾の回避力修正及び防護点を無効化する',
      '脚や足：移動不可、更に回避力判定に-2のペナルティ修正を受ける ※両足に絡んでも累積しない',
      '胴体：生命・精神抵抗力を基準値に用いる判定を除き、あらゆる行為判定に-1のペナルティ修正を受ける',
      '特殊：尻尾や翼などに命中。絡められた部位を使用する判定において-2のペナルティ修正、またはそこが使えていたことによるボーナス修正を失う ※存在しない場合は決め直し',
    ],
  };

  // ---- 乱数 ----
  let rng = function (sides) {
    const buf = new Uint32Array(1);
    const limit = Math.floor(0x100000000 / sides) * sides;
    let v;
    do {
      crypto.getRandomValues(buf);
      v = buf[0];
    } while (v >= limit);
    return (v % sides) + 1;
  };
  const roll = (sides) => rng(sides);
  const rollMany = (n, sides) => Array.from({ length: n }, () => roll(sides));

  // ---- ユーティリティ ----
  const fmtMod = (n) => (n === 0 ? '' : n > 0 ? '+' + n : String(n));
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
  function toHalfWidth(s) {
    return s
      .replace(/[！-～]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
      .replace(/\u3000/g, ' ');
  }
  class ParseError extends Error {}

  // =====================================================================
  // 汎用ダイス（AddDice 相当）: 2D6+5>=10, 2d+13+4, (1D6+2)*2 など
  // =====================================================================
  function lexGeneral(src) {
    const toks = [];
    let i = 0;
    while (i < src.length) {
      const rest = src.slice(i);
      let m;
      if ((m = /^\d+/.exec(rest))) {
        toks.push({ t: 'NUM', v: parseInt(m[0], 10) });
        i += m[0].length;
      } else if ((m = /^(>=|<=|<>|!=|=>|=<|>|<|=)/.exec(rest))) {
        let op = m[0];
        if (op === '=>') op = '>=';
        if (op === '=<') op = '<=';
        if (op === '!=') op = '<>';
        toks.push({ t: 'CMP', v: op });
        i += m[0].length;
      } else if ('+-*/()'.includes(rest[0])) {
        toks.push({ t: rest[0] });
        i++;
      } else if (rest[0] === 'D' || rest[0] === '?') {
        toks.push({ t: rest[0] });
        i++;
      } else {
        throw new ParseError('unexpected ' + rest[0]);
      }
    }
    return toks;
  }

  class TokStream {
    constructor(toks) {
      this.toks = toks;
      this.pos = 0;
    }
    peek(o = 0) {
      return this.toks[this.pos + o];
    }
    is(t, o = 0) {
      const k = this.peek(o);
      return !!k && k.t === t;
    }
    next() {
      return this.toks[this.pos++];
    }
    expect(t) {
      if (!this.is(t)) throw new ParseError('expected ' + t);
      return this.next();
    }
    eof() {
      return this.pos >= this.toks.length;
    }
  }

  // AST: {k:'num',v} {k:'dice',n,s} {k:'neg',x} {k:'paren',x} {k:'bin',op,l,r}
  function parseArith(ts, allowDice) {
    function add() {
      let l = mul();
      while (ts.is('+') || ts.is('-')) {
        const op = ts.next().t;
        l = { k: 'bin', op, l, r: mul() };
      }
      return l;
    }
    function mul() {
      let l = unary();
      while (ts.is('*') || ts.is('/')) {
        const op = ts.next().t;
        l = { k: 'bin', op, l, r: unary() };
      }
      return l;
    }
    function unary() {
      if (ts.is('+')) {
        ts.next();
        return unary();
      }
      if (ts.is('-')) {
        ts.next();
        return { k: 'neg', x: unary() };
      }
      return term();
    }
    function term() {
      if (ts.is('(')) {
        ts.next();
        const x = add();
        ts.expect(')');
        return { k: 'paren', x };
      }
      const n = ts.expect('NUM').v;
      if (ts.is('D')) {
        if (!allowDice) throw new ParseError('dice not allowed');
        ts.next();
        let s = 6;
        if (ts.is('NUM')) s = ts.next().v;
        if (n < 1 || n > 200 || s < 1 || s > 10000) throw new ParseError('dice range');
        return { k: 'dice', n, s };
      }
      return { k: 'num', v: n };
    }
    return add();
  }

  function divide(a, b, round) {
    if (b === 0) throw new ParseError('zero division');
    const q = a / b;
    return round === 'ceil' ? Math.ceil(q) : Math.floor(q);
  }

  function evalNode(node, ctx) {
    switch (node.k) {
      case 'num':
        return node.v;
      case 'neg':
        return -evalNode(node.x, ctx);
      case 'paren':
        return evalNode(node.x, ctx);
      case 'dice': {
        const list = rollMany(node.n, node.s);
        node.list = list;
        node.sum = list.reduce((a, b) => a + b, 0);
        if (ctx) ctx.dice.push(node);
        return node.sum;
      }
      case 'bin': {
        const l = evalNode(node.l, ctx);
        const r = evalNode(node.r, ctx);
        if (node.op === '+') return l + r;
        if (node.op === '-') return l - r;
        if (node.op === '*') return l * r;
        return divide(l, r, (ctx && ctx.round) || 'floor');
      }
    }
    throw new ParseError('bad node');
  }

  function exprText(node, rolled) {
    switch (node.k) {
      case 'num':
        return String(node.v);
      case 'neg':
        return '-' + exprText(node.x, rolled);
      case 'paren':
        return '(' + exprText(node.x, rolled) + ')';
      case 'dice':
        return rolled ? `${node.sum}[${node.list.join(',')}]` : `${node.n}D${node.s}`;
      case 'bin':
        if (node.op === '+' && node.r.k === 'neg') return exprText(node.l, rolled) + exprText(node.r, rolled);
        return exprText(node.l, rolled) + node.op + exprText(node.r, rolled);
    }
    return '';
  }

  function hasDice(node) {
    if (!node) return false;
    if (node.k === 'dice') return true;
    return hasDice(node.x) || hasDice(node.l) || hasDice(node.r);
  }

  /** 数式（ダイスなし）を評価。失敗時は ParseError */
  function evalArithString(src, round) {
    const ts = new TokStream(lexGeneral(src));
    const node = parseArith(ts, false);
    if (!ts.eof()) throw new ParseError('trailing');
    return evalNode(node, { dice: [], round });
  }

  function compare(total, op, target) {
    switch (op) {
      case '>=':
        return total >= target;
      case '>':
        return total > target;
      case '<=':
        return total <= target;
      case '<':
        return total < target;
      case '=':
        return total === target;
      case '<>':
        return total !== target;
    }
    return false;
  }

  // SW の 2D6 判定結果
  function result2d6(total, diceTotal, op, target) {
    if (diceTotal >= 12) return { result: '自動的成功', critical: true, success: true };
    if (diceTotal <= 2) return { result: '自動的失敗', fumble: true, failure: true };
    if (op !== '>=' || target === '?' || target == null) return null;
    return total >= target ? { result: '成功', success: true } : { result: '失敗', failure: true };
  }

  function execAddDice(src) {
    const ts = new TokStream(lexGeneral(src));
    const node = parseArith(ts, true);
    let op = null;
    let targetNode = null;
    let targetUnknown = false;
    if (ts.is('CMP')) {
      op = ts.next().v;
      if (ts.is('?')) {
        ts.next();
        targetUnknown = true;
      } else {
        targetNode = parseArith(ts, false);
      }
    }
    if (!ts.eof()) throw new ParseError('trailing');
    if (!hasDice(node)) return null;

    const ctx = { dice: [], round: 'floor' };
    const total = evalNode(node, ctx);
    const target = targetNode ? evalNode(targetNode, ctx) : targetUnknown ? '?' : null;

    const cmpText = op ? op + (targetUnknown ? '?' : exprText(targetNode)) : '';
    const seq = [`(${exprText(node)}${cmpText})`];
    const rolled = exprText(node, true);
    seq.push(rolled);
    if (rolled !== String(total)) seq.push(String(total));

    let res = null;
    if (ctx.dice.length === 1 && ctx.dice[0].n === 2 && ctx.dice[0].s === 6) {
      res = result2d6(total, ctx.dice[0].sum, op, target);
    } else if (op && target !== '?') {
      res = compare(total, op, target) ? { result: '成功', success: true } : { result: '失敗', failure: true };
    }
    if (res) seq.push(res.result);
    return Object.assign({ text: seq.join(' ＞ '), total }, res || {});
  }

  // バラバラロール 3B6, 2B6+1B10>=4
  function execBarabara(src) {
    const m = /^((?:\d+B\d+)(?:\+\d+B\d+)*)(?:(>=|<=|<>|>|<|=)(\d+))?$/.exec(src);
    if (!m) return null;
    const groups = m[1].split('+').map((g) => g.split('B').map(Number));
    const all = [];
    for (const [n, s] of groups) {
      if (n < 1 || n > 200 || s < 1 || s > 10000) return null;
      all.push(...rollMany(n, s));
    }
    const seq = [`(${src})`, all.join(',')];
    let res = {};
    if (m[2]) {
      const cnt = all.filter((v) => compare(v, m[2], parseInt(m[3], 10))).length;
      seq.push(`成功数${cnt}`);
      res = { total: cnt };
    } else {
      res = { total: all.reduce((a, b) => a + b, 0) };
    }
    return Object.assign({ text: seq.join(' ＞ ') }, res);
  }

  // =====================================================================
  // 威力表（レーティング）: K20+5@10 など
  // =====================================================================
  const RATING_SYMBOLS = {
    '+': 'PLUS', '-': 'MINUS', '*': 'ASTERISK', '/': 'SLASH', '(': 'PARENL', ')': 'PARENR',
    '[': 'BRACKETL', ']': 'BRACKETR', '@': 'AT', '#': 'SHARP', $: 'DOLLAR', '~': 'TILDE',
  };
  function lexRating(src) {
    const toks = [];
    let i = 0;
    while (i < src.length) {
      const m = /^\d+/.exec(src.slice(i));
      if (m) {
        toks.push({ t: 'NUM', v: parseInt(m[0], 10) });
        i += m[0].length;
        continue;
      }
      const c = src[i].toUpperCase();
      toks.push({ t: RATING_SYMBOLS[c] || c, v: c });
      i++;
    }
    return toks;
  }

  function parseRating(src) {
    const ts = new TokStream(lexRating(src));

    // 威力表内の数式（除算は切り上げ）
    const startsUnary = () => ts.is('PLUS') || ts.is('MINUS') || ts.is('PARENL') || ts.is('NUM');
    function rAdd() {
      let v = rMul();
      while (ts.is('PLUS') || ts.is('MINUS')) {
        const op = ts.next().t;
        const r = rMul();
        v = op === 'PLUS' ? v + r : v - r;
      }
      return v;
    }
    function rMul() {
      let v = rUnary();
      while (ts.is('ASTERISK') || ts.is('SLASH')) {
        const op = ts.next().t;
        const r = rUnary();
        v = op === 'ASTERISK' ? v * r : divide(v, r, 'ceil');
      }
      return v;
    }
    function rUnary() {
      if (ts.is('PLUS')) {
        ts.next();
        return rUnary();
      }
      if (ts.is('MINUS')) {
        ts.next();
        return -rUnary();
      }
      if (ts.is('PARENL')) {
        ts.next();
        const v = rAdd();
        ts.expect('PARENR');
        return v;
      }
      return ts.expect('NUM').v;
    }
    function rModifier() {
      // modifier: (PLUS|MINUS) mul { (PLUS|MINUS) mul }
      let v = 0;
      while (ts.is('PLUS') || ts.is('MINUS')) {
        const op = ts.next().t;
        const r = rMul();
        v = op === 'PLUS' ? v + r : v - r;
      }
      return v;
    }

    let prefix = null;
    if (ts.is('H')) {
      ts.next();
      prefix = 'half';
    } else if (ts.is('O') && ts.is('H', 1)) {
      ts.next();
      ts.next();
      prefix = 'oh';
    } else if (ts.is('D') && ts.is('B', 1)) {
      ts.next();
      ts.next();
      prefix = 'db';
    }
    ts.expect('K');
    const rate = ts.expect('NUM').v;

    const o = {};
    const settableFirst = () => o.firstTo === undefined && o.firstModify === undefined && o.firstModifySsp === undefined;
    const settableNon2d = () => o.gf === undefined && o.sf === undefined && o.tf === undefined;
    const once = (key) => {
      if (o[key] !== undefined) throw new ParseError('dup ' + key);
    };
    const optUnary = () => (startsUnary() ? rUnary() : 0);

    while (!ts.eof()) {
      const t = ts.peek().t;
      if (t === 'PLUS' || t === 'MINUS') {
        once('modifier');
        o.modifier = rModifier();
      } else if (t === 'BRACKETL') {
        ts.next();
        once('critical');
        o.critical = rUnary();
        ts.expect('BRACKETR');
      } else if (t === 'AT') {
        ts.next();
        once('critical');
        o.critical = rUnary();
      } else if (t === 'DOLLAR') {
        ts.next();
        if (!settableFirst()) throw new ParseError('dup $');
        if (ts.is('NUM')) o.firstTo = ts.next().v;
        else if (ts.is('PLUS')) {
          ts.next();
          o.firstModify = ts.expect('NUM').v;
        } else if (ts.is('MINUS')) {
          ts.next();
          o.firstModify = -ts.expect('NUM').v;
        } else if (ts.is('TILDE')) {
          ts.next();
          ts.expect('PLUS');
          o.firstModifySsp = ts.expect('NUM').v;
        } else throw new ParseError('bad $');
      } else if (t === 'H') {
        ts.next();
        once('half');
        o.half = optUnary();
      } else if (t === 'O') {
        ts.next();
        ts.expect('H');
        once('oh');
        o.oh = optUnary();
      } else if (t === 'D') {
        ts.next();
        ts.expect('B');
        once('db');
        o.db = optUnary();
      } else if (t === 'R') {
        ts.next();
        once('rateup');
        o.rateup = rUnary();
      } else if (t === 'A') {
        ts.next();
        ts.expect('D');
        once('addDamage');
        o.addDamage = rUnary();
      } else if (t === 'G') {
        ts.next();
        ts.expect('F');
        if (!settableNon2d()) throw new ParseError('gf');
        o.gf = true;
      } else if (t === 'S') {
        ts.next();
        if (ts.is('F')) {
          ts.next();
          if (!settableNon2d()) throw new ParseError('sf');
          o.sf = ts.expect('NUM').v;
        } else if (ts.is('Z')) {
          ts.next();
          o.sz = ts.expect('NUM').v;
        } else throw new ParseError('bad S');
      } else if (t === 'T') {
        ts.next();
        ts.expect('F');
        if (!settableNon2d()) throw new ParseError('tf');
        o.tf = ts.expect('NUM').v;
      } else if (t === 'SHARP') {
        ts.next();
        once('kept');
        o.kept = rUnary();
      } else {
        throw new ParseError('unexpected ' + t);
      }
    }

    if (prefix === 'half') {
      if (o.oh !== undefined || o.db !== undefined) throw new ParseError('mode');
      if (o.half === undefined) o.half = 0;
    } else if (prefix === 'oh') {
      if (o.half !== undefined || o.db !== undefined) throw new ParseError('mode');
      if (o.oh === undefined) o.oh = 0;
    } else if (prefix === 'db') {
      if (o.half !== undefined || o.oh !== undefined) throw new ParseError('mode');
      if (o.db === undefined) o.db = 0;
    }

    const cmd = {
      rate,
      modifier: o.modifier || 0,
      keptModify: o.kept || 0,
      firstTo: o.firstTo || 0,
      firstModify: o.firstModify || 0,
      firstModifySsp: o.firstModifySsp || 0,
      rateup: o.rateup || 0,
      addDamage: o.addDamage || 0,
      greatestFortune: !!o.gf,
      semiFixed: o.sf !== undefined ? clamp(o.sf, 1, 6) : 0,
      tmpFixed: o.tf !== undefined ? clamp(o.tf, 1, 6) : 0,
      setZero: o.sz || 0,
      half: o.half,
      oh: o.oh,
      db: o.db,
    };
    const isHalf = cmd.half !== undefined;
    const isOh = !isHalf && cmd.oh !== undefined;
    const isDb = !isHalf && !isOh && cmd.db !== undefined;
    cmd.mode = isHalf ? 'half' : isOh ? 'oh' : isDb ? 'db' : null;
    cmd.critical = o.critical !== undefined ? clamp(o.critical, 0, 13) : isHalf || isOh ? 13 : 10;
    return cmd;
  }

  function ratingMinCritical(cmd) {
    if (cmd.semiFixed <= 1) return 3;
    return clamp(cmd.semiFixed + cmd.keptModify + 2, 3, 13);
  }

  function ratingToString(cmd) {
    let s = `KeyNo.${cmd.rate}`;
    if (cmd.critical < 13) s += `c[${cmd.critical}]`;
    if (cmd.firstModify !== 0) s += `m[${fmtMod(cmd.firstModify)}]`;
    if (cmd.firstModifySsp !== 0) s += `m[~${fmtMod(cmd.firstModifySsp)}]`;
    if (cmd.firstTo !== 0) s += `m[${cmd.firstTo}]`;
    if (cmd.rateup !== 0) s += `r[${cmd.rateup}]`;
    if (cmd.addDamage !== 0) s += `ad[${cmd.addDamage}]`;
    if (cmd.greatestFortune) s += 'gf';
    if (cmd.semiFixed !== 0) s += `sf[${cmd.semiFixed}]`;
    if (cmd.tmpFixed !== 0) s += `tf[${cmd.tmpFixed}]`;
    if (cmd.setZero !== 0) s += `sz[${cmd.setZero}]`;
    if (cmd.keptModify !== 0) s += `a[${fmtMod(cmd.keptModify)}]`;
    if (cmd.modifier !== 0) s += fmtMod(cmd.modifier);
    return s;
  }

  function ratingRollDice(cmd, round) {
    if (cmd.semiFixed > 0) {
      const d = roll(6);
      return [d + cmd.semiFixed, `${d},${cmd.semiFixed}`];
    }
    if (round === 0 && cmd.tmpFixed > 0) {
      const d = roll(6);
      return [d + cmd.tmpFixed, `${d},${cmd.tmpFixed}`];
    }
    if (cmd.greatestFortune) {
      const d = roll(6);
      return [d * 2, `${d},${d}`];
    }
    const list = rollMany(2, 6);
    return [list[0] + list[1], list.join(',')];
  }

  function execRating(src) {
    let cmd;
    try {
      cmd = parseRating(src);
    } catch (e) {
      if (e instanceof ParseError) return null;
      throw e;
    }
    if (cmd.rate > KEY_MAX) return { text: `キーナンバーは${KEY_MAX}までです` };
    const minC = ratingMinCritical(cmd);
    if (cmd.critical < minC) return { text: `C値を${minC}以上にしてください` };

    const diceResultTotals = [];
    const diceResults = [];
    const rateResults = [];
    let diceOnlyTotal = 0;
    let totalValue = 0;
    let round = 0;
    let firstTo = cmd.firstTo;
    let firstModify = cmd.firstModify;
    let firstSsp = cmd.firstModifySsp;

    for (let guard = 0; guard < 1000; guard++) {
      let [diceRaw, diceText] = ratingRollDice(cmd, round);
      let dice = diceRaw;
      if (firstTo !== 0) {
        dice = diceRaw = firstTo;
        firstTo = 0;
      } else if (firstModify !== 0) {
        dice += firstModify;
        firstModify = 0;
      } else if (firstSsp !== 0) {
        if (diceRaw <= 10) dice += firstSsp;
        firstSsp = 0;
      }

      if (diceRaw <= 2) {
        diceResultTotals.push(String(diceRaw));
        diceResults.push(diceText);
        rateResults.push('**');
        round++;
        break;
      }

      if (cmd.keptModify !== 0 && dice !== 2) dice += cmd.keptModify;
      dice = clamp(dice, 2, 12);

      const key = clamp(cmd.rate + round * cmd.rateup, 0, KEY_MAX);
      const rv = dice > cmd.setZero ? RATES[dice][key] : 0;
      totalValue += rv;
      diceOnlyTotal += dice;
      diceResultTotals.push(String(dice));
      diceResults.push(diceText);
      rateResults.push(dice > 2 ? rv : '**');
      round++;
      if (!(dice >= cmd.critical)) break;
    }

    const seq = [`2D:[${diceResults.join(' ')}]=${diceResultTotals.join(',')}`];
    if (diceOnlyTotal <= 2) {
      seq.push(rateResults.join(','));
      seq.push('自動的失敗');
      return { text: `${ratingToString(cmd)} ＞ ${seq.join(' ＞ ')}`, fumble: true, failure: true, total: 0 };
    }

    const critCount = Math.max(round - 1, 0);
    const additional = cmd.addDamage * critCount;
    const modeSuffix = (base) => {
      if (cmd.mode === 'half') return `${base}/2` + fmtMod(cmd.half);
      if (cmd.mode === 'oh') return `${base}*1.5` + fmtMod(cmd.oh);
      if (cmd.mode === 'db') return `${base}*2` + fmtMod(cmd.db);
      return base;
    };
    if (rateResults.length > 1 || cmd.modifier !== 0) {
      let t = rateResults.join(',') + fmtMod(cmd.modifier);
      if (additional !== 0) t += `+${cmd.addDamage}*${critCount}`;
      seq.push(cmd.mode ? modeSuffix(`(${t})`) : t);
    } else if (cmd.mode) {
      seq.push(modeSuffix(String(rateResults[0])));
    }
    if (round > 1) seq.push(`${round - 1}回転`);

    let total = totalValue + cmd.modifier + additional;
    if (cmd.mode === 'half') total = Math.ceil(total / 2) + cmd.half;
    else if (cmd.mode === 'oh') total = Math.ceil(total * 1.5) + cmd.oh;
    else if (cmd.mode === 'db') total = total * 2 + cmd.db;
    seq.push(String(total));

    return { text: `${ratingToString(cmd)} ＞ ${seq.join(' ＞ ')}`, critical: round > 1, total };
  }

  // =====================================================================
  // その他のSW2.5コマンド
  // =====================================================================
  // 「+5-2>=10」形式の修正値・比較部分を解析
  function parseModCmp(rest) {
    const m = /^([^<>=!]*)(?:(>=|>|<=|<|=|<>|!=)(.+))?$/.exec(rest);
    if (!m) throw new ParseError('modcmp');
    let mod = 0;
    if (m[1] !== '') {
      if (!/^[+-]/.test(m[1])) throw new ParseError('mod');
      mod = evalArithString('0' + m[1], 'ceil');
    }
    let op = m[2] || null;
    if (op === '!=') op = '<>';
    const target = m[3] !== undefined ? (m[3] === '?' ? '?' : evalArithString(m[3], 'ceil')) : null;
    return { mod, op, target };
  }

  // 超越判定 2D6@10+11>=30
  function execTranscendent(src) {
    const m = /^2D6?@(\d+)(.*)$/.exec(src);
    if (!m) return null;
    const crit = parseInt(m[1], 10);
    const { mod, op, target } = parseModCmp(m[2]);
    if (op && op !== '>=' && op !== '>') return null;
    const expr = `2D6@${crit}${fmtMod(mod)}` + (op ? `${op}${target}` : '');
    if (crit < 3) return { text: `(${expr}) ＞ クリティカル値が小さすぎます。3以上を指定してください。` };

    const groups = [rollMany(2, 6)];
    const fumble = groups[0][0] === 1 && groups[0][1] === 1;
    const critical = groups[0][0] === 6 && groups[0][1] === 6;
    const sumOf = (g) => g.reduce((a, b) => a + b, 0);
    if (!fumble) {
      while (sumOf(groups[groups.length - 1]) >= crit && groups.length < 100) groups.push(rollMany(2, 6));
    }
    const sum = groups.reduce((a, g) => a + sumOf(g), 0);
    const total = sum + mod;
    let res = null;
    if (op && target !== '?' && target !== null) {
      if (fumble) res = { result: '自動的失敗', fumble: true, failure: true };
      else if (critical) res = { result: '自動的成功', critical: true, success: true };
      else if (compare(total, op, target))
        res = groups.length >= 2 && total >= 41 ? { result: '超成功', success: true, critical: true } : { result: '成功', success: true };
      else res = { result: '失敗', failure: true };
    }
    const parts = [`(${expr})`, `${sum}${groups.map((g) => `[${g.join(',')}]`).join('')}${fmtMod(mod)}`, String(total)];
    if (res) parts.push(res.result);
    return Object.assign({ text: parts.join(' ＞ '), total }, res || {});
  }

  // ドルイド Dru[0,3,6]+10
  function execDruid(src) {
    const m = /^DRU\[(\d+),(\d+),(\d+)\](.*)$/.exec(src);
    if (!m) return null;
    const powers = [m[1], m[2], m[3]].map(Number);
    const { mod, op } = parseModCmp(m[4]);
    if (op) return null;
    const list = rollMany(2, 6);
    const dt = list[0] + list[1];
    const power = powers[dt <= 6 ? 0 : dt <= 9 ? 1 : 2];
    const total = power + mod;
    return {
      text: [`(Dru[${powers.join(',')}]${fmtMod(mod)})`, `2D[${list.join(',')}]=${dt}`, `${power}${fmtMod(mod)}`, String(total)].join(' ＞ '),
      total,
    };
  }

  // ビブリオマンサー応急行使 Bib[6]+8>=17
  function execBiblio(src) {
    const m = /^BIB\[(\d+)\](.*)$/.exec(src);
    if (!m) return null;
    const failNum = parseInt(m[1], 10);
    const { mod, op, target } = parseModCmp(m[2]);
    const list = rollMany(2, 6);
    const dt = list[0] + list[1];
    const total = dt + mod;
    const res = dt === failNum ? { result: '特殊失敗', fumble: true, failure: true } : result2d6(total, dt, op, target);
    const parts = [`(Bib[${failNum}]${fmtMod(mod)}${op ? op + target : ''})`, `${dt}[${list.join(',')}]${fmtMod(mod)}`, String(total)];
    if (res) parts.push(res.result);
    return Object.assign({ text: parts.join(' ＞ '), total }, res || {});
  }

  function execGrowth(src) {
    const m = /^GR(\d+)?$/.exec(src);
    if (!m) return null;
    const count = clamp(m[1] ? parseInt(m[1], 10) : 1, 1, 50);
    const steps = [];
    for (let i = 0; i < count; i++) {
      const a = roll(6);
      const b = roll(6);
      const ta = TABLES.growth[a - 1];
      const tb = TABLES.growth[b - 1];
      steps.push(a !== b ? `[${a},${b}]->(${ta} or ${tb})` : `[${a},${b}]->(${ta})`);
    }
    return { text: steps.join(' | ') };
  }

  function execTable(name, items) {
    const d = roll(6);
    return { text: `${name}(${d}) ＞ ${items[d - 1]}` };
  }

  function execCalc(src) {
    const m = /^C\((.+)\)$/.exec(src);
    if (!m) return null;
    const v = evalArithString(m[1], 'floor');
    return { text: `計算結果 ＞ ${v}`, total: v };
  }

  function execChoice(raw) {
    const m = /^choice[[(](.+)[\])]$/i.exec(raw);
    if (!m) return null;
    const items = m[1].split(',').map((s) => s.trim()).filter(Boolean);
    if (!items.length) return null;
    return { text: `(choice[${items.join(',')}]) ＞ ${items[roll(items.length) - 1]}` };
  }

  /** 1コマンド（空白なし）を実行。コマンドでなければ null */
  function execCore(cmdRaw) {
    const U = cmdRaw.toUpperCase();
    try {
      if (/^(H|OH|DB)?K\d/.test(U)) return execRating(U);
      if (/^2D6?@\d/.test(U)) return execTranscendent(U);
      if (/^GR\d*$/.test(U)) return execGrowth(U);
      if (U === 'FT') return execTable('防御ファンブル表', TABLES.fumble);
      if (U === 'TT') return execTable('絡み効果表', TABLES.tangle);
      if (/^DRU\[/.test(U)) return execDruid(U);
      if (/^BIB\[/.test(U)) return execBiblio(U);
      if (/^C\(/.test(U)) return execCalc(U);
      if (/^CHOICE[[(]/.test(U)) return execChoice(cmdRaw);
      if (/^\d+B\d+/.test(U)) return execBarabara(U);
      if (/D/.test(U)) return execAddDice(U);
    } catch (e) {
      if (e instanceof ParseError) return null;
      throw e;
    }
    return null;
  }

  /**
   * チャット1行を評価する。
   * @returns {null | {command, text, success, failure, critical, fumble, total}}
   */
  function exec(rawLine) {
    const line = toHalfWidth(String(rawLine).split('\n')[0]).trim();
    if (!line) return null;
    const first = line.split(/\s+/)[0];

    // 繰り返し x3 / rep3 / repeat3
    const rep = /^(?:x|rep|repeat)(\d+)$/i.exec(first);
    if (rep) {
      const n = parseInt(rep[1], 10);
      const rest = line.slice(first.length).trim();
      if (n < 1 || n > 100 || !rest) return null;
      const results = [];
      for (let i = 0; i < n; i++) {
        const r = exec(rest);
        if (!r) return null;
        results.push(r);
      }
      return {
        command: line,
        text: results.map((r, i) => `#${i + 1}\n${r.text}`).join('\n\n'),
        critical: results.some((r) => r.critical),
        fumble: results.some((r) => r.fumble),
        repeat: results,
      };
    }

    const res = execCore(first);
    if (!res) return null;
    return Object.assign({ command: first, system: SYSTEM_NAME }, res);
  }

  /** ダイスコマンドとして解釈できるか（実際の乱数は使わない） */
  function isCommand(line) {
    const saved = rng;
    rng = () => 1;
    try {
      return !!exec(line);
    } finally {
      rng = saved;
    }
  }

  global.Dice = {
    exec,
    isCommand,
    toHalfWidth,
    evalArithString: (s) => {
      try {
        return evalArithString(toHalfWidth(s).toUpperCase(), 'floor');
      } catch (e) {
        return null;
      }
    },
    SYSTEM_NAME,
    _setRng(fn) {
      rng = fn;
    },
    _rates: RATES,
  };
})(typeof window !== 'undefined' ? window : globalThis);
