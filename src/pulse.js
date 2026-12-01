// Original timing sketch. A pair of metal knocks moves from the bike to the quay.
export function playPulse(onEnd) {
  const ac = new AudioContext(),
    master = ac.createGain();
  master.gain.value = 0.31;
  master.connect(ac.destination);
  let stopped = false,
    timer;
  const finish = () => {
    if (stopped) return;
    stopped = true;
    clearTimeout(timer);
    ac.close().catch(() => {});
    onEnd();
  };
  const tone = (at, hz, to, length, volume, pan = 0, wave = "sine") => {
    const o = ac.createOscillator(),
      g = ac.createGain(),
      stereo = ac.createStereoPanner();
    o.type = wave;
    o.frequency.setValueAtTime(hz, at);
    o.frequency.exponentialRampToValueAtTime(to, at + length);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(volume, at + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, at + length);
    stereo.pan.value = pan;
    o.connect(g).connect(stereo).connect(master);
    o.start(at);
    o.stop(at + length + 0.01);
  };
  const base = ac.currentTime + 0.09,
    beat = 60 / 144;
  const knock = (n, pan) => {
    for (const d of [0, 0.122])
      for (const [hz, vol] of [
        [760, 0.2],
        [1727, 0.08],
        [2491, 0.045],
      ])
        tone(base + n * beat + d, hz, hz * 0.96, 0.115, vol, pan);
  };
  for (const [n, pan] of [
    [0, -0.52],
    [4, -0.52],
    [8, 0.24],
    [12, 0.68],
    [16, -0.42],
  ])
    knock(n, pan);
  for (const n of [4, 6, 8, 9.5, 10, 12, 16, 17.5, 18, 19])
    tone(base + n * beat, 112, 42, 0.2, 0.72);
  for (const n of [6, 10, 18])
    tone(base + n * beat, 250, 123, 0.12, 0.19, 0.09, "triangle");
  for (const [n, hz] of [
    [8, 73.42],
    [9.5, 82.41],
    [12, 73.42],
    [16, 98],
    [18, 87.31],
  ])
    tone(base + n * beat, hz, hz * 0.998, 0.22, 0.22, 0, "triangle");
  tone(base + 16 * beat, 360, 80, 0.28, 0.37);
  tone(base + 19.5 * beat, 1090, 1070, 0.41, 0.2, 0.48);
  ac.resume().catch(finish);
  timer = setTimeout(finish, 9100);
  return finish;
}
