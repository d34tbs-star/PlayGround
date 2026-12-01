import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.161.0/build/three.module.js';

const canvas = document.querySelector('#game');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07100f);
scene.fog = new THREE.FogExp2(0x07100f, 0.027);
const camera = new THREE.PerspectiveCamera(73, window.innerWidth / window.innerHeight, 0.08, 115);
camera.position.set(0, 1.68, 7);
scene.add(camera);

const ambient = new THREE.HemisphereLight(0x30414a, 0x080d0a, 0.31);
scene.add(ambient);
const moon = new THREE.DirectionalLight(0x879995, 0.38);
moon.position.set(-15, 24, 8);
moon.castShadow = true;
moon.shadow.mapSize.set(1024, 1024);
moon.shadow.camera.left = -27; moon.shadow.camera.right = 27; moon.shadow.camera.top = 27; moon.shadow.camera.bottom = -27;
moon.shadow.bias = -0.0007;
scene.add(moon);

const flashlight = new THREE.SpotLight(0xe4efce, 115, 34, Math.PI / 7, 0.66, 1.25);
flashlight.position.set(0, 0, 0);
flashlight.castShadow = true;
flashlight.shadow.mapSize.set(1024, 1024);
flashlight.shadow.bias = -0.00012;
flashlight.shadow.camera.near = 0.3;
flashlight.shadow.camera.far = 34;
flashlight.target.position.set(0, -0.05, -1);
camera.add(flashlight, flashlight.target);
const beam = new THREE.Mesh(new THREE.ConeGeometry(3.2, 13, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xc3d9b8, transparent: true, opacity: 0.055, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending }));
beam.position.set(0, -0.06, -6.5);
beam.rotation.x = -Math.PI / 2;
camera.add(beam);

const clock = new THREE.Clock();
const mat = (color, roughness = 1, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, ...extra });
const groundMat = mat(0x101715, 1);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), groundMat);
ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.08, -28); ground.receiveShadow = true; scene.add(ground);

// A mottled forest floor, built from a repeatable canvas texture rather than a flat color.
function noiseTexture(base, fleck, size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d'); ctx.fillStyle = base; ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 3200; i++) { ctx.globalAlpha = Math.random() * 0.22; ctx.fillStyle = fleck; const s = 1 + Math.random() * 5; ctx.fillRect(Math.random() * size, Math.random() * size, s, s); }
  ctx.globalAlpha = 1; const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(28, 28); t.colorSpace = THREE.SRGBColorSpace; return t;
}
groundMat.map = noiseTexture('#111714', '#65705b'); groundMat.color.set(0x778477); groundMat.needsUpdate = true;

// Meandering trail ribbon with a damp, trampled center and soft edges.
const trailPoints = [new THREE.Vector3(0,0,10),new THREE.Vector3(0.7,0,-1),new THREE.Vector3(-1.5,0,-12),new THREE.Vector3(-3.8,0,-22),new THREE.Vector3(-1.3,0,-32),new THREE.Vector3(2.4,0,-43),new THREE.Vector3(3.2,0,-54),new THREE.Vector3(0.4,0,-65),new THREE.Vector3(-1,0,-75)];
const trailCurve = new THREE.CatmullRomCurve3(trailPoints);
const ribbonVerts = [], ribbonColors = [], ribbonIndices = [];
const ribbonSegments = 220;
for (let i=0;i<=ribbonSegments;i++) {
  const t=i/ribbonSegments, p=trailCurve.getPoint(t), tangent=trailCurve.getTangent(t), side=new THREE.Vector3(-tangent.z,0,tangent.x).normalize();
  for (let j=0;j<3;j++) {
    const offset=(j-1)*1.6, v=p.clone().addScaledVector(side,offset); v.y=-0.018;
    ribbonVerts.push(v.x,v.y,v.z);
    const edge=1-Math.abs(j-1)*0.45, shade=0.15+Math.random()*0.06;
    ribbonColors.push(shade*edge,shade*1.25*edge,shade*0.94*edge);
  }
  if(i<ribbonSegments) { const a=i*3; ribbonIndices.push(a,a+3,a+1,a+1,a+3,a+4,a+1,a+4,a+2,a+2,a+4,a+5); }
}
const trailGeo=new THREE.BufferGeometry(); trailGeo.setAttribute('position',new THREE.Float32BufferAttribute(ribbonVerts,3)); trailGeo.setAttribute('color',new THREE.Float32BufferAttribute(ribbonColors,3)); trailGeo.setIndex(ribbonIndices); trailGeo.computeVertexNormals();
const trail=new THREE.Mesh(trailGeo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide})); trail.receiveShadow=true; scene.add(trail);

