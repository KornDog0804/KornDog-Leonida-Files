// Your own map image: pinch, pan and pins. The image is stored only on this device.
// Pin x/y are fractions of the image (0 to 1), so they stay put at any zoom.
export const KINDS=['Safe or code','Treasure','Vehicle','Secret','Scenic spot','Other'];
export const cleanPins=a=>(Array.isArray(a)?a:[]).filter(p=>p&&typeof p.title==='string'&&[p.x,p.y].every(v=>Number.isFinite(v)&&v>=0&&v<=1)).map(p=>({id:String(p.id),x:p.x,y:p.y,title:p.title,kind:KINDS.includes(p.kind)?p.kind:'Other',done:!!p.done}));
let view=null;
export function mount(box,url,pins,onTap){
 const stage=box.querySelector('.stage'),img=stage.querySelector('img'),pts=new Map();let moved=0;
 const draw=()=>{const v=view;stage.style.transform=`translate(${v.x}px,${v.y}px) scale(${v.z})`;stage.style.setProperty('--inv',1/v.z)};
 const zoom=(f,cx,cy)=>{const z=Math.min(8,Math.max(1,view.z*f)),k=z/view.z;view={z,x:cx-(cx-view.x)*k,y:cy-(cy-view.y)*k};clamp();draw()};
 const clamp=()=>{const w=box.clientWidth,h=box.clientHeight,W=stage.offsetWidth*view.z,H=stage.offsetHeight*view.z;view.x=Math.min(0,Math.max(Math.min(0,w-W),view.x));view.y=Math.min(0,Math.max(Math.min(0,h-H),view.y))};
 img.onload=()=>{view=view||{z:1,x:0,y:0};clamp();draw()};img.src=url;
 const at=e=>{const r=box.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 box.onpointerdown=e=>{if(e.target.closest('button'))return;if(!pts.size)moved=0;pts.set(e.pointerId,at(e));box.setPointerCapture(e.pointerId)};
 box.onpointermove=e=>{if(!pts.has(e.pointerId))return;const old=[...pts.values()],prev=pts.get(e.pointerId),now=at(e);pts.set(e.pointerId,now);moved+=Math.hypot(now[0]-prev[0],now[1]-prev[1]);
  if(pts.size===1){view.x+=now[0]-prev[0];view.y+=now[1]-prev[1];clamp();draw()}
  else{const[a,b]=old,[c,d]=[...pts.values()],dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);moved+=99;if(dist(a,b))zoom(dist(c,d)/dist(a,b),(c[0]+d[0])/2,(c[1]+d[1])/2)}};
 box.onpointercancel=e=>pts.delete(e.pointerId);
 box.onpointerup=e=>{if(!pts.delete(e.pointerId)||pts.size||moved>8)return;const[px,py]=at(e),x=(px-view.x)/view.z/stage.offsetWidth,y=(py-view.y)/view.z/stage.offsetHeight;if(x>=0&&x<=1&&y>=0&&y<=1)onTap(x,y)};
 return{zoom:f=>zoom(f,box.clientWidth/2,box.clientHeight/2)};
}
