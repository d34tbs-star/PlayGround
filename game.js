
function doEnding(){const next=finalChoice==='wayout'?'THE WAY OUT':finalChoice==='marker'?'THE LAST MARKER':'NO SIGNAL';caption(next,4400);}
function nearestTarget(){const forward=new THREE.Vector3(0,0,-1).applyEuler(camera.rotation),origin=camera.position;let best=null,bestScore=99;for(const t of interactables){if(t.userData.interaction==='final'&&discoveries.length<2){}const p=t.getWorldPosition(new THREE.Vector3());p.y+=t.userData.interaction&&clueInfo[t.userData.interaction]?.kind==='EVIDENCE'?.25:.12;const delta=p.sub(origin),dist=delta.length(),range=t.userData.range||3.5;if(dist>range)continue;const dot=forward.dot(delta.normalize());if(dot<.93)continue;const score=dist+(1-dot)*9;if(score<bestScore){bestScore=score;best=t;}}return best;}
function groundHeight(x,z){return Math.sin(x*.063+z*.022)*.34+Math.cos(z*.051-x*.017)*.22+Math.sin(x*.12)*.08;}
function updateMovement(dt){if(paused||!gameStarted)return;let ix=0,iz=0;if(keys.has('KeyW')||keys.has('ArrowUp'))iz-=1;if(keys.has('KeyS')||keys.has('ArrowDown'))iz+=1;if(keys.has('KeyA')||keys.has('ArrowLeft'))ix-=1;if(keys.has('KeyD')||keys.has('ArrowRight'))ix+=1;ix+=moveX;iz+=moveZ;const len=Math.hypot(ix,iz);if(len>1){ix/=len;iz/=len;}const moving=len>.08;const speed=keys.has('ShiftLeft')?4.7:3.1;const dx=(Math.cos(yaw)*ix+Math.sin(yaw)*iz)*speed*dt,dz=(-Math.sin(yaw)*ix+Math.cos(yaw)*iz)*speed*dt;let nx=camera.position.x+dx,nz=camera.position.z+dz;
  // Trees and the cabin are solid; trails remain freely explorable.
  for(const c of colliders){const d=Math.hypot(nx-c.x,nz-c.z),r=c.r+.32;if(d<r){const a=Math.atan2(nz-c.z,nx-c.x);nx=c.x+Math.cos(a)*r;nz=c.z+Math.sin(a)*r;}}
  const cx=38,cz=-49;if(Math.abs(nx-cx)<3.15&&Math.abs(nz-cz)<2.9&&!inspected.has('cabin-door')){const a=Math.atan2(nz-cz,nx-cx);nx=cx+Math.cos(a)*3.2;nz=cz+Math.sin(a)*3.2;}
  camera.position.x=nx;camera.position.z=nz;walkTime+=dt*(moving?1:0);const targetY=1.65+groundHeight(nx,nz)+(moving?Math.sin(walkTime*10)*.035:0);camera.position.y=lerp(camera.position.y,targetY,Math.min(1,dt*12));
  if(moving&&performance.now()-lastStep>(keys.has('ShiftLeft')?360:520)){footstep();lastStep=performance.now();}
  if(moving){const targetRoll=clamp(ix*.006,-.009,.009);camera.rotation.z=lerp(camera.rotation.z,targetRoll,dt*4);}else camera.rotation.z=lerp(camera.rotation.z,0,dt*2);
}
function setLook(dx,dy){if(paused)return;yaw-=dx*.0023*sensitivity;pitch=clamp(pitch-dy*.0021*sensitivity,-1.36,1.36);camera.rotation.y=yaw;camera.rotation.x=pitch;}
function toggleFlashlight(){initAudio();flashlightOn=!flashlightOn;cameraLight.visible=flashlightOn;tone(flashlightOn?470:240,.08,'square',.025);}
function useInteract(){if(paused||!gameStarted)return;interact(currentTarget||nearestTarget());}
function togglePause(){if(!gameStarted)return;if(!paused){showPanel('pause-panel');return;}if(!cluePanelOpen)hidePanels();}
function openInventory(){if(!gameStarted)return;showPanel('inventory-panel');updateInventory();}