// Procedural conifers: instanced trunks and four tiers of layered, deep-green boughs.
const rng = (()=>{let s=872341;return()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};})();
const treePositions=[];
const trunkGeo=new THREE.CylinderGeometry(0.16,0.3,1,7,1);
const trunkMat=mat(0x30271e);
const trunkInstances=new THREE.InstancedMesh(trunkGeo,trunkMat,190); trunkInstances.castShadow=true; trunkInstances.receiveShadow=true;
const pineGeo=new THREE.ConeGeometry(1,1,8,2);
const pineMats=[mat(0x15251d),mat(0x1b2b21),mat(0x203126),mat(0x26372b)];
const pineInstances=pineMats.map(m=>{const mesh=new THREE.InstancedMesh(pineGeo,m,190);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;});
const dummy=new THREE.Object3D(); let treeCount=0;
function onTrail(x,z,margin=4.3){const p=trailCurve.getPointAt(Math.max(0,Math.min(1,(10-z)/85)));return Math.abs(p.x-x)<margin;}
for(let tries=0;tries<1300&&treeCount<190;tries++){
  const z=16-rng()*96, x=(rng()-.5)*53;
  if(onTrail(x,z,4.2) || (Math.abs(z+62)<6 && Math.abs(x)<6)) continue;
  let height=5.8+rng()*6.6, radius=1.2+rng()*1.7;
  treePositions.push({x,z,r:0.43});
  dummy.position.set(x,height*.48,z);dummy.scale.set(.65+radius*.12,height, .65+radius*.12);dummy.rotation.y=rng()*6.28;dummy.updateMatrix();trunkInstances.setMatrixAt(treeCount,dummy.matrix);
  for(let tier=0;tier<4;tier++){
    const h=height*(.36-tier*.065), r=radius*(1-tier*.15), y=height*(.28+tier*.16);
    dummy.position.set(x,y,z);dummy.scale.set(r,h,r);dummy.rotation.set(0,rng()*6.28,0);dummy.updateMatrix();pineInstances[tier].setMatrixAt(treeCount,dummy.matrix);
  }
  treeCount++;
}
trunkInstances.count=treeCount; scene.add(trunkInstances); pineInstances.forEach(m=>m.count=treeCount);

// Ferns, stones and fallen limbs break up the trail edges at low rendering cost.
const rockGeo=new THREE.DodecahedronGeometry(1,0), rockMat=mat(0x343b35);
const rocks=new THREE.InstancedMesh(rockGeo,rockMat,120); rocks.castShadow=true;rocks.receiveShadow=true;
const fernGeo=new THREE.ConeGeometry(.38,1.7,5,1), fernMat=mat(0x263629);
const ferns=new THREE.InstancedMesh(fernGeo,fernMat,260);
let rockN=0,fernN=0;
for(let i=0;i<500;i++){
 const z=14-rng()*87,x=(rng()-.5)*30;if(onTrail(x,z,2.4))continue;
 if(rng()<.25&&rockN<120){const s=.18+rng()*.52;dummy.position.set(x,s*.55,z);dummy.scale.set(s*1.4,s,s);dummy.rotation.set(rng(),rng()*6,rng());dummy.updateMatrix();rocks.setMatrixAt(rockN++,dummy.matrix);}
 if(fernN<260){const s=.45+rng()*.8;dummy.position.set(x,s*.55,z);dummy.scale.set(s,s,s);dummy.rotation.set(0,rng()*6.28,0);dummy.updateMatrix();ferns.setMatrixAt(fernN++,dummy.matrix);}
}
rocks.count=rockN;ferns.count=fernN;scene.add(rocks,ferns);

