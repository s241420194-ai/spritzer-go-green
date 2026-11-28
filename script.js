/* Spritzer Go Green – Your Choice, Our Future
   Click-to-advance interactive video (vanilla JS). */

// ---------- 1. Flow ----------
// step = position on the progress bar (6 steps; 4A and 4B share step 4).
const SCENES = {
  scene1:  { src: "videos/scene1.mp4",  step: 1, title: "The Beginning",    next: "scene2" },
  scene2:  { src: "videos/scene2.mp4",  step: 2, title: "The Problem",      next: "scene3" },
  scene3:  { src: "videos/scene3.mp4",  step: 3, title: "Make Your Choice", choice: true },
  scene4A: { src: "videos/scene4A.mp4", step: 4, title: "Throw It Away",    next: "scene5A" },
  scene4B: { src: "videos/scene4B.mp4", step: 4, title: "Recycle It",       next: "scene5A" },
  scene5A: { src: "videos/scene5A.mp4", step: 5, title: "A Better Future",  next: "scene5B" },
  scene5B: { src: "videos/scene5B.mp4", step: 6, title: "Campaign Ending",  final: true }
};
const TOTAL_STEPS = 6;
const STEP_LABELS = ["Begin", "Problem", "Choice", "Impact", "Future", "Finale"];

// Floating bubbles in the background
const bubbleBox = document.getElementById("bubbles");
for (let i = 0; i < 16; i++) {
  const b = document.createElement("span"), s = 8 + Math.random() * 34;
  b.style.cssText = `width:${s}px;height:${s}px;left:${Math.random() * 100}%;--dx:${(Math.random() - .5) * 120}px;` +
    `animation-duration:${9 + Math.random() * 12}s;animation-delay:${-Math.random() * 15}s`;
  bubbleBox.appendChild(b);
}

// ---------- 2. Elements ----------
const $ = (id) => document.getElementById(id);
const video = $("video");
const startScreen = $("startScreen"), choiceScreen = $("choiceScreen");
const nextWrap = $("nextWrap"), endWrap = $("endWrap"), playWrap = $("playWrap");
const errorMsg = $("errorMsg"), musicBtn = $("musicBtn"), musicLabel = $("musicLabel"), cover = $("cover");
const progress = $("progress"), progressText = $("progressText"), progressSteps = $("progressSteps");

const show = (el) => el.classList.remove("hidden");
const hide = (el) => el.classList.add("hidden");
let current = null;

// Build the progress bar once
for (let i = 1; i <= TOTAL_STEPS; i++) {
  const li = document.createElement("li");
  li.innerHTML = `<i></i><span>${STEP_LABELS[i - 1]}</span>`;
  progressSteps.appendChild(li);
}

function updateProgress(step, title) {
  progressText.textContent = `Video ${step} of ${TOTAL_STEPS} – ${title}`;
  [...progressSteps.children].forEach((li, i) => {
    li.className = i + 1 < step ? "done" : i + 1 === step ? "now" : "";
  });
}

// ---------- 3. Playing a scene ----------
function hideAllButtons() {
  [choiceScreen, nextWrap, endWrap, playWrap, errorMsg].forEach(hide);
}

function playScene(key) {
  current = key;
  const scene = SCENES[key];
  hide(startScreen); hideAllButtons();
  show(progress); updateProgress(scene.step, scene.title);

  video.classList.remove("visible");           // fade out, then load the new video
  cover.classList.add("on");                   // water ripple transition
  video.src = scene.src;
  video.load();
  const p = video.play();
  if (p) p.catch(() => { cover.classList.remove("on"); show(playWrap); });        // playback blocked -> manual Play button
}

video.addEventListener("playing", () => { video.classList.add("visible"); cover.classList.remove("on"); });

// When a video ends, show ONLY the button(s) for that scene. Never auto-advance.
video.addEventListener("ended", () => {
  const scene = SCENES[current];
  if (scene.choice) show(choiceScreen);
  else if (scene.final) show(endWrap);
  else show(nextWrap);
});

video.addEventListener("error", () => {
  if (!current) return;
  cover.classList.remove("on");
  errorMsg.textContent = `Cannot load ${SCENES[current].src} – check the file name, the videos folder, and that it is MP4 (H.264).`;
  show(errorMsg);
});

// ---------- 4. Buttons ----------
$("startBtn").addEventListener("click", () => { startMusic(); playScene("scene1"); });
$("nextBtn").addEventListener("click", () => playScene(SCENES[current].next));
$("throwBtn").addEventListener("click", () => playScene("scene4A"));
$("recycleBtn").addEventListener("click", () => playScene("scene4B"));
$("playBtn").addEventListener("click", () => { hide(playWrap); video.play(); });

$("againBtn").addEventListener("click", () => {      // back to the Start page
  video.pause(); video.classList.remove("visible"); video.removeAttribute("src"); video.load();
  current = null;
  cover.classList.remove("on");
  hideAllButtons(); hide(progress); hide(musicBtn);
  stopMusic();
  show(startScreen);
});

// ---------- 5. Instrumental background music (generated, no file needed) ----------
let ctx = null, master = null, musicOn = true, timer = null, nextChordTime = 0, chordIndex = 0;
const CHORDS = [                       // calm Cmaj7 – Am7 – Fmaj7 – G6
  [130.81, 196.00, 246.94, 329.63],
  [110.00, 164.81, 261.63, 329.63],
  [87.31, 174.61, 220.00, 329.63],
  [98.00, 196.00, 246.94, 329.63]
];
const PENTA = [523.25, 587.33, 659.25, 783.99, 880.00];
const CHORD_LEN = 6;

function tone(freq, t, dur, type, vol, dest) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(1.5, dur / 3));
  g.gain.linearRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest);
  o.start(t); o.stop(t + dur + 0.05);
}

function scheduleMusic() {
  while (nextChordTime < ctx.currentTime + 8) {
    const t = nextChordTime, chord = CHORDS[chordIndex % CHORDS.length];
    chord.forEach((f) => tone(f, t, CHORD_LEN + 1.5, "sine", 0.07, master));
    for (let i = 0; i < 4; i++) {                       // soft "water drop" notes
      const f = PENTA[Math.floor(Math.random() * PENTA.length)];
      tone(f, t + 0.8 + i * 1.4, 1.6, "triangle", 0.05, master);
    }
    nextChordTime += CHORD_LEN; chordIndex++;
  }
}

function startMusic() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0;
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1800;
    master.connect(lp); lp.connect(ctx.destination);
  }
  ctx.resume();
  nextChordTime = ctx.currentTime + 0.1; chordIndex = 0;
  scheduleMusic(); clearInterval(timer); timer = setInterval(scheduleMusic, 1000);
  master.gain.linearRampToValueAtTime(musicOn ? 0.8 : 0, ctx.currentTime + 2);
  show(musicBtn);
}

function stopMusic() {
  if (!ctx) return;
  clearInterval(timer);
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
}

musicBtn.addEventListener("click", () => {
  musicOn = !musicOn;
  musicLabel.textContent = musicOn ? "Music On" : "Music Off";
  musicBtn.setAttribute("aria-pressed", String(musicOn));
  if (ctx) {
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.linearRampToValueAtTime(musicOn ? 0.8 : 0, ctx.currentTime + 0.4);
  }
});