// Soft ambient cues are timed and mostly happen behind the player's view.
function horrorEvent(){if(paused||!gameStarted)return;const choice=Math.floor(Math.random()*5);const fwd=new THREE.Vector3(0,0,-1).applyEuler(camera.rotation);const side=new THREE.Vector3(-fwd.z,0,fwd.x);const px=camera.position.x,pz=camera.position.z;
  if(choice===0){const idx=Math.floor(Math.random()*watchers.length),w=watchers[idx];w.position.set(px+side.x*rand(-8,8)-fwd.x*rand(14,22),0,pz+side.z*rand(-8,8)-fwd.z*rand(14,22));w.visible=true;caption('A SHAPE BETWEEN THE TREES',2400);tone(120,.6,'sine',.04,rand(-.8,.8));setTimeout(()=>{w.visible=false;},1800);}
  else if(choice===1){noiseHit(.38,.16,rand(-.9,.9),300);setTimeout(()=>noiseHit(.35,.11,rand(-.9,.9),220),490);caption('FOOTSTEPS IN THE RAIN',2100);}
  else if(choice===2&&flashlightOn){cameraLight.intensity=2;setTimeout(()=>cameraLight.intensity=31,180);setTimeout(()=>cameraLight.intensity=4,300);setTimeout(()=>cameraLight.intensity=31,390);caption('THE BEAM DIPS',1900);}
  else if(choice===3){radioBurst();caption('STATIC, THEN YOUR OWN VOICE',2200);}
  else{const flash=$('#storm-flash');flash.style.transition='none';flash.style.opacity='.13';setTimeout(()=>{flash.style.transition='opacity 1.8s';flash.style.opacity='0';},80);tone(40,1.2,'sine',.13);setTimeout(()=>noiseHit(.7,.12,0,140),900);caption('THUNDER ROLLS OVER THE RIDGE',2400);}
}
function checkBehavior(dt){if(!gameStarted||paused)return;elapsed+=dt;eventTimer-=dt;const z=Math.round(camera.position.z),x=Math.round(camera.position.x);
  if(eventTimer<=0){horrorEvent();eventTimer=rand(24,43)-Math.min(discoveries.length*2,8);}
  if(z>0&&elapsed>9&&!inspected.has('radio'))speak('Hello? Is anybody out there?');
  if(z<-19&&z>-34&&!mapChoice&&!inspected.has('fork-near')){inspected.add('fork-near');speak('The trail splits here.');}
  if(z<-54&&!inspected.has('following')){inspected.add('following');speak('I swear someone was following me.');}
  if(z<-89&&!inspected.has('outro')){inspected.add('outro');speak('I need to get out of here.');}
  if(z>0&&Math.abs(x)<4&&elapsed>20&&Math.random()<dt*.015)speak('That radio... it sounded like me.');
  // Turn the lanterns and trail marks into navigational hints, not a minimap.
  backtrack+=dt;if(backtrack>42&&z>-30){backtrack=0;if(Math.random()<.52)speak('That stump wasn’t split before.');}
}
function updateLight(dt){if(flashlightOn){battery=Math.max(.08,battery-dt*.00042);if(battery<=.081&&Math.random()<dt*.2){cameraLight.intensity=18;setTimeout(()=>cameraLight.intensity=31,100);}}if(battery<.999&&(!flashlightOn||camera.position.distanceTo(v3(-5,0,9))<11))battery=Math.min(1,battery+dt*(camera.position.distanceTo(v3(-5,0,9))<11?.035:.001));cameraLight.intensity=flashlightOn?31:0;}
function animate(){requestAnimationFrame(animate);const dt=Math.min(.05,clock.getDelta());updateRain(dt);if(gameStarted&&!paused){updateMovement(dt);updateLight(dt);checkBehavior(dt);currentTarget=nearestTarget();updateHud();}else if(gameStarted){currentTarget=null;updateHud();}else{camera.rotation.y+=dt*.006;camera.rotation.x=Math.sin(performance.now()*.0002)*.012;}
  // A subtle sway in the spruce canopy, kept to a few hundred static groups.
  for(let i=0;i<watchers.length;i++){} renderer.render(scene,camera);}
animate();
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio||1,isTouch?1.35:1.7));renderer.setSize(innerWidth,innerHeight,false);});

// Keyboard/mouse + touch joystick and right-side drag looking.
window.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.repeat)return;
  if(e.code==='KeyE'||e.code==='Enter')useInteract();if(e.code==='KeyF')toggleFlashlight();if(e.code==='KeyJ'||e.code==='Tab')openInventory();if(e.code==='Escape'){if(cluePanelOpen){ui['clue-card'].classList.add('hidden');cluePanelOpen=false;paused=false;}else if(gameStarted)togglePause();}if(e.code==='KeyM'&&mapChoice==='')interact(interactables.find(i=>i.userData.interaction==='fork'));});