// Bare skeletal branches make a few silhouettes read as dead trees in the beam.
const bareMat=mat(0x292c27); const branchGeo=new THREE.CylinderGeometry(.035,.1,1,5);
for(let i=0;i<13;i++){
 const x=(rng()-.5)*42,z=8-rng()*82;if(onTrail(x,z,4.4))continue;
 const group=new THREE.Group();group.position.set(x,0,z);scene.add(group);
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12,.34,8+rng()*3,6),bareMat);trunk.position.y=4.1;trunk.castShadow=true;group.add(trunk);
 for(let b=0;b<7;b++){const branch=new THREE.Mesh(branchGeo,bareMat);branch.position.set((rng()-.5)*1.4,3+b*.75,(rng()-.5)*.8);branch.rotation.z=(rng()-.5)*1.3;branch.rotation.x=(rng()-.5)*.9;branch.scale.y=1.8+rng()*2.2;branch.castShadow=true;group.add(branch);}
}

// Three lost echoes float above the earth; their light is deliberately subtle at a distance.
const echoes=[];
function makeEcho(x,z,index){
 const group=new THREE.Group();group.position.set(x,.85,z);scene.add(group);
 const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.27,0),new THREE.MeshStandardMaterial({color:0xb0c9bd,emissive:0x50a18f,emissiveIntensity:1.55,roughness:.22,metalness:.16}));crystal.castShadow=true;group.add(crystal);
 const halo=new THREE.Mesh(new THREE.TorusGeometry(.48,.012,6,36),new THREE.MeshBasicMaterial({color:0x9fd6bd,transparent:true,opacity:.58}));halo.rotation.x=Math.PI/2;group.add(halo);
 const glow=new THREE.PointLight(0x62b99a,2.5,6,2);glow.position.y=.12;group.add(glow);
 const beacon=new THREE.Mesh(new THREE.CylinderGeometry(.018,.19,2.7,10,1,true),new THREE.MeshBasicMaterial({color:0x73bd9d,transparent:true,opacity:.055,depthWrite:false,side:THREE.DoubleSide}));beacon.position.y=1.05;group.add(beacon);
 const label=document.createElement('div');label.className='unused';
 echoes.push({group,crystal,halo,glow,collected:false,index});
}
makeEcho(-2.2,-10,0);makeEcho(-4.4,-29,1);makeEcho(3.5,-47,2);

// The ranger station is a readable destination, softened by haze until the echoes are found.
const cabin=new THREE.Group(); cabin.position.set(-1,-.05,-67);scene.add(cabin);
const cabinBody=new THREE.Mesh(new THREE.BoxGeometry(5.2,3.5,4.2),mat(0x292821));cabinBody.position.y=1.75;cabinBody.castShadow=true;cabinBody.receiveShadow=true;cabin.add(cabinBody);
const roof=new THREE.Mesh(new THREE.ConeGeometry(4.3,2.5,4),mat(0x191c19));roof.position.y=4.6;roof.rotation.y=Math.PI/4;roof.castShadow=true;cabin.add(roof);
const door=new THREE.Mesh(new THREE.BoxGeometry(1.05,2.15,.12),mat(0x171a17));door.position.set(0,1.1,2.17);cabin.add(door);
const windowMat=new THREE.MeshStandardMaterial({color:0xc39c5f,emissive:0xb56d2e,emissiveIntensity:2});
for(const x of [-1.6,1.6]){const w=new THREE.Mesh(new THREE.BoxGeometry(.78,.78,.08),windowMat);w.position.set(x,2.2,2.16);cabin.add(w);}
const cabinLight=new THREE.PointLight(0xc48443,0,12,2);cabinLight.position.set(0,2.5,2.8);cabin.add(cabinLight);
const sign=new THREE.Mesh(new THREE.BoxGeometry(3,.52,.1),mat(0x45473c));sign.position.set(0,3.8,2.13);cabin.add(sign);

