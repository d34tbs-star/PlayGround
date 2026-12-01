import * as THREE from 'three';

const rand=(a,b)=>a+Math.random()*(b-a);
const choose=a=>a[Math.floor(Math.random()*a.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function heightAt(x,z){return Math.sin(x*.038+z*.024)*1.25+Math.cos(z*.052-x*.017)*.9+Math.sin((x+z)*.11)*.22+Math.cos(x*.17)*.12;}
function textureCanvas(kind){
  const c=document.createElement('canvas');c.width=512;c.height=512;const g=c.getContext('2d');
  if(kind==='bark'){
    g.fillStyle='#483b30';g.fillRect(0,0,512,512);
    for(let i=0;i<1900;i++){const x=Math.random()*512,y=Math.random()*512,w=rand(1,7),h=rand(8,110);g.fillStyle=choose(['#201d18','#302921','#695746','#8b7157','#3a3027']);g.globalAlpha=rand(.08,.38);g.fillRect(x,y,w,h)}
    g.globalAlpha=1;for(let i=0;i<100;i++){g.strokeStyle='#171915';g.globalAlpha=rand(.08,.3);g.lineWidth=rand(1,3);g.beginPath();const x=rand(0,512);g.moveTo(x,rand(0,512));g.bezierCurveTo(x+rand(-20,20),160,x+rand(-16,16),340,x+rand(-12,12),512);g.stroke()}
  }else if(kind==='ground'){
    g.fillStyle='#292a20';g.fillRect(0,0,512,512);
    for(let i=0;i<14000;i++){const x=Math.random()*512,y=Math.random()*512,r=rand(.5,3.8);g.fillStyle=choose(['#171b15','#37372b','#4a4535','#1e2820','#635641','#303a2c']);g.globalAlpha=rand(.12,.58);g.beginPath();g.ellipse(x,y,r,rand(.6,2.4),rand(-1,1),0,Math.PI*2);g.fill()}
  }else{
    g.fillStyle='#44382c';g.fillRect(0,0,512,512);for(let i=0;i<9000;i++){g.fillStyle=choose(['#302d24','#625541','#716047','#1d261d','#45402f']);g.globalAlpha=rand(.08,.4);g.beginPath();g.arc(Math.random()*512,Math.random()*512,rand(.5,3),0,Math.PI*2);g.fill()}
  }
  g.globalAlpha=1;const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
function pathDistance(x,z,pts){let best=1e9;for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);best=Math.min(best,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t))}return best;}
const trailSets=[
 [[0,12],[0,-6],[2,-19],[-2,-31],[-10,-43],[-12,-54],[-5,-65],[3,-76],[5,-91]],
 [[-2,-30],[12,-34],[22,-43],[30,-55],[39,-61]],
 [[-10,-43],[-22,-38],[-34,-42],[-41,-54],[-39,-67]],
 [[-5,-65],[-17,-75],[-26,-88],[-22,-101]],
 [[3,-76],[17,-80],[28,-91],[37,-104]],
 [[12,-34],[9,-19],[19,-10],[31,-9]]
];
function makePath(points,width,material){const curve=new THREE.CatmullRomCurve3(points.map(([x,z])=>new THREE.Vector3(x,heightAt(x,z)+.08,z)));const samples=curve.getPoints(160),verts=[],uv=[],idx=[];for(let i=0;i<samples.length;i++){const p=samples[i],t=curve.getTangent(i/160),side=new THREE.Vector3(-t.z,0,t.x).normalize();const w=width*(.84+.16*Math.sin(i*.27));verts.push(p.x+side.x*w,p.y,p.z+side.z*w,p.x-side.x*w,p.y,p.z-side.z*w);uv.push(0,i/18,1,i/18);if(i<samples.length-1){const a=i*2,b=a+1,c=a+2,d=a+3;idx.push(a,b,c,b,d,c)}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return new THREE.Mesh(geo,material)}
function makeInstanced(geo,mat,items){if(!items.length)return null;const m=new THREE.InstancedMesh(geo,mat,items.length);const obj=new THREE.Object3D();items.forEach((it,i)=>{obj.position.set(it.x,it.y,it.z);obj.rotation.set(it.rx||0,it.ry||0,it.rz||0);obj.scale.set(it.sx,it.sy,it.sz);obj.updateMatrix();m.setMatrixAt(i,obj.matrix);if(it.color)m.setColorAt(i,new THREE.Color(it.color))});m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;m.castShadow=false;m.receiveShadow=true;return m}
function createCabin(scene, barkMat, woodMat){
 const group=new THREE.Group(),x=5,z=-93,y=heightAt(x,z);group.position.set(x,y,z);scene.add(group);
 const wall=new THREE.Mesh(new THREE.BoxGeometry(7,4.2,6),woodMat);wall.position.y=2.1;group.add(wall);
 const roofMat=new THREE.MeshStandardMaterial({color:0x28251e,roughness:.96});const roof=new THREE.Mesh(new THREE.ConeGeometry(5.8,3.1,4),roofMat);roof.rotation.y=Math.PI/4;roof.scale.set(1,.7,.9);roof.position.set(0,5.2,0);group.add(roof);
 const door=new THREE.Mesh(new THREE.BoxGeometry(1.35,2.7,.12),new THREE.MeshStandardMaterial({color:0x191a15,roughness:1}));door.position.set(0,1.35,3.07);group.add(door);
 const winMat=new THREE.MeshStandardMaterial({color:0x272b27,emissive:0x4d3021,emissiveIntensity:.35,roughness:.4});for(const wx of [-2.2,2.2]){const win=new THREE.Mesh(new THREE.BoxGeometry(1.15,1.1,.14),winMat);win.position.set(wx,2.7,3.08);group.add(win);const bar=new THREE.Mesh(new THREE.BoxGeometry(.07,1.2,.2),barkMat);bar.position.set(wx,2.7,3.16);group.add(bar)}
 for(let i=0;i<9;i++){const plank=new THREE.Mesh(new THREE.BoxGeometry(.1,4.1,.12),barkMat);plank.position.set(-3.7+i*.92,2.1,3.07);group.add(plank)}
 group.userData.position=new THREE.Vector3(x,y,z);return group;
}
export function createWorld(scene){
 const groundTex=textureCanvas('ground'),barkTex=textureCanvas('bark'),mudTex=textureCanvas('mud');
 const groundMat=new THREE.MeshStandardMaterial({map:groundTex,roughness:1,color:0x938d74});
 const size=280,segments=135,positions=[],uv=[],indices=[];for(let iz=0;iz<=segments;iz++){for(let ix=0;ix<=segments;ix++){const x=(ix/segments-.5)*size,z=(iz/segments-.5)*size;positions.push(x,heightAt(x,z)-.13,z);uv.push(x/8,z/8);if(ix<segments&&iz<segments){const a=iz*(segments+1)+ix;indices.push(a,a+segments+1,a+1,a+1,a+segments+1,a+segments+2)}}}
 const groundGeo=new THREE.BufferGeometry();groundGeo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));groundGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));groundGeo.setIndex(indices);groundGeo.computeVertexNormals();const ground=new THREE.Mesh(groundGeo,groundMat);ground.receiveShadow=true;scene.add(ground);
 const pathMat=new THREE.MeshStandardMaterial({map:mudTex,roughness:.94,color:0x95836b});trailSets.forEach((p,i)=>scene.add(makePath(p,i===0?2.45:1.55,pathMat)));
 const barkMat=new THREE.MeshStandardMaterial({map:barkTex,roughness:.96,color:0x9a8b70});const leafMats=[0x394b36,0x4d5a3e,0x303f32,0x596045,0x4b4934].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.96,flatShading:true}));
 const trunkGeo=new THREE.CylinderGeometry(.13,.25,1,7,3);trunkGeo.translate(0,.5,0);
 const branchGeo=new THREE.CylinderGeometry(.035,.075,1,5,1);branchGeo.translate(0,.5,0);
 const leafGeo=new THREE.IcosahedronGeometry(1,1);const pAttr=leafGeo.attributes.position;for(let i=0;i<pAttr.count;i++){const v=new THREE.Vector3().fromBufferAttribute(pAttr,i);v.multiplyScalar(1+rand(-.1,.1));pAttr.setXYZ(i,v.x,v.y,v.z)}leafGeo.computeVertexNormals();
 const pineGeo=new THREE.ConeGeometry(1,1,7,2);pineGeo.translate(0,.5,0);
 const trunks=[],branches=[],canopies=leafMats.map(()=>[]),pines=leafMats.map(()=>[]),roots=[],stones=[];
 for(let i=0;i<410;i++){
  let x,z,tries=0;do{x=rand(-128,128);z=rand(-128,128);tries++}while(tries<30&&(Math.hypot(x,z-5)<7||pathDistance(x,z,trailSets[0])<rand(3.2,6)||trailSets.slice(1).some(p=>pathDistance(x,z,p)<2.7)||Math.hypot(x-5,z+93)<11));
  const y=heightAt(x,z)-.02,h=rand(7.5,19)*(Math.hypot(x,z)>90?1.12:1),r=rand(.72,1.32),pine=Math.random()<.33;
  trunks.push({x,y,z,sy:h,sx:r,sz:r,ry:rand(0,6.28)});
  for(let b=0;b<3;b++){const ang=rand(0,Math.PI*2),by=rand(h*.35,h*.78),len=rand(1.4,3.5)*r;branches.push({x:x+Math.cos(ang)*len*.18,y:y+by,z:z+Math.sin(ang)*len*.18,sx:.75,sy:len,sz:.75,rx:Math.cos(ang)*rand(.8,1.2),rz:-Math.sin(ang)*rand(.8,1.2),ry:ang})}
  if(pine){const mi=Math.floor(rand(0,leafMats.length));for(let tier=0;tier<5;tier++){const py=y+h*(.37+tier*.12),rad=(h*.12)*(1-tier*.12);pines[mi].push({x:x+rand(-.18,.18),y:py,z:z+rand(-.18,.18),sx:rad,sy:h*.24,sz:rad,ry:rand(0,6)})}}
  else{for(let c=0;c<5;c++){const mi=Math.floor(rand(0,leafMats.length)),cy=y+h*rand(.62,.95),rad=rand(1.45,3.5)*r;canopies[mi].push({x:x+rand(-2,2),y:cy,z:z+rand(-2,2),sx:rad,sy:rad*rand(.7,1.05),sz:rad,ry:rand(0,6)})}}
  for(let rr=0;rr<3;rr++){const ang=rr*2.1+rand(-.4,.4),len=rand(1.1,2.2);roots.push({x:x+Math.cos(ang)*len*.35,y:y+.13,z:z+Math.sin(ang)*len*.35,sx:.14,sy:len,sz:.14,rx:Math.PI/2,rz:Math.sin(ang)*.5,ry:ang})}
 }
 scene.add(makeInstanced(trunkGeo,barkMat,trunks));scene.add(makeInstanced(branchGeo,barkMat,branches));for(let i=0;i<leafMats.length;i++){const cm=new THREE.InstancedMesh(leafGeo,leafMats[i],canopies[i].length);const temp=new THREE.Object3D();canopies[i].forEach((a,j)=>{temp.position.set(a.x,a.y,a.z);temp.rotation.y=a.ry;temp.scale.set(a.sx,a.sy,a.sz);temp.updateMatrix();cm.setMatrixAt(j,temp.matrix)});cm.instanceMatrix.needsUpdate=true;cm.receiveShadow=true;scene.add(cm);scene.add(makeInstanced(pineGeo,leafMats[i],pines[i]))}
 const rootGeo=new THREE.CylinderGeometry(.055,.16,1,5);rootGeo.translate(0,.5,0);scene.add(makeInstanced(rootGeo,barkMat,roots));
 // Low layered growth: broken light, leaf litter, stones and dense fern-like understory.
 const bushGeo=new THREE.IcosahedronGeometry(1,1);const bushMats=[0x28382a,0x354432,0x46513a,0x29392f].map(c=>new THREE.MeshStandardMaterial({color:c,roughness:1,flatShading:true}));const bushes=bushMats.map(()=>[]);
 const grassGeo=new THREE.ConeGeometry(.055,1,4,1);grassGeo.translate(0,.5,0);const grassMat=new THREE.MeshStandardMaterial({color:0x596044,roughness:1,side:THREE.DoubleSide});const grass=[];
 const fernGeo=new THREE.ConeGeometry(.035,1,4,1);fernGeo.translate(0,.5,0);const fernMat=new THREE.MeshStandardMaterial({color:0x65714a,roughness:1,side:THREE.DoubleSide});const ferns=[];
 const stoneGeo=new THREE.DodecahedronGeometry(1,0);const stoneMat=new THREE.MeshStandardMaterial({map:mudTex,color:0x777468,roughness:1,flatShading:true});const stonesList=[];
 for(let i=0;i<1900;i++){
  const x=rand(-128,128),z=rand(-128,128),d=pathDistance(x,z,trailSets[0]);
  if(Math.hypot(x,z-5)<5||d<2.7||trailSets.slice(1).some(p=>pathDistance(x,z,p)<1.9)||Math.hypot(x-5,z+93)<9)continue;
  const y=heightAt(x,z);if(i<540){const mi=Math.floor(rand(0,bushes.length));bushes[mi].push({x,y:y+.42,z,sx:rand(.45,1.35),sy:rand(.5,1.4),sz:rand(.45,1.15),ry:rand(0,6)})}
  if(i<1100){for(let j=0;j<3;j++){const gx=x+rand(-.8,.8),gz=z+rand(-.8,.8);if(pathDistance(gx,gz,trailSets[0])>2.8)grass.push({x:gx,y:heightAt(gx,gz),z:gz,sx:rand(.7,1.8),sy:rand(.35,1.2),sz:rand(.7,1.8),ry:rand(0,6)})}}
  if(i<600&&Math.random()<.54){for(let j=0;j<6;j++){const a=j*Math.PI/3,fx=x+Math.cos(a)*rand(.1,.55),fz=z+Math.sin(a)*rand(.1,.55);ferns.push({x:fx,y:heightAt(fx,fz),z:fz,sx:rand(.55,1.25),sy:rand(.6,1.5),sz:rand(.55,1.25),ry:a})}}
  if(Math.random()<.14)stonesList.push({x,y:y+.15,z,sx:rand(.15,.65),sy:rand(.13,.5),sz:rand(.2,.8),rx:rand(0,1),ry:rand(0,6),rz:rand(0,1)});
 }
 for(let i=0;i<bushes.length;i++)scene.add(makeInstanced(bushGeo,bushMats[i],bushes[i]));scene.add(makeInstanced(grassGeo,grassMat,grass));scene.add(makeInstanced(fernGeo,fernMat,ferns));scene.add(makeInstanced(stoneGeo,stoneMat,stonesList));
 const logGeo=new THREE.CylinderGeometry(.22,.32,1,8,2);logGeo.translate(0,.5,0);const logs=[];for(let i=0;i<26;i++){let x=rand(-112,112),z=rand(-112,112);if(pathDistance(x,z,trailSets[0])<4||trailSets.slice(1).some(p=>pathDistance(x,z,p)<3))continue;const ang=rand(0,Math.PI),len=rand(3.2,8),y=heightAt(x,z);logs.push({x,y:y+.28,z,sx:1,sy:len,sz:1,rx:Math.PI/2,rz:Math.sin(ang)*.07,ry:ang})}scene.add(makeInstanced(logGeo,barkMat,logs));
 const cabin=createCabin(scene,barkMat,new THREE.MeshStandardMaterial({map:barkTex,color:0x81705a,roughness:1}));
 return {heightAt,paths:trailSets,cabin,cabinPosition:cabin.userData.position,forestBounds:size};
}
