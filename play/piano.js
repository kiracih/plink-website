/* PlinkPiano: a playable on-screen piano for plinkpiano.com.
   Click, touch (multi-touch, slide across keys) or the computer keyboard. No libraries, no MIDI yet.
   Sound: Salamander Grand Piano samples (CC BY 3.0), see samples/ATTRIBUTION.md.

   const sampler = new PlinkSampler("/play/samples/");
   const piano = new PlinkPiano(el, { low: 60, high: 76, sampler, onDown: m => {}, onUp: m => {} });
   piano.setNext(64); piano.flash(64, "hit" | "wrong"); */
(function () {
  "use strict";
  const NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  const isBlack = m => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
  const noteName = m => NAMES[m % 12] + (Math.floor(m / 12) - 1);

  /* Computer keys by physical position (e.code), in semitones from the keyboard's base C. */
  const KEYMAP = { KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9,
    KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16, Quote: 17 };
  const KEYCAP = { KeyA: "A", KeyW: "W", KeyS: "S", KeyE: "E", KeyD: "D", KeyF: "F", KeyT: "T", KeyG: "G", KeyY: "Y",
    KeyH: "H", KeyU: "U", KeyJ: "J", KeyK: "K", KeyO: "O", KeyL: "L", KeyP: "P", Semicolon: ";", Quote: "'" };

  class PlinkSampler {
    constructor(base) { this.base = base; this.ctx = null; this.bufs = {}; this.loads = {}; this.voices = {}; }

    /* Call from a user gesture (browsers start audio only after a tap or key). */
    unlock() {
      if (!this.ctx) {
        // Safari 17+: play through the iPhone's silent switch, like a music app.
        try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) { /* older browsers */ }
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC({ latencyHint: "interactive" });
        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.value = -14; comp.ratio.value = 4;
        this.out = this.ctx.createGain(); this.out.gain.value = 0.85;
        this.out.connect(comp); comp.connect(this.ctx.destination);
      }
      if (this.ctx.state !== "running") this.ctx.resume();
      return this.ctx;
    }

    get now() { return this.ctx ? this.ctx.currentTime : 0; }

    /* Samples sit every minor third (C, D♯, F♯, A); the nearest is pitched by at most a semitone. */
    static nearest(m) { const r = m % 3; return r === 0 ? m : r === 1 ? m - 1 : m + 1; }

    load(m) {
      const s = PlinkSampler.nearest(m);
      if (this.loads[s]) return this.loads[s];
      const file = { 0: "C", 3: "Ds", 6: "Fs", 9: "A" }[s % 12] + (Math.floor(s / 12) - 1) + ".mp3";
      this.loads[s] = fetch(this.base + file).then(r => r.arrayBuffer())
        .then(a => new Promise((ok, no) => this.unlock().decodeAudioData(a, ok, no)))
        .then(b => (this.bufs[s] = b)).catch(() => null);
      return this.loads[s];
    }

    preload(notes) { return Promise.all([...new Set(notes)].map(m => this.load(m))); }

    /* Start a note now or at `when` (AudioContext time); `dur` seconds, or until stop(id). */
    play(m, { vel = 0.8, when = 0, dur = 0, id = m } = {}) {
      const ctx = this.unlock(); const s = PlinkSampler.nearest(m); const buf = this.bufs[s];
      if (!buf) { this.load(m).then(() => { if (this.bufs[s] && !dur) this.play(m, { vel, id }); }); return; }
      if (this.voices[id]) this.stop(id);
      const t = Math.max(when, ctx.currentTime);
      const src = ctx.createBufferSource(); src.buffer = buf; src.playbackRate.value = Math.pow(2, (m - s) / 12);
      const g = ctx.createGain(); g.gain.setValueAtTime(vel, t);
      src.connect(g); g.connect(this.out); src.start(t);
      const voice = { src, g };
      if (dur) { this.release(voice, t + dur); } else { this.voices[id] = voice; }
    }

    stop(id) { const v = this.voices[id]; if (v) { delete this.voices[id]; this.release(v, this.ctx.currentTime); } }

    release(v, t) { v.g.gain.setTargetAtTime(0, t, 0.09); try { v.src.stop(t + 1.2); } catch (e) { /* already stopped */ } }

    /* A soft count-in tick. */
    click(when, accent) {
      const ctx = this.unlock(); const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = accent ? 1760 : 1320; g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(accent ? 0.35 : 0.22, when + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.08);
      o.connect(g); g.connect(this.out); o.start(when); o.stop(when + 0.1);
    }
  }

  class PlinkPiano {
    constructor(el, opts = {}) {
      this.el = el; this.sampler = opts.sampler; this.onDown = opts.onDown || (() => {}); this.onUp = opts.onUp || (() => {});
      this.kbBase = opts.kbBase || 60; this.down = new Set(); this.byPointer = {}; this.next = null; this.enabled = true;
      this.showKeys = opts.showKeys !== undefined ? opts.showKeys : !matchMedia("(hover: none)").matches;
      el.classList.add("pp"); el.setAttribute("role", "group"); el.setAttribute("aria-label", "Piano keyboard");
      this.setRange(opts.low || 60, opts.high || 72);
      this.bindPointer(); this.bindKeys();
    }

    /* low and high are snapped to white keys. */
    setRange(low, high) {
      while (isBlack(low)) low--; while (isBlack(high)) high++;
      this.low = low; this.high = high; this.render();
    }

    render() {
      const el = this.el; el.innerHTML = ""; this.keys = {}; this.pos = {};
      const whites = []; for (let m = this.low; m <= this.high; m++) if (!isBlack(m)) whites.push(m);
      const w = 1 / whites.length; const caps = {};
      for (const code in KEYMAP) caps[this.kbBase + KEYMAP[code]] = KEYCAP[code];
      whites.forEach((m, i) => { this.pos[m] = { x: i * w, w, black: false }; });
      for (let m = this.low; m <= this.high; m++) {
        if (isBlack(m)) this.pos[m] = { x: this.pos[m - 1].x + w * 0.68, w: w * 0.64, black: true };
      }
      const make = m => {
        const p = this.pos[m]; const k = document.createElement("div");
        k.className = "pp-key " + (p.black ? "pp-black" : "pp-white"); k.dataset.m = m;
        k.style.left = (p.x * 100) + "%"; k.style.width = (p.w * 100) + "%";
        k.setAttribute("aria-label", noteName(m));
        let html = "";
        if (this.showKeys && caps[m]) html += `<span class="pp-cap">${caps[m]}</span>`;
        if (!p.black && m % 12 === 0) html += `<span class="pp-name">${noteName(m)}</span>`;
        k.innerHTML = html; el.appendChild(k); this.keys[m] = k;
      };
      whites.forEach(make);
      for (let m = this.low; m <= this.high; m++) if (isBlack(m)) make(m);
      if (this.next != null) this.setNext(this.next);
    }

    /* Horizontal place of a note as fractions of the keyboard width, or null if off the keyboard. */
    keyX(m) { return this.pos[m] || null; }

    press(m, vel) {
      if (!this.enabled || this.down.has(m)) return;
      this.down.add(m); const k = this.keys[m]; if (k) k.classList.add("is-down");
      if (this.sampler) this.sampler.play(m, { vel: vel || 0.8, id: "k" + m });
      this.onDown(m);
    }

    release(m) {
      if (!this.down.has(m)) return;
      this.down.delete(m); const k = this.keys[m]; if (k) k.classList.remove("is-down");
      if (this.sampler) this.sampler.stop("k" + m);
      this.onUp(m);
    }

    releaseAll() { [...this.down].forEach(m => this.release(m)); this.byPointer = {}; }

    /* Outline the key to play next (the app's live keys), or clear with null. */
    setNext(m) {
      if (this.next != null && this.keys[this.next]) this.keys[this.next].classList.remove("is-next");
      this.next = m; if (m != null && this.keys[m]) this.keys[m].classList.add("is-next");
    }

    /* Gold for a right note, orange for a wrong one, briefly. */
    flash(m, kind) {
      const k = this.keys[m]; if (!k) return; const cls = kind === "wrong" ? "is-wrong" : "is-hit";
      k.classList.remove("is-hit", "is-wrong"); void k.offsetWidth; k.classList.add(cls);
      clearTimeout(k._t); k._t = setTimeout(() => k.classList.remove(cls), 320);
    }

    noteAt(x, y) { const k = document.elementFromPoint(x, y); const key = k && k.closest && k.closest(".pp-key"); return key && this.el.contains(key) ? +key.dataset.m : null; }

    bindPointer() {
      const el = this.el;
      const down = e => {
        if (e.button > 0) return; e.preventDefault();
        const m = this.noteAt(e.clientX, e.clientY); if (m == null) return;
        if (this.sampler) this.sampler.unlock();
        this.byPointer[e.pointerId] = m; this.press(m);
      };
      const move = e => {
        if (!(e.pointerId in this.byPointer)) return;
        const m = this.noteAt(e.clientX, e.clientY); const was = this.byPointer[e.pointerId];
        if (m === was) return;
        if (was != null && !Object.entries(this.byPointer).some(([id, n]) => n === was && +id !== e.pointerId)) this.release(was);
        this.byPointer[e.pointerId] = m; if (m != null) this.press(m);
      };
      const up = e => {
        if (!(e.pointerId in this.byPointer)) return;
        const was = this.byPointer[e.pointerId]; delete this.byPointer[e.pointerId];
        if (was != null && !Object.values(this.byPointer).includes(was)) this.release(was);
      };
      el.addEventListener("pointerdown", down);
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
      el.addEventListener("contextmenu", e => e.preventDefault());
      // iOS: stop double-tap zoom, the text-selection loupe and the long-press menu on the keys.
      el.addEventListener("touchstart", e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
      el.addEventListener("touchmove", e => { if (e.cancelable) e.preventDefault(); }, { passive: false });
      el.addEventListener("dblclick", e => e.preventDefault());
      el.addEventListener("selectstart", e => e.preventDefault());
      window.addEventListener("blur", () => this.releaseAll());
    }

    bindKeys() {
      const skip = e => e.metaKey || e.ctrlKey || e.altKey || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName));
      window.addEventListener("keydown", e => {
        if (skip(e) || !(e.code in KEYMAP)) return;
        e.preventDefault(); if (e.repeat) return;
        if (this.sampler) this.sampler.unlock();
        this.press(this.kbBase + KEYMAP[e.code]);
      });
      window.addEventListener("keyup", e => { if (e.code in KEYMAP) this.release(this.kbBase + KEYMAP[e.code]); });
    }

    /* The computer key for a note, for labels ("" if none). */
    capFor(m) { for (const c in KEYMAP) if (this.kbBase + KEYMAP[c] === m) return KEYCAP[c]; return ""; }
  }

  window.PlinkPiano = PlinkPiano; window.PlinkSampler = PlinkSampler; window.PlinkPiano.noteName = noteName;
})();