// A distant watcher appears at the edge of vision, then slips behind the trunks.
const watcher=new THREE.Group();
const body=new THREE.Mesh(new THREE.CapsuleGeometry(.43,1.65,4,7),new THREE.MeshStandardMaterial({color:0x070b0b,roughness:1}));body.position.y=1.18;watcher.add(body);
const head=new THREE.Mesh(new THREE.SphereGeometry(.31,10,8),new THREE.MeshStandardMaterial({color:0x050707,roughness:1}));head.position.y=2.35;watcher.add(head);
const eyeMat=new THREE.MeshBasicMaterial({color:0x987363});for(const x of [-.105,.105]){const eye=new THREE.Mesh(new THREE.SphereGeometry(.035,6,6),eyeMat);eye.position.set(x,2.38,.285);watcher.add(eye);}
watcher.visible=false;scene.add(watcher);

// Fine drifting motes only become noticeable where the beam catches them.
const motePositions=new Float32Array(240*3);
for(let i=0;i<240;i++){motePositions[i*3]=(rng()-.5)*28;motePositions[i*3+1]=rng()*5+.2;motePositions[i*3+2]=(rng()-.5)*35;}
const moteGeo=new THREE.BufferGeometry();moteGeo.setAttribute('position',new THREE.BufferAttribute(motePositions,3));
const motes=new THREE.Points(moteGeo,new THREE.PointsMaterial({color:0xb8c9ad,size:.035,transparent:true,opacity:.45,depthWrite:false}));scene.add(motes);

const ui={intro:document.querySelector('#intro'),end:document.querySelector('#end-screen'),start:document.querySelector('#start-button'),restart:document.querySelector('#restart-button'),objective:document.querySelector('#objective-text'),count:document.querySelector('#echo-count'),prompt:document.querySelector('#prompt'),toast:document.querySelector('#toast'),batteryText:document.querySelector('#battery-text'),batteryFill:document.querySelector('#battery-fill'),sound:document.querySelector('#sound-toggle'),soundCaption:document.querySelector('#sound-caption'),stick:document.querySelector('#stick'),joystick:document.querySelector('#joystick'),look:document.querySelector('#look-zone'),use:document.querySelector('#mobile-use'),light:document.querySelector('#mobile-light'),run:document.querySelector('#mobile-run')};
let playing=false,won=false,hasPointer=false,flashOn=true,battery=100,collected=0,yaw=0,pitch=0,walkTime=0,elapsed=0,toastTimer=0,captionTimer=0,lastSound=0,runTouch=false;
const keys=new Set(), joystick={x:0,y:0,id:null}, lookTouch={id:null,x:0,y:0};
const playerVelocity=new THREE.Vector3(), forward=new THREE.Vector3(), right=new THREE.Vector3();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function showToast(text){ui.toast.textContent=text;ui.toast.classList.add('show');toastTimer=3.3;}
function showCaption(text){ui.soundCaption.textContent=text;ui.soundCaption.classList.add('show');captionTimer=4.5;}
function updateObjective(){ui.count.textContent=collected;if(collected<3){ui.objective.textContent=`Find the three echoes  ·  ${collected}/3`;}else{ui.objective.textContent='Return to the ranger station';cabinLight.intensity=2.4;showToast('THE STATION IS WAITING AT THE END OF THE TRAIL');}}

