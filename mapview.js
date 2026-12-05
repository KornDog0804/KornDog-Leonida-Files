// Your own map image: pinch, pan and pins. The image is stored only on this device.
// Pin x/y are fractions of the image (0 to 1), so they stay put at any zoom.
export const KINDS=['Safe or code','Treasure','Vehicle','Secret','Scenic spot','Other'];
export const cleanPins=a=>(Array.isArray(a)?a:[]).filter(p=>p&&typeof p.title==='string'&&[p.x,p.y].every(v=>Number.isFinite(v)&&v>=0&&v<=1)).map(p=>({id:String(p.id),x:p.x,y:p.y,title:p.title,kind:KINDS.includes(p.kind)?p.kind:'Other',done:!!p.done}));
let view=null;
export function mount(box,url,pins,onTap){
 const stage=box.querySelector('.stage'),img=stage.querySelector('img'),pts=new Map();let moved=0,onButton=false;
 const draw=()=>{const v=view;stage.style.transform=`translate(${v.x}px,${v.y}px) scale(${v.z})`;stage.style.setProperty('--inv',1/v.z)};
 const zoom=(f,cx,cy)=>{const z=Math.min(8,Math.max(1,view.z*f)),k=z/view.z;view={z,x:cx-(cx-view.x)*k,y:cy-(cy-view.y)*k};clamp();draw()};
 const clamp=()=>{const w=box.clientWidth,h=box.clientHeight,W=stage.offsetWidth*view.z,H=stage.offsetHeight*view.z;view.x=Math.min(0,Math.max(Math.min(0,w-W),view.x));view.y=Math.min(0,Math.max(Math.min(0,h-H),view.y))};
 img.onload=()=>{view=view||{z:1,x:0,y:0};clamp();draw()};img.src=url;
 const at=e=>{const r=box.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 box.onpointerdown=e=>{if(!pts.size){moved=0;onButton=!!e.target.closest('button')}pts.set(e.pointerId,at(e));if(!e.target.closest('button'))box.setPointerCapture(e.pointerId)};
 box.onpointermove=e=>{if(!pts.has(e.pointerId))return;const old=[...pts.values()],prev=pts.get(e.pointerId),now=at(e);pts.set(e.pointerId,now);moved+=Math.hypot(now[0]-prev[0],now[1]-prev[1]);
  if(moved>8||pts.size>1)box.setPointerCapture(e.pointerId);
  if(pts.size===1){view.x+=now[0]-prev[0];view.y+=now[1]-prev[1];clamp();draw()}
  else{const[a,b]=old,[c,d]=[...pts.values()],dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);moved+=99;if(dist(a,b))zoom(dist(c,d)/dist(a,b),(c[0]+d[0])/2,(c[1]+d[1])/2)}};
 box.onpointercancel=e=>pts.delete(e.pointerId);
 box.onpointerup=e=>{if(!pts.delete(e.pointerId)||pts.size||moved>8||onButton)return;const[px,py]=at(e),x=(px-view.x)/view.z/stage.offsetWidth,y=(py-view.y)/view.z/stage.offsetHeight;if(x>=0&&x<=1&&y>=0&&y<=1)onTap(x,y)};
 return{zoom:f=>zoom(f,box.clientWidth/2,box.clientHeight/2)};
}
// Label positions on the official Leonida poster (fractions). They mark an area, never an exact spot.
export const POSTER=1652/2262;
export const AREAS={"Port Gellhorn":[0.3045,0.3568],"Draper Island":[0.2452,0.2993],"Capri":[0.2875,0.527],"Belpoint":[0.1749,0.5491],"Key Lento":[0.5678,0.8324],"Watson Bay":[0.4316,0.7029],"Bobcat Key":[0.3281,0.6419],"Grassrivers":[0.4504,0.6631],"Hamlet":[0.5599,0.6861],"Pelican Valley":[0.5212,0.7325],"Cottonmouth Lake":[0.5091,0.767],"Ambrosia":[0.5551,0.3568],"Belville":[0.6574,0.3961],"Millport":[0.6592,0.2294],"Lake Tallaloko":[0.6308,0.2042],"Grayson":[0.3795,0.2175],"Mount Kalaga":[0.4976,0.2263],"Little Cuba":[0.6604,0.5332],"Vice City":[0.6689,0.5203],"La Perle":[0.6804,0.4642],"Balsero":[0.586,0.5],"Downtown":[0.7022,0.5345],"Crosstown":[0.6973,0.4965],"Ocean Beach":[0.8614,0.5225],"Washington Beach":[0.8656,0.4443],"Peacock Bay":[0.6646,0.6397],"Tequesta":[0.6737,0.5955],"Stockyard":[0.7234,0.4496],"Decor District":[0.7258,0.4324],"Waning Sands":[0.7391,0.3227],"Manifest Canyon":[0.3892,0.2944],"Emerald Springs":[0.4594,0.42],"Gellhorn Raceway":[0.3002,0.4355],"VCIA":[0.5654,0.5703],"Vespucci Island":[0.7748,0.4863],"Waxman Island":[0.7712,0.5332],"Mile Zero":[0.276,0.87],"Corsair Key":[0.6755,0.7383],"Shoeless Keys":[0.6047,0.7582],"Hyde Island":[0.5745,0.1149],"Frampton Islands":[0.6429,0.1459],"Mount Hailes":[0.664,0.2723],"Little Hardin":[0.7748,0.2476],"Lake Leonida":[0.6047,0.3139],"Thrillbilly Mud Club":[0.48,0.3139],"Wild Hog Point":[0.2452,0.389],"Southside":[0.6241,0.6499],"Salton":[0.6217,0.5407],"Catalan Key":[0.7288,0.6424],"Dalton Island":[0.865,0.595],"Bluegrass":[0.5599,0.6326],"Frogswater":[0.4431,0.3435]};
