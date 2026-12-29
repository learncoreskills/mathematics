// Dev-only sound for the playground: short feedback tones and read-aloud of the prompt.
// Playground only; activities stay silent in the shipped build.

let ctx: AudioContext | undefined;

/** Short rising chime for a correct answer, a low two-note drop for a wrong one. */
export function playTone(kind: "correct" | "wrong") {
  try {
    ctx ??= new AudioContext();
    const now = ctx.currentTime;
    const notes = kind === "correct" ? [523.25, 659.25, 783.99] : [220, 185];
    notes.forEach((freq, i) => {
      const start = now + i * 0.12;
      const osc = ctx!.createOscillator();
      const gain = ctx!.createGain();
      osc.type = kind === "correct" ? "sine" : "triangle";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.2, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
      osc.connect(gain).connect(ctx!.destination);
      osc.start(start);
      osc.stop(start + 0.22);
    });
  } catch {
    // No audio output in this browser: stay silent.
  }
}

/** Reads the question aloud with the browser's speech voice. */
export function speak(text: string, lang: "en" | "fr") {
  try {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === "fr" ? "fr-FR" : "en-GB";
    window.speechSynthesis.speak(utterance);
  } catch {
    // Speech unavailable: stay silent.
  }
}
