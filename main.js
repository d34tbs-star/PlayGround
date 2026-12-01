import './style.css';
import * as THREE from 'three';
import { createWorld } from './world.js';
import { createEnemies } from './enemies.js';

const $ = id => document.getElementById(id);
const canvas = $('game');
const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111a17);
scene.fog = new THREE.FogExp2(0x111a17, .018);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, .08, 140);
const world = createWorld(THREE, scene);
const hunters = createEnemies(THREE, scene, world.colliders);
const clock = new THREE.Clock();
let mode = 'menu', settingsFrom = 'menu', yaw = 0, pitch = 0, found = 0, elapsed = 0, messageUntil = 0;
let velocity = new THREE.Vector3(), position = new THREE.Vector3(), grounded = true, wallContact = false;
const keys = new Set();
const sticks = {left:{x:0,y:0,id:null},right:{x:0,y:0,id:null}};
let lookPointer = null, lookX = 0, lookY = 0;
let audio, droneGain, threatGain;
const sensitivity = () => +$('sensitivity').value / 50;

// A pair of visible arms makes the source of every movement clear.
const arms = new THREE.Group(); camera.add(arms); scene.add(camera);
const sleeveMat = new THREE.MeshStandardMaterial({color:0x303c35, roughness:1});
const skinMat = new THREE.MeshStandardMaterial({color:0x9a8b76, roughness:1});
function makeArm(side){
  const arm = new THREE.Group();
  const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(.085,.45,4,8), sleeveMat);
  sleeve.position.set(0,-.13,0); sleeve.rotation.x = -.35; arm.add(sleeve);
  const hand = new THREE.Mesh(new THREE.SphereGeometry(.11,10,8),skinMat); hand.scale.set(1,.75,1.3); hand.position.set(0,.15,-.08); arm.add(hand);
  for(let i=0;i<4;i++){const finger = new THREE.Mesh(new THREE.CapsuleGeometry(.025,.11,3,6),skinMat);finger.position.set((i-1.5)*.045,.22,-.13);finger.rotation.x=-.5;arm.add(finger)}
  arm.position.set(side*.43,-.52,-.72); arm.rotation.z=side*-.22; arms.add(arm);return arm;
}
const leftArm=makeArm(-1), rightArm=makeArm(1);
function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
window.addEventListener('resize',resize);

function initAudio(){
  if(audio){audio.resume();return}
  try{
    audio=new (window.AudioContext||window.webkitAudioContext)();
    const master=audio.createGain();master.gain.value=.18;master.connect(audio.destination);
    droneGain=audio.createGain();droneGain.gain.value=.12;droneGain.connect(master);
    for(const [freq,type] of [[48,'sine'],[73,'sine'],[111,'triangle']]){let o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.value=.17;o.connect(g);g.connect(droneGain);o.start()}
    const noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate), data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    const source=audio.createBufferSource();source.buffer=noise;source.loop=true;const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=350;const noiseGain=audio.createGain();noiseGain.gain.value=.035;source.connect(filter);filter.connect(noiseGain);noiseGain.connect(master);source.start();
    threatGain=audio.createGain();threatGain.gain.value=0;threatGain.connect(master);let danger=audio.createOscillator();danger.type='sawtooth';danger.frequency.value=53;let low=audio.createBiquadFilter();low.type='lowpass';low.frequency.value=180;danger.connect(low);low.connect(threatGain);danger.start();
  }catch(e){console.warn('Audio no disponible',e)}
}
function sound(freq=440,duration=.15,type='sine'){
  if(!audio)return;const osc=audio.createOscillator(),g=audio.createGain();osc.type=type;osc.frequency.setValueAtTime(freq,audio.currentTime);osc.frequency.exponentialRampToValueAtTime(freq*.65,audio.currentTime+duration);g.gain.setValueAtTime(.08,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);osc.connect(g);g.connect(audio.destination);osc.start();osc.stop(audio.currentTime+duration);
}
function showMessage(text,seconds=3){$('message').textContent=text;$('message').classList.remove('hidden');messageUntil=elapsed+seconds}
function showScreen(id){for(const name of ['menu','hud','pause-screen','settings','end-screen']) $(name).classList.toggle('hidden',name!==id)}
function reset(){
  position.copy(world.spawn); velocity.set(0,0,0); yaw=0;pitch=0;found=0;elapsed=0;grounded=true;wallContact=false;keys.clear();
  world.collectibles.forEach(item=>{item.collected=false;item.mesh.visible=true});
  // Recreate hunter positions using their original state when exposed by the module.
  hunters.enemies.forEach(e=>{e.root.position.set(e.route[0][0],0,e.route[0][1]);e.state='patrol';e.waypoint=1;e.searchTime=0});
  $('count').textContent='0 / 3';$('objective-text').textContent='Encuentra los 3 núcleos de acceso';$('alert').classList.add('hidden');
  showMessage('ARRASTRA EL CENTRO PARA MIRAR',5);
}
function start(){initAudio();reset();mode='playing';showScreen('hud');try{screen.orientation?.lock?.('landscape').catch(()=>{})}catch(e){}}
function pause(){if(mode!=='playing')return;mode='paused';showScreen('pause-screen')}
function resume(){mode='playing';showScreen('hud');clock.getDelta()}
function end(win){mode='end';showScreen('end-screen');$('end-kicker').textContent=win?'PROTOCOLO COMPLETADO / 07':'REGISTRO DE INCIDENTE / 07';$('end-title').innerHTML=win?'HAS<br><em>ESCAPADO.</em>':'TURNO<br><em>TERMINADO.</em>';$('end-copy').textContent=win?'La puerta se cierra tras de ti. Sobreviviste al turno.':'No lograste salir. El almacén guarda otro secreto.';sound(win?660:100,1,'sawtooth')}
$('play').onclick=start;$('pause').onclick=pause;$('resume').onclick=resume;$('retry').onclick=start;
$('quit').onclick=$('end-menu').onclick=()=>{mode='menu';showScreen('menu')};
$('menu-settings').onclick=()=>{settingsFrom='menu';mode='settings';showScreen('settings')};
$('pause-settings').onclick=()=>{settingsFrom='pause-screen';mode='settings';showScreen('settings')};
$('settings-back').onclick=()=>{mode=settingsFrom==='menu'?'menu':'paused';showScreen(settingsFrom)};
$('sensitivity').oninput=e=>$('sensitivity-value').textContent=e.target.value+'%';
window.addEventListener('keydown',e=>{keys.add(e.code);if(e.code==='Escape'){if(mode==='playing')pause();else if(mode==='paused')resume()}});
window.addEventListener('keyup',e=>keys.delete(e.code));

