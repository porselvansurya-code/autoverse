/*
 * AUTOVERSE 3D showroom (real Ferrari model, Draco-compressed .glb).
 * app.js calls startShowroom(element) when the Showroom page opens and stopShowroom() when it closes.
 *
 * Features: 360° rotate, zoom, reset, full screen, paint and wheel finish, lighting, camera angles,
 * inside (driver's seat) view, parts list, tap a part for its name and details, double-tap to separate,
 * explode all, assemble, hide body, X-ray view (default) and a cinematic animation that plays once.
 *
 * Needs the scripts in index.html: three.min.js, GLTFLoader.js and draco_decoder.js (internet connection).
 * The model itself is stored in js/ferrari-model.js, so no web server is needed.
 *
 * HOW TO ADD ANOTHER MODEL: replace FERRARI_GLB_B64 with your own model, or load a .glb from models/
 * with GLTFLoader (needs Live Server). Part names come from the model's node names; add matching
 * entries to the INFO list below so the details card shows good text.
 * NOTE: every car currently uses this one demo model. Only models that contain separate parts
 * (engine, doors, seats) can show those parts separately.
 */
const SHOWROOM_CSS = `
.shw{display:grid;grid-template-columns:1fr 330px;gap:18px;align-items:start;margin-top:8px}
.shw #wrap{position:relative;height:min(72vh,640px);border-radius:12px;overflow:hidden;background:#050505;border:1px solid #232323}
.shw #wrap canvas{width:100%;height:100%;display:block;cursor:grab;touch-action:none}
.shw .ov{position:absolute;left:12px;bottom:12px;display:flex;gap:8px;flex-wrap:wrap;z-index:3}
.shw .ov button{background:rgba(0,0,0,.65);color:#fff;border:1px solid #555;padding:8px 14px;border-radius:999px;font:600 13px inherit;cursor:pointer}
.shw .ov button:hover{border-color:var(--ac)}
.shw .hint{position:absolute;right:12px;top:12px;background:rgba(0,0,0,.6);border:1px solid #333;border-radius:10px;padding:6px 12px;font-size:12px;color:#c9cbce;z-index:3;pointer-events:none}
.shw .gl{border:1px solid var(--ln);border-radius:12px;padding:18px;background:#fff;max-height:min(72vh,640px);overflow:auto}
.shw .sw{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}.shw .sw button{width:32px;height:32px;border-radius:50%;border:2px solid #ccc;cursor:pointer}.shw .sw button.on{border-color:#111;box-shadow:0 0 0 2px #fff,0 0 0 4px var(--ac)}
.shw .chip{padding:7px 12px;border-radius:999px;border:1px solid #c9ccd0;background:#fff;color:#111;cursor:pointer;font-size:13px;margin:0 6px 6px 0}.shw .chip.on{background:#111;color:#fff;border-color:#111}
.shw .pi{background:var(--soft);border:1px solid var(--ln);border-radius:10px;padding:14px;margin:12px 0}.shw .pi h3{font-size:16px;margin:2px 0 6px}.shw .pi p{color:var(--mu);font-size:13px;margin-bottom:8px}.shw .pi small{color:var(--ac);font-size:11px;letter-spacing:.1em}
.shw .mt{display:flex;justify-content:space-between;gap:8px;color:var(--mu);font-size:13px;margin-bottom:10px}
.shw #pl{max-height:140px;overflow:auto}.shw #pl .chip{font-size:12px;padding:5px 10px}
.shw .emp{padding:30px}
.plb{position:absolute;display:none;pointer-events:none;background:#E4500F;color:#fff;padding:5px 11px;border-radius:8px;font-size:13px;font-weight:700;z-index:5;white-space:nowrap}
.shw .hs{position:absolute;display:none;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;border:2px solid #fff;background:#FF5A1F;color:#fff;font:700 12px inherit;z-index:4;cursor:pointer;box-shadow:0 0 0 4px rgba(255,90,31,.35);padding:0}
.shw .src{font-size:11px;color:var(--mu);margin:2px 0 8px}
@media(max-width:900px){.shw{grid-template-columns:1fr}.shw #wrap{height:60vh}.shw .gl{max-height:none}}
`;

