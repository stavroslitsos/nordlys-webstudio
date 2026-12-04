import { audioInputs, liveAudio } from '../core/audio-input.js?v=20261204-call-audio';
import { registerWorkspaceDisposer } from '../core/workspace-disposal.js';
const $ = id => document.getElementById(id);
const mode = $('audioCaptureMode'), device = $('audioMicrophone');
if (mode && device && new URLSearchParams(location.search).has('workspacePresetFrame')) {
  const call = $('audioCallControls'), choose = $('audioChooseCall'), release = $('audioReleaseCall');
  const test = $('audioTest'), status = $('audioInputStatus');
  let phase = 'idle'; let pending = false;
  const message = text => { status.textContent = text; };
  function controls() {
    const busy = ['starting','recording','pausing','resuming','stopping','aborting'].includes(phase);
    const paused = phase === 'paused';
    call.hidden = mode.value !== 'consultation';
    mode.disabled = device.disabled = busy || paused || pending;
    choose.disabled = busy || pending;
    release.disabled = busy || pending || !liveAudio(audioInputs.display);
    test.disabled = busy || pending;
    test.textContent = audioInputs.preview ? 'Stopp lydtest' : 'Test lyd';
  }
  function configure() {
    try { audioInputs.configure(mode.value, device.value); controls(); }
    catch (error) { message(error.message); }
  }
  async function devices() {
    if (!navigator.mediaDevices?.enumerateDevices) return;
    const chosen = device.value;
    try {
      const inputs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audioinput' && d.deviceId && d.deviceId !== 'default');
      device.replaceChildren(new Option('Systemets standardmikrofon', ''));
      inputs.forEach((d, i) => device.add(new Option(d.label || `Mikrofon ${i+1}`, d.deviceId)));
      if ([...device.options].some(o => o.value === chosen)) device.value = chosen;
    } catch { /* Keep the default selectable when device enumeration is denied. */ }
  }
  mode.addEventListener('change', () => {
    configure();
    message(mode.value === 'consultation' ? 'Velg samtalelyd og test begge lydkilder før opptak.' : 'Vanlig opptak fra valgt mikrofon.');
  });
  device.addEventListener('change', configure);
  choose.addEventListener('click', async () => {
    // Keep the browser picker within this click's transient activation.
    const selection = audioInputs.chooseDisplay(); pending = true; controls();
    try { await selection; }
    catch (error) { message(error.name === 'NotAllowedError' ? 'Lyddeling ble avbrutt eller ikke tillatt. Ingen lydkilde er valgt.' : error.message); }
    finally { pending = false; controls(); }
  });
  release.addEventListener('click', () => { audioInputs.release(); message('Samtalelyd koblet fra.'); controls(); });
  test.addEventListener('click', async () => {
    if (audioInputs.preview) { audioInputs.stopPreview(); message('Lydtest stoppet.'); controls(); return; }
    configure(); pending = true; controls();
    try { await audioInputs.test(); await devices(); }
    catch (error) { message(error.message || 'Kunne ikke starte lydtesten.'); }
    finally { pending = false; controls(); }
  });
  window.addEventListener('audio-input:status', ({detail}) => {
    if (detail.message) message(detail.message);
    if (detail.microphone) { $('audioMicrophoneName').textContent = `I bruk: ${detail.microphone}`; void devices(); }
    $('audioCallState').textContent = liveAudio(audioInputs.display) ? 'Samtalelyd tilkoblet' : 'Ingen samtalelyd valgt';
    controls();
  });
  window.addEventListener('recording:lifecycle', ({detail}) => {
    phase = detail.phase;
    if (['stopped','aborted','idle'].includes(phase) || (phase === 'error' && detail.action === 'start')) audioInputs.release();
    controls();
  });
  window.addEventListener('audio-input:lost', () => {
    const stop = $('stopButton');
    // Preserve and drain captured speech through the provider's normal Stop path.
    if (stop && !stop.disabled && phase === 'recording') stop.click();
  });
  navigator.mediaDevices?.addEventListener?.('devicechange', devices);
  const timer = setInterval(() => {
    const [mic, remote] = audioInputs.levels();
    $('audioMicLevel').value = mic; $('audioCallLevel').value = remote;
    controls();
  }, 120);
  registerWorkspaceDisposer(() => { clearInterval(timer); audioInputs.release(); });
  configure(); controls(); void devices();
}