let audioCtx=null,masterGain=null,windGain=null;
function startAudio(){if(!audioCtx){audioCtx=new (window.AudioContext||window.webkitAudioContext)();masterGain=audioCtx.createGain();masterGain.gain.value=.62;masterGain.connect(audioCtx.destination);
 const size=audioCtx.sampleRate*3,buffer=audioCtx.createBuffer(1,size,audioCtx.sampleRate),data=buffer.getChannelData(0);let brown=0;for(let i=0;i<size;i++){brown=(brown+0.018*(Math.random()*2-1))/1.018;data[i]=brown*3.1;}
 const noise=audioCtx.createBufferSource();noise.buffer=buffer;noise.loop=true;const filter=audioCtx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=270;windGain=audioCtx.createGain();windGain.gain.value=.16;noise.connect(filter).connect(windGain).connect(masterGain);noise.start();
 const low=audioCtx.createOscillator(),lowGain=audioCtx.createGain();low.type='sine';low.frequency.value=52;lowGain.gain.value=.024;low.connect(lowGain).connect(masterGain);low.start();}
 if(audioCtx.state==='suspended')audioCtx.resume();}
function soundToggle(){startAudio();if(masterGain){masterGain.gain.setTargetAtTime(masterGain.gain.value>.01?0:.62,audioCtx.currentTime,.12);ui.sound.textContent=masterGain.gain.value>.01?'♫':'×';}}
function playTone(freq,duration=1,volume=.07,type='sine',delay=0){if(!audioCtx)return;const osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,audioCtx.currentTime+delay);gain.gain.setValueAtTime(.0001,audioCtx.currentTime+delay);gain.gain.exponentialRampToValueAtTime(volume,audioCtx.currentTime+delay+.09);gain.gain.exponentialRampToValueAtTime(.0001,audioCtx.currentTime+delay+duration);osc.connect(gain).connect(masterGain);osc.start(audioCtx.currentTime+delay);osc.stop(audioCtx.currentTime+delay+duration+.1);}
function ambientEvent(){if(!playing||!audioCtx||masterGain.gain.value<.01)return;const n=Math.random();if(n<.37){playTone(360+Math.random()*180,.6,.035,'sine');showCaption('A call echoes somewhere in the trees.');}else if(n<.72){playTone(72+Math.random()*22,1.4,.085,'triangle');playTone(180+Math.random()*80,.22,.025,'sine',.42);showCaption('Something shifts in the undergrowth.');}else{playTone(820+Math.random()*240,.07,.07,'triangle');playTone(530+Math.random()*100,.16,.045,'triangle',.11);showCaption('A branch snaps behind you.');}}

function begin(){startAudio();playing=true;ui.intro.classList.add('hidden');ui.end.classList.add('hidden');camera.position.set(0,1.68,7);yaw=0;pitch=0;battery=100;flashOn=true;collected=0;won=false;echoes.forEach(e=>{e.collected=false;e.group.visible=true;});updateObjective();ui.light.classList.add('active');
 if(matchMedia('(pointer:fine)').matches&&canvas.requestPointerLock){canvas.requestPointerLock().catch(()=>{});}lastSound=elapsed+12;showToast('THE PATH RUNS NORTH. KEEP THE LIGHT CLOSE.');}
function finish(){won=true;playing=false;document.exitPointerLock?.();ui.end.classList.remove('hidden');playTone(220,2,.08,'sine');playTone(330,2,.055,'sine',.15);}
ui.start.addEventListener('click',begin);ui.restart.addEventListener('click',()=>{camera.position.set(0,1.68,7);echoes.forEach(e=>e.group.visible=true);ui.end.classList.add('hidden');ui.intro.classList.remove('hidden');});ui.sound.addEventListener('click',soundToggle);