// ---- 3D engine (real Ferrari GLB) ----
const E={ok:false,on:false,err:"",sp:null,V:{}};
const INFO=[[/door/,"Door","Doors give passengers access to the cabin and add side-impact protection.","Body panel"],
[/bonnet|hood/,"Bonnet","The bonnet covers and protects the engine compartment.","Body panel"],
[/bumper/,"Bumper","Bumpers help protect the front and rear of the body.","Body panel"],
[/^(body|main)$|panel|fender|roof/,"Body panels","Outer body panels form the exterior structure and styling.","Body panel"],
[/glass|window|windshield|windscreen/,"Glass","Windscreen and window glass give visibility and weather protection.","Glass"],
[/brake|caliper|disc|rotor/,"Brake system","The brakes slow down and stop the vehicle.","Brakes"],
[/wheel|rim|tire|tyre|centre|nuts/,"Wheel & tyre","Wheels and tyres support the vehicle and provide road grip.","Wheels and tyres"],
[/steering/,"Steering wheel","The steering wheel controls the vehicle's direction.","Cabin control"],
[/seat/,"Seat","Seats carry the passengers and provide comfort.","Cabin"],
[/leather/,"Upholstery","Seat and cabin upholstery.","Cabin"],
[/dash|interior|console/,"Dashboard & interior","The dashboard houses the driving controls, instruments and screen.","Cabin"],
[/carpet|floor/,"Floor","Floor covering that reduces cabin noise.","Cabin"],
[/chrome|metal/,"Metal details","Metal and chrome accents.","Trim"],
[/light|lamp|led|signal/,"Lighting","Headlights, tail lights and indicators for visibility and signalling.","Lighting"],
[/grill/,"Front grille","The grille lets air reach the cooling system and shapes the front styling.","Body"],
[/mirror/,"Mirror","Mirrors give the driver a view to the sides and rear.","Body"],
[/wiper/,"Wipers","Wipers keep the windscreen clear.","Body"],
[/plastic|trim|blue|yellow/,"Trim & accents","Trim pieces and accents.","Trim"]];
const nmL=p=>(p.name||"").toLowerCase();
/* Real specifications. Cars 1-6 use published manufacturer/trade figures (they vary by variant); other cars use the details in js/data.js. */
const SYSX={engine:/engine|motor|powertrain/,gear:/gear|transmission|clutch/,wheel:/wheel|rim|tire|tyre/,susp:/suspension|shock|strut|spring|damper/,brake:/brake|caliper|disc|rotor/,safe:/airbag/,seat:/seat/};
const TATA_SYS={
1:[["Engine","engine","Turbo petrol, diesel and CNG options provide the vehicle's propulsion.","1.2L turbo petrol / 1.5L diesel / 1.2L CNG"],["Transmission","gear","Transfers engine power to the driving wheels.","5-speed MT, 6-speed MT, 6-speed AMT or 7-speed DCT, depending on variant"],["Wheels","wheel","Support the vehicle and provide road contact.","R16"],["Suspension","susp","Absorbs road irregularities and keeps the vehicle stable.","Front MacPherson strut; rear twist beam"],["Brakes","brake","Provide the braking force to slow and stop the vehicle.","Front disc, rear drum"]],
2:[["Engine","engine","Provides power for city and highway driving.","1.2L Revotron petrol, 1199 cc; turbo option available"],["Transmission","gear","Transfers power from the engine to the wheels.","5-speed MT, 5-speed AMT or 6-speed MT, depending on engine"],["Wheels","wheel","Provide support and road contact.","185/70 R15 on the listed base variant"],["Suspension","susp","Gives comfort and stability over uneven roads.","Front MacPherson strut; rear semi-independent twist beam"],["Brakes","brake","Provide controlled stopping.","Front disc, rear drum"]],
3:[["Engine","engine","Provides efficient performance for everyday driving.","1.2L petrol; turbo petrol and CNG versions also published"],["Transmission","gear","Transfers engine power to the front wheels.","5-speed MT; 6-speed MT or DCT, depending on version"],["Wheels","wheel","Provide road contact and vehicle support.","R15 / R16, depending on variant"],["Suspension","susp","Helps maintain ride comfort and stability.","Front MacPherson; rear twist beam"],["Brakes","brake","Help slow down and stop the vehicle.","Front disc, rear drum"]],
4:[["Engine","engine","The turbocharged diesel engine delivers power for SUV driving.","2.0L Kryotec, 1956 cc, 170 PS and 350 Nm"],["Transmission","gear","Transfers engine power to the driving wheels.","6-speed manual or automatic"],["Wheels","wheel","Support the SUV and provide road grip.","R17, R18 or R19, depending on variant"],["Suspension","susp","Helps maintain stability and passenger comfort.","Front MacPherson; rear semi-independent twist blade"],["Safety systems","safe","Electronic safety features help protect occupants and assist the driver.","Airbags, ESP and ADAS on selected variants"]],
6:[["Engine","engine","Petrol, turbo petrol and diesel engines power the Creta.","1.5L petrol (1497 cc, 115 PS, 144 Nm), 1.5L turbo petrol or 1.5L diesel (1493 cc)"],["Transmission","gear","Transfers engine power to the front wheels.","Manual, CVT, DCT or torque-converter automatic, depending on variant"],["Wheels","wheel","Support the SUV and provide road grip.","205/65 R16, 215/60 R17 or 215/55 R18, depending on variant"],["Suspension","susp","Keeps the ride comfortable and stable.","Front MacPherson strut with coil springs; rear torsion beam"],["Brakes","brake","Provide controlled stopping.","Disc brakes front and rear"],["Safety systems","safe","Airbags and electronic aids help protect occupants.","6 airbags standard; ABS with EBD"]],
5:[["Engine","engine","The turbocharged diesel engine powers the seven-seat SUV.","2.0L Kryotec, 1956 cc, 170 PS and 350 Nm"],["Transmission","gear","Transfers engine power to the wheels.","Manual or automatic, depending on variant"],["Wheels","wheel","Provide support and road grip.","235/65 R17 or 245/55 R19"],["Suspension","susp","Maintains ride comfort and stability.","Front MacPherson; rear semi-independent twist blade"],["Brakes","brake","A disc braking system gives controlled stopping.","Front and rear disc"]]};
function sysFor(id){
  const c=car(id);if(!c)return[];
  if(TATA_SYS[id])return TATA_SYS[id].map(x=>({n:x[0],rx:SYSX[x[1]],d:x[2],s:x[3]}));
  const L=[];
  if(c.engine)L.push({n:"Engine",rx:SYSX.engine,d:"The engine provides the vehicle's power.",s:c.engine+(c.capacity?" · "+c.capacity:"")});
  if(c.transmission)L.push({n:"Transmission",rx:SYSX.gear,d:"Transfers engine power to the wheels.",s:c.transmission});
  if(c.fuel&&c.fuel.length)L.push({n:"Fuel",rx:null,d:"Fuel options offered across the variants.",s:c.fuel.join(" / ")});
  if(c.seating)L.push({n:"Seating",rx:SYSX.seat,d:"Seats carry the passengers.",s:c.seating+" seats"});
  return L;
}
function specFor(name){
  if(typeof WANT!=="undefined"&&WANT.key==="demo")return null;
  const n=name.toLowerCase();
  for(const x of sysFor(SEL))if(x.rx&&x.rx.test(n))return x;
  return null;
}
const pretty=n=>n.replace(/_/g," ").replace(/ (f|r)(l|r)$/,(m,a,b)=>" "+(a=="f"?"front":"rear")+" "+(b=="l"?"left":"right")).replace(/^./,c=>c.toUpperCase());
const pinfo=n=>{for(const r of INFO)if(r[0].test(n.toLowerCase()))return r;return[0,pretty(n),"A component of the vehicle assembly.","Vehicle part"]};
async function loadEngine(buf){
if(!window.THREE||!THREE.GLTFLoader||typeof DracoDecoderModule==="undefined")throw new Error("3D libraries could not load");
const draco=E.draco||(E.draco=(await new Promise(r=>DracoDecoderModule({}).then(m=>r({m})))).m);
const TY={Float32Array:"DT_FLOAT32",Int8Array:"DT_INT8",Int16Array:"DT_INT16",Int32Array:"DT_INT32",Uint8Array:"DT_UINT8",Uint16Array:"DT_UINT16",Uint32Array:"DT_UINT32"};
const dl={preload(){},decodeDracoFile(buf,cb,ids,types){const db=new draco.DecoderBuffer();db.Init(new Int8Array(buf),buf.byteLength);const dec=new draco.Decoder(),g=new draco.Mesh();
if(!dec.DecodeBufferToMesh(db,g).ok())throw new Error("Draco decode failed");const geo=new THREE.BufferGeometry();
for(const n in ids){const at=dec.GetAttributeByUniqueId(g,ids[n]),tp=types&&types[n],T=typeof tp==="function"?tp:(self[tp]||Float32Array),nc=at.num_components(),nv=g.num_points()*nc,bl=nv*T.BYTES_PER_ELEMENT,p=draco._malloc(bl);
dec.GetAttributeDataArrayForAllPoints(g,at,draco[TY[T.name]],bl,p);geo.setAttribute(n,new THREE.BufferAttribute(new T(draco.HEAPF32.buffer,p,nv).slice(),nc));draco._free(p)}
const ni=g.num_faces()*3,ip=draco._malloc(ni*4);dec.GetTrianglesUInt32Array(g,ni*4,ip);geo.setIndex(new THREE.BufferAttribute(new Uint32Array(draco.HEAPF32.buffer,ip,ni).slice(),1));draco._free(ip);
draco.destroy(g);draco.destroy(dec);draco.destroy(db);cb(geo)}};
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.outputEncoding=THREE.sRGBEncoding;r.toneMapping=THREE.ACESFilmicToneMapping;r.shadowMap.enabled=true;
const sc=new THREE.Scene();sc.background=new THREE.Color(0x060606);sc.fog=new THREE.Fog(0x060606,14,34);const cam=new THREE.PerspectiveCamera(38,1.75,.05,80);
const es=new THREE.Scene();es.add(new THREE.Mesh(new THREE.BoxGeometry(30,14,30),new THREE.MeshBasicMaterial({color:0x1a1a1a,side:THREE.BackSide})));
[[0,6.8,0,14,.2,3,0xffffff,6],[-8,4,0,.2,3,12,0xffffff,4],[8,4,0,.2,3,12,0xffffff,4],[0,3,-14,16,.4,.4,0xff5a1f,8],[0,3,14,16,.4,.4,0xff5a1f,8]].forEach(a=>{const m=new THREE.Mesh(new THREE.BoxGeometry(a[3],a[4],a[5]),new THREE.MeshBasicMaterial({color:new THREE.Color(a[6]).multiplyScalar(a[7])}));m.position.set(a[0],a[1],a[2]);es.add(m)});
sc.environment=new THREE.PMREMGenerator(r).fromScene(es,.02).texture;
const fl=new THREE.Mesh(new THREE.CircleGeometry(16,64),new THREE.MeshStandardMaterial({color:0x060606,roughness:.55,metalness:.25,envMapIntensity:.2}));fl.rotation.x=-Math.PI/2;fl.receiveShadow=true;sc.add(fl);
const ring=new THREE.Mesh(new THREE.RingGeometry(3.9,4,80),new THREE.MeshBasicMaterial({color:0xff5a1f,side:2}));ring.rotation.x=-Math.PI/2;ring.position.y=.01;sc.add(ring);
const key=new THREE.SpotLight(0xffffff,1.4,40,.5,.6);key.position.set(6,11,6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0004;const pl=new THREE.PointLight(0xff5a1f,1.2,22);pl.position.set(-7,3,-5);sc.add(key,pl);
let u;if(buf)u={buffer:buf};else{const b64=atob(FERRARI_GLB_B64);u=new Uint8Array(b64.length);for(let i=0;i<u.length;i++)u[i]=b64.charCodeAt(i)}
const ld=new THREE.GLTFLoader();ld.setDRACOLoader(dl);const gltf=await new Promise((ok,no)=>ld.parse(u.buffer,"",ok,no));
const cr=gltf.scene,sz=new THREE.Box3().setFromObject(cr).getSize(new THREE.Vector3());cr.scale.setScalar(4.6/Math.max(sz.x,sz.z));
const b2=new THREE.Box3().setFromObject(cr),ct=b2.getCenter(new THREE.Vector3());cr.position.set(-ct.x,-b2.min.y,-ct.z);
let bodyO=null;const rimO=new Set();cr.traverse(o=>{if(o.isMesh){if(o.name==="body"&&!bodyO)bodyO=o.material;if(/^rim_/.test(o.name))rimO.add(o.material)}});
if(!bodyO){let best=0;cr.traverse(o=>{if(o.isMesh&&o.geometry){o.geometry.computeBoundingBox();const z=o.geometry.boundingBox.getSize(new THREE.Vector3()),v=z.x*z.y*z.z;if(v>best){best=v;bodyO=Array.isArray(o.material)?o.material[0]:o.material}}})}
if(!rimO.size)cr.traverse(o=>{if(o.isMesh&&/rim|wheel/i.test(o.name))rimO.add(Array.isArray(o.material)?o.material[0]:o.material)});
const cmap=new Map(),paint=[],rims=[];
const cl=m=>{if(!cmap.has(m)){const c=m.clone();c.userData.o={t:m.transparent,o:m.opacity,d:m.depthWrite};cmap.set(m,c);if(m===bodyO){c.metalness=1;c.roughness=.45;if("clearcoat" in c){c.clearcoat=1;c.clearcoatRoughness=.03}paint.push(c)}if(rimO.has(m))rims.push(c)}return cmap.get(m)};
cr.traverse(o=>{if(o.isMesh){o.castShadow=true;o.material=Array.isArray(o.material)?o.material.map(cl):cl(o.material)}});
sc.add(cr);cr.updateMatrixWorld(true);
const ctr=n=>{const o=cr.getObjectByName(n);return o?new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3()):null};
const wfl=ctr("wheel_fl"),wfr=ctr("wheel_fr"),wrl=ctr("wheel_rl"),wrr=ctr("wheel_rr");let fv=new THREE.Vector3(0,0,-1);if(wfl&&wfr&&wrl&&wrr){fv=wfl.clone().add(wfr).sub(wrl).sub(wrr);fv.y=0;fv.normalize()}
let FA=Math.atan2(fv.x,fv.z),sw=ctr("steering_wheel"),EYE=(sw||new THREE.Vector3(0,1,0)).clone().addScaledVector(fv,-.6);EYE.y=(sw?sw.y:1)+.1;
const cc=new THREE.Box3().setFromObject(cr).getCenter(new THREE.Vector3());
const cvs=new THREE.Box3().setFromObject(cr).getSize(new THREE.Vector3()),cvol=cvs.x*cvs.y*cvs.z;
// ---- movable parts ----
// Step into single wrapper nodes, then open any big group (more than 12 meshes) so a model made of
// many loose meshes gets one selectable part per mesh, while small assemblies (a wheel, a door) stay whole.
const mc=o=>{let n=0;o.traverse(x=>{if(x.isMesh)n++});return n};
let pn=cr;while(pn.children.length===1&&!pn.children[0].isMesh)pn=pn.children[0];
let plist=[...pn.children];
for(let g=0;g<3;g++){const nx=[];let ch=false;plist.forEach(o=>{if(!o.isMesh&&o.children.length&&mc(o)>12){nx.push(...o.children);ch=true}else nx.push(o)});plist=nx;if(!ch)break}
plist=plist.filter(o=>mc(o)>0);
if(plist.length<3){plist=[];cr.traverse(o=>{if(o.isMesh)plist.push(o)})}
const parts=[];
plist.forEach(p=>{
const bx=new THREE.Box3().setFromObject(p);if(bx.isEmpty())return;
const c=bx.getCenter(new THREE.Vector3()),par=p.parent,sz=bx.getSize(new THREE.Vector3());
let d=c.clone().sub(cc);if(d.length()<.4)d.set(0,1,0);d.y+=.3;d.normalize().multiplyScalar(2.25);
const a=par.worldToLocal(c.clone()),b=par.worldToLocal(c.clone().add(d)),mats=new Set();
p.traverse(o=>{if(o.isMesh)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>mats.add(m))});
// o,q0 = home position/rotation; a = part centre (parent space); d = separation offset; t/tt = separation now/target;
// rot/cur = rotation target/current (radians, x y z, turns the part about its own centre); spin = axis index being spun, or -1
p.userData={...p.userData,o:p.position.clone(),q0:p.quaternion.clone(),a,d:b.sub(a),t:0,tt:0,rot:new THREE.Vector3(),cur:new THREE.Vector3(),spin:-1,mats:[...mats],shell:sz.x*sz.y*sz.z/cvol>.35};
parts.push(p)});
console.log("AUTOVERSE detected car parts:",parts.length);
// ---- facing direction, hinged doors and bonnet (found by part names) ----
const cenP=p=>new THREE.Box3().setFromObject(p).getCenter(new THREE.Vector3());
const hasWh=!!(wfl&&wfr&&wrl&&wrr),lonA=cvs.x>=cvs.z?new THREE.Vector3(1,0,0):new THREE.Vector3(0,0,1),upV=new THREE.Vector3(0,1,0);
const isBon=p=>/bonnet|hood/.test(nmL(p))&&!/latch|vent|badge|lock|release|strut|prop/.test(nmL(p));
const isDoor=p=>/door/.test(nmL(p))&&!/glass|window|handle|mirror|lock|seal|speaker|switch|sill|pillar|trim|pad|card/.test(nmL(p));
const doors=parts.filter(isDoor),bonnets=parts.filter(isBon);
if(!hasWh){
  const dir=(arr,sg)=>{const sm=new THREE.Vector3();arr.forEach(p=>{const v=cenP(p).sub(cc);v.y=0;sm.add(v)});return lonA.clone().multiplyScalar((Math.sign(sm.dot(lonA))||1)*sg)};
  const fr=parts.filter(p=>/head ?(light|lamp)|headl|grill/.test(nmL(p))),rr=parts.filter(p=>/tail ?(light|lamp)|taill|boot|trunk|tailgate/.test(nmL(p)));
  let fw=null;if(bonnets.length)fw=dir(bonnets,1);else if(fr.length)fw=dir(fr,1);else if(rr.length)fw=dir(rr,-1);
  if(fw){fv.copy(fw);FA=Math.atan2(fv.x,fv.z)}
  let swc=null;cr.traverse(o=>{if(!swc&&/steering/i.test(o.name))swc=cenP(o)});
  if(swc){EYE.copy(swc).addScaledVector(fv,-.6);EYE.y=swc.y+.1}else{const Ln=Math.max(cvs.x,cvs.z);EYE.set(cc.x+fv.x*.12*Ln,cvs.y*.62,cc.z+fv.z*.12*Ln)}
}
const latV=new THREE.Vector3().crossVectors(upV,fv).normalize();
const mkHinge=(p,kind)=>{
  const bx=new THREE.Box3().setFromObject(p),c=bx.getCenter(new THREE.Vector3()),z=bx.getSize(new THREE.Vector3()),L=Math.abs(z.x*fv.x)+Math.abs(z.z*fv.z);
  let pw,aw,ang;
  if(kind==="door"){pw=c.clone().addScaledVector(fv,L/2);aw=upV.clone();ang=-(Math.sign(c.clone().sub(cc).dot(latV))||1)*1.1}
  else{pw=c.clone().addScaledVector(fv,-L/2);pw.y=bx.max.y;aw=latV.clone();ang=Math.sign(new THREE.Vector3().crossVectors(latV,fv).y)*.95}
  const par=p.parent,pv=par.worldToLocal(pw.clone()),al=par.worldToLocal(pw.clone().add(aw)).sub(pv).normalize();
  p.userData.hg={pv,ax:al,ang};p.userData.h=0;p.userData.ht=0};
