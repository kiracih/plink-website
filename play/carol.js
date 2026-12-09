/* A carol play-along on the PlinkPiano: falling notes, live keys and a result, like Plink's Challenges.
   The song comes from <script type="application/json" id="song">: {title, meter, rungs, right, left},
   notes as [midi, start beat, beats], the same arrangement as the app's challenge. Nothing leaves the page. */
(function () {
  "use strict";
  const $ = s => document.querySelector(s);
  const song = JSON.parse($("#song").textContent);
  const stage = $("#stage"), lane = $("#lane"), canvas = lane.querySelector("canvas"), g = canvas.getContext("2d");
  const startPanel = $("#start"), resultPanel = $("#result");
  const sampler = new PlinkSampler(stage.dataset.samples);
  const right = song.right.map(([m, b, d], i) => ({ i, m, b, d, state: null, off: 0 }));
  const left = song.left.map(([m, b, d]) => ({ m, b, d, done: false }));
  const lowNote = Math.min(...song.right.map(n => n[0])), highNote = Math.max(...song.right.map(n => n[0]));
  const lastBeat = Math.max(...song.right.map(n => n[1] + n[2]));
  const bars = Math.ceil(lastBeat / song.meter);

  let mode = "learn", bpm = song.rungs[1] || song.rungs[0], bass = true;
  let playing = false, t0 = 0, songT = 0, lastFrame = 0, nextIdx = 0, wrong = 0, startedAt = 0, endAt = 0, raf = 0;
  const spb = () => 60 / bpm;
  // Learn mode moves at a gentle 60 BPM between notes and waits on each one.
  const learnSpb = 1;

  const piano = new PlinkPiano($("#keys"), { sampler, kbBase: 60, onDown: noteOn });
  sampler.preload([...song.right.map(n => n[0]), ...song.left.map(n => n[0])]);

  /* Fit as many white keys as there is room for (about 44 px each), around the melody. */
  function fitKeys() {
    const w = $("#keys").clientWidth || 600;
    const whites = Math.max(8, Math.min(22, Math.floor(w / 44)));
    const W = [0, 2, 4, 5, 7, 9, 11];
    const whiteList = []; for (let m = 36; m <= 96; m++) if (W.includes(m % 12)) whiteList.push(m);
    const lo = whiteList.indexOf(lowNote - (W.includes(lowNote % 12) ? 0 : 1));
    const hi = whiteList.indexOf(highNote + (W.includes(highNote % 12) ? 0 : 1));
    const need = hi - lo + 1; const extra = Math.max(0, whites - need);
    let a = lo - Math.floor(extra / 2), b = a + Math.max(whites, need) - 1;
    // Keep C at the left edge when we can: it reads like a real keyboard.
    while (a > 0 && whiteList[a] % 12 !== 0 && whiteList[a] > lowNote - 12) { a--; b--; }
    if (b < hi) b = hi;
    piano.setRange(whiteList[Math.max(0, a)], whiteList[Math.min(whiteList.length - 1, b)]);
    resize();
  }

  function resize() {
    const r = lane.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
  }

  /* Seconds from the song's start to a beat. Learn mode spaces notes at 60 BPM. */
  const beatSec = b => b * (mode === "learn" ? learnSpb : spb());

  function noteOn(m) {
    if (!playing) return;
    if (mode === "learn") {
      const n = right[nextIdx];
      if (n && m === n.m) {  // early is fine in Learn: the song jumps ahead to the note
        n.state = "on"; nextIdx++; songT = Math.max(songT, beatSec(n.b)); piano.flash(m, "hit"); setNext();
      } else { wrong++; piano.flash(m, "wrong"); }
      return;
    }
    const win = Math.max(0.3, spb() * 0.5), tight = Math.max(0.1, spb() * 0.18);
    let best = null;
    for (const n of right) {
      if (n.state || n.m !== m) continue;
      const off = songT - beatSec(n.b);
      if (Math.abs(off) <= win && (!best || Math.abs(off) < Math.abs(best.off))) best = { n, off };
      if (beatSec(n.b) - songT > win) break;
    }
    if (best) { best.n.state = Math.abs(best.off) <= tight ? "on" : "off"; best.n.off = best.off; piano.flash(m, "hit"); }
    else { wrong++; piano.flash(m, "wrong"); }
  }

  function setNext() {
    const n = right.find(x => !x.state);
    piano.setNext(n ? n.m : null);
    const k = n && piano.keys[n.m]; if (k) k.classList.toggle("pulse", mode === "learn");
  }

  function start() {
    document.documentElement.classList.add("no-gestures");
    sampler.unlock();
    right.forEach(n => { n.state = null; n.off = 0; }); left.forEach(n => (n.done = false));
    nextIdx = 0; wrong = 0; playing = true;
    startPanel.hidden = true; resultPanel.hidden = true;
    stage.classList.add("is-playing");
    if (window.innerHeight < 520 || (window.innerWidth < 900 && matchMedia("(orientation: landscape)").matches)) {
      stage.classList.add("fill"); requestAnimationFrame(fitKeys);
    } else stage.classList.remove("fill");
    const lead = mode === "learn" ? 1.5 : song.meter * spb();
    t0 = sampler.now + lead + 0.1; songT = -lead; lastFrame = performance.now(); startedAt = Date.now();
    if (mode === "tempo") for (let i = 0; i < song.meter; i++) sampler.click(t0 - lead + i * spb(), i === 0);
    $("#title").textContent = song.title + (mode === "tempo" ? " · " + bpm + " BPM" : " · Learn");
    $("#hint").textContent = mode === "learn" ? "Plink waits for each note. Play the outlined key." : "Count in: 1, 2, 3, 4. Play the notes as they reach the line.";
    setNext(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
    track("start");
  }

  function stop(keepFill) {
    playing = false; cancelAnimationFrame(raf); piano.setNext(null); piano.releaseAll();
    stage.classList.remove("is-playing");
    if (!keepFill || !stage.classList.contains("fill")) { stage.classList.remove("fill"); document.documentElement.classList.remove("no-gestures"); } requestAnimationFrame(fitKeys);
  }

  function tick(now) {
    const dt = Math.min(0.1, (now - lastFrame) / 1000); lastFrame = now;
    if (mode === "tempo") songT = sampler.now - t0;
    else {
      const n = right[nextIdx]; const cap = n ? beatSec(n.b) : Infinity;
      songT = Math.min(songT + dt, cap);
      if (n && songT >= cap) piano.keys[n.m] && piano.keys[n.m].classList.add("pulse");
    }
    // Missed notes (tempo mode): past the window and never played.
    if (mode === "tempo") {
      const win = Math.max(0.3, spb() * 0.5);
      for (const n of right) { if (n.state) continue; if (songT - beatSec(n.b) > win) n.state = "miss"; else break; }
      setNext();
    }
    // The left hand plays along by itself.
    for (const n of left) {
      if (n.done || songT < beatSec(n.b)) continue;
      n.done = true; if (bass) sampler.play(n.m, { vel: 0.42, dur: Math.min(beatSec(n.d), 4) });
    }
    const beat = Math.max(0, songT / (mode === "learn" ? learnSpb : spb()));
    $("#bar").textContent = "Bar " + Math.min(bars, Math.floor(beat / song.meter) + 1) + " of " + bars;
    $("#prog").style.width = (Math.min(1, beat / lastBeat) * 100) + "%";
    draw();
    const done = mode === "learn" ? nextIdx >= right.length && songT >= beatSec(right[right.length - 1].b) + 1.2 : songT > beatSec(lastBeat) + 0.6;
    if (mode === "learn" && nextIdx >= right.length) songT += dt; // let the last note ring down
    if (done) { stop(true); showResult(); return; }
    raf = requestAnimationFrame(tick);
  }

  function draw() {
    const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return;
    g.clearRect(0, 0, W, H);
    const view = mode === "learn" ? 4 : Math.max(2.6, 6 * spb());   // seconds visible above the line
    const pps = H / view;
    // Octave lines at each C, like the app.
    g.fillStyle = "rgba(243,242,255,.07)";
    for (let m = piano.low; m <= piano.high; m++) if (m % 12 === 0 && m !== piano.low) { const p = piano.keyX(m); g.fillRect(Math.round(p.x * W), 0, 1, H); }
    // Bar lines across.
    const bs = mode === "learn" ? learnSpb : spb();
    for (let b = 0; b <= lastBeat; b += song.meter) {
      const y = H - (b * bs - songT) * pps; if (y < 0 || y > H) continue;
      g.fillRect(0, Math.round(y), W, 1);
    }
    const draws = [[right, false]];  // the left hand plays by itself, so only the melody falls
    for (const [list, isBass] of draws) {
      for (const n of list) {
        const p = piano.keyX(n.m); if (!p) continue;
        const y0 = H - (beatSec(n.b) - songT) * pps; const h = Math.max(10, beatSec(n.d) * pps - 4);
        if (y0 < -4 || y0 - h > H) continue;
        const x = p.x * W + 3, w = p.w * W - 6;
        let fill = "#7C9BFF";
        if (isBass) fill = "rgba(180,179,214,.22)";
        else if (n.state === "on") fill = "#FFC93C";
        else if (n.state === "off") fill = "#FFE08A";
        else if (n.state === "miss") fill = "#33325F";
        g.fillStyle = fill; roundRect(x, y0 - h, w, h, Math.min(8, w / 3)); g.fill();
        if (!isBass && !n.state && h > 22 && w > 16) {
          const label = piano.showKeys ? piano.capFor(n.m) : PlinkPiano.noteName(n.m).replace(/\d+$/, "");
          g.fillStyle = "#14132B"; g.font = "900 " + Math.min(16, w * 0.5) + "px Nunito, ui-rounded, system-ui"; g.textAlign = "center";
          g.fillText(label, x + w / 2, y0 - 7);
        }
      }
    }
  }

  function roundRect(x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  function showResult() {
    const total = right.length, on = right.filter(n => n.state === "on").length, off = right.filter(n => n.state === "off").length;
    const miss = total - on - off, hitPct = Math.round((on + off) / total * 100);
    const r = resultPanel;
    const secs = Math.round((Date.now() - startedAt) / 1000);
    let stars, head, line, chips;
    if (mode === "learn") {
      stars = wrong <= 2 ? 3 : wrong <= 8 ? 2 : 1; head = "You played it!";
      line = `All ${total} notes, ${wrong === 0 ? "no wrong keys" : wrong + " wrong key" + (wrong === 1 ? "" : "s")}, in ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}.`;
      chips = [["gold", total + " notes"], [wrong ? "orange" : "", wrong + " wrong keys"]];
    } else {
      const onPct = (on + off) ? on / (on + off) : 0;
      const cleared = hitPct >= 80;
      stars = !cleared ? 0 : hitPct >= 98 && onPct >= 0.9 ? 3 : hitPct >= 95 && onPct >= 0.75 ? 2 : 1;
      head = cleared ? "Cleared!" : "Getting closer";
      const nextRung = song.rungs.find(x => x > bpm);
      line = cleared ? (nextRung ? `${hitPct}% of the notes. Ready for ${nextRung} BPM?` : `${hitPct}% of the notes at the top tempo.`)
        : `${hitPct}% of the notes. Learn mode or a slower tempo helps.`;
      chips = [["gold", on + " on time"], ["butter", off + " early or late"], ["", miss + " missed"]];
      if (wrong) chips.push(["orange", wrong + " wrong keys"]);
    }
    r.querySelector(".eyebrow").textContent = song.title + (mode === "tempo" ? " · " + bpm + " BPM" : " · Learn");
    r.querySelector("h2").textContent = head;
    r.querySelector(".stars").innerHTML = [0, 1, 2].map(i => `<span class="${i < stars ? "on" : ""}">★</span>`).join("");
    r.querySelector(".stars").setAttribute("aria-label", stars + " of 3 stars");
    r.querySelector(".line").textContent = line;
    r.querySelector(".chips").innerHTML = chips.map(([c, t]) => `<span class="chip ${c}">${t}</span>`).join("");
    r.querySelector(".strip").innerHTML = right.map(n => `<i class="${n.state === "on" ? "" : n.state === "off" ? "off" : "miss"}"></i>`).join("");
    const nextRung = song.rungs.find(x => x > bpm);
    const primary = r.querySelector("[data-act=next]");
    if (mode === "learn") { primary.textContent = "Play it at " + song.rungs[0] + " BPM"; primary.dataset.bpm = song.rungs[0]; }
    else if (hitPct >= 80 && nextRung) { primary.textContent = "Try " + nextRung + " BPM"; primary.dataset.bpm = nextRung; }
    else { primary.textContent = "Again at " + bpm; primary.dataset.bpm = bpm; }
    resultPanel.hidden = false; r.querySelector("h2").focus();
    track(mode === "learn" ? "learn-done" : "tempo-done-" + bpm);
  }

  /* No analytics on this site. Kept as a no-op hook so events can be wired later with the owner's OK. */
  function track() {}

  // Controls
  function setMode(m) {
    mode = m;
    document.querySelectorAll("#start .seg button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.mode === m)));
    $("#ladder").hidden = m !== "tempo"; draw();
  }
  function setBpm(v) { bpm = +v; document.querySelectorAll("#ladder .rung").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.bpm === bpm))); }
  $("#ladder").innerHTML = song.rungs.map(v => `<button class="rung" type="button" data-bpm="${v}" aria-pressed="false">${v}</button>`).join("");
  document.querySelectorAll("#start .seg button").forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));
  document.querySelectorAll("#ladder .rung").forEach(b => b.addEventListener("click", () => setBpm(b.dataset.bpm)));
  $("#bass").addEventListener("change", e => (bass = e.target.checked));
  $("#go").addEventListener("click", start);
  $("#stop").addEventListener("click", () => { if (playing) { stop(); startPanel.hidden = false; } });
  resultPanel.querySelector("[data-act=next]").addEventListener("click", e => { setMode("tempo"); setBpm(e.target.dataset.bpm); start(); });
  resultPanel.querySelector("[data-act=again]").addEventListener("click", () => {
    resultPanel.hidden = true; startPanel.hidden = false; stage.classList.remove("fill"); document.documentElement.classList.remove("no-gestures"); requestAnimationFrame(fitKeys);
  });
  const share = resultPanel.querySelector(".share");
  share.addEventListener("click", async () => {
    const data = { title: "Play " + song.title + " on piano", text: "I just played " + song.title + " on a piano in my browser. Your turn:", url: location.href.split("#")[0] };
    try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(data.url); share.textContent = "Link copied"; } } catch (e) { /* cancelled */ }
  });
  window.addEventListener("keydown", e => {
    if ((e.code === "Space" || e.code === "Enter") && !playing && !startPanel.hidden && document.activeElement === document.body) { e.preventDefault(); start(); }
    if (e.code === "Escape" && playing) { stop(); startPanel.hidden = false; }
  });
  window.addEventListener("resize", () => requestAnimationFrame(fitKeys));
  // Pinch zoom (Safari gesture events) and double-tap zoom anywhere on the stage.
  ["gesturestart", "gesturechange"].forEach(t => stage.addEventListener(t, e => e.preventDefault()));
  let lastTap = 0;
  stage.addEventListener("touchend", e => { const now = Date.now(); if (now - lastTap < 350 && e.cancelable && !e.target.closest("a, button, input, label")) e.preventDefault(); lastTap = now; }, { passive: false });
  setMode("learn"); setBpm(song.rungs[0]); fitKeys();
  if (document.fonts) document.fonts.ready.then(draw);
})();