window.addEventListener('keyup',e=>keys.delete(e.code));
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===ui.scene)setLook(e.movementX,e.movementY);});
ui.scene.addEventListener('pointerdown',e=>{if(!isTouch){initAudio();if(gameStarted&&!paused&&!document.pointerLockElement)ui.scene.requestPointerLock?.();return;}if(e.clientX>innerWidth*.42&&!paused){touchLook=e.pointerId;lastTouchX=e.clientX;lastTouchY=e.clientY;ui.scene.setPointerCapture?.(e.pointerId);}});
let touchLook=null,lastTouchX=0,lastTouchY=0;ui.scene.addEventListener('pointermove',e=>{if(touchLook===e.pointerId){setLook(e.clientX-lastTouchX,e.clientY-lastTouchY);lastTouchX=e.clientX;lastTouchY=e.clientY;}});ui.scene.addEventListener('pointerup',e=>{if(touchLook===e.pointerId)touchLook=null;});
const stickZone=$('#stick-zone'),stickBase=$('#stick-base'),stickKnob=$('#stick-knob');let stickId=null,stickOrigin={x:0,y:0};
stickZone.addEventListener('pointerdown',e=>{e.preventDefault();stickId=e.pointerId;stickZone.setPointerCapture(e.pointerId);const r=stickBase.getBoundingClientRect();stickOrigin={x:r.left+r.width/2,y:r.top+r.height/2};updateStick(e);});
stickZone.addEventListener('pointermove',e=>{if(e.pointerId===stickId){e.preventDefault();updateStick(e);}});
function updateStick(e){const dx=e.clientX-stickOrigin.x,dy=e.clientY-stickOrigin.y,r=42,d=Math.hypot(dx,dy),s=Math.min(1,r/(d||1));moveX=dx*s/r;moveZ=dy*s/r;stickKnob.style.transform=`translate(${dx*s}px,${dy*s}px)`;}
function releaseStick(e){if(e.pointerId===stickId){stickId=null;moveX=0;moveZ=0;stickKnob.style.transform='';}}
stickZone.addEventListener('pointerup',releaseStick);stickZone.addEventListener('pointercancel',releaseStick);
$('#mobile-interact').addEventListener('pointerdown',e=>{e.preventDefault();useInteract();});$('#mobile-flash').addEventListener('pointerdown',e=>{e.preventDefault();toggleFlashlight();});$('#mobile-notes').addEventListener('pointerdown',e=>{e.preventDefault();openInventory();});

// Menu, overlays, decisions and settings.
$('#new-game').addEventListener('click',()=>beginGame(false));$('#continue-game').addEventListener('click',()=>beginGame(true));
$('#settings-button').addEventListener('click',()=>ui['settings-panel'].classList.remove('hidden'));$('#credits-button').addEventListener('click',()=>ui['credits-panel'].classList.remove('hidden'));
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>$(b.dataset.close).classList.add('hidden')));
$('#sensitivity').addEventListener('input',e=>{sensitivity=+e.target.value;$('#sens-value').textContent=sensitivity.toFixed(2);});$('#volume').addEventListener('input',e=>{setVolume(+e.target.value);$('#volume-value').textContent=`${Math.round(volume*100)}%`;});$('#voice-toggle').addEventListener('change',e=>voiceOn=e.target.checked);
$('#pause-button').addEventListener('click',togglePause);$('#resume-button').addEventListener('click',()=>{hidePanels();if(!isTouch)ui.scene.requestPointerLock?.();});$('#journal-button').addEventListener('click',()=>{showPanel('inventory-panel');updateInventory();});$('#save-menu-button').addEventListener('click',()=>{save();hidePanels();gameStarted=false;paused=true;ui.hud.classList.add('hidden');ui.menu.classList.add('visible');if(document.pointerLockElement)document.exitPointerLock();});
$('#close-clue').addEventListener('click',()=>{ui['clue-card'].classList.add('hidden');cluePanelOpen=false;paused=false;if(!isTouch)ui.scene.requestPointerLock?.();});
document.querySelectorAll('.decision-option').forEach(b=>b.addEventListener('click',()=>choosePath(b.dataset.choice)));
document.querySelectorAll('.ending-option').forEach(b=>b.addEventListener('click',()=>chooseEnding(b.dataset.ending)));
$('#ending-return').addEventListener('click',()=>{ui['ending-card'].classList.add('hidden');ui.hud.classList.add('hidden');ui.menu.classList.add('visible');gameStarted=false;paused=true;if(document.pointerLockElement)document.exitPointerLock();$('#continue-game').hidden=false;});
$('#inventory-panel').addEventListener('click',e=>{if(e.target===ui['inventory-panel'])hidePanels();});

// A fresh save enables Continue only if there is actual progress.
const hasSave=loadSave();if(hasSave&&(discoveries.length||state.ending))$('#continue-game').hidden=false;