if(fv.lengthSq()>.5){doors.forEach(p=>mkHinge(p,"door"));bonnets.forEach(p=>mkHinge(p,"bonnet"))}
console.log("AUTOVERSE doors:",doors.length,"bonnet parts:",bonnets.length);

Object.assign(E, {
    wfl, cc, r, sc, cam,
    car: cr,
    parts,
    paint,
    rims,
    rimC: rims.map(m => m.color.clone()),
    FA,
    EYE,
    key,
    fv,
    pset: new Set(parts),
    rc: new THREE.Raycaster(),
    shell: parts.filter(p => p.userData.shell)
});
E.pl=pl;E.ring=ring;E.doors=doors.filter(p=>p.userData.hg);E.bonnets=bonnets.filter(p=>p.userData.hg);E.hsOn=false;E.v1=new THREE.Vector3();E.v2=new THREE.Vector3();E.q1=new THREE.Quaternion();E.q2=new THREE.Quaternion();
E.V={th:FA+.8,ph:1.3,rd:7.5,tth:FA+.8,tph:1.3,trd:7.5,drag:false,auto:true,in:false,iy:0,ip:0};
const TAU=Math.PI*2,wrp=v=>{v%=TAU;return v>Math.PI?v-TAU:v<-Math.PI?v+TAU:v};
E.ax=1;E.qq=new THREE.Quaternion();E.ee=new THREE.Euler();
E.rst=u=>{u.rot.set(0,0,0);u.spin=-1;u.cur.set(wrp(u.cur.x),wrp(u.cur.y),wrp(u.cur.z))};
E.asm=()=>{parts.forEach(p=>{p.userData.tt=0;if(p.userData.hg)p.userData.ht=0;E.rst(p.userData)});E.dopen=false;E.bopen=false;const a=$("#od"),b=$("#ob");if(a)a.textContent="Open doors";if(b)b.textContent="Open bonnet"};
const SCN=[[0x060606,0xffffff,0xff5a1f,0xff5a1f],[0x050a18,0x8fb3ff,0x3355ff,0x3b82f6],[0x1a0d08,0xffc58a,0xff7a30,0xffb347]];
E.scene=(i,t)=>{const c=SCN[+i];sc.background.set(c[0]);sc.fog.color.set(c[0]);key.color.set(c[1]);pl.color.set(c[2]);ring.material.color.set(c[3]);$$("[data-sc]").forEach(b=>b.classList.toggle("on",b===t))};
E.engSound=()=>{try{const AC=window.AudioContext||window.webkitAudioContext,ac=E.ac||(E.ac=new AC());if(ac.resume)ac.resume();const o=ac.createOscillator(),o2=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain(),t=ac.currentTime;
o.type="sawtooth";o2.type="square";f.type="lowpass";f.frequency.value=420;
[o,o2].forEach((x,i)=>{const m=i?.5:1;x.frequency.setValueAtTime(38*m,t);x.frequency.exponentialRampToValueAtTime(150*m,t+1.1);x.frequency.exponentialRampToValueAtTime(52*m,t+2.6)});
g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.25,t+.15);g.gain.exponentialRampToValueAtTime(.0001,t+2.8);
o.connect(f);o2.connect(f);f.connect(g);g.connect(ac.destination);o.start(t);o2.start(t);o.stop(t+2.9);o2.stop(t+2.9)}catch(e){toast("Sound is not available in this browser")}};
E.showSys=i=>{const x=sysFor(SEL)[i];if(!x)return;const p=x.rx&&WANT.key!=="demo"?E.parts.find(q=>x.rx.test(nmL(q))):null;
if(p){E.sel(p);return}E.sel(null);const el=$("#pi");if(el)el.innerHTML=`<div class="pi"><small>KEY SYSTEM</small><h3>${x.n}</h3><p>${x.d}</p><div class="mt"><span>${x.s}</span></div><p class="src" style="margin:6px 0 0">This 3D model has no separate part for it.</p></div>`};
const mkX=(b,f)=>new THREE.ShaderMaterial({uniforms:{c:{value:new THREE.Color(0x3399ff)},b:{value:b},f:{value:f}},transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
vertexShader:"varying vec3 vN;varying vec3 vV;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.0);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}",
fragmentShader:"uniform vec3 c;uniform float b;uniform float f;varying vec3 vN;varying vec3 vV;void main(){float r=pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.2);gl_FragColor=vec4(c,b+f*r);}"});
E.xs=mkX(.05,1.1);E.xi=mkX(.3,.9);E.xsD=mkX(.01,.16);E.xiD=mkX(.05,.18);E.x=false;
E.xcol=hex=>{E.pc=hex;const c=new THREE.Color(hex),h={};c.getHSL(h);const sh=new THREE.Color().setHSL(h.h,Math.max(h.s,.75),.55),inn=new THREE.Color().setHSL((h.h+.5)%1,.95,.55);[E.xs,E.xsD].forEach(m=>m.uniforms.c.value.copy(sh));[E.xi,E.xiD].forEach(m=>m.uniforms.c.value.copy(inn))};
E.applyX=()=>{const sp=E.sp;E.parts.forEach(q=>{const shell=q.userData.shell,isSel=sp&&q===sp;q.traverse(o=>{if(!o.isMesh)return;if(!o.userData.om)o.userData.om=o.material;
o.material=(!E.x||isSel)?o.userData.om:(sp?(shell?E.xsD:E.xiD):(shell?E.xs:E.xi));o.castShadow=!E.x||!!isSel})});const xb=$("#xray");if(xb)xb.classList.toggle("on",E.x)};
E.play=()=>{const V=E.V;E.an={t0:performance.now(),ph:-1};V.auto=false;V.in=false;V.tth=E.FA+.8;V.tph=1.3;V.trd=7.5;E.cam.fov=38;E.cam.updateProjectionMatrix();E.asm();E.sel(null);E.x=false;E.applyX()};
E.animTick=()=>{const a=E.an;if(!a)return;const t=(performance.now()-a.t0)/1000,V=E.V;
const PH=[[0,()=>{}],[5,()=>E.parts.forEach(p=>p.userData.tt=1)],[13,()=>{E.x=true;E.xcol(E.pc||car(SEL).color);E.applyX()}],[19,()=>E.asm()],[23,()=>{V.in=true;V.iy=-1.2;V.ip=0;E.cam.fov=78;E.cam.updateProjectionMatrix()}],[28,()=>{V.in=false;E.cam.fov=38;E.cam.updateProjectionMatrix();V.tth=E.FA+.8;V.tph=1.3}],[32,()=>{E.an=null;V.auto=true}]];
while(a.ph+1<PH.length&&t>=PH[a.ph+1][0]){a.ph++;PH[a.ph][1]()}
if(!E.an)return;if(V.in)V.iy=Math.min(1.2,V.iy+.012);else{V.tth+=.007;V.tph=1.3+.12*Math.sin(t*.6)}};
E.lbl=()=>{const L=$("#plb"),ln=$("#pll"),dot=$("#plc"),w=$("#wrap");if(!L||!w)return;const V=E.V,p=E.sp||(E.hov&&E.hov.userData.o?E.hov:null);
if(!p||V.in||V.drag){L.style.display="none";ln.style.display="none";dot.style.display="none";return}
const W=w.clientWidth;L.textContent=pretty(p.name)+(p.userData.tt?" · separated":"");L.style.display="block";
if(E.sp){const c=new THREE.Box3().setFromObject(p).getCenter(new THREE.Vector3()).project(E.cam),x=(c.x*.5+.5)*W,y=(-c.y*.5+.5)*w.clientHeight,lx=Math.min(W-L.offsetWidth-8,Math.max(8,x+36)),ly=Math.max(8,y-46);
L.style.left=lx+"px";L.style.top=ly+"px";dot.setAttribute("cx",x);dot.setAttribute("cy",y);ln.setAttribute("x1",x);ln.setAttribute("y1",y);ln.setAttribute("x2",lx+8);ln.setAttribute("y2",ly+L.offsetHeight/2);ln.style.display="";dot.style.display=""}
else{const h=E.hp||[0,0];L.style.left=Math.min(W-L.offsetWidth-8,h[0]+14)+"px";L.style.top=Math.max(8,h[1]-34)+"px";ln.style.display="none";dot.style.display="none"}};
E.sel=p=>{E.sp=p;if(E.applyX)E.applyX();parts.forEach(q=>{const on=!p||q===p;q.userData.mats.forEach(m=>{const o=m.userData.o;m.transparent=on?o.t:true;m.opacity=on?o.o:.1;m.depthWrite=on?o.d:false;if(m.emissive)m.emissive.setHex(p&&on?0x6b2200:0);m.needsUpdate=true})});
const el=$("#pi");if(!el)return;if(!p){el.innerHTML='<div class="pi"><small>PARTS</small><p style="margin:4px 0 0">Tap any part of the car for details. Double-tap to separate it.</p></div>';return}
let i=pinfo(p.name);const sx=specFor(p.name);if(sx)i=[0,sx.n,sx.d,sx.s];el.innerHTML=`<div class="pi"><small>SELECTED PART</small><h3>${i[1]}</h3><p>${i[2]}</p><div class="mt"><span>${i[3]}</span><span>${pretty(p.name)}</span></div><button class="chip" id="psep">${p.userData.tt?"Return part":"Separate part"}</button><button class="chip" id="clr">Show all</button>
<div class="mt" style="margin:10px 0 6px"><span>Rotate this part</span><span>Q / E keys</span></div>
<div>${["X","Y","Z"].map((a,i)=>`<button class="chip ${E.ax==i?"on":""}" data-ax="${i}">${a}</button>`).join("")}<button class="chip" id="rm">⟲ 30°</button><button class="chip" id="rp">⟳ 30°</button><button class="chip ${p.userData.spin>=0?"on":""}" id="spn">Spin</button><button class="chip" id="rrs">Reset rotation</button></div></div>`};
const SPEC=cr=>0;
// interaction
const cv=r.domElement;let lx,ly,sx,sy;
const pick=e=>{const b=cv.getBoundingClientRect();E.rc.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,-((e.clientY-b.top)/b.height)*2+1),cam);
const h=E.rc.intersectObject(cr,true).filter(x=>{const m=Array.isArray(x.object.material)?x.object.material[0]:x.object.material;return x.object.visible&&(!m||m.opacity>.2)})[0];if(!h)return null;let o=h.object;while(o&&!E.pset.has(o))o=o.parent;return o||null};
cv.onpointerdown=e=>{E.an=null;E.V.drag=true;lx=sx=e.clientX;ly=sy=e.clientY;cv.setPointerCapture(e.pointerId);cv.style.cursor="grabbing"};
cv.onpointerleave=()=>{E.hov=null};cv.onpointermove=e=>{const V=E.V;if(!V.drag){if(e.pointerType==="mouse"&&!V.in){const b=cv.getBoundingClientRect();E.hov=pick(e);E.hp=[e.clientX-b.left,e.clientY-b.top]}return}if(V.in){V.iy-=(e.clientX-lx)*.005;V.ip=Math.min(.9,Math.max(-.9,V.ip-(e.clientY-ly)*.004))}else{V.tth-=(e.clientX-lx)*.008;V.tph=Math.min(1.5,Math.max(.25,V.tph-(e.clientY-ly)*.006))}lx=e.clientX;ly=e.clientY};
cv.onpointerup=cv.onpointercancel=e=>{E.V.drag=false;cv.style.cursor="grab";if(e.type=="pointerup"&&Math.hypot(e.clientX-sx,e.clientY-sy)<5&&!E.V.in){const p=pick(e);E.sel(p===E.sp?null:p)}};
cv.addEventListener("dblclick",e=>{if(E.V.in)return;const p=pick(e);if(!p)return;p.userData.tt=p.userData.tt?0:1;E.sel(p)});
cv.addEventListener("wheel",e=>{e.preventDefault();E.V.trd=Math.min(13,Math.max(4,E.V.trd+e.deltaY*.005))},{passive:false});
const WH=[["Stock",null],["Chrome",0xdddddd],["Black",0x0b0b0b],["Gold",0xc9a24a]];
if(E.hc)document.removeEventListener("click",E.hc);document.addEventListener("click",E.hc=e=>{if(!E.on)return;const t=e.target.closest("button");if(!t)return;const d=t.dataset,V=E.V,ar=$("#ar");if(t.id=="anim")E.play();else E.an=null;
if(d.col){E.paint.forEach(m=>m.color.set(d.col));E.xcol(d.col);$$("#pc button").forEach(b=>b.classList.toggle("on",b==t))}
if(d.wh!==undefined){const w=WH[+d.wh];E.rims.forEach((m,i)=>w[1]===null?m.color.copy(E.rimC[i]):m.color.set(w[1]));$$("#wc .chip").forEach(b=>b.classList.toggle("on",b==t))}
if(d.m!==undefined){const c=E.CM[+d.m];V.auto=false;ar.textContent="Auto-rotate: off";if(c[0]=="Inside"){V.in=true;V.iy=0;V.ip=0;cam.fov=78}else{V.in=false;cam.fov=38;V.tth=c[1];V.tph=c[2]}cam.updateProjectionMatrix()}
if(d.part!==undefined){E.sel(parts[+d.part]);V.in=false;cam.fov=38;cam.updateProjectionMatrix()}
if(t.id=="rc"){V.in=false;cam.fov=38;cam.updateProjectionMatrix();V.tth=FA+.8;V.tph=1.3;V.trd=7.5}
if(t.id=="zi")V.trd=Math.max(4,V.trd-1);if(t.id=="zo")V.trd=Math.min(13,V.trd+1);
if(t.id=="ar"){V.auto=!V.auto;t.textContent="Auto-rotate: "+(V.auto?"on":"off")}
if(t.id=="fsb"){const w=$("#wrap");document.fullscreenElement?document.exitFullscreen():(w.requestFullscreen?w.requestFullscreen():toast("Fullscreen not supported"))}
if(t.id=="ex")parts.forEach(p=>p.userData.tt=1);if(t.id=="as")E.asm();
if(t.id=="xr"){E.hb=!E.hb;E.shell.forEach(p=>p.visible=!E.hb);t.textContent=E.hb?"Show body":"Hide body"}
if(d.ax!==undefined&&E.sp){E.ax=+d.ax;const u=E.sp.userData;if(u.spin>=0)u.spin=E.ax;E.sel(E.sp)}
if(E.sp&&(t.id=="rm"||t.id=="rp"))E.sp.userData.rot["xyz"[E.ax]]+=(t.id=="rp"?1:-1)*Math.PI/6;
if(E.sp&&t.id=="spn"){const u=E.sp.userData;u.spin=u.spin>=0?-1:E.ax;E.sel(E.sp)}
if(E.sp&&t.id=="rrs"){E.rst(E.sp.userData);E.sel(E.sp)}
if(t.id=="od"&&E.doors.length){E.dopen=!E.dopen;E.doors.forEach(p=>p.userData.ht=E.dopen?1:0);t.textContent=E.dopen?"Close doors":"Open doors"}
if(t.id=="ob"&&E.bonnets.length){E.bopen=!E.bopen;E.bonnets.forEach(p=>p.userData.ht=E.bopen?1:0);t.textContent=E.bopen?"Close bonnet":"Open bonnet"}
if(t.id=="hsp"){E.hsOn=!E.hsOn;t.classList.toggle("on",E.hsOn)}
if(t.id=="snd")E.engSound();
if(d.sc!==undefined)E.scene(d.sc,t);
if(d.sys!==undefined)E.showSys(+d.sys);
if(t.id=="clr")E.sel(null);
if(t.id=="xray"){E.x=!E.x;t.classList.toggle("on",E.x);E.xcol(E.pc||car(SEL).color);E.applyX()}
if(t.id=="psep"&&E.sp){E.sp.userData.tt=E.sp.userData.tt?0:1;E.sel(E.sp)}});
if(E.hk)document.removeEventListener("keydown",E.hk);document.addEventListener("keydown",E.hk=e=>{if(!E.on||!E.sp||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;const k=e.key.toLowerCase(),u=E.sp.userData,ax="xyz"[E.ax];
if(k=="q")u.rot[ax]-=Math.PI/12;if(k=="e")u.rot[ax]+=Math.PI/12;if(k=="r"){u.spin=u.spin>=0?-1:E.ax;E.sel(E.sp)}});
if(E.hi)document.removeEventListener("input",E.hi);document.addEventListener("input",E.hi=e=>{if(!E.on)return;if(e.target.id=="li"){r.toneMappingExposure=+e.target.value;key.intensity=1.4*e.target.value}
if(e.target.id=="sv"){SEL=+e.target.value;if(wantKey(SEL)!==E.key||wantKey(SEL)==="demo"){startShowroom($("#showroom-root"));return}const c=car(SEL);E.paint.forEach(m=>m.color.set(c.color));E.xcol(c.color);$("#dl").href="#car-"+SEL;$("#vs").innerHTML=vsum(c);E.asm();E.sel(null)}});
E.CM=[["3/4",FA+.8,1.3],["Front",FA,1.4],["Side",FA+1.57,1.45],["Rear",FA+3.14,1.4],["Top",FA+.8,.3],["Inside",0,0]];
r.setPixelRatio(1);r.setSize(560,320,false);E.sz=[560,320]}

