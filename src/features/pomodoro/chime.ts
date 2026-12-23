const NOTES = [659.25, 880];
const SPACING = 0.22;
const LENGTH = 0.7;
const VOLUME = 0.2;

export function chime() {
  const context = new AudioContext();

  NOTES.forEach((frequency, index) => {
    const from = context.currentTime + index * SPACING;
    const oscillator = context.createOscillator();
    const gain = context.createGain();

    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(VOLUME, from);
    gain.gain.exponentialRampToValueAtTime(0.001, from + LENGTH);

    oscillator.connect(gain).connect(context.destination);
    oscillator.start(from);
    oscillator.stop(from + LENGTH);

    if (index === NOTES.length - 1) {
      oscillator.onended = () => void context.close();
    }
  });
}