function toggleFlash(){flashOn=!flashOn;flashlight.visible=flashOn;beam.visible=flashOn;ui.light.classList.toggle('active',flashOn);if(flashOn&&battery<3)showToast('THE BATTERY IS ALMOST DEAD');}
window.addEventListener('keydown',e=>{keys.add(e.code);if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='KeyF'&&playing)toggleFlash();if((e.code==='KeyE'||e.code==='Space')&&playing)interact();});
window.addEventListener('keyup',e=>keys.delete(e.code));
canvas.addEventListener('click',()=>{if(playing&&matchMedia('(pointer:fine)').matches&&!document.pointerLockElement)canvas.requestPointerLock?.();});
document.addEventListener('pointerlockchange',()=>{hasPointer=!!document.pointerLockElement;});
document.addEventListener('mousemove',e=>{if(playing&&(hasPointer||e.buttons===1)){yaw-=e.movementX*.0022;pitch=clamp(pitch-e.movementY*.0019,-1.15,1.15);}});
let dragLook=null;
ui.look.addEventListener('pointerdown',e=>{if(!playing)return;lookTouch.id=e.pointerId;lookTouch.x=e.clientX;lookTouch.y=e.clientY;ui.look.setPointerCapture(e.pointerId);});
ui.look.addEventListener('pointermove',e=>{if(lookTouch.id!==e.pointerId)return;const dx=e.clientX-lookTouch.x,dy=e.clientY-lookTouch.y;lookTouch.x=e.clientX;lookTouch.y=e.clientY;yaw-=dx*.006;pitch=clamp(pitch-dy*.005,-1.15,1.15);});
ui.look.addEventListener('pointerup',e=>{if(lookTouch.id===e.pointerId)lookTouch.id=null;});
ui.joystick.addEventListener('pointerdown',e=>{if(!playing)return;joystick.id=e.pointerId;ui.joystick.setPointerCapture(e.pointerId);moveStick(e);});
ui.joystick.addEventListener('pointermove',e=>{if(joystick.id===e.pointerId)moveStick(e);});
function moveStick(e){const r=ui.joystick.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),limit=39,d=Math.hypot(dx,dy),scale=d>limit?limit/d:1;joystick.x=dx*scale/limit;joystick.y=dy*scale/limit;ui.stick.style.transform=`translate(${dx*scale}px,${dy*scale}px)`;}
function releaseStick(e){if(joystick.id===e.pointerId){joystick.id=null;joystick.x=joystick.y=0;ui.stick.style.transform='';}}
ui.joystick.addEventListener('pointerup',releaseStick);ui.joystick.addEventListener('pointercancel',releaseStick);
ui.light.addEventListener('pointerdown',e=>{e.preventDefault();if(playing)toggleFlash();});ui.use.addEventListener('pointerdown',e=>{e.preventDefault();if(playing)interact();});
ui.run.addEventListener('pointerdown',e=>{e.preventDefault();runTouch=true;ui.run.classList.add('active');});ui.run.addEventListener('pointerup',()=>{runTouch=false;ui.run.classList.remove('active');});ui.run.addEventListener('pointercancel',()=>{runTouch=false;ui.run.classList.remove('active');});

function interact(){let target=null,best=3.4;for(const e of echoes){if(e.collected)continue;const d=e.group.position.distanceTo(camera.position);if(d<best){best=d;target=e;}}
 if(target){target.collected=true;target.group.visible=false;collected++;playTone(440,.7,.08,'sine');playTone(660,.9,.05,'sine',.12);showToast(['THE FIRST MEMORY RETURNS.','A VOICE IN THE STATIC.','THE SIGNAL KNOWS YOUR NAME.'][target.index]);updateObjective();return;}
 if(collected===3&&camera.position.distanceTo(new THREE.Vector3(-1,0,-67))<5){finish();return;}
 showToast('ONLY THE TREES ANSWER.');}

