const $ = id => document.getElementById(id);
let audio=null, master=null, voiceOsc=null, harmonicOsc=null, voiceGain=null;
let vibratoOsc=null, vibratoDepth=null, filter=null, dryGain=null, wetGain=null, convolver=null;
let noiseSource=null, noiseGain=null, micStream=null, micSource=null, micAnalyser=null, micData=null;
let micActive=false, micGate=false, micLevel=0, micFrame=null, mode="touch", preset="natural", muted=false;
let pressed=new Set(), recording=null, recordedBlob=null, recordingUrl=null, recordTimer=null, startedAt=0;

const presetConfig={
 natural:{wave:"sine",filter:2300,harmonic:.12,reverb:25,vibrato:15},
 sweet:{wave:"sine",filter:3000,harmonic:.10,reverb:40,vibrato:25},
 sad:{wave:"triangle",filter:1650,harmonic:.18,reverb:65,vibrato:35},
 romantic:{wave:"sine",filter:2600,harmonic:.15,reverb:55,vibrato:28},
 folk:{wave:"triangle",filter:2000,harmonic:.22,reverb:30,vibrato:12},
 bhatiyali:{wave:"sine",filter:1800,harmonic:.14,reverb:70,vibrato:38},
 classical:{wave:"sine",filter:3300,harmonic:.20,reverb:35,vibrato:20},
 deep:{wave:"triangle",filter:1200,harmonic:.26,reverb:45,vibrato:10}
};
const notes=[
 {name:"C4",freq:261.63},{name:"D4",freq:293.66},{name:"E4",freq:329.63},
 {name:"F4",freq:349.23},{name:"G4",freq:392.00},{name:"A4",freq:440.00},
 {name:"B4",freq:493.88},{name:"C5",freq:523.25},{name:"D5",freq:587.33},
 {name:"E5",freq:659.25},{name:"G5",freq:783.99}
];
function toast(message){const el=$("toast");el.textContent=message;el.classList.add("show");clearTimeout(toast.timer);toast.timer=setTimeout(()=>el.classList.remove("show"),2600)}
function status(message,on=false){$("statusText").textContent=message;$("statusDot").classList.toggle("playing",on)}
function makeImpulse(){
 const length=audio.sampleRate*2, buffer=audio.createBuffer(2,length,audio.sampleRate);
 for(let c=0;c<2;c++){const d=buffer.getChannelData(c);for(let i=0;i<length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/length,3)}
 return buffer;
}
async function initAudio(){
 if(audio){if(audio.state==="suspended")await audio.resume();return}
 const AC=window.AudioContext||window.webkitAudioContext;
 if(!AC){toast("এই ব্রাউজারে Web Audio API নেই।");throw new Error("Audio API unavailable")}
 audio=new AC();
 master=audio.createGain();filter=audio.createBiquadFilter();dryGain=audio.createGain();wetGain=audio.createGain();convolver=audio.createConvolver();
 filter.type="lowpass";filter.frequency.value=2300;filter.Q.value=.7;convolver.buffer=makeImpulse();
 filter.connect(dryGain);dryGain.connect(master);filter.connect(convolver);convolver.connect(wetGain);wetGain.connect(master);master.connect(audio.destination);
 const recDest=audio.createMediaStreamDestination();master.connect(recDest);audio.recDestination=recDest;
 voiceOsc=audio.createOscillator();harmonicOsc=audio.createOscillator();voiceGain=audio.createGain();
 vibratoOsc=audio.createOscillator();vibratoDepth=audio.createGain();
 voiceOsc.type="sine";harmonicOsc.type="sine";voiceGain.gain.value=0;
 vibratoOsc.type="sine";vibratoOsc.frequency.value=5.2;vibratoDepth.gain.value=0;
 vibratoOsc.connect(vibratoDepth);vibratoDepth.connect(voiceOsc.frequency);vibratoDepth.connect(harmonicOsc.frequency);
 voiceOsc.connect(voiceGain);harmonicOsc.connect(voiceGain);voiceGain.connect(filter);
 voiceOsc.start();harmonicOsc.start();vibratoOsc.start();
 const buffer=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate), data=buffer.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
 noiseSource=audio.createBufferSource();noiseSource.buffer=buffer;noiseSource.loop=true;
 const noiseFilter=audio.createBiquadFilter();noiseFilter.type="lowpass";noiseFilter.frequency.value=1400;
 noiseGain=audio.createGain();noiseGain.gain.value=0;noiseSource.connect(noiseFilter);noiseFilter.connect(noiseGain);noiseGain.connect(master);noiseSource.start();
 applyPreset();applyControls();
}
function applyPreset(){
 if(!audio)return;const p=presetConfig[preset];voiceOsc.type=p.wave;harmonicOsc.type=p.wave;
 filter.frequency.setTargetAtTime(p.filter,audio.currentTime,.08);
 $("reverb").value=p.reverb;$("vibrato").value=p.vibrato;applyControls();
}
function applyControls(){
 if(!audio)return;const now=audio.currentTime,vol=+$("volume").value/100,rev=+$("reverb").value/100,vib=+$("vibrato").value/100,pitch=+$("pitch").value*100;
 master.gain.setTargetAtTime(muted?0:vol,now,.06);wetGain.gain.setTargetAtTime(rev*.65,now,.1);dryGain.gain.setTargetAtTime(1-rev*.3,now,.1);
 vibratoDepth.gain.setTargetAtTime(vib*6,now,.1);voiceOsc.detune.setTargetAtTime(pitch,now,.1);harmonicOsc.detune.setTargetAtTime(pitch,now,.1);
 $("volumeValue").textContent=Math.round(vol*100)+"%";$("pitchValue").textContent=$("pitch").value;
 $("reverbValue").textContent=Math.round(rev*100)+"%";$("vibratoValue").textContent=Math.round(vib*100)+"%";
 $("breathValue").textContent=$("breathSensitivity").value+"%";
}
function currentNote(){
 const closed=[0,1,2,3,4,5].filter(i=>pressed.has(i)).length;
 // Approximate six-hole fingering scale; alternate combinations still produce a musical note.
 let index=6-closed;
 const pattern=[...pressed].sort((a,b)=>a-b).join("");
 const map={"0,1,2,3,4,5":0,"0,1,2,3,4":1,"0,1,2,3":2,"0,1,2":3,"0,1":4,"0":5,"":7};
 if(Object.prototype.hasOwnProperty.call(map,pattern))index=map[pattern];
 else {let openWeight=0;for(let i=0;i<6;i++)if(!pressed.has(i))openWeight+=i+1;index=Math.round(openWeight/21*10)}
 return notes[Math.max(0,Math.min(notes.length-1,index))];
}
function updateNote(){
 const n=currentNote(),pitch=+$("pitch").value,frequency=n.freq*Math.pow(2,pitch/12);
 $("noteName").textContent=n.name;$("frequency").textContent=frequency.toFixed(2)+" Hz";
 if(audio){voiceOsc.frequency.setTargetAtTime(frequency,audio.currentTime,.035);harmonicOsc.frequency.setTargetAtTime(frequency*2,audio.currentTime,.035)}
}
function wantsSound(){if(mode==="touch")return pressed.size>0;if(mode==="breath")return micGate;return pressed.size>0||micGate}
function updatePlayback(){
 updateNote();if(!audio){if(wantsSound())initAudio().then(updatePlayback).catch(()=>{});return}
 const on=wantsSound(),now=audio.currentTime;voiceGain.gain.setTargetAtTime(on?.24:0,now,on?.035:.10);
 harmonicOsc.frequency.setTargetAtTime(currentNote().freq*2,now,.04);
 noiseGain.gain.setTargetAtTime(on?Math.min(.012+micLevel*.06,.07):0,now,.08);
 status(on?"PLAYING MELODY":"READY TO PLAY",on);
}
function renderHoles(){document.querySelectorAll(".hole").forEach((el,i)=>el.classList.toggle("closed",pressed.has(i)))}
document.querySelectorAll(".hole").forEach((el,i)=>{
 const down=async e=>{e.preventDefault();try{el.setPointerCapture(e.pointerId)}catch(_){}pressed.add(i);renderHoles();try{await initAudio();updatePlayback()}catch(_){}};
 const up=e=>{e.preventDefault();pressed.delete(i);renderHoles();updatePlayback()};
 el.addEventListener("pointerdown",down);el.addEventListener("pointerup",up);el.addEventListener("pointercancel",up);
 el.addEventListener("lostpointercapture",()=>{pressed.delete(i);renderHoles();updatePlayback()});
});
$("stopBtn").addEventListener("click",()=>{pressed.clear();micGate=false;renderHoles();updatePlayback();toast("সুর বন্ধ করা হয়েছে।")});
document.querySelectorAll(".mode-btn").forEach(btn=>btn.addEventListener("click",()=>{
 mode=btn.dataset.mode;document.querySelectorAll(".mode-btn").forEach(b=>b.classList.toggle("active",b===btn));
 $("modeInfo").textContent={touch:"আঙুল দিয়ে ছিদ্র চেপে বাঁশি বাজাও।",breath:"মাইক্রোফোনে ফুঁয়ের শব্দ শনাক্ত হলে সুর বাজবে।",both:"আঙুল ও মাইক্রোফোন—দুই পদ্ধতিই ব্যবহার করতে পারবে।"}[mode];
 if(mode!=="touch"&&!micActive)toast("প্রথমে ENABLE MIC চাপো।");updatePlayback();
}));
async function enableMic(){
 if(!navigator.mediaDevices?.getUserMedia){toast("মাইক্রোফোনের জন্য HTTPS বা localhost দরকার।");return}
 try{
  await initAudio();micStream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
  micSource=audio.createMediaStreamSource(micStream);micAnalyser=audio.createAnalyser();micAnalyser.fftSize=1024;micAnalyser.smoothingTimeConstant=.45;
  micSource.connect(micAnalyser);micData=new Float32Array(micAnalyser.fftSize);micActive=true;
  $("micBtn").textContent="✓ MIC ENABLED";toast("মাইক্রোফোন চালু হয়েছে। ফুঁ দিয়ে পরীক্ষা করো।");monitorMic();
 }catch(e){toast("মাইক্রোফোন অনুমতি পাওয়া যায়নি। ব্রাউজার সেটিংস দেখো।")}
}
function monitorMic(){
 if(!micActive)return;micAnalyser.getFloatTimeDomainData(micData);let sum=0;
 for(let i=0;i<micData.length;i++)sum+=micData[i]*micData[i];
 const rms=Math.sqrt(sum/micData.length);micLevel=Math.min(rms*4,1);
 const threshold=(101-+$("breathSensitivity").value)/1500+.008;
 micGate=micLevel>threshold;updatePlayback();micFrame=requestAnimationFrame(monitorMic);
}
$("micBtn").addEventListener("click",enableMic);
$("muteBtn").addEventListener("click",()=>{muted=!muted;$("muteBtn").textContent=muted?"🔇":"♫";applyControls();toast(muted?"সাউন্ড মিউট":"সাউন্ড চালু")});
document.querySelectorAll(".preset").forEach(btn=>btn.addEventListener("click",async()=>{
 preset=btn.dataset.preset;document.querySelectorAll(".preset").forEach(b=>b.classList.toggle("active",b===btn));
 try{await initAudio();applyPreset();toast(btn.querySelector("b").textContent+" sound selected")}catch(_){}
}));
["volume","pitch","reverb","vibrato","breathSensitivity"].forEach(id=>$(id).addEventListener("input",()=>{applyControls();updateNote()}));

