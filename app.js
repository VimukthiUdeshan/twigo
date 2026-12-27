const $=id=>document.getElementById(id);
const rpc=async(fn,body)=>{const r=await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`,{method:"POST",headers:{apikey:SUPABASE_KEY,"Content-Type":"application/json"},body:JSON.stringify(body)});
 const t=await r.text();if(!r.ok)throw Error(t);return t?JSON.parse(t):null};
const say=t=>$("msg").textContent=t;

// encryption
const b64=u=>{let s="";new Uint8Array(u).forEach(c=>s+=String.fromCharCode(c));return btoa(s)};
const un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const EC={name:"ECDH",namedCurve:"P-256"};
const aes=(pub,priv)=>crypto.subtle.deriveKey({name:"ECDH",public:pub},priv,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
const imp=(j,use)=>crypto.subtle.importKey("jwk",j,EC,false,use);
async function lock(obj,pubJwk){
 const e=await crypto.subtle.generateKey(EC,true,["deriveKey"]),iv=crypto.getRandomValues(new Uint8Array(12));
 const c=await crypto.subtle.encrypt({name:"AES-GCM",iv},await aes(await imp(pubJwk,[]),e.privateKey),new TextEncoder().encode(JSON.stringify(obj)));
 return JSON.stringify({k:await crypto.subtle.exportKey("jwk",e.publicKey),iv:b64(iv),c:b64(c)});
}
async function unlock(data,privJwk){
 const d=JSON.parse(data);
 const p=await crypto.subtle.decrypt({name:"AES-GCM",iv:un(d.iv)},await aes(await imp(d.k,[]),await imp(privJwk,["deriveKey"])),un(d.c));
 return JSON.parse(new TextDecoder().decode(p));
}
const shrink=async file=>{const i=await createImageBitmap(file),s=Math.min(1,800/Math.max(i.width,i.height)),c=document.createElement("canvas");
 c.width=i.width*s;c.height=i.height*s;c.getContext("2d").drawImage(i,0,0,c.width,c.height);return c.toDataURL("image/jpeg",.7)};

// voice notes
let voice="",recorder=null;
$("rec").onclick=async()=>{
 if(recorder)return recorder.stop?.();
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:true}),parts=[];
  const r=recorder=new MediaRecorder(stream,{audioBitsPerSecond:24000});
  const timer=setTimeout(()=>r.state==="recording"&&r.stop(),30000);
  r.ondataavailable=e=>parts.push(e.data);
  r.onstop=()=>{clearTimeout(timer);stream.getTracks().forEach(t=>t.stop());$("rec").textContent="Record again";
   const f=new FileReader();f.onload=()=>{recorder=null;voice=f.result;$("preview").src=voice;$("preview").hidden=false};f.readAsDataURL(new Blob(parts,{type:r.mimeType}))};
  r.start();$("rec").textContent="Stop recording";
 }catch(e){say("Allow microphone access to record.")}
};
const confetti=()=>{for(let i=0;i<40;i++){const s=document.createElement("span");s.className="c";s.textContent=["🎉","✨","❄️","⭐"][i%4];s.style.left=Math.random()*95+"vw";s.style.animationDelay=Math.random()+"s";document.body.append(s);setTimeout(()=>s.remove(),4000)}};

// video
let film="";
// 3D scene
const W=Math.min(innerWidth-24,436),H=Math.min(W*1.15,innerHeight*.6);
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(45,W/H,.1,100),world=new THREE.Group();
cam.position.set(0,3.4,9);cam.lookAt(0,2,0);
const gl=new THREE.WebGLRenderer({antialias:true,alpha:true});gl.setPixelRatio(Math.min(devicePixelRatio,2));gl.setSize(W,H);$("scene").append(gl.domElement);
const sun=new THREE.DirectionalLight(0xffffff,.8);sun.position.set(3,6,5);
scene.add(world,sun,new THREE.HemisphereLight(0xbfd0ff,0x334466,.7));
const mesh=(g,color,x=0,y=0,z=0,glow=0,p=world)=>{const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color,roughness:.45,metalness:.2,emissive:color,emissiveIntensity:glow}));m.position.set(x,y,z);p.add(m);return m};
const ball=r=>new THREE.SphereGeometry(r,16,12);
const THEMES=[["#1f7a5c","#ffd166"],["#3d6b35","#c8553d"],["#8fbfb5","#ffffff"],["#0f5c5a","#e59bff"],["#2f8f4e","#ff5d73"]];
let look={theme:0,top:"star"},train=null,toy=null;
const speck=(base,dot)=>{const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");x.fillStyle=base;x.fillRect(0,0,128,128);x.strokeStyle=dot;
 for(let i=0;i<500;i++){const a=i*53%128,b=i*97%128;x.beginPath();x.moveTo(a,b);x.lineTo(a+(i%5)-2,b+6);x.stroke()}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(4,2);return t};
const box=(w,h,d,c,x,y,z,g,p)=>mesh(new THREE.BoxGeometry(w,h,d),c,x,y,z,g,p);
const cone=(r,h,c,x,y,z,g,p,n=12)=>mesh(new THREE.ConeGeometry(r,h,n),c,x,y,z,g,p);
function ornament(kind,c,p){const g=new THREE.Group();g.position.set(...p);
 if(kind==="star")mesh(new THREE.OctahedronGeometry(.18),c,0,0,0,.25,g);
 else if(kind==="bell")cone(.14,.26,c,0,0,0,.25,g);
 else if(kind==="cane"){box(.06,.3,.06,"#ffffff",0,0,0,.2,g);mesh(new THREE.TorusGeometry(.08,.035,8,12,Math.PI),c,.08,.15,0,.3,g)}
 else if(kind==="flake")for(let i=0;i<3;i++)box(.34,.04,.04,c,0,0,0,.5,g).rotation.z=i*1.05;
 else if(kind==="orange")mesh(new THREE.CylinderGeometry(.14,.14,.05,16),"#f28c28",0,0,0,.2,g).rotation.x=1.57;
 else if(kind==="bow")[-1,1].forEach(d=>cone(.1,.2,c,d*.1,0,0,.25,g).rotation.z=d*1.57);
 else mesh(ball(.14),c,0,0,0,.25,g);
 return g}
const tag=(g,id)=>g.traverse(m=>m.userData.id=id);
function draw(items){
 world.clear();train=toy=null;const n=items.length,[leaf,trim]=THEMES[look.theme]||THEMES[0];
 mesh(new THREE.CylinderGeometry(4,4,.2,48),"#ffffff",0,-.1).material.map=speck("#dfe7ff","#ffffff");
 const t=new THREE.Group();world.add(t);t.scale.setScalar(.4+.6*Math.min(n,8)/8);
 mesh(new THREE.CylinderGeometry(.25,.3,.8),"#8a5a44",0,.4,0,0,t);
 const layers=[[1.8,1.8,1.6],[1.4,1.6,2.6],[1,1.4,3.5]],needles=speck("#cccccc","#555555");
 layers.forEach(([r,h,y])=>cone(r,h,leaf,0,y,0,0,t,32).material.setValues({map:needles,emissiveIntensity:0,metalness:0,roughness:.9}));
 const rad=y=>Math.max(...layers.map(([r,h,c])=>Math.abs(y-c)<=h/2?r*(c+h/2-y)/h:0));
 const at=(i,y,off=.08)=>{const a=i*2.4,r=rad(y)+off;return[Math.cos(a)*r,y,Math.sin(a)*r]};
 items.slice(0,20).forEach((o,i)=>{if(o.kind==="gift")return;const g=ornament(o.kind,o.color,at(i,.95+(i*7%20)*.14));tag(g,o.id);t.add(g)});
 items.filter(o=>o.kind==="gift").forEach((o,i)=>{const a=i*.9,r=1.5+(i%3)*.3,g=new THREE.Group();g.position.set(Math.cos(a)*r,.18+Math.floor(i/21)*.36,Math.sin(a)*r);
  box(.34,.34,.34,o.color,0,0,0,0,g);box(.36,.36,.07,trim,0,0,0,0,g);cone(.09,.12,trim,0,.22,0,0,g);tag(g,o.id);world.add(g)});
 if(n>=4)for(let i=0;i<70;i++)mesh(ball(.035),trim,...at(i*.13,1+i*.04,.03),.3,t);
 if(n>=8)for(let i=0;i<30;i++)mesh(ball(.05),["#ff5d73","#5ee0c1","#8fb8ff"][i%3],...at(i+.5,.95+i*.095),1,t);
 if(n>=13)for(let i=0;i<120;i++)mesh(ball(.025),"#ffffff",(i*37%100)/12-4,(i*53%100)/18,(i*71%100)/12-4,.6);
 const lit=n>=20,c=lit?"#ffd166":"#56609c";
 if(look.top==="angel"){cone(.2,.45,c,0,4.35,0,lit?.6:0,t);mesh(ball(.12),c,0,4.68,0,lit?.6:0,t)}
 else if(look.top==="bow")[-1,1].forEach(d=>cone(.2,.45,c,d*.22,4.35,0,lit?.6:0,t).rotation.z=d*1.57);
 else mesh(new THREE.OctahedronGeometry(lit?.4:.2),c,0,4.4,0,lit?1:0,t);
 // after the star: 21-30 railway, 31-40 village, 41-50 sky, then lights
 const extra=(k,g)=>{const o=items[k];if(o&&o.kind!=="gift")tag(g,o.id)};
 for(let q=0;q<Math.min(n-20,4);q++){const m=mesh(new THREE.TorusGeometry(2.6,.05,6,24,Math.PI/2),"#8a5a44",0,.03,0);m.rotation.set(Math.PI/2,0,q*Math.PI/2);extra(20+q,m)}
 if(n>=25){train=new THREE.Group();world.add(train);
  for(let q=0;q<Math.min(n-24,6);q++){const w=new THREE.Group(),a=-q*.22;w.position.set(Math.cos(a)*2.6,.2,Math.sin(a)*2.6);w.rotation.y=-a;
   box(.28,.22,.45,q?items[24+q].color:"#c8353d",0,0,0,.2,w);if(!q)box(.1,.25,.1,"#222222",0,.2,.12,0,w);extra(24+q,w);train.add(w)}}
 for(let q=0;q<Math.min(n-30,10);q++){const a=q*.628+.3,g=new THREE.Group();g.position.set(Math.cos(a)*3.4,0,Math.sin(a)*3.4);g.rotation.y=-a;
  if(q===4)box(.8,.3,.4,"#8a5a44",0,.15,0,0,g);
  else if(q===9){const m=mesh(new THREE.TorusGeometry(.35,.12,8,16,Math.PI),"#6b6f8f",-.8,0,0,0,g)}
  else if(q%3===2)cone(.22,.7,leaf,0,.35,0,0,g);
  else{box(.4,.35,.4,items[30+q].color,0,.18,0,0,g);cone(.36,.25,"#ffffff",0,.48,0,0,g,4).rotation.y=.78;box(.1,.12,.42,"#ffd166",0,.18,0,1,g)}
  extra(30+q,g);world.add(g)}
 items.slice(40).forEach((o,i)=>{const g=new THREE.Group();g.position.set(((i*47%90)/90-.5)*6,3.6+(i*29%20)/12,-1-(i%3)*.5);
  if(i<6)mesh(new THREE.CylinderGeometry(.13,.1,.24,10),o.color,0,0,0,.8,g);else mesh(ball(.07),o.color,0,0,0,1,g);
  if(o.kind!=="gift")tag(g,o.id);world.add(g)});
 if(n>=50){const g=new THREE.Group();g.position.set(-1.4,5,0);box(.5,.2,.25,"#c8353d",0,0,0,.4,g);[.55,.95].forEach(x=>box(.25,.14,.1,"#8a5a44",x,.05,0,.3,g));world.add(g)}
}
function showToy(k){if(toy)world.remove(toy);toy=new THREE.Group();toy.position.set(0,2,2.6);
 if(k==="teddy"){mesh(ball(.3),"#a9713f",0,0,0,.2,toy);mesh(ball(.22),"#a9713f",0,.42,0,.2,toy);[-1,1].forEach(d=>mesh(ball(.09),"#a9713f",d*.18,.62,0,.2,toy))}
 else if(k==="snowman"){[[.32,0],[.23,.45],[.16,.78]].forEach(([r,y])=>mesh(ball(r),"#ffffff",0,y,0,.3,toy));cone(.04,.18,"#f28c28",0,.78,.22,.3,toy).rotation.x=1.57}
 else{mesh(new THREE.CylinderGeometry(.18,.18,.6,16),"#dfe7ff",0,0,0,.2,toy);cone(.18,.3,"#ff5d73",0,.45,0,.3,toy);cone(.3,.25,"#ff5d73",0,-.35,0,.3,toy,4)}
 world.add(toy)}
let down=null,moved=0,tap=()=>{};
const el=gl.domElement,ray=new THREE.Raycaster();
el.onpointerdown=e=>{down=e.clientX;moved=0};
el.onpointermove=e=>{if(down===null)return;const d=e.clientX-down;world.rotation.y+=d*.01;moved+=Math.abs(d);down=e.clientX};
el.onpointerup=e=>{down=null;if(moved>6)return;const b=el.getBoundingClientRect();
 ray.setFromCamera({x:(e.clientX-b.left)/b.width*2-1,y:1-(e.clientY-b.top)/b.height*2},cam);
 const hit=ray.intersectObjects(world.children,true).find(h=>h.object.userData.id);if(hit)tap(hit.object.userData.id)};
el.onpointercancel=()=>down=null;
(function loop(){if(train)train.rotation.y-=.006;if(toy)toy.rotation.y+=.03;gl.render(scene,cam);requestAnimationFrame(loop)})();
draw([]);

// ---- visual upgrade: sky, snow, textures, glow ----
const cv=(w,h,paint)=>{const c=document.createElement("canvas");c.width=w;c.height=h;paint(c.getContext("2d"));return c};
const tx=c=>new THREE.CanvasTexture(c);
const glowTex=tx(cv(64,64,x=>{const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,"#fff");g.addColorStop(.25,"rgba(255,255,255,.5)");g.addColorStop(1,"rgba(255,255,255,0)");x.fillStyle=g;x.fillRect(0,0,64,64)}));
const glow=(color,size,p)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));s.scale.setScalar(size);p.add(s);return s};
// reflections for glass baubles
const env=new THREE.CubeTexture([0,1,2,3,4,5].map(i=>cv(64,64,x=>{const g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,"#fff1d0");g.addColorStop(.5,"#8a3040");g.addColorStop(1,"#180a14");x.fillStyle=g;x.fillRect(0,0,64,64);x.fillStyle="#fff";x.fillRect(8+i*7,10,9,9)})));env.needsUpdate=true;
const stripes=tx(cv(64,64,x=>{x.fillStyle="#fff";x.fillRect(0,0,64,64);x.strokeStyle="#bbb";x.lineWidth=7;for(let i=-64;i<128;i+=22){x.beginPath();x.moveTo(i,0);x.lineTo(i+64,64);x.stroke()}}));
gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.15;
gl.domElement.style.cssText+=";border-radius:22px;border:1px solid #b8893a";
const warm=new THREE.PointLight(0xffb45c,.9,9);warm.position.set(0,2,2.5);scene.add(warm);

// sky
const uni={top:{value:new THREE.Color()},low:{value:new THREE.Color()}};
scene.add(new THREE.Mesh(new THREE.SphereGeometry(45,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:uni,
 vertexShader:"varying float y;void main(){y=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
 fragmentShader:"uniform vec3 top,low;varying float y;void main(){gl_FragColor=vec4(mix(low,top,smoothstep(-.15,.45,y)),1.);}"})));
const SKIES=[["#2b2163","#f08a5d"],["#050a24","#1d3b6e"],["#07202b","#1f6f5c"],["#4a5a9a","#ffd9a0"]].map(p=>p.map(c=>new THREE.Color(c)));
const points=(n,size,place)=>{const a=new Float32Array(n*3);for(let i=0;i<n;i++)a.set(place(),i*3);const g=new THREE.BufferGeometry();g.setAttribute("position",new THREE.BufferAttribute(a,3));
 const p=new THREE.Points(g,new THREE.PointsMaterial({size,map:glowTex,transparent:true,depthWrite:false}));scene.add(p);return p};
const rnd=(a,b)=>a+Math.random()*(b-a);
const stars=points(350,.5,()=>[rnd(-25,25),rnd(-1,22),rnd(-28,-18)]);
const snow=points(450,.09,()=>[rnd(-6,6),rnd(0,8),rnd(-5,5)]);
const moon=glow("#fff3cf",3.5,scene);moon.position.set(5,8,-14);
const aurora=[0,1].map(k=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(34,6,40,1),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
 map:tx(cv(256,128,x=>{for(let i=0;i<256;i+=3){const g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,"rgba(0,0,0,0)");g.addColorStop(.6,k?"#a060ff":"#3dffb0");g.addColorStop(1,"rgba(0,0,0,0)");x.globalAlpha=.3+.7*Math.random();x.fillStyle=g;x.fillRect(i,0,3,128)}}))}));m.position.set(k*3,7+k*1.5,-18-k);scene.add(m);return m});
const sleigh=new THREE.Sprite(new THREE.SpriteMaterial({transparent:true,map:tx(cv(256,64,x=>{x.font="44px serif";x.fillText("🦌🦌🛷🎅",20,48)}))}));sleigh.scale.set(4,1,1);scene.add(sleigh);

// dress up whatever draw() builds
const plain=draw;
draw=items=>{
 plain(items);
 const lamps=[];
 world.traverse(m=>{if(!m.isMesh)return;const p=m.geometry.parameters,mat=m.material;
  if(m.geometry.type==="SphereGeometry"&&p.radius>=.13&&p.radius<=.15){mat.envMap=env;mat.metalness=.85;mat.roughness=.12;mat.emissiveIntensity=.08}
  if(m.geometry.type==="BoxGeometry"&&p.width===.34){mat.map=stripes;mat.roughness=.3;mat.emissiveIntensity=.08}
  if(m.geometry.type==="SphereGeometry"&&p.radius<=.08&&mat.emissiveIntensity>=.3&&mat.color.getHexString()!=="ffffff")lamps.push(m)});
 lamps.forEach(m=>glow(m.material.color,.3,m));
 const tree=world.children[1],leaf=new THREE.Color(THEMES[look.theme||0][0]);
 const tufts=new THREE.InstancedMesh(new THREE.ConeGeometry(.07,.3,5),new THREE.MeshStandardMaterial({roughness:.85}),900),o=new THREE.Object3D(),up=new THREE.Vector3(0,1,0);
 [[1.8,1.8,1.6],[1.4,1.6,2.6],[1,1.4,3.5]].forEach(([r,h,y],k)=>{for(let i=0;i<300;i++){
  const f=Math.sqrt((i+.5)/300)*.97,a=i*2.4+k,R=r*f,out=new THREE.Vector3(Math.cos(a),-.25,Math.sin(a)).normalize();
  o.position.set(Math.cos(a)*R,y+h/2-h*f,Math.sin(a)*R);o.quaternion.setFromUnitVectors(up,out);o.updateMatrix();
  tufts.setMatrixAt(k*300+i,o.matrix);tufts.setColorAt(k*300+i,leaf.clone().offsetHSL(0,0,(i%7-3)*.018+(i%23===0?.35:0)))}});
 tree.add(tufts);
 if(items.length>=20){const s=glow("#ffd166",2,tree);s.position.set(0,4.4,0)}
};

let mood=-1;
const skyBtn=Object.assign(document.createElement("button"),{textContent:"Sky: changing"});
skyBtn.onclick=()=>{mood=mood===3?-1:mood+1;skyBtn.textContent="Sky: "+["changing","dusk","night","northern lights","dawn"][mood+1]};
$("scene").after(skyBtn);
const calm=matchMedia("(prefers-reduced-motion:reduce)").matches;
(function animate(ms=0){
 const s=ms/1000,pos=mood<0?(calm?1:s/15%4):mood,i=Math.floor(pos),j=(i+1)%4,f=THREE.MathUtils.smoothstep(pos-i,.5,1);
 uni.top.value.copy(SKIES[i][0]).lerp(SKIES[j][0],f);uni.low.value.copy(SKIES[i][1]).lerp(SKIES[j][1],f);
 const near=k=>(i===k?1-f:0)+(j===k?f:0);
 stars.material.opacity=(near(1)+near(2)+near(0)*.3)*(.8+.2*Math.sin(s*2));
 aurora.forEach((m,k)=>{m.material.opacity=near(2)*.75;const p=m.geometry.attributes.position;for(let v=0;v<p.count;v++)p.setZ(v,Math.sin(p.getX(v)*.3+s*(calm?0:.6)+k*2)*1.5);p.needsUpdate=true});
 if(!calm){const p=snow.geometry.attributes.position;for(let v=0;v<p.count;v++){let y=p.getY(v)-.008-(v%5)*.002;p.setY(v,y<0?8:y);p.setX(v,p.getX(v)+Math.sin(s+v)*.002)}p.needsUpdate=true;
  sleigh.position.set((s%25)*2.2-20,6.2+Math.sin(s*2)*.2,-10)}else sleigh.visible=false;
 requestAnimationFrame(animate)})();
draw([]);

// ---- shadows, textures and Santa ----
gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFSoftShadowMap;sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
const bark=tx(cv(64,64,x=>{x.fillStyle="#ccc";x.fillRect(0,0,64,64);x.fillStyle="#666";for(let i=0;i<60;i++)x.fillRect(i*29%64,i*17%64,3,14)}));
const frost=tx(cv(256,256,x=>{x.fillStyle="#dde6ff";x.fillRect(0,0,256,256);for(let i=0;i<1400;i++){x.fillStyle=i%9?"#cdd8f5":"#fff";x.beginPath();x.arc(i*97%256,i*61%256,1+i%3,0,7);x.fill()}}));
const dressed=draw;
draw=items=>{dressed(items);
 world.traverse(m=>{if(!m.isMesh||m.isInstancedMesh)return;const p=m.geometry.parameters,a=m.material;m.castShadow=m.receiveShadow=true;
  if(p.radiusTop===4){a.map=a.bumpMap=frost;a.bumpScale=.06;a.emissiveIntensity=0;a.metalness=0;a.roughness=.85}
  if(p.radiusTop===.25){a.map=a.bumpMap=bark;a.bumpScale=.08;a.emissiveIntensity=0}
  if(a.map&&p.radius>=1){a.bumpMap=a.map;a.bumpScale=.12}a.needsUpdate=true})};

function buildSanta(){
 const g=new THREE.Group(),soft=(c,r,x,y,z,sy=1,p=g)=>{const m=mesh(ball(r),c,x,y,z,.18,p);m.scale.y=sy;m.material.metalness=0;m.material.roughness=.7;return m};
 const red="#d7263d",skin="#ffd2b8",white="#fffaf2",gold="#f2c14e",brown="#a86b3c";
 box(1.1,.45,.7,red,0,.15,0,.15,g);box(.14,.55,.72,red,-.55,.4,0,.15,g);
 [-.3,.3].forEach(z=>box(1.4,.07,.07,gold,0,-.17,z,.3,g));
 soft(red,.34,-.05,.6,0);soft("#2b1b17",.27,-.05,.5,.12,.25);
 soft(skin,.33,-.05,1.08,.04);
 [-.12,.12].forEach(x=>{soft("#24140f",.055,x-.05,1.14,.34,1.3);soft(white,.018,x-.03,1.17,.39);soft("#ff8fa3",.055,x*1.7-.05,1.02,.31,.6)});
 soft("#ff9d8a",.055,-.05,1.05,.38);
 [[-.22,.93,.22],[.12,.93,.22],[-.05,.86,.28],[-.15,.78,.24],[.05,.78,.24],[-.15,1,.34],[.05,1,.34]].forEach(([x,y,z])=>soft(white,.11,x,y,z));
 soft(white,.3,-.05,1.3,0,.35);cone(.27,.5,red,.02,1.56,0,.2,g,20).rotation.z=-.4;soft(white,.11,.14,1.82,0);
 const arm=new THREE.Group();arm.position.set(.25,.72,.05);g.add(arm);soft(red,.11,.14,.1,0,1,arm);soft(white,.1,.27,.22,0,1,arm);
 soft("#1f7a5c",.25,-.5,.6,-.1);box(.08,.08,.3,gold,-.5,.82,-.1,.4,g);
 [[1.15,.18],[1.55,-.18]].forEach(([x,z])=>{soft(brown,.2,x,.2,z,.85);soft(brown,.17,x+.14,.48,z);soft("#ff2f45",.06,x+.31,.46,z+.03);soft("#24140f",.03,x+.25,.55,z+.13);
  [-.08,.08].forEach(d=>box(.035,.22,.035,gold,x+.1+d,.7,z,.3,g).rotation.z=-d*4);[-.1,.1].forEach(d=>box(.06,.22,.06,brown,x+d,-.05,z,0,g))});
 g.userData.arm=arm;g.scale.setScalar(.85);return g}

async function pickSanta(items,treeId){
 const r=await Promise.all(items.filter(o=>o.early!==false).map(async o=>[b64(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(treeId+o.id))),o.id]));
 return r.sort((a,b)=>a[0]<b[0]?-1:1)[0]?.[1]}
let santaTitle="🎅 Santa brought you a wish!";
async function santaArrives(items,treeId){
 const chosen=await pickSanta(items,treeId);
 const santa=buildSanta();santa.position.set(-7,2.5,2.8);scene.add(santa);
 $("scene").scrollIntoView({behavior:"smooth"});say("🔔 Ho ho ho! Santa is on his way…");
 const t0=performance.now();let told=false;
 const bye=btn("👋","Say bye to Santa",()=>{bye.remove();santa.userData.bye=true;const from=santa.position.x,start=performance.now();
  (function leave(t){const k=Math.min((t-start)/2500,1);santa.position.set(from+8*k*k,.45+2.5*k,2.8);
   if(k<1)return requestAnimationFrame(leave);scene.remove(santa);
   const again=[...document.querySelectorAll("#links button")].find(x=>x.textContent.startsWith("🎅"));if(again)again.hidden=false})(start)});
 (function ride(now){if(santa.userData.bye)return;const k=Math.min((now-t0)/4000,1),e=1-Math.pow(1-k,3);
  santa.position.set(-7+6.4*e,2.5-2.05*e+Math.sin(now/220)*.05,2.8);santa.userData.arm.rotation.z=Math.sin(now/180)*.5;
  if(k===1&&!told){told=true;tap(chosen).then(()=>{$("msg").prepend(Object.assign(document.createElement("h2"),{textContent:santaTitle}));const p=$("msg").querySelector("p");if(p&&santaTitle.includes("brought"))p.textContent=p.textContent.replace(/^[^:]*:/,"Your secret Santa:")})}
  requestAnimationFrame(ride)})(t0);
}

// ---- zoom, full screen, base styles, carol, easter eggs ----
scene.remove(sleigh);
const stage=$("scene");el.style.border="0";
const bar=document.createElement("div");bar.className="bar";stage.append(bar);
const toast=document.createElement("div");toast.className="toast";stage.append(toast);
let toastTimer;const hint=t=>{toast.textContent=t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.textContent="",2500)};
const btn=(text,label,fn)=>{const b=Object.assign(document.createElement("button"),{textContent:text,type:"button"});b.setAttribute("aria-label",label);b.onclick=()=>fn(b);bar.append(b);return b};
const zoom=z=>{cam.zoom=Math.min(2.6,Math.max(.7,z));if(cam.zoom<=1)cam.position.y=3.4;cam.updateProjectionMatrix()};
const fit=()=>{const full=stage.classList.contains("full"),w=full?innerWidth:W,h=full?innerHeight:H;gl.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()};
btn("➕","Zoom in",()=>zoom(cam.zoom*1.25));btn("➖","Zoom out",()=>zoom(cam.zoom/1.25));
const fullBtn=btn("⛶","Full screen",b=>{b.textContent=stage.classList.toggle("full")?"✕":"⛶";fit()});
addEventListener("resize",fit);
// carol: Jingle Bells (1857), played by the browser
let audio=null;
let song=-1;
const SONGS=[["Jingle Bells","E1 E1 E2 E1 E1 E2 E1 G1 C1.5 D.5 E4 H1 H1 H1.5 H.5 H1 E1 E1 E.5 E.5 E1 D1 D1 E1 D2 G2"],
 ["We Wish You a Merry Christmas","d1 g1 g.5 a.5 g.5 F.5 e1 e1 e1 a1 a.5 B.5 a.5 g.5 F1 d1 d1 B1 B.5 C.5 B.5 a.5 g1 e1 d.5 d.5 e1 a1 F1 g2"],
 ["Deck the Halls","g1.5 f.5 e1 d1 c1 d1 e1 c1 d.5 e.5 f.5 d.5 e1.5 d.5 c1 b1 c2"]];
const HZ={b:247,c:262,d:294,e:330,f:349,F:370,g:392,a:440,B:494,C:523,D:587,E:659,H:698,G:784};
btn("🎵","Next carol or stop",b=>{
 if(audio){audio.close();audio=null}
 song=song===2?-1:song+1;b.classList.toggle("on",song>=0);
 if(song<0)return hint("Music off");
 hint("♪ "+SONGS[song][0]);
 const ctx=audio=new(window.AudioContext||window.webkitAudioContext)(),tune=SONGS[song][1].split(" ");
 const play=()=>{if(audio!==ctx)return;let t=ctx.currentTime+.1;
  tune.forEach(n=>{const d=parseFloat(n.slice(1))*.3,o=ctx.createOscillator(),g=ctx.createGain();o.type="triangle";o.frequency.value=HZ[n[0]];
   g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+d);t+=d});
  setTimeout(play,(t-ctx.currentTime+1)*1000)};play()});
// base styles (remembered on this device)
const paint=(bg,draw2)=>tx(cv(256,256,x=>{x.fillStyle=bg;x.fillRect(0,0,256,256);draw2(x)}));
const BASES={Snow:frost,
 Wood:paint("#8a5532",x=>{x.fillStyle="#5d351d";for(let i=0;i<256;i+=32){x.fillRect(i,0,3,256);x.fillRect(i,i*5%256,32,2)}}),
 Velvet:paint("#a3132b",x=>{x.strokeStyle="#f2c14e";x.lineWidth=5;[50,95,120].forEach(r=>{x.beginPath();x.arc(128,128,r,0,7);x.stroke()})}),
 Candy:paint("#fff",x=>{x.fillStyle="#d7263d";for(let i=0;i<12;i+=2){x.beginPath();x.moveTo(128,128);x.arc(128,128,190,i*Math.PI/6,(i+1)*Math.PI/6);x.fill()}}),
 Ice:paint("#9fd8f0",x=>{x.strokeStyle="#fff";for(let i=0;i<40;i++){x.beginPath();x.moveTo(i*97%256,i*41%256);x.lineTo(i*53%256,i*89%256);x.stroke()}})};
let base2="Snow";try{base2=localStorage.getItem("base")||"Snow"}catch(e){}
const floor=()=>world.children.forEach(m=>{if(m.geometry?.parameters?.radiusTop===4){m.material.map=m.material.bumpMap=BASES[base2]||frost;m.material.color.set("#ffffff");m.material.emissive.set("#000000");m.material.needsUpdate=true}});
const styled=draw;draw=items=>{styled(items);floor()};
btn("🎨","Change the base",()=>{const k=Object.keys(BASES);base2=k[(k.indexOf(base2)+1)%k.length];floor();hint(base2+" base");try{localStorage.setItem("base",base2)}catch(e){}});
// particles and bounces
const burst=(p,colors,n=30,g=.003)=>{for(let i=0;i<n;i++){const s=glow(colors[i%colors.length],.22,scene);s.position.copy(p);
 const v=new THREE.Vector3(Math.random()-.5,Math.random()-.3,Math.random()-.5).multiplyScalar(.12);let life=60;
 (function f(){s.position.add(v);v.y-=g;s.material.opacity=life/60;if(life--)requestAnimationFrame(f);else{scene.remove(s);s.material.dispose()}})()}};
const wiggle=(o,type)=>{if(o.userData.busy)return;o.userData.busy=1;const y=o.position.y,r=o.rotation.z,s=o.scale.clone();let t=0;
 (function f(){t+=.05;const w=Math.sin(t*Math.PI*4)*(1-t);
  if(type==="hop")o.position.y=y+Math.abs(w)*.5;else if(type==="pop")o.scale.copy(s).multiplyScalar(1+w*.5);else o.rotation.z=r+w*.08;
  if(t<1)requestAnimationFrame(f);else{o.position.y=y;o.rotation.z=r;o.scale.copy(s);o.userData.busy=0}})()};
let moonTaps=0;
function poke(e){
 const b=el.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-b.left)/b.width*2-1,y:1-(e.clientY-b.top)/b.height*2},cam);
 if(ray.intersectObject(moon).length){burst(moon.position,["#ffffff","#8fb8ff"],60,0);hint(++moonTaps%3?"The moon winks at you 🌙":"Secret found: northern lights!");if(!(moonTaps%3)){mood=2;skyBtn.textContent="Sky: northern lights"}return}
 const hit=ray.intersectObjects(world.children,true).find(h=>h.object.isMesh);
 if(!hit)return burst(ray.ray.at(8,new THREE.Vector3()),["#ffffff","#f2c14e"],14);
 const o=hit.object,p=o.geometry.parameters||{};
 if(o.userData.id){wiggle(o,"pop");burst(hit.point,["#f2c14e","#ff5d73"],14);if(stage.classList.contains("full"))fullBtn.click();tap(o.userData.id)}
 else if(p.radiusTop===4){burst(hit.point,["#ffffff","#8fb8ff"],18);hint("Crunch! ❄️")}
 else if(hit.point.y>4*world.children[1].scale.y){burst(hit.point,["#ff5d73","#f2c14e","#5ee0c1","#e59bff"],90);hint("Fireworks! 🎆")}
 else if(o.parent!==world){wiggle(world.children[1],"shake");burst(hit.point,["#ffffff"],25);hint("The tree shakes off some snow")}
 else{wiggle(o,"hop");hint("Boing!")}
}
// drag to spin, pinch or scroll to zoom
const touches=new Map();let gap=0,travel=0;
el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);if(!touches.size)travel=0;touches.set(e.pointerId,e);gap=0};
el.onpointermove=e=>{const last=touches.get(e.pointerId);if(!last)return;const dx=e.clientX-last.clientX,dy=e.clientY-last.clientY;touches.set(e.pointerId,e);travel+=Math.abs(dx)+Math.abs(dy);
 if(touches.size===2){const[a,c]=[...touches.values()],d=Math.hypot(a.clientX-c.clientX,a.clientY-c.clientY);if(gap)zoom(cam.zoom*d/gap);gap=d;travel=99}
 else{world.rotation.y+=dx*.01;if(cam.zoom>1)cam.position.y=Math.min(5,Math.max(2,cam.position.y+dy*.008))}};
el.onpointerup=e=>{const single=touches.size===1;touches.delete(e.pointerId);gap=0;if(single&&travel<8)poke(e)};
el.onpointercancel=e=>{touches.delete(e.pointerId);gap=0};
el.onwheel=e=>{e.preventDefault();zoom(cam.zoom*(e.deltaY<0?1.1:.9))};
draw([]);

// ---- angel, textured village and train, ground rockets ----
const tile=(bg,line,w,h)=>tx(cv(128,128,x=>{x.fillStyle=bg;x.fillRect(0,0,128,128);x.strokeStyle=line;x.lineWidth=3;for(let r=0;r*h<128;r++)for(let c=-1;c*w<128;c++)x.strokeRect(c*w+(r%2)*w/2,r*h,w,h)}));
const brick=tile("#fff","#999",32,16),roofTex=tile("#fff","#a9bbe0",22,18),planks=tile("#fff","#777",128,20),needle=speck("#ddd","#666");
const skin2=(m,t)=>{m.material.map=m.material.bumpMap=t;m.material.bumpScale=.04;m.material.metalness=0;m.material.emissiveIntensity=.06;m.material.needsUpdate=true};
function angel(lit){
 const a=new THREE.Group(),b=lit?.35:.12,ivory="#fff6e6",gold="#f2c14e",face="#ffd9c2";
 cone(.26,.52,ivory,0,.26,0,b,a,24);mesh(new THREE.TorusGeometry(.24,.022,8,24),gold,0,.04,0,.4,a).rotation.x=1.57;
 mesh(ball(.13),face,0,.62,0,.25,a);mesh(ball(.14),"#e0a44a",0,.65,-.045,.15,a);
 [-1,1].forEach(d=>{mesh(ball(.017),"#2b1b17",d*.045,.63,.125,0,a);mesh(ball(.022),"#ff8fa3",d*.075,.59,.11,.3,a);if(d>0)mesh(new THREE.OctahedronGeometry(.05),gold,0,.4,.2,.8,a).scale.set(1.6,1.9,.8);
  cone(.055,.24,ivory,d*.11,.4,.11,b,a).rotation.z=d*.9;
  [[.24,.5,.2,.09,-.5],[.3,.38,.16,.07,-.9],[.27,.27,.12,.05,-1.3]].forEach(([x,y,l,w,r])=>{const f=mesh(ball(1),"#ffffff",d*x,y,-.12,b+.15,a);f.scale.set(l,w,.03);f.rotation.z=d*-r})});
 mesh(new THREE.TorusGeometry(.11,.018,8,28),gold,0,.82,0,1,a).rotation.x=1.45;
 a.position.y=4.02;a.scale.setScalar(1.15);return a}
const rockets=()=>[1.15,2.05,4.3].forEach((a,i)=>{const g=new THREE.Group(),c=["#d7263d","#2f7de1","#8a3ffc"][i];g.position.set(Math.cos(a)*2.15,0,Math.sin(a)*2.15);
 mesh(new THREE.CylinderGeometry(.015,.015,.3,6),"#a86b3c",0,.15,0,0,g);skin2(mesh(new THREE.CylinderGeometry(.09,.09,.34,16),c,0,.44,0,.2,g),stripes);
 cone(.12,.18,"#f2c14e",0,.7,0,.3,g,16);g.userData.n=i;g.scale.setScalar(1.15);g.traverse(m=>m.userData.rocket=g);world.add(g)});
const fancy=draw;
draw=items=>{fancy(items);
 const tree=world.children[1];
 if(look.top==="angel"){tree.children.filter(m=>m.isMesh&&m.position.y>4.3&&m.position.x===0).forEach(m=>tree.remove(m));const an=angel(items.length>=20),n=items.length;
  an.children.slice().forEach(m=>{const p=m.geometry.parameters;
   const need=p.radius===.11?20            // halo
    :p.radius===1?13                       // wings
    :p.radius===.05||p.radius===.055?9     // arms and hands
    :m.position.y>.55?5                    // head, hair and face
    :1;                                    // gown
   if(n<need)an.remove(m)});
  tree.add(an)}
 world.children.slice().forEach(g=>{
  if(g.isMesh&&g.geometry.parameters.radius===2.6)for(let i=0;i<8;i++){const a=g.rotation.z+i*Math.PI/16,s=box(.3,.03,.07,"#5a3722",Math.cos(a)*2.6,.015,Math.sin(a)*2.6,0,world);s.rotation.y=-a}
  if(!g.isGroup)return;
  if(g.position.y===5)return world.remove(g); // old sleigh boxes
  g.children.slice().forEach(m=>{if(!m.isMesh)return;const p=m.geometry.parameters;
   if(p.radiusTop===.13)m.geometry=ball(.08); // old lanterns
   if(p.width===.4&&p.height===.35){skin2(m,brick);box(.1,.18,.02,"#5a3722",0,.09,.21,0,g);box(.08,.18,.08,"#8a3040",.12,.55,0,0,g)}
   if(p.radius===.36){skin2(m,roofTex);mesh(ball(.05),"#ffffff",0,.63,0,.3,g)}
   if(p.radius===.22&&p.height===.7){skin2(m,needle);cone(.09,.2,"#ffffff",0,.62,0,.25,g)}
   if(p.width===.8){skin2(m,planks);box(.95,.08,.52,"#8a3040",0,.34,0,.1,g);[-.22,.22].forEach(x=>box(.14,.12,.42,"#ffd166",x,.17,0,.8,g))}
   if(p.width===.28){skin2(m,stripes);box(.32,.05,.49,"#f2c14e",0,.13,0,.3,g);[-.15,.15].forEach(x=>[-.14,.14].forEach(z=>mesh(new THREE.CylinderGeometry(.065,.065,.04,14),"#2b2b33",x,-.11,z,0,g).rotation.z=1.57))}
  })});
 rockets()};
const flare=(at,colors)=>{const parts=[];for(let i=0;i<110;i++){const s=glow(i%8?colors[i%2]:"#ffffff",.26,scene);s.position.copy(at);
  const v=new THREE.Vector3().setFromSphericalCoords(i%3?.075:.045,Math.acos(2*Math.random()-1),Math.random()*6.29);parts.push([s,v])}
 let life=90;(function f(){parts.forEach(([s,v])=>{s.position.add(v);v.multiplyScalar(.96);v.y-=.0012;s.material.opacity=Math.min(1,life/45)});
  if(life--)requestAnimationFrame(f);else parts.forEach(([s])=>{scene.remove(s);s.material.dispose()})})()};
function launch(g){
 if(!g.visible)return;g.visible=false;
 const from=g.getWorldPosition(new THREE.Vector3()),to=new THREE.Vector3(from.x*.5,4.3+Math.random(),0),head=glow("#fff1b0",.5,scene);let k=0;
 (function up(){k+=.018;head.position.lerpVectors(from,to,1-(1-k)*(1-k));
  const spark=glow("#ffb347",.2,scene);spark.position.copy(head.position);let t=18;(function fade(){spark.material.opacity=t/18;if(t--)requestAnimationFrame(fade);else{scene.remove(spark);spark.material.dispose()}})();
  if(k<1)return requestAnimationFrame(up);
  scene.remove(head);const sets=[["#ff4d6d","#ffd166"],["#5ee0c1","#8fb8ff"],["#e59bff","#ffd166"]],n=g.userData.n;
  flare(to,sets[n]);setTimeout(()=>flare(to.clone().add(new THREE.Vector3(.9,-.4,0)),sets[n]),280);setTimeout(()=>g.visible=true,2500)})()}
const oldPoke=poke;
poke=e=>{const b=el.getBoundingClientRect();ray.setFromCamera({x:(e.clientX-b.left)/b.width*2-1,y:1-(e.clientY-b.top)/b.height*2},cam);
 const hit=ray.intersectObjects(world.children,true).find(h=>h.object.isMesh);
 if(hit?.object.userData.rocket){hint("Whoosh! 🎆");launch(hit.object.userData.rocket)}else oldPoke(e)};
draw([]);

// ---- proper steam train ----
const coach=c=>tx(cv(128,64,x=>{x.fillStyle=c;x.fillRect(0,0,128,64);x.fillStyle="#f2c14e";x.fillRect(0,4,128,4);x.fillRect(0,52,128,4);
 for(let i=8;i<128;i+=40){x.fillStyle="#f2c14e";x.fillRect(i,14,30,30);x.fillStyle="#fff3b0";x.fillRect(i+4,18,22,22);x.fillStyle="#f2c14e";x.fillRect(i+14,18,3,22)}}));
const steamless=draw;
draw=items=>{steamless(items);
 if(!train)return;
 train.children.forEach((w,q)=>{
  const id=w.children[0].userData.id,color="#"+w.children[0].material.color.getHexString();w.clear();
  const tube=(r,len,c,x,y,z,glowing=.08)=>mesh(new THREE.CylinderGeometry(r,r,len,18),c,x,y,z,glowing,w);
  box(.26,.06,.48,"#26262e",0,-.06,0,0,w);
  [-.15,.15].forEach(x=>(q?[-.15,.15]:[-.16,.02,.17]).forEach(z=>{tube(.075,.035,"#17171c",x,-.1,z,0).rotation.z=1.57;tube(.028,.045,"#f2c14e",x,-.1,z,.3).rotation.z=1.57}));
  box(.05,.03,.14,"#8d8d99",0,-.06,-.29,.2,w); // coupler
  if(q){
   const body=box(.3,.22,.46,color,0,.09,0,0,w);body.material.map=body.material.emissiveMap=coach(color);
   body.material.color.set("#ffffff");body.material.emissive.set("#ffffff");body.material.emissiveIntensity=.3;body.material.metalness=0;
   const roof=tube(.17,.5,"#7a1f2b",0,.19,0);roof.rotation.x=1.57;roof.scale.z=.55;
  }else{
   tube(.12,.32,"#c8202f",0,.09,.08).rotation.x=1.57;
   [-.02,.1,.21].forEach(z=>tube(.127,.025,"#f2c14e",0,.09,z,.3).rotation.x=1.57);
   box(.3,.3,.18,"#b11d2b",0,.13,-.16,.1,w);box(.36,.05,.24,"#1f5c41",0,.31,-.16,.1,w);
   [-.152,.152].forEach(x=>box(.01,.11,.1,"#fff3b0",x,.19,-.16,.9,w));
   tube(.045,.18,"#26262e",0,.27,.17);tube(.07,.05,"#f2c14e",0,.37,.17,.3);tube(.05,.08,"#f2c14e",0,.22,.02,.3);
   mesh(ball(.045),"#fff3b0",0,.11,.26,1,w);glow("#ffdd88",.4,w).position.set(0,.11,.29);
   cone(.14,.13,"#26262e",0,-.06,.3,0,w,4).rotation.x=1.57;
   const puffs=[0,1,2,3].map(()=>glow("#ffffff",.2,w)),owner=train;
   (function smoke(ms=0){if(train!==owner)return;puffs.forEach((s,i)=>{const k=(ms/1400+i/4)%1;s.position.set(0,.42+k*.6,.17-k*.5);s.scale.setScalar(.12+k*.35);s.material.opacity=.75*(1-k)});requestAnimationFrame(smoke)})();
  }
  w.scale.setScalar(1.15);w.position.y=.23;w.traverse(m=>{m.userData.id=id;if(m.isMesh)m.castShadow=true});
 })};
draw([]);

// ---- candy-cane arch over the track ----
const stripeArch=tx(cv(128,16,x=>{x.fillStyle="#fff";x.fillRect(0,0,128,16);x.fillStyle="#d7263d";for(let i=0;i<128;i+=16)x.fillRect(i,0,8,16)}));
const blocked=draw;
draw=items=>{blocked(items);
 world.children.forEach(g=>g.children.slice().forEach(m=>{
  if(!m.isMesh||m.geometry.parameters.radius!==.35)return;
  const id=m.userData.id;m.geometry=new THREE.TorusGeometry(.55,.07,12,48,Math.PI);m.scale.y=1.6;
  m.material.map=stripeArch;m.material.color.set("#ffffff");m.material.emissive.set("#000000");m.material.needsUpdate=true;
  const star=mesh(new THREE.OctahedronGeometry(.11),"#f2c14e",-.8,.98,0,1,g);star.userData.id=id;
  [-.55,.55].forEach(d=>{mesh(ball(.1),"#1f5c41",-.8+d,.06,0,.1,g).userData.id=id})}))};
draw([]);

// ---- neat placing, rocket count, sky limit ----
const messy=draw;
draw=items=>{messy(items);
 const n=items.length,tree=world.children[1],kinds=new Map(items.map((o,i)=>[o.id,i]));
 const layers=[[1.8,1.8,1.6],[1.4,1.6,2.6],[1,1.4,3.5]],rad=y=>Math.max(...layers.map(([r,h,c])=>Math.abs(y-c)<=h/2?r*(c+h/2-y)/h:0));
 const slots=[];[[1.15,7,0],[2,6,.5],[2.8,4,.2],[3.45,3,.9]].forEach(([y,c,off])=>{for(let k=0;k<c;k++){const a=off+k*6.283/c,r=rad(y)+.12;slots.push([Math.cos(a)*r,y,Math.sin(a)*r])}});
 tree.children.forEach(g=>{if(g.isGroup&&g.children[0]){const i=kinds.get(g.children[0].userData.id);if(i<20)g.position.set(...slots[i])}});
 world.children.filter(g=>g.isGroup&&g.children[0]?.geometry?.parameters.width===.34).forEach((g,i)=>{
  if(i>=28)return world.remove(g);const up=Math.floor(i/14),a=1.57+(i%14%2?1:-1)*Math.ceil(i%14/2)*.448;
  g.position.set(Math.cos(a)*1.75,.18+up*.44,Math.sin(a)*1.75);g.rotation.y=-a});
 world.children.filter(g=>g.isGroup&&g.position.z<=-1&&g.position.y>=3.6).slice(30).forEach(g=>world.remove(g));
 world.children.filter(g=>g.children[0]?.userData.rocket).slice(n>=35?3:n>=15?2:1).forEach(g=>world.remove(g));
};
// toys peeking out of an open gift box
let present=null;
showToy=k=>{if(present)scene.remove(present);const p=present=new THREE.Group(),toyG=new THREE.Group();p.position.set(0,1.5,4.6);p.rotation.x=.18;
 const b=(r,c,x,y,z,sy=1)=>{const m=mesh(ball(r),c,x,y,z,.22,toyG);m.scale.y=sy;m.material.metalness=0;m.material.roughness=.8;return m};
 const red="#c8202f",gold="#f2c14e",dark="#1d120c",white="#fffaf2";
 if(k==="teddy"){const f="#b0763f",l="#e8c08f";b(.26,f,0,0,0,1.1);b(.17,l,0,-.02,.13);b(.23,f,0,.42,0);b(.11,l,0,.36,.18,.8);b(.04,dark,0,.4,.29);
  [-1,1].forEach(d=>{b(.1,f,d*.18,.62,0);b(.055,l,d*.18,.62,.07);b(.028,dark,d*.085,.49,.2);b(.1,f,d*.28,.08,.08,1.4).rotation.z=d*.7;cone(.07,.13,red,d*.075,.22,.22,.3,toyG).rotation.z=d*1.57})}
 else if(k==="snowman"){b(.29,white,0,0,0);b(.2,white,0,.4,0);[-1,1].forEach(d=>{b(.025,dark,d*.07,.46,.18);box(.3,.025,.025,"#6b4326",d*.34,.16,0,0,toyG).rotation.z=d*.6});
  cone(.035,.17,"#f28c28",0,.4,.26,.3,toyG).rotation.x=1.57;[.1,0,-.1].forEach(y=>b(.028,dark,0,y,.29));mesh(new THREE.TorusGeometry(.17,.045,10,24),red,0,.25,0,.3,toyG).rotation.x=1.57;box(.09,.22,.05,red,.1,.14,.2,.3,toyG);
  mesh(new THREE.CylinderGeometry(.19,.19,.03,20),dark,0,.57,0,0,toyG);mesh(new THREE.CylinderGeometry(.12,.12,.19,20),dark,0,.68,0,0,toyG);mesh(new THREE.CylinderGeometry(.123,.123,.045,20),red,0,.61,0,.3,toyG)}
 else{const cyl=mesh(new THREE.CylinderGeometry(.17,.19,.55,24),white,0,.12,0,.2,toyG);cone(.17,.3,red,0,.55,0,.3,toyG,24);
  mesh(new THREE.TorusGeometry(.075,.022,10,24),gold,0,.22,.18,.4,toyG);b(.07,"#7ec8ff",0,.22,.155);[0,2.09,4.19].forEach(a=>cone(.11,.27,red,Math.sin(a)*.2,-.12,Math.cos(a)*.2,.3,toyG,4));cone(.1,.2,gold,0,-.28,0,1,toyG).rotation.x=3.14}
 p.add(toyG);const side=(w,h,d,x,y,z)=>box(w,h,d,red,x,y,z,.15,p);
 side(1,.05,.8,0,-.55,0);side(1,.55,.05,0,-.3,-.4);side(1,.55,.05,0,-.3,.4);side(.05,.55,.8,-.5,-.3,0);side(.05,.55,.8,.5,-.3,0);
 box(.14,.56,.02,gold,0,-.3,.44,.3,p);const lid=box(1.08,.09,.86,red,0,.2,-.75,.15,p);lid.rotation.x=1.2;box(.15,.1,.87,gold,0,0,.01,.3,lid);
 scene.add(p);el.scrollIntoView({behavior:"smooth",block:"center"});const t0=performance.now();
 (function pop(now){if(present!==p)return;const t=(now-t0)/1000;toyG.position.y=-.45+Math.min(t,1)*.45+Math.sin(t*3)*.03;toyG.rotation.y=Math.sin(t*1.5)*.5;
  if(t<9)requestAnimationFrame(pop);else{scene.remove(p);present=null}})(t0)};
// a proper Santa sleigh
const plainSanta=buildSanta;
buildSanta=()=>{const g=plainSanta();g.children.slice().forEach(m=>{const w=m.geometry?.parameters.width;if(w===1.1||w===.14||w===1.4)g.remove(m)});
 const s=new THREE.Shape();s.moveTo(-.75,.75);s.quadraticCurveTo(-.45,.8,-.4,.42);s.quadraticCurveTo(0,.25,.35,.34);s.quadraticCurveTo(.5,.65,.75,.52);s.quadraticCurveTo(.66,-.06,.3,-.08);s.lineTo(-.45,-.08);s.quadraticCurveTo(-.7,0,-.75,.75);
 [-.38,.32].forEach(z=>{mesh(new THREE.ExtrudeGeometry(s,{depth:.06,bevelEnabled:true,bevelSize:.025,bevelThickness:.02}),"#c8202f",0,0,z,.15,g);
  box(1.3,.06,.05,"#f2c14e",0,-.24,z+.03,.4,g);mesh(new THREE.TorusGeometry(.17,.032,8,24,4.4),"#f2c14e",.65,-.07,z+.03,.4,g).rotation.z=-1.57;[-.35,.3].forEach(x=>box(.05,.18,.05,"#f2c14e",x,-.15,z+.03,.3,g))});
 box(1,.08,.7,"#8a1522",-.05,-.05,0,0,g);[["#1f5c41",-.55,.72,.12],["#2f7de1",-.62,.6,.26]].forEach(([c,x,y,z])=>{box(.2,.2,.2,c,x,y,z,.3,g);box(.22,.05,.22,"#f2c14e",x,y,z,.4,g)});
 box(.7,.02,.02,"#5a3722",.75,.5,.2,0,g).rotation.z=-.15;return g};

// ---- record or pick a clip (up to 10 s), shrunk in the browser ----
const clipRecorder=(stream,done)=>{const parts=[],r=new MediaRecorder(stream,{videoBitsPerSecond:250000,audioBitsPerSecond:24000});
 r.ondataavailable=e=>parts.push(e.data);
 r.onstop=()=>{const f=new FileReader();f.onload=()=>{recorder=null;const v=$("vprev");v.srcObject=null;v.muted=false;
  if(f.result.length>2500000){film="";v.hidden=true;say("That video is too large. Try a shorter one.")}else{film=v.src=f.result;v.hidden=false;say("Video ready ✔")}done()};
  f.readAsDataURL(new Blob(parts,{type:r.mimeType}))};
 recorder=r;r.start();setTimeout(()=>r.state==="recording"&&r.stop(),10000);return r};
$("film").onclick=async()=>{
 if(recorder)return recorder.stop?.();
 let stream;
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true,video:{width:320,height:240,frameRate:15}});
  const v=$("vprev");v.srcObject=stream;v.muted=true;v.hidden=false;v.play();film="";
  clipRecorder(stream,()=>{stream.getTracks().forEach(t=>t.stop());$("film").textContent="Record again"});
  $("film").textContent="Stop video";
 }catch(e){recorder=null;stream?.getTracks().forEach(t=>t.stop());say("Couldn’t record. Allow the camera, or choose a clip instead.")}
};
$("clip").onchange=async()=>{
 const file=$("clip").files[0];if(!file||recorder)return;
 recorder={};film="";say("Preparing your clip… keep this page open.");
 const v=document.createElement("video"),ac=new(window.AudioContext||window.webkitAudioContext)(),out=ac.createMediaStreamDestination();
 try{
  v.src=URL.createObjectURL(file);v.playsInline=true;ac.createMediaElementSource(v).connect(out);ac.resume();await v.play();
  const c=document.createElement("canvas"),s=Math.min(1,320/Math.max(v.videoWidth,v.videoHeight));c.width=v.videoWidth*s;c.height=v.videoHeight*s;
  const paintFrame=()=>{c.getContext("2d").drawImage(v,0,0,c.width,c.height);if(!v.paused&&!v.ended)requestAnimationFrame(paintFrame)};paintFrame();
  const r=clipRecorder(new MediaStream([...c.captureStream(15).getVideoTracks(),...out.stream.getAudioTracks()]),()=>{v.pause();ac.close();URL.revokeObjectURL(v.src)});
  v.onended=()=>r.state==="recording"&&r.stop();
 }catch(e){recorder=null;ac.close();say("Couldn’t read that clip. Try another one.")}
};

// pages
const base=location.origin+location.pathname;
const copy=t=>navigator.clipboard.writeText(t).then(()=>say("Copied!"),()=>prompt("Copy this link",t));
async function start(){
 const [mode,val]=location.hash.slice(1).split("=");
 if(!val)return;
 const [id,token,key]=val.split("."),own=mode==="o";
 const tree=await rpc("get_tree",{p_id:id});
 if(!tree)return say("Tree not found.");
 $("create").hidden=true;$("give").hidden=own;$("links").hidden=!own;
 $("title").textContent=tree.name+"’s tree";
 look=tree.pub;
 const show=items=>{draw(items);const n=items.length,next=[1,4,8,13,20,25,31,41,50].find(x=>x>n);
  $("status").textContent=next?`${next-n} more to the next upgrade`:`Everything is unlocked! ${n} wishes and counting.`};
 show(tree.items);
 $("share").onclick=()=>copy(base+"#t="+id);
 $("secret").onclick=()=>copy(location.href);
 $("mine").onclick=()=>{location.href=base};
 $("kind").onchange=()=>$("photoRow").hidden=$("kind").value!=="gift";
 const when=new Date(tree.reveal_at);
 if(own){
  say(`Save your secret link now. It can’t be recovered. Wishes open on ${when.toDateString()}.`);
  tap=async itemId=>{try{
   const data=await rpc("open_item",{p_id:itemId,p_token:token});
   if(!data)return say("Locked until "+when.toDateString());
   const w=await unlock(data,JSON.parse(atob(key)));
   $("msg").replaceChildren();
   const p=document.createElement("p");p.textContent=`${w.from||"Anonymous"}: ${w.wish}`;$("msg").append(p);
   if(w.photo?.startsWith("data:image/")){const i=new Image();i.src=w.photo;$("msg").append(i)}
   if(w.voice?.startsWith("data:audio/")){const a=new Audio(w.voice);a.controls=true;$("msg").append(a)}
   if(w.video?.startsWith("data:video/")){const v=document.createElement("video");v.src=w.video;v.controls=true;v.playsInline=true;v.style.width="100%";$("msg").append(v)}
   if(w.toy)showToy(w.toy);
   confetti();$("msg").scrollIntoView({behavior:"smooth"});
   const d=document.createElement("button");d.textContent="Delete this";$("msg").append(d);
   d.onclick=async()=>{await rpc("delete_item",{p_id:itemId,p_token:token});location.reload()};
  }catch(e){say("Couldn’t open that one.")}};
 }
 if(own&&Date.now()>=when&&tree.items.length){
  const b=Object.assign(document.createElement("button"),{textContent:"🎅 Santa is here! Tap to meet him"});
  $("links").prepend(b);b.onclick=()=>{b.hidden=true;santaArrives(tree.items,id)};
 }
 if(!own&&Date.now()>=when){
  let mine={};try{mine=JSON.parse(localStorage.getItem("santa:"+id)||"{}")}catch(e){}
  const chosen=await pickSanta(tree.items,id);
  if(mine[chosen]){santaTitle="🎅 You are the secret Santa!";tap=async i=>{if(i===chosen)say("Your wish was picked for Santa to deliver: "+mine[chosen])};santaArrives(tree.items,id)}
 }
 $("list")?.remove();
 if(own&&tree.items.length){
  const wrap=document.createElement("div"),open=document.createElement("button"),list=document.createElement("div");wrap.id="list";open.textContent=`📜 All wishes (${tree.items.length})`;
  list.hidden=true;list.style.cssText="max-height:260px;overflow:auto";open.onclick=()=>list.hidden=!list.hidden;
  tree.items.forEach((o,i)=>{const b=document.createElement("button");b.textContent=`${i+1}. ${o.kind==="gift"?"🎁 Gift box":"✨ "+o.kind}`;b.onclick=()=>tap(o.id);list.append(b)});
  wrap.append(open,list);$("msg").before(wrap);
 }
 $("keep").hidden=!own;
 $("keep").onclick=async()=>{
  if(Date.now()<when)return say("The keepsake unlocks on "+when.toDateString());
  say("Preparing your keepsake…");
  try{
   const doc=document.createElement("div"),add=(tagName,p={})=>doc.appendChild(Object.assign(document.createElement(tagName),p));
   add("h1",{textContent:tree.name+"’s tree"});
   for(const o of (await rpc("get_tree",{p_id:id})).items){
    const w=await unlock(await rpc("open_item",{p_id:o.id,p_token:token}),JSON.parse(atob(key)));
    add("p",{textContent:`${w.from||"Anonymous"}: ${w.wish}${w.toy?" ("+w.toy+")":""}`});
    for(const [k,el,pre] of [["photo","img","data:image/"],["voice","audio","data:audio/"],["video","video","data:video/"]])
     if(w[k]?.startsWith(pre))add(el,{src:w[k]}).setAttribute("controls","");
   }
   const url=URL.createObjectURL(new Blob(['<meta charset="utf-8"><style>img,video{max-width:100%}</style>'+doc.innerHTML],{type:"text/html"}));
   Object.assign(document.createElement("a"),{href:url,download:"twigo-keepsake.html"}).click();say("Keepsake downloaded.");
  }catch(e){say("Couldn’t make the keepsake. Try again.")}
 };
 $("send").onclick=async()=>{
  if(recorder)return say("Stop the recording first.");
  const wish=$("wish").value.trim();if(!wish&&!($("kind").value==="gift"&&(voice||film)))return say("Add a message, or a voice note or video in a gift box.");
  $("send").disabled=true;
  try{
   const obj={from:$("from").value.trim(),wish},f=$("photo").files[0];
   if($("kind").value==="gift"&&f)obj.photo=await shrink(f);
   if($("kind").value==="gift"){if(voice)obj.voice=voice;if(film)obj.video=film;if($("toy").value)obj.toy=$("toy").value}
   const newId=await rpc("add_item",{p_tree:id,p_kind:$("kind").value,p_color:$("color").value,p_data:await lock(obj,tree.pub)});
   try{const k="santa:"+id,m=JSON.parse(localStorage.getItem(k)||"{}");m[newId]=wish||"Your voice and video wish";localStorage.setItem(k,JSON.stringify(m))}catch(e){}
   show((await rpc("get_tree",{p_id:id})).items);
   $("wish").value="";$("photo").value="";$("clip").value="";voice="";film="";$("toy").value="";$("preview").hidden=$("vprev").hidden=true;$("film").textContent="Record a video (10 s)";$("rec").textContent="Record a voice note (30 s)";say("Added! If you are picked as Santa, you’ll find out here on the 25th, so come back on this device.");
  }catch(e){say("That didn’t save. Please try again.")}
  $("send").disabled=false;
 };
}
$("make").onclick=async()=>{
 const name=$("owner").value.trim();if(!name)return say("Enter your name.");
 try{
  const k=await crypto.subtle.generateKey(EC,true,["deriveKey"]),token=crypto.randomUUID();
  const now=new Date();let reveal=new Date(now.getFullYear(),11,25);if(now>reveal)reveal=now;
  const pub=await crypto.subtle.exportKey("jwk",k.publicKey);pub.theme=+$("theme").value;pub.top=$("top").value;
  const id=await rpc("create_tree",{p_name:name,p_pub:pub,p_reveal:reveal.toISOString(),p_token:token});
  const priv=await crypto.subtle.exportKey("jwk",k.privateKey);
  location.hash=`o=${id}.${token}.${btoa(JSON.stringify(priv))}`;location.reload();
 }catch(e){say("Couldn’t create the tree. Check config.js and schema.sql.")}
};
onhashchange=()=>location.reload();
start().catch(()=>say("Couldn’t load the tree."));