const stationPosition=new THREE.Vector3(-1,0,-67);
function nearestEcho(){let target=null,best=3.35;for(const e of echoes){if(e.collected)continue;const d=e.group.position.distanceTo(camera.position);if(d<best){best=d;target=e;}}return target;}
function collide(x,z){for(const p of treePositions){const dx=x-p.x,dz=z-p.z;if(dx*dx+dz*dz<.72*.72)return true;}return false;}
function updatePlayer(dt){const kx=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)+joystick.x;
 const kz=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0)+joystick.y;
 const len=Math.hypot(kx,kz),moving=len>.08;const isRun=keys.has('ShiftLeft')||keys.has('ShiftRight')||runTouch;const speed=isRun?5.15:2.9;
 forward.set(-Math.sin(yaw),0,-Math.cos(yaw));right.set(Math.cos(yaw),0,-Math.sin(yaw));playerVelocity.set(0,0,0);if(moving)playerVelocity.addScaledVector(right,kx/Math.max(1,len)*speed).addScaledVector(forward,-kz/Math.max(1,len)*speed);
 const nx=camera.position.x+playerVelocity.x*dt,nz=camera.position.z+playerVelocity.z*dt;
 if(!collide(nx,camera.position.z))camera.position.x=clamp(nx,-27,27);if(!collide(camera.position.x,nz))camera.position.z=clamp(nz,-81,20);
 walkTime+=dt*(moving?(isRun?13:8):1);camera.position.y=1.68+(moving?Math.sin(walkTime)*.035:0);
 camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
 if(flashOn){battery=Math.max(0,battery-dt*(isRun?.024:.014));if(battery===0){toggleFlash();showToast('THE FLASHLIGHT DIES. FIND YOUR WAY BY MEMORY.');}}
 ui.batteryText.textContent=`${Math.round(battery)}%`;ui.batteryFill.style.width=`${battery}%`;ui.batteryFill.style.background=battery<20?'#b66f55':'#c9d2a8';
}

const tempV=new THREE.Vector3();
function updateWorld(dt){for(const e of echoes){if(e.collected)continue;e.group.rotation.y+=dt*.32;e.crystal.rotation.x+=dt*.2;e.crystal.rotation.z+=dt*.33;e.group.position.y=.85+Math.sin(elapsed*1.6+e.index)*.09;}
 const near=nearestEcho();const atStation=collected===3&&camera.position.distanceTo(stationPosition)<5.2;
 ui.prompt.textContent=near?'[ E ]  LISTEN TO THE ECHO':atStation?'[ E ]  RESTORE THE SIGNAL':'';
 if(collected===3){const distance=camera.position.distanceTo(stationPosition);cabinLight.intensity=THREE.MathUtils.lerp(cabinLight.intensity,distance<32?2.4:0,.018);}
 // Watcher occasionally watches from a clearing, then vanishes before it can be reached.
 if(playing&&collected>0&&elapsed>30&&!watcher.visible&&Math.random()<dt*.018){const a=yaw+(Math.random()<.5?-.82:.82),dist=13+Math.random()*6;watcher.position.set(camera.position.x-Math.sin(a)*dist,0,camera.position.z-Math.cos(a)*dist);watcher.rotation.y=Math.atan2(camera.position.x-watcher.position.x,camera.position.z-watcher.position.z);watcher.visible=true;watcher.userData.life=4+Math.random()*3;playTone(48,.8,.025,'sine');showCaption('A shape stands between the trees.');}
 if(watcher.visible){watcher.userData.life-=dt;if(watcher.userData.life<=0)watcher.visible=false;else if(watcher.position.distanceTo(camera.position)<9)watcher.visible=false;}
 const pos=moteGeo.attributes.position;for(let i=0;i<240;i++){let x=pos.getX(i),z=pos.getZ(i);x+=Math.sin(elapsed*.3+i)*dt*.12;pos.setX(i,x);if(Math.abs(x-camera.position.x)>17)pos.setX(i,camera.position.x+(rng()-.5)*28);if(Math.abs(z-camera.position.z)>21)pos.setZ(i,camera.position.z+(rng()-.5)*35);}pos.needsUpdate=true;
 if(playing&&elapsed>lastSound){ambientEvent();lastSound=elapsed+17+Math.random()*20;}
 if(toastTimer>0){toastTimer-=dt;if(toastTimer<=0)ui.toast.classList.remove('show');}if(captionTimer>0){captionTimer-=dt;if(captionTimer<=0)ui.soundCaption.classList.remove('show');}
}

function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.04);elapsed+=dt;if(playing){updatePlayer(dt);updateWorld(dt);if(collected===3&&camera.position.distanceTo(stationPosition)<4.4)finish();}else updateWorld(dt);
 renderer.render(scene,camera);}
animate();
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setSize(innerWidth,innerHeight);});
window.addEventListener('contextmenu',e=>e.preventDefault());