$("recordBtn").addEventListener("click",async()=>{
 if(recording){recording.stop();return}
 try{
  await initAudio();if(!window.MediaRecorder)throw new Error("MediaRecorder unavailable");
  recordedBlob=null;if(recordingUrl){URL.revokeObjectURL(recordingUrl);recordingUrl=null}
  recordedChunks=[];const stream=audio.recDestination.stream;
  const mime=["audio/webm;codecs=opus","audio/webm","audio/ogg"].find(t=>MediaRecorder.isTypeSupported(t));
  recording=new MediaRecorder(stream,mime?{mimeType:mime}:{});
  recording.ondataavailable=e=>{if(e.data.size)recordedChunks.push(e.data)};
  recording.onstop=()=>{
   recordedBlob=new Blob(recordedChunks,{type:recording.mimeType||"audio/webm"});
   recordingUrl=URL.createObjectURL(recordedBlob);$("downloadBtn").disabled=false;
   $("recordStatus").textContent="Recording Ready";$("recordDot").classList.remove("active");
   $("recordBtn").textContent="● RECORD";clearInterval(recordTimer);$("recordInfo").textContent="SAVE চাপলে অডিও ফাইল ডাউনলোড হবে।";
   recording=null;toast("রেকর্ডিং সম্পন্ন হয়েছে।");
  };
  recording.start();startedAt=Date.now();$("recordStatus").textContent="Recording...";$("recordDot").classList.add("active");
  $("recordBtn").textContent="■ STOP RECORDING";
  recordTimer=setInterval(()=>{const s=Math.floor((Date.now()-startedAt)/1000);$("recordTime").textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0")},500);
 }catch(e){toast("এই ব্রাউজারে অডিও রেকর্ডিং চালু করা যায়নি।")}
});
$("downloadBtn").addEventListener("click",()=>{
 if(!recordingUrl)return;const a=document.createElement("a");a.href=recordingUrl;a.download="bansuri-recording-"+Date.now()+".webm";document.body.appendChild(a);a.click();a.remove();toast("রেকর্ডিং ডাউনলোড শুরু হয়েছে।");
});
window.addEventListener("pagehide",()=>{if(micStream)micStream.getTracks().forEach(t=>t.stop());if(recordingUrl)URL.revokeObjectURL(recordingUrl)});
