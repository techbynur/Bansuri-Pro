const $=id=>document.getElementById(id);
let ctx=null,master=null,voiceGain=null,osc=null,harmonics=[],noise=null,noiseGain=null,filter=null,reverb=null,reverbGain=null,dryGain=null,lfo=null,lfoGain=null;
let mode="touch",engine="realistic",preset="natural",muted=false,pressed=new Set(),zoom=1,micStream=null,micAnalyser=null,micData=null,micActive=false,micGate=false,micLevel=0,raf=null;
let sampleBuffer=null,sampleSource=null,mediaRecorder=null,recordChunks=[],recordUrl=null,recordTimer=null,recordStart=0;
const presetData={
 natural:{cutoff:3100,rev:12,vib:8,brightness:1},
 sweet:{cutoff:3800,rev:24,vib:15,brightness:1.1},
 sad:{cutoff:2100,rev:42,vib:25,brightness:.8},
 romantic:{cutoff:3000,rev:35,vib:18,brightness:1},
 folk:{cutoff:2500,rev:17,vib:7,brightness:.95},
 bhatiyali:{cutoff:2300,rev:48,vib:28,brightness:.9},
 classical:{cutoff:4200,rev:22,vib:12,brightness:1.15},
 deep:{cutoff:1500,rev:30,vib:5,brightness:.75}
};
const semitones={C:0,D:2,E:4,F:5,G:7,A:9,Bb:10};
const noteNames=["C","C#","D","Eb","E","F","F#","G","Ab","A","Bb","B"];
// Starter six-hole fingering map, low-to-high. Closed holes are shown visually.
const fingering=[
 {mask:[1,1,1,1,1,1],step:0,label:"সব ছিদ্র বন্ধ"},
 {mask:[1,1,1,1,1,0],step:2,label:"শেষ ছিদ্র খোলা"},
 {mask:[1,1,1,1,0,0],step:4,label:"শেষ দুই ছিদ্র খোলা"},
 {mask:[1,1,1,0,0,0],step:5,label:"শেষ তিন ছিদ্র খোলা"},
 {mask:[1,1,0,0,0,0],step:7,label:"শেষ চার ছিদ্র খোলা"},
 {mask:[1,0,0,0,0,0],step:9,label:"প্রথম ছিদ্র বন্ধ"},
 {mask:[0,0,0,0,0,0],step:12,label:"সব ছিদ্র খোলা"}
];
let currentFrequency=261.63;
function toast(s){const e=$("toast");e.textContent=s;e.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove("show"),2600)}
function setStatus(s,on=false){$("playStatus").textContent=s;$("liveDot").classList.toggle("on",on)}
function impulse(){const n=ctx.sampleRate*2,b=ctx.createBuffer(2,n,ctx.sampleRate);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/n,3)}return b}
async function initAudio(){
 if(ctx){if(ctx.state==="suspended")await ctx.resume();return}
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error("Web Audio unavailable");
 ctx=new AC();master=ctx.createGain();master.gain.value=.7;master.connect(ctx.destination);
 filter=ctx.createBiquadFilter();filter.type="lowpass";filter.frequency.value=3100;filter.Q.value=.65;
 dryGain=ctx.createGain();reverb=ctx.createConvolver();reverb.buffer=impulse();reverbGain=ctx.createGain();
 filter.connect(dryGain);dryGain.connect(master);filter.connect(reverb);reverb.connect(reverbGain);reverbGain.connect(master);
 // A harmonically rich, breath-shaped flute-like voice. It is synthesis, not a real recorded flute sample.
 voiceGain=ctx.createGain();voiceGain.gain.value=0;voiceGain.connect(filter);
 osc=ctx.createOscillator();osc.type="sine";osc.frequency.value=currentFrequency;osc.connect(voiceGain);osc.start();
 [2,3,4,5].forEach((mult,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=i%2?"sine":"triangle";g.gain.value=[.17,.065,.025,.012][i];o.frequency.value=currentFrequency*mult;o.connect(g);g.connect(voiceGain);o.start();harmonics.push({o,g,mult})});
 lfo=ctx.createOscillator();lfo.frequency.value=5.1;lfoGain=ctx.createGain();lfoGain.gain.value=0;lfo.connect(lfoGain);lfoGain.connect(osc.frequency);lfo.start();
 const nbuf=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),nd=nbuf.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;
 noise=ctx.createBufferSource();noise.buffer=nbuf;noise.loop=true;const nf=ctx.createBiquadFilter();nf.type="bandpass";nf.frequency.value=1700;nf.Q.value=.6;noiseGain=ctx.createGain();noiseGain.gain.value=0;noise.connect(nf);nf.connect(noiseGain);noiseGain.connect(master);noise.start();
 const dest=ctx.createMediaStreamDestination();master.connect(dest);ctx.recordDestination=dest;
 applySettings();
}
function getFingering(){const arr=[0,1,2,3,4,5].map(i=>pressed.has(i)?1:0);let found=fingering.find(x=>x.mask.every((v,i)=>v===arr[i]));if(found)return found;
 // Map uncommon partial fingerings to nearest known fingering, avoiding arbitrary note jumps.
 let best=fingering[0],distance=99;for(const f of fingering){const d=f.mask.reduce((s,v,i)=>s+(v!==arr[i]?1:0),0);if(d<distance){distance=d;best=f}}return best}