function stopEng(){if(!E.ok||!E.on)return;E.on=false;cancelAnimationFrame(E.raf);E.ro&&E.ro.disconnect();E.r.domElement.remove();E.asm();E.sel(null);E.an=null;E.hb=false;E.x=false;E.applyX();E.shell.forEach(p=>p.visible=true);E.r.toneMappingExposure=1;E.r.setPixelRatio(1)}
function showEng(){const w=$("#wrap");if(!E.ok){w.insertAdjacentHTML("afterbegin",`<div class="emp">3D engine unavailable: ${E.err||"unknown error"}</div>`);return}
E.on=true;const V=E.V;Object.assign(V,{th:E.FA+.8,ph:1.3,rd:7.5,tth:E.FA+.8,tph:1.3,trd:7.5,drag:false,auto:true,in:false,iy:0,ip:0});E.cam.fov=38;E.cam.near=.05;
w.prepend(E.r.domElement);E.r.setPixelRatio(Math.min(devicePixelRatio,2));E.paint.forEach(m=>m.color.set(car(SEL).color));E.xcol(car(SEL).color);E.x=false;E.an=null;E.applyX();
E.ro=new ResizeObserver(()=>{const W=w.clientWidth,H=w.clientHeight;if(!W||!H)return;E.r.setSize(W,H,false);E.cam.aspect=W/H;E.cam.updateProjectionMatrix()});E.ro.observe(w);
$("#pl").innerHTML=E.parts.map((p,i)=>`<button class="chip" data-part="${i}">${pretty(p.name)}</button>`).join("");E.sel(null);
E.hs=[];if(WANT.key!=="demo")sysFor(SEL).forEach((x,i)=>{if(!x.rx)return;const p=E.parts.find(q=>x.rx.test(nmL(q)));if(!p)return;const b=document.createElement("button");b.className="hs";b.textContent=i+1;b.title=x.n;b.dataset.sys=i;w.appendChild(b);E.hs.push({el:b,p})});
const hb=$("#hsp");if(hb&&!E.hs.length)hb.style.display="none";E.hsOn=false;E.scene(0,$('[data-sc="0"]'));
E.asm();(function loop(){if(!E.on)return;E.raf=requestAnimationFrame(loop);const V=E.V,cam=E.cam;E.animTick();if(V.auto&&!V.drag&&!V.in)V.tth+=.003;
V.th+=(V.tth-V.th)*.08;V.ph+=(V.tph-V.ph)*.08;V.rd+=((V.trd+(E.parts.some(p=>p.userData.tt)?4:0))-V.rd)*.08;
E.parts.forEach(p=>{const u=p.userData;u.t+=(u.tt-u.t)*.1;if(u.hg)u.h+=(u.ht-u.h)*.08;if(u.spin>=0)u.rot["xyz"[u.spin]]+=.05;u.cur.lerp(u.rot,.15);
const P=E.v1.copy(u.o),Q=E.q1.copy(u.q0),A=E.v2.copy(u.a);
if(u.hg&&Math.abs(u.h)>1e-3){E.q2.setFromAxisAngle(u.hg.ax,u.h*u.hg.ang);P.sub(u.hg.pv).applyQuaternion(E.q2).add(u.hg.pv);A.sub(u.hg.pv).applyQuaternion(E.q2).add(u.hg.pv);Q.premultiply(E.q2)}
if(u.cur.lengthSq()>1e-8){E.qq.setFromEuler(E.ee.set(u.cur.x,u.cur.y,u.cur.z));P.sub(A).applyQuaternion(E.qq).add(A);Q.premultiply(E.qq)}
p.position.copy(P).addScaledVector(u.d,u.t);p.quaternion.copy(Q)});
if(V.in){cam.position.copy(E.EYE);const a=E.FA+V.iy,cp=Math.cos(V.ip);cam.lookAt(E.EYE.x+Math.sin(a)*cp,E.EYE.y+Math.sin(V.ip),E.EYE.z+Math.cos(a)*cp)}else{cam.position.set(V.rd*Math.sin(V.ph)*Math.sin(V.th),.6+V.rd*Math.cos(V.ph),V.rd*Math.sin(V.ph)*Math.cos(V.th));cam.lookAt(0,.6,0)}
E.lbl();
if(E.hs){const W=w.clientWidth,H=w.clientHeight;E.hs.forEach(h=>{if(!E.hsOn||V.in){h.el.style.display="none";return}const c=new THREE.Box3().setFromObject(h.p).getCenter(new THREE.Vector3()).project(cam);if(c.z>1){h.el.style.display="none";return}h.el.style.left=((c.x*.5+.5)*W)+"px";h.el.style.top=((-c.y*.5+.5)*H)+"px";h.el.style.display="block"})}
E.r.render(E.sc,cam)})()}


