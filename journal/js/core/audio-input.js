// Workspace-local audio ownership. Display video is required by Chrome's picker,
// but only audio ever reaches the recorder/STT. No speaker monitoring/feedback.
export const liveAudio = stream => Boolean(stream?.getAudioTracks().some(t => t.readyState === 'live'));
export class AudioInputs {
  constructor({mediaDevices, AudioContext, notify = () => {}, onLost = () => {}} = {}) {
    this.mediaDevices = mediaDevices; this.AudioContext = AudioContext;
    this.notify = notify; this.onLost = onLost;
    this.mode = 'microphone'; this.deviceId = ''; this.display = null;
    this.mix = null; this.preview = null; this.generation = 0;
  }
  configure(mode, deviceId = '') {
    const next = mode === 'consultation' ? mode : 'microphone';
    if (this.mix) throw Error('Stopp opptaket før lydkilden endres.');
    this.generation++;
    this.stopPreview();
    if (next !== this.mode) this.releaseDisplay();
    this.mode = next; this.deviceId = deviceId;
  }
  async chooseDisplay() {
    if (!this.mediaDevices?.getDisplayMedia) throw Error('Denne nettleseren støtter ikke deling av samtalelyd.');
    const generation = ++this.generation;
    // Must be invoked directly from the user's click, before another await.
    const stream = await this.mediaDevices.getDisplayMedia({
      video: true, audio: {suppressLocalAudioPlayback: false},
      systemAudio: 'include', windowAudio: 'window', selfBrowserSurface: 'exclude',
    });
    if (generation !== this.generation) { this.stopTracks(stream); throw Error('Valg av samtalelyd ble avbrutt.'); }
    if (!liveAudio(stream)) {
      this.stopTracks(stream);
      throw Error('Ingen samtalelyd ble delt. Velg en lydkilde med «Del lyd». Telefon-lyd må støttes av Chrome/macOS; opptak er ikke startet.');
    }
    this.releaseDisplay(); this.display = stream;
    const lost = () => {
      if (this.display !== stream) return;
      this.releaseDisplay(); this.stopPreview();
      this.notify({message: 'Samtalelyden ble koblet fra. Opptaket fullføres; velg samtalelyd på nytt før neste opptak.'});
      this.onLost();
    };
    // Stopping screen/window sharing may end video first, even if audio lingers.
    stream.getTracks().forEach(track => track.addEventListener('ended', lost, {once: true}));
    this.notify({display: true, message: 'Samtalelyd valgt. Test begge lydkildene før opptak.'});
    return stream;
  }
  stopTracks(stream) { stream?.getTracks().forEach(t => { try { t.stop(); } catch {} }); }
  releaseDisplay() {
    const stream = this.display; this.display = null; this.stopTracks(stream);
    this.notify({display: false});
  }
  microphone(constraints = {}) {
    return this.mediaDevices.getUserMedia({audio: {...constraints,
      channelCount: 1, echoCancellation: true, autoGainControl: true, noiseSuppression: true,
      ...(this.deviceId ? {deviceId: {exact: this.deviceId}} : {}),
    }, video: false});
  }
  async acquire(operation, constraints = {}) {
    this.stopPreview();
    if (this.mode === 'consultation' && !liveAudio(this.display)) {
      throw Error('Velg samtalelyd under Innstillinger før du starter e-konsultasjon.');
    }
    let mic, graph;
    try {
      mic = await operation.wait(this.microphone(constraints), s => this.stopTracks(s));
      operation.check();
      if (!liveAudio(mic)) throw Error('Mikrofonen leverer ingen lydkanal.');
      const label = mic.getAudioTracks()[0].label || 'Valgt mikrofon';
      if (this.mode !== 'consultation') {
        // Keep ordinary capture unchanged except for explicit microphone choice.
        this.notify({microphone: label});
        mic.getAudioTracks().forEach(t => t.addEventListener('ended', () => this.onLost(), {once: true}));
        return mic;
      }
      if (!liveAudio(this.display)) throw Error('Samtalelyden ble koblet fra under oppstart.');
      graph = this.createGraph(mic, this.display);
      this.mix = graph;
      const track = graph.output.getAudioTracks()[0];
      const originalStop = track.stop.bind(track);
      let stopped = false;
      track.stop = () => {
        if (stopped) return; stopped = true; originalStop(); graph.close();
        if (this.mix === graph) this.mix = null;
      };
      await operation.wait(graph.context.resume(), () => track.stop());
      operation.check();
      mic.getAudioTracks().forEach(t => t.addEventListener('ended', () => this.onLost(), {once: true}));
      this.notify({microphone: label, display: true, message: 'E-konsultasjon: mikrofon og samtalelyd er koblet til. Kontroller lydnivåene.'});
      return graph.output;
    } catch (error) {
      graph?.close(); if (this.mix === graph) this.mix = null;
      this.stopTracks(mic); throw error;
    }
  }
  createGraph(mic, display) {
    if (!this.AudioContext) throw Error('Nettleseren støtter ikke lydmiksing.');
    const context = new this.AudioContext();
    const output = context.createMediaStreamDestination();
    output.channelCount = 1; output.channelCountMode = 'explicit';
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -3; limiter.knee.value = 0; limiter.ratio.value = 20;
    limiter.connect(output);
    const nodes = [];
    const meters = [];
    for (const stream of [mic, display].filter(Boolean)) {
      const source = context.createMediaStreamSource(stream);
      const gain = context.createGain(); gain.gain.value = 0.7;
      const meter = context.createAnalyser(); meter.fftSize = 1024;
      source.connect(meter); source.connect(gain); gain.connect(limiter);
      nodes.push(source, gain, meter); meters.push(meter);
    }
    let closed = false;
    return {context, output: output.stream, meters,
      close: () => {
        if (closed) return; closed = true;
        this.stopTracks(mic); this.stopTracks(output.stream);
        nodes.forEach(node => { try { node.disconnect(); } catch {} });
        try { limiter.disconnect(); } catch {}
        void context.close().catch(() => {});
      }};
  }
  async test() {
    if (this.mix) throw Error('Lydnivåene vises allerede under opptak.');
    this.stopPreview();
    if (this.mode === 'consultation' && !liveAudio(this.display)) throw Error('Velg samtalelyd først.');
    const generation = this.previewGeneration;
    const mic = await this.microphone();
    if (generation !== this.previewGeneration) { this.stopTracks(mic); return; }
    let graph;
    try {
      if (this.mode === 'consultation' && !liveAudio(this.display)) throw Error('Samtalelyden er koblet fra.');
      graph = this.createGraph(mic, this.mode === 'consultation' ? this.display : null);
      this.preview = graph; await graph.context.resume();
      if (generation !== this.previewGeneration) { graph.close(); return; }
      this.notify({microphone: mic.getAudioTracks()[0]?.label || 'Valgt mikrofon', message: 'Lydtest pågår lokalt i 30 sekunder. Ingen lyd sendes til transkripsjon.'});
      this.previewTimer = setTimeout(() => this.stopPreview(), 30000);
    } catch (error) { graph?.close(); this.stopTracks(mic); throw error; }
  }
  stopPreview() {
    this.previewGeneration = (this.previewGeneration || 0) + 1;
    clearTimeout(this.previewTimer); const graph = this.preview; this.preview = null;
    graph?.close();
  }
  levels() {
    const graph = this.mix || this.preview;
    return [0, 1].map(i => {
      const meter = graph?.meters[i]; if (!meter) return 0;
      const data = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(data);
      return Math.min(1, Math.sqrt(data.reduce((sum, x) => sum + x*x, 0) / data.length) * 5);
    });
  }
  release() {
    this.generation++; this.stopPreview();
    const graph = this.mix; this.mix = null; graph?.close(); this.releaseDisplay();
  }
}
// Lazy browser dependencies keep the controller testable without browser globals.
export const audioInputs = new AudioInputs({
  mediaDevices: globalThis.navigator?.mediaDevices,
  AudioContext: globalThis.AudioContext || globalThis.webkitAudioContext,
  notify: detail => globalThis.window?.dispatchEvent(new CustomEvent('audio-input:status', {detail})),
  onLost: () => globalThis.window?.dispatchEvent(new Event('audio-input:lost')),
});
export const captureAudioInput = (operation, constraints) => audioInputs.acquire(operation, constraints);
