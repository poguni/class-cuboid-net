/* ---------- 효과음 ---------- */
/* 외부 음원 파일 없이 Web Audio API로 짧은 효과음을 직접 합성한다.
   이렇게 하면 별도 오디오 파일을 리포지토리에 넣지 않아도 되고,
   나중에 PWA 오프라인 캐싱을 붙일 때도 신경 쓸 자산이 늘지 않는다.
   브라우저 정책상 AudioContext는 사용자 제스처(클릭 등) 이후에만 소리가 나므로,
   버튼 클릭 핸들러 안에서 호출하는 용도로 설계되어 있다. */

let sndCtx = null;
let sndEnabled = true;

function sndGetCtx(){
  if(!sndCtx){
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return null;
    try { sndCtx = new AC(); } catch(e){ return null; }
  }
  if(sndCtx.state === 'suspended'){
    sndCtx.resume().catch(() => {});
  }
  return sndCtx;
}

/* 순음(오실레이터) 하나를 짧게 울린다 */
function sndTone(freq, startTime, duration, opts){
  opts = opts || {};
  const ctx = sndGetCtx();
  if(!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = opts.type || 'sine';
  osc.frequency.setValueAtTime(freq, startTime);
  if(opts.slideTo) osc.frequency.exponentialRampToValueAtTime(opts.slideTo, startTime + duration);
  const peak = opts.volume !== undefined ? opts.volume : 0.16;
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(peak, startTime + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

/* 감쇠하는 화이트노이즈(필터를 걸어 가위질/종이 소리처럼 들리게) */
function sndNoiseBurst(startTime, duration, opts){
  opts = opts || {};
  const ctx = sndGetCtx();
  if(!ctx) return;
  const bufferSize = Math.max(1, Math.ceil(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for(let i = 0; i < bufferSize; i++){
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = opts.filterType || 'highpass';
  filter.frequency.setValueAtTime(opts.filterFreq || 2500, startTime);
  if(opts.filterSlideTo) filter.frequency.exponentialRampToValueAtTime(opts.filterSlideTo, startTime + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(opts.volume || 0.18, startTime);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(startTime);
}

/* type: 'click' | 'correct' | 'incorrect' | 'scissors' | 'fold' */
function playSound(type){
  if(!sndEnabled) return;
  const ctx = sndGetCtx();
  if(!ctx) return;
  const t = ctx.currentTime;
  switch(type){
    case 'click':
      sndTone(720, t, 0.05, { type: 'sine', volume: 0.10 });
      break;
    case 'correct':
      sndTone(523.25, t, 0.11, { type: 'sine', volume: 0.15 });        // 도
      sndTone(659.25, t + 0.09, 0.11, { type: 'sine', volume: 0.15 }); // 미
      sndTone(783.99, t + 0.18, 0.18, { type: 'sine', volume: 0.17 }); // 솔
      break;
    case 'incorrect':
      sndTone(300, t, 0.18, { type: 'sawtooth', volume: 0.09, slideTo: 160 });
      break;
    case 'scissors':
      sndNoiseBurst(t, 0.05, { filterType: 'highpass', filterFreq: 3500, volume: 0.15 });
      sndNoiseBurst(t + 0.09, 0.045, { filterType: 'highpass', filterFreq: 4200, volume: 0.13 });
      break;
    case 'fold':
      sndNoiseBurst(t, 0.22, { filterType: 'bandpass', filterFreq: 900, filterSlideTo: 2200, volume: 0.09 });
      break;
    default:
      sndTone(600, t, 0.05, { volume: 0.1 });
  }
}
window.playSound = playSound;

function setSoundEnabled(on){ sndEnabled = !!on; }
window.setSoundEnabled = setSoundEnabled;
window.isSoundEnabled = function(){ return sndEnabled; };