let SEL = 1, token = 0;
let WANT = { buf: null, name: "Demo Ferrari model shown", key: "demo" };
/* Models are found automatically: put models/car-<id>.glb next to index.html (id = the car's number in js/data.js).
   HAVE remembers which cars were checked: true = file found, false = no file (demo Ferrari is shown). */
const HAVE = {};
const vsum = c => `<b>${c.brand} ${c.name}</b><br>${c.price} · ${c.engine}`;
const PAINTS = ["#d40000", "#ff5a1f", "#f2f0e9", "#14191f", "#2e5bff", "#ffd400", "#00a86b", "#7a7a7a"];

function showroomHTML() {
  return `<div class="shw"><div id="wrap"><div class="hint">Tap a part · double-tap to separate · Q/E turn the selected part</div>
  <svg style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4"><line id="pll" stroke="#FF5A1F" stroke-width="2"/><circle id="plc" r="5" fill="#FF5A1F"/></svg><div class="plb" id="plb"></div>
  <div class="ov"><button id="rc">Reset</button><button id="zi">＋</button><button id="zo">－</button><button id="ar">Auto-rotate: on</button><button id="fsb">Full screen</button></div></div>
  <div class="gl"><label>Vehicle (paint colour follows the car)</label>
  <select id="sv">${CARS.map(c => `<option value="${c.id}" ${c.id == SEL ? "selected" : ""}>${c.brand} ${c.name}</option>`).join("")}</select>
  <p id="vs" style="font-size:13px;color:var(--mu);margin:-6px 0 8px">${vsum(car(SEL))}</p>
  <label>Paint</label><div class="sw" id="pc">${PAINTS.map(x => `<button style="background:${x}" data-col="${x}" aria-label="${x}"></button>`).join("")}</div>
  <label>Wheels</label><div id="wc">${["Stock", "Chrome", "Black", "Gold"].map((w, i) => `<button class="chip ${i ? "" : "on"}" data-wh="${i}">${w}</button>`).join("")}</div>
  <label>Lighting</label><input id="li" type="range" min="0.3" max="1.8" step="0.05" value="1">
  <label>Camera</label><div>${["3/4", "Front", "Side", "Rear", "Top", "Inside"].map((a, i) => `<button class="chip" data-m="${i}">${a}</button>`).join("")}</div>
  <label>Parts view</label><div><button class="chip" id="ex">Explode all</button><button class="chip" id="as">Assemble</button><button class="chip" id="xr">Hide body</button><button class="chip" id="xray">X-ray view</button><button class="chip" id="anim">▶ Play animation</button></div>
  <label>Explore</label><div>${E.doors&&E.doors.length?'<button class="chip" id="od">Open doors</button>':""}${E.bonnets&&E.bonnets.length?'<button class="chip" id="ob">Open bonnet</button>':""}<button class="chip" id="hsp">Hotspots</button><button class="chip" id="snd">🔊 Start engine</button></div>
  <label>Key systems</label><div>${sysFor(SEL).map((x,i)=>`<button class="chip" data-sys="${i}">${x.n}</button>`).join("")}</div><p class="src">Figures are from the maker's published information or this site's car data, and vary by variant.</p>
  <label>Scene</label><div>${["Studio","Night","Sunset"].map((n,i)=>`<button class="chip ${i?"":"on"}" data-sc="${i}">${n}</button>`).join("")}</div>
  <div id="pi"></div><div id="pl"></div><a class="btn s" href="#car-${SEL}" id="dl" style="margin-top:12px">Vehicle details</a></div></div>`;
}