for(const name of ['left','right']){
  const element=$(name+'-stick'), knob=element.querySelector('.stick-knob'), state=sticks[name];
  function updateStick(e){const rect=element.getBoundingClientRect(),radius=rect.width*.36;let x=(e.clientX-(rect.left+rect.width/2))/radius,y=(e.clientY-(rect.top+rect.height/2))/radius;const length=Math.hypot(x,y);if(length>1){x/=length;y/=length}state.x=x;state.y=y;knob.style.transform=`translate(calc(-50% + ${x*radius}px), calc(-50% + ${y*radius}px))`}
  element.addEventListener('pointerdown',e=>{if(mode!=='playing'||state.id!==null)return;e.preventDefault();state.id=e.pointerId;element.setPointerCapture(e.pointerId);updateStick(e)});
  element.addEventListener('pointermove',e=>{if(e.pointerId===state.id){e.preventDefault();updateStick(e)}});
  function release(e){if(e.pointerId!==state.id)return;state.id=null;state.x=state.y=0;knob.style.transform='translate(-50%, -50%)'}
  element.addEventListener('pointerup',release);element.addEventListener('pointercancel',release);element.addEventListener('lostpointercapture',release);
}
canvas.addEventListener('pointerdown',e=>{if(mode!=='playing'||lookPointer!==null)return;lookPointer=e.pointerId;lookX=e.clientX;lookY=e.clientY;canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointermove',e=>{if(e.pointerId!==lookPointer||mode!=='playing')return;const dx=e.clientX-lookX,dy=e.clientY-lookY;lookX=e.clientX;lookY=e.clientY;yaw-=dx*.003*sensitivity();pitch=Math.max(-1.35,Math.min(1.35,pitch-dy*.003*sensitivity()))});
function endLook(e){if(e.pointerId===lookPointer)lookPointer=null}canvas.addEventListener('pointerup',endLook);canvas.addEventListener('pointercancel',endLook);

function blocked(x,z,y){
  const radius=.36;
  return world.colliders.some(c=>y<c.height-.12 && x>c.minX-radius && x<c.maxX+radius && z>c.minZ-radius && z<c.maxZ+radius);
}
function supportHeight(x,z,previousY){let h=0;for(const c of world.colliders){if(previousY>=c.height-.1 && x>c.minX-.3&&x<c.maxX+.3&&z>c.minZ-.3&&z<c.maxZ+.3)h=Math.max(h,c.height)}return h}
function updatePlayer(dt){
  const l=sticks.left,r=sticks.right;
  // Each independent arm pushes against the environment; two hands add power.
  let sx=(l.x+r.x)*.5, sy=(l.y+r.y)*.5;
  if(keys.has('KeyW'))sy-=1;if(keys.has('KeyS'))sy+=1;if(keys.has('KeyA'))sx-=1;if(keys.has('KeyD'))sx+=1;
  const magnitude=Math.min(1,Math.hypot(sx,sy));
  if(magnitude>.05){
    const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
    const push=right.multiplyScalar(sx).add(forward.multiplyScalar(-sy));if(push.length()>1)push.normalize();
    velocity.x+=push.x*(grounded?19:8)*dt;velocity.z+=push.z*(grounded?19:8)*dt;
    if(wallContact && sy<-.2){velocity.y=Math.max(velocity.y,3.8+(-sy)*2.2);showMessage('IMPÚLSATE CONTRA LA PARED PARA TREPAR',.3)}
  }
  if(keys.has('Space') && grounded){velocity.y=6.5;grounded=false}
  const drag=Math.exp(-(grounded?3.4:1.2)*dt);velocity.x*=drag;velocity.z*=drag;
  let speed=Math.hypot(velocity.x,velocity.z);if(speed>7){velocity.x*=7/speed;velocity.z*=7/speed}
  let nextX=position.x+velocity.x*dt,nextZ=position.z+velocity.z*dt;wallContact=false;
  if(!blocked(nextX,position.z,position.y))position.x=nextX;else{velocity.x=0;wallContact=true}
  if(!blocked(position.x,nextZ,position.y))position.z=nextZ;else{velocity.z=0;wallContact=true}
  let previousY=position.y;velocity.y-=17*dt;position.y+=velocity.y*dt;
  const floor=supportHeight(position.x,position.z,previousY);
  if(position.y<=floor){position.y=floor;velocity.y=0;grounded=true}else grounded=false;
  camera.position.set(position.x,position.y+1.65,position.z);camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);
  const t=elapsed*8;leftArm.position.x=-.43+l.x*.12;leftArm.position.y=-.52-l.y*.13+Math.sin(t)*magnitude*.035;rightArm.position.x=.43+r.x*.12;rightArm.position.y=-.52-r.y*.13+Math.sin(t+Math.PI)*magnitude*.035;
  leftArm.rotation.x=l.y*.7;rightArm.rotation.x=r.y*.7;
}
function updateObjectives(){
  for(const item of world.collectibles){if(!item.collected && Math.hypot(position.x-item.mesh.position.x,position.z-item.mesh.position.z)<2.1 && position.y<3){item.collected=true;item.mesh.visible=false;found++;$('count').textContent=found+' / 3';sound(640,.3);showMessage(item.label.toUpperCase()+' RECOGIDO',3);if(found===3){$('objective-text').textContent='Dirígete a la salida';showMessage('SALIDA DESBLOQUEADA · ENCUENTRA LA PUERTA VERDE',5)}}}
  const dist=Math.hypot(position.x-world.exit.position.x,position.z-world.exit.position.z);
  if(dist<3.2){if(found===3)end(true);else if(elapsed>messageUntil)showMessage('SALIDA BLOQUEADA · NECESITAS LOS 3 NÚCLEOS',2)}
}
function animate(){
  requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.05);
  if(mode==='playing'){
    elapsed+=dt;world.update(dt,elapsed);updatePlayer(dt);updateObjectives();
    const danger=hunters.update(dt,elapsed,position);$('alert').classList.toggle('hidden',!danger.chasing);
    if(threatGain)threatGain.gain.setTargetAtTime(danger.threat*.13,audio.currentTime,.3);
    if(danger.caught && position.y<2.1)end(false);
    if(elapsed>messageUntil)$('message').classList.add('hidden');
  } else if(mode==='menu'||(mode==='settings'&&settingsFrom==='menu')){
    elapsed+=dt;world.update(dt,elapsed);arms.visible=false;
    camera.position.set(-40,3.1,43);camera.rotation.order='YXZ';camera.rotation.set(-.03,-Math.PI*.23+Math.sin(elapsed*.12)*.035,0);
  }
  arms.visible=mode==='playing'||mode==='paused'||(mode==='settings'&&settingsFrom!=='menu')||mode==='end';
  renderer.render(scene,camera);
}
reset();showScreen('menu');animate();