function getFrequency(){const f=getFingering(),key=semitones[$("keySelect").value]||0,oct=+$("octaveSelect").value;const midi=12*(oct+1)+key+f.step;return {midi,freq:440*Math.pow(2,(midi-69)/12),label:noteNames[midi%12]+(Math.floor(midi/12)-1),hint:f.label}}
function updateNote(){const n=getFrequency();currentFrequency=n.freq;$("noteName").textContent=n.label;$("frequency").textContent=n.freq.toFixed(2)+" Hz";$("noteHint").textContent=n.hint;if(ctx){osc.frequency.setTargetAtTime(n.freq,ctx.currentTime,.025);harmonics.forEach(h=>h.o.frequency.setTargetAtTime(n.freq*h.mult,ctx.currentTime,.025))}}
function wantsSound(){return mode==="touch"?pressed.size>0:mode==="breath"?micGate:(pressed.size>0||micGate)}
function updateVoice(){
 updateNote();if(!ctx){if(wantsSound())initAudio().then(updateVoice).catch(e=>toast(e.message));return}
 const on=wantsSound(),now=ctx.currentTime;voiceGain.gain.setTargetAtTime(on?.22:0,now,on?.035:.09);
 noiseGain.gain.setTargetAtTime(on?Math.min(.006+micLevel*.018,.025):0,now,.06);
 setStatus(on?"PLAYING":"READY",on);
 if(engine==="sample"&&sampleBuffer){if(on&&!sampleSource)startSample();if(!on)stopSample()}
}
function renderHoles(){document.querySelectorAll(".finger-hole").forEach((el,i)=>el.classList.toggle("closed",pressed.has(i)))}
document.querySelectorAll(".finger-hole").forEach((el,i)=>{
 const down=async e=>{e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch(_){}pressed.add(i);renderHoles();try{await initAudio();updateVoice()}catch(err){toast("অডিও চালু হয়নি: "+err.message)}};
 const up=e=>{e.preventDefault();pressed.delete(i);renderHoles();updateVoice()};
 el.addEventListener("pointerdown",down);el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);el.addEventListener("lostpointercapture",()=>{pressed.delete(i);renderHoles();updateVoice()});
});
$("stopBtn").onclick=()=>{pressed.clear();micGate=false;renderHoles();updateVoice();toast("সুর বন্ধ হয়েছে")};
document.querySelectorAll(".mode-tab").forEach(b=>b.onclick=()=>{mode=b.dataset.mode;document.querySelectorAll(".mode-tab").forEach(x=>x.classList.toggle("active",x===b));$("modeExplain").textContent={touch:"আঙুল দিয়ে বাঁশির ছিদ্র চেপে সুর বাজাও।",breath:"মাইক্রোফোনে ফুঁয়ের শব্দ শনাক্ত হলে সুর চালু হবে।",both:"আঙুল ও মাইক্রোফোন একসঙ্গে ব্যবহার করতে পারবে।"}[mode];if(mode!=="touch"&&!micActive)toast("BREATH ব্যবহারের আগে ENABLE MIC চাপো");updateVoice()});
async function enableMic(){if(!navigator.mediaDevices?.getUserMedia){toast("মাইক্রোফোনের জন্য HTTPS প্রয়োজন");return}try{await initAudio();micStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});micAnalyser=ctx.createAnalyser();micAnalyser.fftSize=1024;micData=new Float32Array(1024);micAnalyser.smoothingTimeConstant=.5;ctx.createMediaStreamSource(micStream).connect(micAnalyser);micActive=true;$("micBtn").textContent="✓ MIC ENABLED";toast("মাইক্রোফোন চালু হয়েছে");watchMic()}catch(e){toast("মাইক্রোফোন অনুমতি পাওয়া যায়নি")}}
function watchMic(){if(!micActive)return;micAnalyser.getFloatTimeDomainData(micData);let sum=0;for(const v of micData)sum+=v*v;micLevel=Math.min(Math.sqrt(sum/micData.length)*4,1);const threshold=(101-+$("breathSensitivity").value)/1700+.009;micGate=micLevel>threshold;updateVoice();raf=requestAnimationFrame(watchMic)}
$("micBtn").onclick=enableMic;
function applySettings(){if(!ctx)return;const now=ctx.currentTime,p=presetData[preset];master.gain.setTargetAtTime($("volume").value/100*(muted?0:1),now,.06);filter.frequency.setTargetAtTime(p.cutoff,now,.1);reverbGain.gain.setTargetAtTime(+$("reverb").value/100*.7,now,.1);dryGain.gain.setTargetAtTime(1-(+$("reverb").value/100)*.25,now,.1);lfoGain.gain.setTargetAtTime((+$("vibrato").value/100)*7,now,.1);harmonics.forEach((h,i)=>h.g.gain.setTargetAtTime([.17,.065,.025,.012][i]*p.brightness,now,.1));$("volumeOut").textContent=$("volume").value+"%";$("pitchOut").textContent=$("pitch").value+" cents";$("reverbOut").textContent=$("reverb").value+"%";$("vibratoOut").textContent=$("vibrato").value+"%";$("breathOut").textContent=$("breathSensitivity").value+"%";if(osc)osc.detune.setTargetAtTime(+$("pitch").value,now,.08)}
["volume","pitch","reverb","vibrato","breathSensitivity"].forEach(id=>$(id).addEventListener("input",()=>{applySettings();updateNote()}));
["keySelect","octaveSelect"].forEach(id=>$(id).addEventListener("change",updateNote));
$("masterMute").onclick=()=>{muted=!muted;$("masterMute").textContent=muted?"🔇":"♫";applySettings()};
document.querySelectorAll(".sound-choice").forEach(b=>b.onclick=()=>{engine=b.dataset.engine;document.querySelectorAll(".sound-choice").forEach(x=>x.classList.toggle("active",x===b));$("sampleBox").hidden=engine!=="sample";if(engine==="sample"&&!sampleBuffer)toast("নিজের বাঁশির অডিও ফাইল যোগ করো");applySettings();updateVoice()});
document.querySelectorAll(".preset").forEach(b=>b.onclick=async()=>{preset=b.dataset.preset;document.querySelectorAll(".preset").forEach(x=>x.classList.toggle("active",x===b));try{await initAudio();applySettings()}catch(e){toast(e.message)}});
$("sampleFile").onchange=async e=>{const file=e.target.files?.[0];if(!file)return;try{await initAudio();const data=await file.arrayBuffer();sampleBuffer=await ctx.decodeAudioData(data);$("sampleInfo").textContent="লোড হয়েছে: "+file.name+" · "+sampleBuffer.duration.toFixed(1)+" sec";toast("অডিও স্যাম্পল লোড হয়েছে")}catch(err){toast("এই অডিও ফাইলটি পড়া যায়নি")}};
function startSample(){if(!sampleBuffer||!ctx)return;sampleSource=ctx.createBufferSource();sampleSource.buffer=sampleBuffer;sampleSource.loop=true;sampleSource.connect(master);sampleSource.start()}
function stopSample(){if(sampleSource){try{sampleSource.stop()}catch(_){}sampleSource.disconnect();sampleSource=null}}
function setZoom(v){zoom=Math.max(.7,Math.min(1.8,v));$("flute").style.transform=`scale(${zoom})`;$("zoomValue").textContent=Math.round(zoom*100)+"%"}
$("zoomIn").onclick=()=>setZoom(zoom+.1);$("zoomOut").onclick=()=>setZoom(zoom-.1);$("zoomReset").onclick=()=>setZoom(1);
$("recordBtn").onclick=async()=>{if(mediaRecorder?.state==="recording"){mediaRecorder.stop();return}try{await initAudio();if(!window.MediaRecorder)throw Error();recordChunks=[];const types=["audio/webm;codecs=opus","audio/webm","audio/ogg"];const type=types.find(t=>MediaRecorder.isTypeSupported(t));mediaRecorder=new MediaRecorder(ctx.recordDestination.stream,type?{mimeType:type}:{});mediaRecorder.ondataavailable=e=>{if(e.data.size)recordChunks.push(e.data)};mediaRecorder.onstop=()=>{const blob=new Blob(recordChunks,{type:mediaRecorder.mimeType||"audio/webm"});if(recordUrl)URL.revokeObjectURL(recordUrl);recordUrl=URL.createObjectURL(blob);$("saveBtn").disabled=false;$("recordStatus").textContent="Recording ready";$("recordLight").classList.remove("on");$("recordBtn").textContent="● START RECORDING";clearInterval(recordTimer);toast("রেকর্ডিং সম্পন্ন")};mediaRecorder.start();recordStart=Date.now();$("recordStatus").textContent="Recording…";$("recordLight").classList.add("on");$("recordBtn").textContent="■ STOP RECORDING";recordTimer=setInterval(()=>{const s=Math.floor((Date.now()-recordStart)/1000);$("recordTime").textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")},500)}catch(e){toast("রেকর্ডিং এই ব্রাউজারে সমর্থিত নয়")}};
$("saveBtn").onclick=()=>{if(!recordUrl)return;const a=document.createElement("a");a.href=recordUrl;a.download="bansuri-pro-"+Date.now()+".webm";a.click()};
let deferredInstall=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();deferredInstall=e;$("installBtn").hidden=false});
$("installBtn").onclick=async()=>{if(!deferredInstall){toast("ব্রাউজারের মেনু থেকে Add to Home screen ব্যবহার করো");return}deferredInstall.prompt();await deferredInstall.userChoice;deferredInstall=null;$("installBtn").hidden=true};
if("serviceWorker" in navigator && location.protocol.startsWith("http"))window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
window.addEventListener("pagehide",()=>{if(micStream)micStream.getTracks().forEach(t=>t.stop());if(recordUrl)URL.revokeObjectURL(recordUrl)});
updateNote();


// Premium 2.1: screen orientation control. Locking is supported only in
// installed/fullscreen contexts on some mobile browsers; CSS still adapts.
let orientationMode = "auto";
async function setOrientation(next){
  orientationMode = next;
  const labels = {auto:"AUTO",portrait:"PORTRAIT",landscape:"LANDSCAPE"};
  document.body.classList.toggle("landscape-mode", next==="landscape");
  $("orientationBtn").textContent = next==="landscape" ? "▱" : next==="portrait" ? "▯" : "↻";
  $("orientationBtn").title = "Screen: " + labels[next] + " (tap to change)";
  try {
    if (next==="auto") {
      if (screen.orientation?.unlock) screen.orientation.unlock();
      toast("Auto orientation selected");
      return;
    }
    if (document.fullscreenElement && screen.orientation?.lock) {
      await screen.orientation.lock(next);
      toast(labels[next] + " orientation selected");
    } else {
      // Request fullscreen first; many browsers only allow orientation lock after it.
      if (document.documentElement.requestFullscreen && screen.orientation?.lock) {
        await document.documentElement.requestFullscreen();
        await screen.orientation.lock(next);
        toast(labels[next] + " orientation selected");
      } else {
        toast("এই ব্রাউজারে orientation lock নেই। ফোন Auto-rotate চালু করে ঘোরাও।");
      }
    }
  } catch(err) {
    toast("ফোনের Auto-rotate চালু করে স্ক্রিন ঘোরাও।");
  }
}
$("orientationBtn").onclick=()=>{
  const order=["auto","portrait","landscape"];
  const next=order[(order.indexOf(orientationMode)+1)%order.length];
  setOrientation(next);
};
window.addEventListener("orientationchange",()=>{
  if(orientationMode==="auto") document.body.classList.remove("landscape-mode");
});

// Apply clearly different synthesis character for the two built-in sound engines.
const originalApplySettings = applySettings;
applySettings = function(){
  originalApplySettings();
  if(!ctx || !harmonics.length) return;
  const now=ctx.currentTime;
  const natural = engine !== "digital";
  const gains = natural ? [.17,.065,.025,.012] : [.24,.12,.075,.045];
  harmonics.forEach((h,i)=>{
    const bright = presetData[preset].brightness;
    h.g.gain.setTargetAtTime(gains[i]*bright,now,.08);
    h.o.type = natural ? (i%2 ? "sine" : "triangle") : "sawtooth";
  });
  filter.type = natural ? "lowpass" : "bandpass";
  filter.frequency.setTargetAtTime(natural ? presetData[preset].cutoff : 1900,now,.1);
};