function injectShowroomCSS() {
  if (document.getElementById("sh-css")) return;
  const st = document.createElement("style"); st.id = "sh-css"; st.textContent = SHOWROOM_CSS; document.head.appendChild(st);
}

/* Called by app.js when the Showroom page opens */
/* Chooses the 3D model for a car: embedded model (js/models.js), then models/car-XX.glb on a server, else the demo Ferrari */
const b64ToBuf = b => { const t = atob(b), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u.buffer; };
const demoWant = () => ({ buf: null, name: "Demo Ferrari model shown (no 3D model added for this car yet)", key: "demo" });
function wantKey(id) {
  if (WANT.key === "custom") return "custom";
  if (typeof MODEL_DATA !== "undefined" && MODEL_DATA[id]) return "car" + id;
  if (location.protocol !== "file:" && HAVE[id] !== false) return "car" + id;
  return "demo";
}
async function fetchModel(url, nm) {
  const rs = await fetch(url);
  if (!rs.ok) return null;
  const total = +rs.headers.get("content-length") || 0, box = $("#shload");
  if (!rs.body || !rs.body.getReader) return rs.arrayBuffer();
  const rd = rs.body.getReader(), parts = []; let got = 0;
  for (;;) {
    const { done, value } = await rd.read(); if (done) break;
    parts.push(value); got += value.length;
    if (box) {
      const pct = total ? Math.min(100, Math.round(got / total * 100)) : 0;
      box.innerHTML = "Loading the " + nm + " 3D model… " + (total ? pct + "%" : (got / 1048576).toFixed(1) + " MB") +
        '<div style="height:6px;background:#e5e5e5;border-radius:4px;margin:12px auto 0;max-width:320px;overflow:hidden"><i style="display:block;height:100%;background:#FF5A1F;width:' + (total ? pct : 60) + '%"></i></div>';
    }
  }
  const out = new Uint8Array(got); let o = 0;
  parts.forEach(p => { out.set(p, o); o += p.length; });
  return out.buffer;
}
async function pickModel(id) {
  const c = car(id), nm = c.brand + " " + c.name;
  if (typeof MODEL_DATA !== "undefined" && MODEL_DATA[id]) { WANT = { buf: b64ToBuf(MODEL_DATA[id]), name: "3D model of the " + nm, key: "car" + id }; return; }
  if (location.protocol !== "file:" && HAVE[id] !== false) {
    try {
      const buf = await fetchModel("models/car-" + id + ".glb", nm);
      if (buf) { HAVE[id] = true; WANT = { buf, name: "3D model of the " + nm, key: "car" + id }; return; }
    } catch (e) { console.warn("Model fetch failed for car " + id, e); }
    HAVE[id] = false;
  }
  WANT = demoWant();
}
function teardownEngine() {
  if (!E.ok) return;
  stopEng(); E.sp = null; E.hov = null;
  try { E.r.domElement.remove(); E.r.dispose(); } catch (e) {}
  E.ok = false;
}
function bindModelInput(el) {
  const f = $("#mf");
  if (f) f.onchange = async ev => {
    const file = ev.target.files[0]; if (!file) return;
    try { WANT = { buf: await file.arrayBuffer(), name: "Loaded: " + file.name, key: "custom" }; startShowroom(el); }
    catch (err) { toast("Could not read that file"); }
  };
  const d = $("#mdef");
  if (d) d.onclick = () => { WANT = demoWant(); startShowroom(el); };
}
async function startShowroom(el) {
  const my = ++token;
  injectShowroomCSS();
  el.style.cssText = "display:block;border:0;padding:0;background:none;min-height:0;margin-top:34px";
  const m = location.hash.match(/^#showroom-(\d+)$/);
  SEL = m && car(m[1]) ? +m[1] : SEL;
  el.innerHTML = '<h2 class="h2" style="font-size:24px">3D showroom</h2><div class="emp" id="shload">Loading the 3D model…</div>';
  try {
    if (WANT.key !== "custom") await pickModel(SEL);
    if (E.ok && E.key !== WANT.key) teardownEngine();
    if (!E.ok) {
      await Promise.race([loadEngine(WANT.buf), new Promise((_, j) => setTimeout(() => j(new Error("loading timed out")), 30000))]);
      E.ok = true; E.key = WANT.key;
    }
  } catch (err) {
    E.err = err && err.message || String(err); console.error(err);
    if (WANT.key !== "demo" && my == token) { if (/^car\d+$/.test(WANT.key)) HAVE[+WANT.key.slice(3)] = false; toast("That model could not be loaded: " + E.err); WANT = { buf: null, name: "Demo Ferrari model shown (your file could not be loaded)", key: "demo" }; return startShowroom(el); }
  }
  if (my != token) return;
  if (!E.ok) { el.innerHTML = '<h2 class="h2" style="font-size:24px">3D showroom</h2><div class="emp">The 3D showroom could not start: ' + (E.err || "unknown error") + '. Check your internet connection and reload.</div>'; return; }
  el.innerHTML = '<h2 class="h2" style="font-size:24px">3D showroom</h2><p class="sub" style="margin-bottom:14px">Drag to rotate, tap any part to see its name and details. Select a part to separate or rotate it, or press Play animation for the cinematic tour.</p>' + (WANT.key === "demo" && HAVE[SEL] === false ? '<p style="background:#fff4e5;border:1px solid #ffd9a0;color:#7a4b00;padding:10px 14px;border-radius:8px;margin-bottom:14px;font-size:14px">No 3D model has been added for the ' + car(SEL).brand + ' ' + car(SEL).name + ' yet, so the demo Ferrari is shown. Save its model as <b>models/car-' + SEL + '.glb</b> and reload.</p>' : '') + showroomHTML();
  bindModelInput(el);
  showEng();
}
function stopShowroom() { token++; stopEng(); }