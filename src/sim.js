'use strict';
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
// ================= MAP =================
const W=1500,H=1200,OFF=3.2,BIKE=5.3,WALKIN=12,LANE=4;
const XS=[330,500,670,830,1000,1170],YS=[300,450,600,750,900];
const NODES=[],LINKS=[],ROADS=[];
const TRIM={bend:18,lights:13,priority:13,equal:13,round:32,split:0,merge:0};
function node(x,y,type){const n={id:NODES.length,x,y,type,prio:null,in:[],out:[]};NODES.push(n);return n.id}
const T=['bend','equal','lights','equal','priority','bend',
         'equal','round','lights','priority','round','equal',
         'lights','lights','round','lights','lights','round',
         'priority','priority','lights','round','equal','equal',
         'bend','equal','round','equal','priority','bend'];
YS.forEach((y,r)=>XS.forEach((x,c)=>node(x,y,T[r*6+c])));
const at=(c,r)=>r*6+c;
function measure(l){let s=0;l.cum=[0];for(let i=1;i<l.pts.length;i++){s+=Math.hypot(l.pts[i].x-l.pts[i-1].x,l.pts[i].y-l.pts[i-1].y);l.cum.push(s)}l.len=s;
 const dir=(a,b)=>{const d=Math.hypot(b.x-a.x,b.y-a.y)||1;return[(b.x-a.x)/d,(b.y-a.y)/d]};
 [l.u0x,l.u0y]=dir(l.pts[0],l.pts[1]);[l.u1x,l.u1y]=dir(l.pts[l.pts.length-2],l.pts[l.pts.length-1])}
function link(from,to,pts,o){const l=Object.assign({id:LINKS.length,from,to,pts,kind:'street',limit:50,bike:false,zebra:null,gantry:null},o);measure(l);LINKS.push(l);NODES[from].out.push(l);NODES[to].in.push(l);return l}
// street between two junctions; oneway means only a -> b
function road(a,b,o){const A=NODES[a],B=NODES[b],dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L;
 const R=Object.assign({a,b,limit:50,oneway:false,bike:true,kind:'street',zebra:null},o);ROADS.push(R);
 const mk=(p,q,sx,sy)=>{const P=NODES[p],Q=NODES[q],off=R.oneway?0:OFF,nx=-sy,ny=sx;
  return link(p,q,[{x:P.x+sx*TRIM[P.type]+nx*off,y:P.y+sy*TRIM[P.type]+ny*off},{x:Q.x-sx*TRIM[Q.type]+nx*off,y:Q.y-sy*TRIM[Q.type]+ny*off}],{road:R,limit:R.limit,bike:R.bike,kind:R.kind})};
 R.links=[mk(a,b,ux,uy)];if(!R.oneway)R.links.push(mk(b,a,-ux,-uy));return R}
// horizontal streets: row 2 is the two-way priority road, rows 1 and 3 are one-way
for(let r=0;r<5;r++)for(let c=0;c<5;c++){const a=at(c,r),b=at(c+1,r),lim=r===4||r===0?30:50;
 if(r===1&&c>0&&c<4)road(a,b,{oneway:true,limit:30});else if(r===3&&c>0&&c<4)road(b,a,{oneway:true,limit:30});else road(a,b,{limit:lim})}
for(let c=0;c<6;c++)for(let r=0;r<4;r++){const a=at(c,r),b=at(c,r+1),lim=c===5||c===0?30:50;
 if(c===1&&r>0&&r<3)road(a,b,{oneway:true,limit:30});else if(c===4&&r>0&&r<3)road(b,a,{oneway:true,limit:30});else road(a,b,{limit:lim})}
for(const n of NODES)if(n.type==='priority'){n.prio=[at(4,0),at(3,1)].includes(n.id)?'v':'h'}
for(const n of NODES)if(n.type==='lights')n.prio=Math.floor(n.id/6)===2?'h':'v';
// ---------- motorway ring with four interchanges ----------
const RING={x0:120,x1:1380,y0:90,y1:1110};
function smooth(c,k=8){const p=i=>c[clamp(i,0,c.length-1)],out=[];
 for(let i=0;i<c.length-1;i++){const a=p(i-1),b=p(i),d=p(i+1),e=p(i+2);for(let j=0;j<k;j++){const t=j/k,f=(q)=>.5*(2*b[q]+(d[q]-a[q])*t+(2*a[q]-5*b[q]+4*d[q]-e[q])*t*t+(3*b[q]-a[q]-3*d[q]+e[q])*t*t*t);out.push({x:f('x'),y:f('y'),h:b.h&&d.h})}}
 out.push({...c[c.length-1]});return out}
const SIDES=[ // frame: o = point on the centre line, t = direction of the inner carriageway, m = towards the village
 {o:{x:670,y:RING.y0},t:[1,0],m:[0,1],village:at(2,0)},
 {o:{x:RING.x1,y:600},t:[0,1],m:[-1,0],village:at(5,2)},
 {o:{x:830,y:RING.y1},t:[-1,0],m:[0,-1],village:at(3,4)},
 {o:{x:RING.x0,y:600},t:[0,-1],m:[1,0],village:at(0,2)}];
const P=(s,t,m,h)=>({x:s.o.x+s.t[0]*t+s.m[0]*m,y:s.o.y+s.t[1]*t+s.m[1]*m,h});
for(const s of SIDES){const p=P(s,0,115);s.hub=node(p.x,p.y,'round');
 s.inOff=node(...(q=>[q.x,q.y])(P(s,-160,10)),'split');s.inOn=node(...(q=>[q.x,q.y])(P(s,160,10)),'merge');
 s.outOff=node(...(q=>[q.x,q.y])(P(s,180,-10)),'split');s.outOn=node(...(q=>[q.x,q.y])(P(s,-180,-10)),'merge');
 road(s.hub,s.village,{limit:50,bike:false,kind:'access'})}
for(const s of SIDES){const E=(n,c,lim=80)=>link(n.from,n.to,smooth(c),{kind:'ramp',limit:lim});
 const hub=NODES[s.hub],H0=(t,m,h)=>P(s,t,m,h);
 E({from:s.inOff,to:s.hub},[H0(-160,10),H0(-105,18),H0(-60,52),H0(-41,83),H0(-23,100)],60);
 E({from:s.hub,to:s.inOn},[H0(23,100),H0(41,83),H0(60,52),H0(105,18),H0(160,10)],60);
 E({from:s.hub,to:s.outOn},[H0(-14,84),H0(-23,42),H0(-28,20,1),H0(-33,2,1),H0(-40,-17,1),H0(-60,-28),H0(-115,-28),H0(-180,-10)],60);
 E({from:s.outOff,to:s.hub},[H0(180,-10),H0(115,-28),H0(60,-28),H0(40,-17,1),H0(33,2,1),H0(28,20,1),H0(23,42),H0(14,84)],60)}
// carriageways: right lane centre at 10 m from the middle of the motorway
function ringPath(inset){const{x0,x1,y0,y1}=RING,a=x0+inset,b=x1-inset,c=y0+inset,d=y1-inset,R=110-inset,pts=[];
 const arc=(cx,cy,s,e)=>{for(let i=0;i<=8;i++){const t=s+(e-s)*i/8;pts.push({x:cx+Math.cos(t)*R,y:cy+Math.sin(t)*R})}};
 arc(b-R,c+R,-Math.PI/2,0);arc(b-R,d-R,0,Math.PI/2);arc(a+R,d-R,Math.PI/2,Math.PI);arc(a+R,c+R,Math.PI,1.5*Math.PI);return pts} // clockwise on screen
function carriageway(path,special){const cum=[0];const pts=[...path,path[0]];for(let i=1;i<pts.length;i++)cum.push(cum[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].y-pts[i-1].y));const tot=cum[cum.length-1];
 const where=q=>{let best=1e18,s=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],dx=b.x-a.x,dy=b.y-a.y,t=clamp(((q.x-a.x)*dx+(q.y-a.y)*dy)/(dx*dx+dy*dy||1),0,1),d=(a.x+dx*t-q.x)**2+(a.y+dy*t-q.y)**2;if(d<best){best=d;s=cum[i-1]+t*Math.hypot(dx,dy)}}return s};
 const sp=special.map(id=>({id,s:where(NODES[id])})).sort((a,b)=>a.s-b.s);
 sp.forEach((a,i)=>{const b=sp[(i+1)%sp.length],end=b.s>a.s?b.s:b.s+tot,out=[{x:NODES[a.id].x,y:NODES[a.id].y}];
  for(let k=1;k<(pts.length-1)*2;k++){const j=k%(pts.length-1),s=cum[j]+(k>=pts.length-1?tot:0);if(s>a.s+1&&s<end-1)out.push(pts[j])}
  out.push({x:NODES[b.id].x,y:NODES[b.id].y});link(a.id,b.id,out,{kind:'motorway',limit:100})})}
carriageway(ringPath(10),SIDES.flatMap(s=>[s.inOff,s.inOn]));
carriageway(ringPath(-10).reverse(),SIDES.flatMap(s=>[s.outOff,s.outOn]));
for(const l of LINKS)if(l.kind==='motorway'&&l.len>230){let s=l.len*.55;l.gantry=s}
// ---------- zebras (village streets only) ----------
const ZEBRAS=[];
function zebra(R){const A=NODES[R.a],B=NODES[R.b],L=Math.hypot(B.x-A.x,B.y-A.y),ux=(B.x-A.x)/L,uy=(B.y-A.y)/L;R.zebra={id:ZEBRAS.length,x:(A.x+B.x)/2,y:(A.y+B.y)/2,ux,uy,road:R};ZEBRAS.push(R.zebra);
 for(const l of R.links){const d=Math.hypot(R.zebra.x-l.pts[0].x,R.zebra.y-l.pts[0].y);l.zebra={id:R.zebra.id,s:d}}}
// ================= FOOTPATHS =================
const WALK={pts:[],adj:[]};
(()=>{const ids=new Map(),P=(x,y)=>{const k=Math.round(x)+','+Math.round(y);let i=ids.get(k);if(i===undefined){i=WALK.pts.length;WALK.pts.push({x,y});WALK.adj.push([]);ids.set(k,i)}return i};
 const lk=(a,b,z=-1)=>{if(a===b||WALK.adj[a].some(e=>e.to===b))return;WALK.adj[a].push({to:b,z});WALK.adj[b].push({to:a,z})};
 const inner=ROADS.filter(R=>R.kind==='street');
 // blocks, joined by zebras until everything is connected, plus a few extra
 const cols=XS.length-1,rows=YS.length-1,OUT=cols*rows,par=Array.from({length:OUT+1},(_,i)=>i),find=i=>par[i]===i?i:(par[i]=find(par[i]));
 const sides=R=>{const A=NODES[R.a],B=NODES[R.b],c=XS.indexOf(Math.min(A.x,B.x)),r=YS.indexOf(Math.min(A.y,B.y)),h=A.y===B.y;const id=(c,r)=>c<0||r<0||c>=cols||r>=rows?OUT:r*cols+c;return h?[id(c,r-1),id(c,r)]:[id(c-1,r),id(c,r)]};
 const rnd=mulberry(5),order=inner.map(R=>({R,k:rnd()})).sort((a,b)=>a.k-b.k);
 order.forEach(({R},i)=>{const[a,b]=sides(R);if(find(a)!==find(b)){par[find(a)]=find(b);zebra(R)}});
 order.forEach(({R},i)=>{if(!R.zebra&&i%3===0)zebra(R)});
 const chain=a=>{for(let i=1;i<a.length;i++)lk(P(a[i-1][0],a[i-1][1]),P(a[i][0],a[i][1]))};
 const side=(p,q,extra=[])=>{const h=p[1]===q[1],t=m=>h?m[0]:m[1],lo=Math.min(t(p),t(q)),hi=Math.max(t(p),t(q)),ex=extra.slice();
  for(const z of ZEBRAS){const m=h?[z.x,p[1]]:[p[0],z.y],zh=Math.abs(z.ux)>.5;if(zh===h&&Math.abs(h?z.y-p[1]:z.x-p[0])<=WALKIN+1&&t(m)>lo&&t(m)<hi)ex.push(m)}
  chain([p,...ex.sort((a,b)=>(t(a)-t(b))*Math.sign(t(q)-t(p))),q])};
 const rnd2=(x,y)=>NODES.some(n=>n.type==='round'&&n.x===x&&n.y===y);
 for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
  const C=[[XS[c],YS[r],1,1],[XS[c+1],YS[r],-1,1],[XS[c+1],YS[r+1],-1,-1],[XS[c],YS[r+1],1,-1]].map(([x,y,sx,sy])=>{const k=rnd2(x,y),h=[x+sx*(k?34:WALKIN),y+sy*WALKIN],v=[x+sx*WALKIN,y+sy*(k?34:WALKIN)];if(k)lk(P(...h),P(...v));return{h,v}});
  const cx=(XS[c]+XS[c+1])/2,cy=(YS[r]+YS[r+1])/2,park=(c+r)%3===0;
  side(C[0].h,C[1].h,park?[]:[[cx,C[0].h[1]]]);side(C[1].v,C[2].v,park?[[C[1].v[0],cy]]:[]);side(C[2].h,C[3].h,park?[]:[[cx,C[2].h[1]]]);side(C[3].v,C[0].v,park?[[C[3].v[0],cy]]:[]);
  if(park)chain([[XS[c]+WALKIN,cy],[cx,cy],[XS[c+1]-WALKIN,cy]]);else if((c+r)%3===1)chain([[cx,YS[r]+WALKIN],[cx,cy],[cx,YS[r+1]-WALKIN]])}
 // path around the village; the four motorway access roads are crossed on zebras
 const x0=XS[0]-WALKIN,x1=XS[cols]+WALKIN,y0=YS[0]-WALKIN,y1=YS[rows]+WALKIN;
 for(const R of ROADS.filter(R=>R.kind==='access')){const V=NODES[R.b],h=NODES[R.a],ux=Math.sign(V.x-h.x),uy=Math.sign(V.y-h.y),x=V.x-ux*46,y=V.y-uy*46;
  R.zebra={id:ZEBRAS.length,x,y,ux,uy,road:R};ZEBRAS.push(R.zebra);for(const l of R.links)l.zebra={id:R.zebra.id,s:Math.hypot(x-l.pts[0].x,y-l.pts[0].y)}}
 const around=(p,q,R)=>{const V=NODES[R.b],z=R.zebra,h=p[1]===q[1],dir=Math.sign(h?q[0]-p[0]:q[1]-p[1]);
  const before=h?[V.x-dir*WALKIN,p[1]]:[p[0],V.y-dir*WALKIN],after=h?[V.x+dir*WALKIN,p[1]]:[p[0],V.y+dir*WALKIN];
  const a=h?[before[0],z.y]:[z.x,before[1]],b=h?[after[0],z.y]:[z.x,after[1]];side(p,before);chain([before,a]);lk(P(...a),P(...b),z.id);chain([b,after]);side(after,q)};
 const acc=ROADS.filter(R=>R.kind==='access');
 around([x0,y0],[x1,y0],acc[0]);around([x1,y0],[x1,y1],acc[1]);around([x1,y1],[x0,y1],acc[2]);around([x0,y1],[x0,y0],acc[3]);
 ZEBRAS.forEach(z=>{if(z.road.kind==='access')return;const h=Math.abs(z.ux)>.5,a=h?[z.x,z.y-WALKIN]:[z.x-WALKIN,z.y],b=h?[z.x,z.y+WALKIN]:[z.x+WALKIN,z.y];lk(P(...a),P(...b),z.id)});
})();
// ================= junction geometry =================
const connCache=new Map();
function connector(i,o){const key=i.id+'>'+o.id;let r=connCache.get(key);if(r)return r;
 const N=NODES[i.to],p=i.pts[i.pts.length-1],q=o.pts[0],pts=[];
 const cross=i.u1x*o.u0y-i.u1y*o.u0x,dot=i.u1x*o.u0x+i.u1y*o.u0y;
 let turn=Math.abs(cross)<.35?(dot>0?'straight':'uturn'):(cross>0?'right':'left');
 if(N.type==='round'){const R=19,a0=Math.atan2(p.y-N.y,p.x-N.x),a1=Math.atan2(q.y-N.y,q.x-N.x);let s=a0-.34,e=a1+.34;while(e>s)e-=Math.PI*2;while(s-e>Math.PI*2)e+=Math.PI*2;
  pts.push(p);const k=Math.max(3,Math.ceil((s-e)/.2));for(let j=0;j<=k;j++){const t=s+(e-s)*j/k;pts.push({x:N.x+Math.cos(t)*R,y:N.y+Math.sin(t)*R})}pts.push(q)}
 else if(Math.abs(cross)<.35){pts.push(p,q)}
 else{const t=((q.x-p.x)*o.u0y-(q.y-p.y)*o.u0x)/cross,cx=p.x+i.u1x*t,cy=p.y+i.u1y*t;for(let j=0;j<=10;j++){const t=j/10,m=1-t;pts.push({x:m*m*p.x+2*m*t*cx+t*t*q.x,y:m*m*p.y+2*m*t*cy+t*t*q.y})}}
 const smp=[];for(let j=1;j<pts.length;j++){const n=Math.max(4,Math.ceil(Math.hypot(pts[j].x-pts[j-1].x,pts[j].y-pts[j-1].y)/1.5));for(let k=0;k<n;k++){const t=k/n;smp.push({x:pts[j-1].x+(pts[j].x-pts[j-1].x)*t,y:pts[j-1].y+(pts[j].y-pts[j-1].y)*t})}}
 for(let d=0;d<=4;d+=2)smp.push({x:q.x+o.u0x*d,y:q.y+o.u0y*d});
 r={pts,turn,from:i.from,smp,ux:i.u1x,uy:i.u1y,key};connCache.set(key,r);return r}
const confCache=new Map();
function conflicts(a,b){if(a.from===b.from)return false;const k=a.key+'|'+b.key;let v=confCache.get(k);if(v!==undefined)return v;
 v=false;outer:for(const p of a.smp)for(const q of b.smp)if((p.x-q.x)**2+(p.y-q.y)**2<10){v=true;break outer}confCache.set(k,v);return v}
// ================= addresses =================
const ROWNAMES=['Molenstraat','Schoolstraat','Dorpsstraat','Kerklaan','Lindelaan'],COLNAMES=['Veldweg','Beukenlaan','Bakkerstraat','Stationsweg','Tulpstraat','Parkweg'];
// an address is a spot along a village street, away from junction corners and zebras
function address(l,at){const R=l.road;if(!R||R.kind!=='street'||l.len<60)return null;if(at<22||at>l.len-22)return null;if(l.zebra&&Math.abs(l.zebra.s-at)<16)return null;
 const A=NODES[R.a],B=NODES[R.b],h=A.y===B.y,i=Math.min(l.pts[0].x,9e9),a=l.pts[0],x=a.x+l.u0x*at,y=a.y+l.u0y*at,name=h?ROWNAMES[YS.indexOf(A.y)]:COLNAMES[XS.indexOf(A.x)];
 const along=h?x-XS[0]:y-YS[0],side=(h?-l.u0y:-l.u0x)>0?0:1,nr=Math.max(1,Math.round(along/14))*2-(R.oneway?0:side);
 return{link:l,at,x,y,hx:x-l.u0y*19,hy:y+l.u0x*19,label:name+' '+Math.max(1,nr)}}
// ================= vehicles =================
const KINDS={
 car:{len:4.5,wid:2,vmax:30,acc:2.8,w:36},van:{len:5.5,wid:2.2,vmax:27,acc:2.4,w:7},
 truck:{len:10,wid:2.5,vmax:22,acc:1.6,w:6},bus:{len:11,wid:2.5,vmax:22,acc:1.5,w:5},
 moto:{len:2.4,wid:1,vmax:32,acc:4,w:4},scooter:{len:1.9,wid:.9,vmax:8,acc:2.5,w:5,bike:1},
 bike:{len:1.8,wid:.8,vmax:5,acc:1.3,w:24,bike:1},tractor:{len:6,wid:2.4,vmax:7,acc:1,w:3,slow:1},
 garbage:{len:8,wid:2.5,vmax:10,acc:1.2,w:2,slow:1},police:{len:4.8,wid:2,vmax:34,acc:4,w:3},
 ambulance:{len:6,wid:2.2,vmax:32,acc:3,w:2},fire:{len:9,wid:2.5,vmax:25,acc:2,w:1.5},
 learner:{len:4.5,wid:2,vmax:31,acc:3.5,w:0}};
const EMERG={police:1,ambulance:1,fire:1};
const FINES={red:280,yield:240,zebra:350,speed:120,emergency:250,block:90,distance:150,bike:300,cross:250,keepleft:140};
const NAMES={red:'Ran a red light',yield:'Failed to give way',zebra:'Ignored a zebra crossing',speed:'Speeding',emergency:'Blocked emergency vehicle',block:'Obstructing traffic',distance:'Tailgating',bike:'Cut off a cyclist',cross:'Drove under a red cross',keepleft:'Hogging the left lane'};
const RULES=Object.keys(FINES).concat('crash');
const CELL=60;
// ================= world =================
class World{
 constructor(seed,opt={}){this.r=mulberry(seed);this.opt=Object.assign({npc:190,peds:220,crossP:.35,brain:null,emergency:.45,focus:false},opt);
  this.t=0;this.vehicles=[];this.peds=[];this.events=[];this.nid=1;this.grid=new Map();this.learner=null;this.stats=null;
  this.occ=NODES.map(()=>new Set());
  this.lights=NODES.map(n=>n.type==='lights'?{offset:this.r()*26,broken:0,next:15+this.r()*90}:null);
  this.zpeds=ZEBRAS.map(()=>0);
  this.signs=LINKS.map(l=>l.gantry===null?null:{lane:null,t:this.r()*(this.opt.focus?6:30)});
  this.job=null;this.queue=[];this.delivered=0;this.hops=null;
  if(this.opt.brain)this.spawnLearner(this.opt.brain);
  for(let i=0;i<this.opt.npc;i++)this.spawnNPC();
  for(let i=0;i<this.opt.peds;i++)this.spawnPed(i);
 }
 // ---------- delivery round ----------
 randomAddress(){for(;;){const l=LINKS[this.r()*LINKS.length|0],a=l.road&&address(l,l.len*(.2+this.r()*.6));if(a&&(!this.learner||Math.hypot(a.x-this.learner.x,a.y-this.learner.y)>180))return a}}
 // shortest distance from the start of every link to the target link
 distances(target){const d=new Array(LINKS.length).fill(1e9),done=new Set();d[target.id]=0;for(;;){let best=null;for(const l of LINKS)if(!done.has(l.id)&&d[l.id]<1e9&&(!best||d[l.id]<d[best.id]))best=l;if(!best)return d;done.add(best.id);
   for(const p of NODES[best.from].in){if(best.to===p.from&&best.kind!=='ramp'&&p.kind!=='ramp')continue;const v=d[best.id]+p.len*(p.kind==='motorway'?.6:1);if(v<d[p.id])d[p.id]=v}}}
 nextHop(i){let o=NODES[i.to].out.filter(o=>!(o.to===i.from&&o.kind!=='ramp'&&i.kind!=='ramp'));if(!o.length)o=NODES[i.to].out;return o.reduce((a,b)=>this.hops[b.id]<this.hops[a.id]?b:a)}
 setJob(a){this.job=a;this.hops=this.distances(a.link);this.reroute()}
 startRound(){this.delivering=true;this.queue=[this.randomAddress(),this.randomAddress()];this.setJob(this.randomAddress())}
 nextJob(){this.queue.push(this.randomAddress());this.setJob(this.queue.shift())}
 // rebuild the planned path from where the van is now (only possible between junctions)
 reroute(){const v=this.learner;if(!v||v.inNodes.length){this.needRoute=true;return}this.needRoute=false;const l=v.cur,on=clamp(v.s-v.curS,0,l.len-1);
  v.pts=[{x:v.x+v.dy*v.lat,y:v.y-v.dx*v.lat,s:0,h:0}];v.s=0;v.idx=0;v.ev=[];v.curS=-on;v.last=l;v.dropped=false;
  this.appendLink(v,l,on);this.dropEvent(v,l,on);this.extend(v);this.place(v)}
 dropEvent(v,l,from){const j=this.job;if(!j||l!==j.link||v.dropped||j.at-from<2)return;const base=v.pts[v.pts.length-1].s-(l.len-from);v.ev.push({t:'drop',s:base+j.at-from,end:base+j.at-from+8});v.dropped=true}
 // links still to drive, for the line on the map
 route(){const v=this.learner,out=[];if(!this.job)return out;let l=v.cur;out.push(l);if(l===this.job.link&&v.s-v.curS<this.job.at+5)return out;for(let i=0;i<60;i++){l=this.nextHop(l);out.push(l);if(l===this.job.link)break}return out}
 distanceToJob(){const v=this.learner,j=this.job,on=v.s-v.curS,r=this.route();let d=-on;for(let i=0;i<r.length-1;i++)d+=r[i].len+16;return Math.max(0,d+j.at)}
 // parking is automatic (like steering): slow to a stop at the door, hand over the parcel, pull out when clear
 park(dt){const L=this.learner,e=L.ev.find(x=>x.t==='drop');if(L.parked>0){L.v=0;L.parked-=dt;if(L.parked<=0){L.parked=0;L.leaving=true;this.delivered++;this.events.push({type:'drop',x:L.x,y:L.y,t:this.t,text:'📦 Delivered: '+this.job.label});L.ev=L.ev.filter(x=>x.t!=='drop')}return true}
  if(L.leaving){const busy=this.around(L.x,L.y).some(o=>{if(o===L||o.v<1)return false;const dx=o.x-L.x,dy=o.y-L.y,ah=dx*L.dx+dy*L.dy;return o.dx*L.dx+o.dy*L.dy>.6&&ah>-18&&ah<4&&Math.abs(dy*L.dx-dx*L.dy)<4});
    if(busy){L.v=0;return true}L.leaving=false;this.nextJob();return true}
  // co-driver: a half-trained brain can freeze on an empty road; after 5 s nudge it on, but only if it is truly clear
  L.idleT=L.v<1?(L.idleT||0)+dt:0;if(L.idleT>5){L.nudge=4;L.idleT=0}
  if(L.nudge>0){L.nudge-=dt;if(this.clearToGo())L.v=Math.max(L.v,4)}
  L.parking=false;if(!e)return false;const d=e.s-L.s;if(d>35)return false;L.parking=true;const g=this.gapAhead(L,8);
  L.v=Math.min(L.v,Math.sqrt(2*2.2*Math.max(0,d))+.4);if(d<16&&L.v<2&&!(g&&g.d<3))L.v=Math.min(2,Math.sqrt(2*2.2*Math.max(0,d))+.4);
  if(d<.8){L.v=0;L.parked=4;L.parking=false}return true}
 clearToGo(){const L=this.learner,n=this.nodeEvent();if(this.gapAhead(L,7))return false;
  if(L.ev.some(x=>x.t==='zebra'&&x.s-L.s<10&&x.s-L.s>-2&&this.zpeds[x.z]>0))return false;
  if(!n||n.t!=='node'||n.s-L.s>14)return true;const lt=this.lights[n.n];if(lt&&!(lt.broken>0)&&this.lightState(n.n,Math.abs(n.m.ux)>.5?'h':'v')!=='green')return false;return!this.mustYield(L,n,true)}
 rebuild(){const g=this.grid;g.clear();for(const v of this.vehicles){const k=(v.x/CELL|0)*1000+(v.y/CELL|0);let a=g.get(k);if(!a)g.set(k,a=[]);a.push(v)}}
 around(x,y){const out=[],cx=x/CELL|0,cy=y/CELL|0;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const a=this.grid.get((cx+i)*1000+cy+j);if(a)for(const v of a)if(!v.gone)out.push(v)}return out}
 pick(){let tot=0;for(const k in KINDS)tot+=KINDS[k].w;let x=this.r()*tot;for(const k in KINDS){x-=KINDS[k].w;if(x<0)return k}return'car'}
 allowed(kind,l){const k=KINDS[kind];if(k.bike)return l.kind==='street';if(k.slow)return l.kind!=='motorway'&&l.kind!=='ramp';return true}
 randomLink(kind,ring){const L=this.learner;for(let t=0;t<40;t++){const l=LINKS[this.r()*LINKS.length|0];if(!this.allowed(kind,l))continue;
   if(ring!==undefined&&(l.kind==='motorway')!==ring)continue;
   const f=.08+this.r()*.84,p=this.pointOn(l,f*l.len);
   if(L&&kind!=='learner'){const d=Math.hypot(p.x-L.x,p.y-L.y);if(d<55||(this.opt.focus&&d>190))continue}
   if(this.vehicles.some(o=>Math.abs(o.x-p.x)<14&&Math.abs(o.y-p.y)<14))continue;return{l,f,p}}return null}
 pointOn(l,s){let i=1;while(i<l.pts.length-1&&l.cum[i]<s)i++;const a=l.pts[i-1],b=l.pts[i],t=clamp((s-l.cum[i-1])/(l.cum[i]-l.cum[i-1]||1),0,1);return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}}
 spawnNPC(kind){kind=kind||this.pick();if(EMERG[kind]&&this.vehicles.filter(v=>v.siren).length>=(this.opt.focus?2:5))kind='car';
  const ring=this.opt.focus&&this.learner&&this.learner.link.kind==='motorway'&&!KINDS[kind].bike&&!KINDS[kind].slow?true:undefined;
  const c=this.randomLink(kind,ring);if(!c)return null;const v=this.makeVehicle(kind,c.l,c.f);v.siren=!!EMERG[kind]&&this.r()<this.opt.emergency;this.vehicles.push(v);return v}
 spawnLearner(brain){const ring=this.r()<(this.opt.focus?.35:.15);let c=null;while(!c)c=this.randomLink('learner',ring);
  const v=this.makeVehicle('learner',c.l,Math.min(c.f,.5));v.brain=brain;v.v=c.l.kind==='motorway'?20:4;this.learner=v;this.vehicles.push(v);
  for(const o of this.vehicles)if(o!==v&&(o.x-v.x)**2+(o.y-v.y)**2<900){o.gone=true}
  this.vehicles=this.vehicles.filter(o=>!o.gone);
  this.stats={dist:0,fines:0,damage:0,count:Object.fromEntries(RULES.map(k=>[k,0])),wreck:false};return v}
 respawnLearner(brain){this.remove(this.learner);this.spawnLearner(brain);if(this.job)this.setJob(this.job)}
 makeVehicle(kind,l,f){const k=KINDS[kind],v={id:this.nid++,kind,len:k.len,wid:k.wid,v:0,s:0,lat:0,lane:0,lvl:0,pts:[],ev:[],idx:0,link:l,last:l,wait:0,ghost:0,timer:this.r()*30,stopFor:0,siren:false,hue:this.r()*360,inNodes:[],limit:l.limit,over:0,stuck:0,cool:{},style:.86+this.r()*.14,hog:0,changeT:0};
  const s0=f*l.len,p=this.pointOn(l,s0);v.curS=-s0;v.pts.push({x:p.x,y:p.y,s:0,h:0});this.appendLink(v,l,s0);
  v.cur=l;this.extend(v);this.place(v);v.lat=k.bike&&l.bike?BIKE:0;this.place(v);return v}
 addPoint(v,p){const q=v.pts[v.pts.length-1],d=Math.hypot(p.x-q.x,p.y-q.y);if(d>.01)v.pts.push({x:p.x,y:p.y,s:q.s+d,h:p.h?1:0})}
 appendLink(v,l,from){const base=v.pts[v.pts.length-1].s;for(let i=1;i<l.pts.length;i++)if(l.cum[i]>from)this.addPoint(v,l.pts[i]);
  if(l.zebra&&l.zebra.s-from>4)v.ev.push({t:'zebra',s:base+l.zebra.s-from-4,end:base+l.zebra.s-from+3,z:l.zebra.id});
  if(l.gantry!==null&&l.gantry-from>0)v.ev.push({t:'gantry',s:base+l.gantry-from,end:base+l.len-from,l})}
 extend(v){while(v.pts[v.pts.length-1].s-v.s<170){const i=v.last,N=NODES[i.to];
   let opts=N.out.filter(o=>this.allowed(v.kind,o)&&!(o.to===i.from&&!(o.kind==='ramp'||i.kind==='ramp')));
   if(!opts.length)opts=N.out.filter(o=>this.allowed(v.kind,o));if(!opts.length)opts=N.out;
   const w=opts.map(o=>o.kind==='motorway'?2.2:o.kind==='ramp'?(N.type==='split'?1:1.4):o.kind==='access'?(v.kind==='learner'?1.4:.8):1);
   let x=this.r()*w.reduce((a,b)=>a+b),k=0;while(k<opts.length-1&&(x-=w[k])>0)k++;const o=v===this.learner&&this.hops&&!v.dropped?this.nextHop(i):opts[k];
   const m=connector(i,o),sIn=v.pts[v.pts.length-1].s;for(const p of m.pts)this.addPoint(v,p);const sOut=v.pts[v.pts.length-1].s;
   if(!['bend','split'].includes(N.type))v.ev.push({t:N.type==='merge'?'merge':'node',s:sIn-1,end:sOut+2,n:N.id,m,i,o});
   v.ev.push({t:'link',s:sOut,l:o});this.appendLink(v,o,0);if(v===this.learner)this.dropEvent(v,o,0);v.last=o}}
 place(v){const P=v.pts;while(v.idx<P.length-2&&P[v.idx+1].s<v.s)v.idx++;const a=P[v.idx],b=P[v.idx+1]||a,d=(b.s-a.s)||1,t=clamp((v.s-a.s)/d,0,1);
  v.dx=(b.x-a.x)/d;v.dy=(b.y-a.y)/d;v.x=a.x+(b.x-a.x)*t-v.dy*v.lat;v.y=a.y+(b.y-a.y)*t+v.dx*v.lat;v.lvl=a.h&&b.h?1:0;if(v.idx>40){P.splice(0,v.idx-10);v.idx=10}}
 sample(v,s){const P=v.pts;let i=v.idx;while(i<P.length-2&&P[i+1].s<s)i++;const a=P[i],b=P[i+1]||a,d=(b.s-a.s)||1,t=clamp((s-a.s)/d,0,1);return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,dx:(b.x-a.x)/d,dy:(b.y-a.y)/d,h:a.h&&b.h?1:0}}
 lightState(n,axis){const L=this.lights[n];if(!L)return null;if(L.broken>0)return'off';const c=(this.t+L.offset)%26,ph=axis==='h'?c:(c+13)%26;return ph<10?'green':ph<13?'amber':'red'}
 breakLight(n,dur){const L=this.lights[n];if(L)L.broken=L.broken>0?0:(dur||35)}
 before(o,om,v,m,n){if(o.siren&&!v.siren)return true;if(v.siren&&!o.siren)return false;const N=NODES[n];if(N.type==='round')return false;
  const axis=mm=>Math.abs(mm.ux)>.5?'h':'v',av=axis(m),ao=axis(om),L=this.lights[n],signed=N.type==='priority'||(L&&L.broken>0);
  if(!(L&&!(L.broken>0))&&signed&&av!==ao)return ao===N.prio;
  if(av===ao){const opp=m.ux*om.ux+m.uy*om.uy<-.5;return opp&&m.turn==='left'&&om.turn!=='left'}
  return(om.ux*(-m.uy)+om.uy*m.ux)<-.5}
 ringBusy(n,v,e){const N=NODES[n],p=e.m.pts[1],ap=Math.atan2(p.y-N.y,p.x-N.x);
  for(const o of this.occ[n]){if(o===v||o.gone)continue;if(Math.hypot(o.x-N.x,o.y-N.y)>26)continue;let up=Math.atan2(o.y-N.y,o.x-N.x)-ap;while(up<-Math.PI)up+=2*Math.PI;while(up>Math.PI)up-=2*Math.PI;if(up>-.3&&up<1.4)return o}return null}
 // a cyclist riding beside you who goes straight on while you turn right goes first
 cyclistBeside(v,e){if(e.m.turn!=='right'||NODES[e.n].type==='round'||KINDS[v.kind].bike)return null;
  for(const o of this.around(v.x,v.y)){if(o===v||!KINDS[o.kind].bike||o.lat<2)continue;const oe=o.ev.find(x=>x.t==='node'&&x.n===e.n);if(!oe||oe.i!==e.i||oe.m.turn!=='straight')continue;
    const rel=(oe.s-o.s)-(e.s-v.s);if(rel>-9&&rel<14&&o.s<oe.end-3&&(o.v>.4||oe.done))return o}return null}
 // is o really (still) heading through the strip that v wants to use? Looks at where o physically goes next.
 inTheWay(o,v,e){const reach=o.len/2+Math.min(24,6+o.v*2.5),r=(v.wid+o.wid)/2+.5,r2=r*r,lat=KINDS[v.kind].bike?v.lat:0,m=e.m.smp;
  for(let s=o.s-o.len/2;s<=o.s+reach;s+=2){const q=this.sample(o,s),x=q.x-q.dy*o.lat,y=q.y+q.dx*o.lat;
   for(let i=0;i<m.length;i++){const a=m[i];let ax=a.x,ay=a.y;if(lat){const b=m[i+1]||a,c=m[i-1]||a,l=Math.hypot(b.x-c.x,b.y-c.y)||1;ax-=(b.y-c.y)/l*lat;ay+=(b.x-c.x)/l*lat}
     if((ax-x)**2+(ay-y)**2<r2)return true}}
  return false}
 mustYield(v,e,impatient){const n=e.n,N=NODES[n];if(N.type==='round')return this.ringBusy(n,v,e);
  for(const o of this.occ[n]){if(o===v||o.ghost>0||o.gone)continue;const oe=o.ev.find(x=>x.t==='node'&&x.n===n);if(oe&&conflicts(e.m,oe.m)&&this.inTheWay(o,v,e))return o}
  if(impatient)return null;
  for(const o of this.around(N.x,N.y)){if(o===v||this.occ[n].has(o))continue;if((o.x-N.x)**2+(o.y-N.y)**2>1900)continue;
    const oe=o.ev.find(x=>x.t==='node'&&x.n===n);if(!oe||o.s>oe.s+1)continue;const d=oe.s-o.s;if(d/Math.max(o.v,1.5)>3||d>32)continue;
    if(this.lights[n]&&!(this.lights[n].broken>0)&&this.lightState(n,Math.abs(oe.m.ux)>.5?'h':'v')==='red'&&!o.siren)continue;
    if(conflicts(e.m,oe.m)&&this.before(o,oe.m,v,e.m,n)&&(!KINDS[o.kind].bike||this.inTheWay(o,v,e)))return o}
  return null}
 // traffic on the motorway that a merging driver has to let pass
 mergeBusy(v,e){const N=NODES[e.n];for(const o of this.around(N.x,N.y)){if(o===v||o.lat<-2||o.cur===undefined||o.cur.kind!=='motorway')continue;const oe=o.ev.find(x=>x.t==='merge'&&x.n===e.n);if(!oe)continue;const d=oe.s-o.s;if(d>-6&&d<Math.max(14,o.v*1.8)&&Math.abs(d-(e.s-v.s))<28)return o}return null}
 sirenNear(n,v){const N=NODES[n];for(const o of this.sirens){if(o===v||o.gone)continue;if(Math.abs(o.x-N.x)>60||Math.abs(o.y-N.y)>60)continue;const oe=o.ev.find(x=>x.t==='node'&&x.n===n);if(oe&&o.s<oe.end&&(o.v>1||Math.hypot(o.x-N.x,o.y-N.y)<35))return o}return null}
 gapAhead(v,range){const near=[];for(const o of this.around(v.x,v.y)){if(o===v||o.ghost>0||o.lvl!==v.lvl||(v.siren&&o.pull))continue;const dx=o.x-v.x,dy=o.y-v.y,R=range+o.len;if(dx*dx+dy*dy<R*R&&dx*v.dx+dy*v.dy>-6)near.push(o)}
  if(!near.length)return null;const front=v.len/2;
  for(let d=1;d<=range;d+=1.8){const q=this.sample(v,v.s+front+d),p={x:q.x-q.dy*v.lat,y:q.y+q.dx*v.lat};
   for(const o of near){if(o.lvl!==q.h)continue;const r=(v.wid+o.wid)/2*.85+.1,h=Math.max(0,o.len/2-o.wid/2);for(let k=-1;k<=1;k++){const qx=o.x+o.dx*h*k,qy=o.y+o.dy*h*k;if((qx-p.x)**2+(qy-p.y)**2<r*r)return{d,o}}}}
  return null}
 // is a motorway lane free beside v? lane 0 = right, 1 = left
 laneFree(v,lane){const off=-LANE*lane;for(const o of this.around(v.x,v.y)){if(o===v||o.lvl!==v.lvl)continue;const dx=o.x-v.x,dy=o.y-v.y,ah=dx*v.dx+dy*v.dy,side=dy*v.dx-dx*v.dy+v.lat;
   if(o.dx*v.dx+o.dy*v.dy<.5)continue;if(Math.abs(side-off)<2.6&&ah>-(8+Math.max(0,o.v-v.v)*2.5)&&ah<10+Math.max(0,v.v-o.v)*2)return false}return true}
 // the red cross that applies to a lane: distance to the gantry (or 0 when already under it)
 crossAhead(v){for(const e of v.ev){if(e.t!=='gantry')continue;const sg=this.signs[e.l.id];if(sg.lane===null)continue;const d=e.s-v.s;if(d>170)return null;if(v.s<e.end)return{lane:sg.lane,d:Math.max(0,d),e}}return null}
 makeWay(dt){const sirens=this.sirens;for(const v of this.vehicles){v.pull=null;v.passing=false}
  for(const e of sirens){if(e.cur.kind==='motorway'||e.cur.kind==='ramp')continue;for(const o of this.around(e.x,e.y)){if(o.siren||KINDS[o.kind].bike)continue;const dx=o.x-e.x,dy=o.y-e.y,ahead=dx*e.dx+dy*e.dy;
    if(ahead<-6||ahead>40||o.dx*e.dx+o.dy*e.dy<.6||Math.abs(dy*e.dx-dx*e.dy)>7)continue;o.pull={ahead,e};if(ahead>-4&&ahead<22)e.passing=true}}
  for(const v of this.vehicles){const c=v.cur;let want,rate=3;
   if(c.kind==='motorway'&&!v.inNodes.length){want=-LANE*v.lane;rate=2.6}
   else if(KINDS[v.kind].bike){want=c.bike&&!v.inNodes.some(n=>NODES[n].type==='merge')?BIKE:0;v.lane=0}
   else if(v.parked>0||(v.parking&&!v.inNodes.length)){v.lane=0;want=2.4}
   else{v.lane=0;want=v.inNodes.length?0:v.pull?1.9:v.passing?-1.7:0}
   v.lat+=clamp(want-v.lat,-rate*dt,rate*dt)}}
 motorwayLane(v,dt){v.changeT-=dt;if(v.changeT>0)return;const c=this.crossAhead(v),vmax=Math.min(KINDS[v.kind].vmax,v.limit/3.6);
  let want=v.lane;
  if(c&&c.d<150)want=1-c.lane;
  else if(v.siren)want=1;
  else if(v.lane===0){const g=this.gapAhead(v,45);if(g&&g.o.v<vmax-3&&KINDS[v.kind].vmax>23)want=1}
  else want=0;
  if(want!==v.lane&&this.laneFree(v,want)){v.lane=want;v.changeT=2.5}}
 npcSpeed(v,dt){const k=KINDS[v.kind];let target=Math.min(k.vmax,v.limit/3.6*(v.siren?1.3:v.style));
  const stopAt=d=>{target=Math.min(target,d<=.6?0:Math.sqrt(2*3.5*Math.max(0,d-.6)))};const front=v.len/2;
  if(v.cur.kind==='motorway'){this.motorwayLane(v,dt);const c=this.crossAhead(v);if(c&&v.lane===c.lane&&c.d>1)stopAt(c.d-front-4)}
  for(const e of v.ev){const d=e.s-v.s-front;if(d>80)break;
   if(e.t==='zebra'){if(this.zpeds[e.z]>0&&d>-1.5)stopAt(d)}
   else if(e.t==='merge'){if(e.i.kind==='ramp'&&d<30&&!e.done&&v.wait<6&&this.mergeBusy(v,e))stopAt(d-6)}
   else if(e.t==='node'){if(this.occ[e.n].has(v)){const c=this.cyclistBeside(v,e);if(c&&v.s<e.s+4)stopAt(0);continue}
     if(NODES[e.n].type==='round')target=Math.min(target,d<8?6:Math.sqrt(81+4*Math.max(0,d)));else target=Math.min(target,Math.sqrt(64+2*2.5*Math.max(0,d)));
     if(v.siren&&d<20)target=Math.min(target,9);
     if(d>30)continue;const L=this.lights[e.n];
     if(!v.siren){if(!v.pull&&this.sirenNear(e.n,v)){stopAt(d);continue}
       if(L&&!(L.broken>0)&&!(d<-1)){const st=this.lightState(e.n,Math.abs(e.m.ux)>.5?'h':'v');if(st==='red'){stopAt(d);continue}if(st==='amber'&&d>v.v*v.v/9){stopAt(d);continue}}}
     if(d<14&&(this.mustYield(v,e,v.wait>7)||this.cyclistBeside(v,e)))stopAt(d);else if(d<14&&(L&&L.broken>0||NODES[e.n].type==='equal'))target=Math.min(target,6)}
   else if(e.t==='link'&&e.l.limit<v.limit&&!v.siren)target=Math.min(target,Math.sqrt((e.l.limit/3.6)**2+4*Math.max(0,d)))}
  if(v.pull&&!v.inNodes.length)target=Math.min(target,v.pull.ahead>0&&v.pull.ahead<18?1.5:5);
  const g=this.gapAhead(v,Math.min(55,Math.max(6,v.v*v.v/10+6)));if(g){stopAt(g.d-(v.siren?1.4:2));if(!v.siren&&g.o.dx*v.dx+g.o.dy*v.dy>.6)target=Math.min(target,Math.max(0,(g.d-2)/1.1))}
  if(v.kind==='bus'||v.kind==='garbage'){v.timer-=dt;if(v.timer<0){v.stopFor=v.kind==='bus'?4:3;v.timer=22+this.r()*30}if(v.stopFor>0&&!v.inNodes.length&&v.cur.kind==='street'){v.stopFor-=dt;target=0}}
  return target}
 fine(type){const L=this.learner,S=this.stats;if((L.cool[type]||0)>this.t)return;L.cool[type]=this.t+4;S.fines+=FINES[type];S.count[type]++;this.events.push({type,x:L.x,y:L.y,t:this.t,text:NAMES[type]+' €'+FINES[type]})}
 nodeEvent(){const L=this.learner,front=L.len/2;return L.ev.find(x=>(x.t==='node'||x.t==='merge')&&!x.done&&x.s-L.s-front>-1)}
 // ---------- what the camera (and the "hints" brain) knows ----------
 sense(){const L=this.learner,front=L.len/2,I=new Array(MODES.hints.nin).fill(0);
  I[0]=L.v/30;I[1]=L.limit/100;I[2]=clamp((L.v-L.limit/3.6)/4,-1,1);
  const e=this.nodeEvent();
  if(e){const d=e.s-L.s-front;if(d<55){const near=1-clamp(d/55,0,1),N=NODES[e.n],lt=this.lights[e.n],av=Math.abs(e.m.ux)>.5?'h':'v';I[3]=near;
     if(e.t==='merge'){if(e.i.kind==='ramp'){I[8]=near;if(this.mergeBusy(L,e))I[12]=near}}
     else{if(lt&&!(lt.broken>0)){const st=this.lightState(e.n,av);if(st==='green')I[5]=near;else I[4]=near}
     else if(N.type==='round')I[6]=near;else if(N.type==='priority'||lt){if(av===N.prio)I[7]=near;else I[8]=near}else I[9]=near;
     if(N.type==='round'){if(this.ringBusy(e.n,L,e))I[10]=near}
     else for(const o of this.around(N.x,N.y)){if(o===L||(o.x-N.x)**2+(o.y-N.y)**2>1900)continue;const oe=o.ev.find(x=>x.t==='node'&&x.n===e.n);if(!oe||o.s>oe.end)continue;
       if(!this.occ[e.n].has(o)&&(oe.s-o.s>32||(o.v<.5&&oe.s-o.s>6)))continue;const cr=oe.m.ux*(-e.m.uy)+oe.m.uy*e.m.ux,p=this.occ[e.n].has(o)?1:1-clamp((oe.s-o.s)/34,0,1);
       const i=cr<-.5?11:cr>.5?12:(oe.m.ux*e.m.ux+oe.m.uy*e.m.uy<0?13:-1);if(i>0)I[i]=Math.max(I[i],p)}
     if(e.m.turn==='left')I[14]=near;if(this.cyclistBeside(L,e))I[25]=near}}}
  const z=L.ev.find(x=>x.t==='zebra'&&x.s-L.s-front>-2);if(z&&this.zpeds[z.z]>0){const d=z.s-L.s-front;if(d<40)I[15]=1-clamp(d/40,0,1)}
  const g=L.gap=this.gapAhead(L,55);if(g){I[16]=1-g.d/55;I[17]=clamp((L.v-g.o.v)/12,-1,1);const closing=Math.max(0,L.v-g.o.v*(g.o.dx*L.dx+g.o.dy*L.dy));I[20]=clamp((L.v*1.4+3-g.d)/10,0,1);I[21]=clamp((closing*closing/12+3-g.d)/8,0,1)}
  for(const o of this.sirens){const d=Math.hypot(o.x-L.x,o.y-L.y);if(d<55)I[18]=Math.max(I[18],1-d/55)}
  I[19]=L.v<1?1:0;
  if(L.cur.kind==='motorway'){I[22]=1;I[23]=L.lane;const c=this.crossAhead(L);if(c)I[24]=(c.lane===0?1:-1)*(1-c.d/200);I[26]=this.laneFree(L,1-L.lane)?0:1}
  return I}
 // ---------- only what a driver can see ----------
 senseFacts(){const L=this.learner,front=L.len/2,I=new Array(MODES.facts.nin).fill(0);
  I[0]=L.v/30;I[1]=L.limit/100;
  const e=this.nodeEvent();
  if(e&&e.s-L.s-front<55){const near=1-clamp((e.s-L.s-front)/55,0,1),N=NODES[e.n],lt=this.lights[e.n],av=Math.abs(e.m.ux)>.5?'h':'v',works=lt&&!(lt.broken>0),merge=e.t==='merge';
    I[2]=near;
    const see=(i,p,o)=>{if(p>I[i]){I[i]=p;I[i+1]=o.v/30}};
    if(merge){if(e.i.kind==='ramp'){I[9]=near;for(const o of this.around(N.x,N.y))if(o!==L&&o.cur.kind==='motorway'&&o.lat>-2)see(14,1-clamp(Math.hypot(o.x-L.x,o.y-L.y)/50,0,1),o)}}
    else{if(works){const st=this.lightState(e.n,av);I[st==='red'?3:st==='amber'?4:5]=near}
      else{if(lt)I[6]=near;if(N.type==='round')I[7]=near;if((N.type==='priority'||lt)&&av===N.prio)I[8]=near;if(N.type==='round'||((N.type==='priority'||lt)&&av!==N.prio))I[9]=near}
      I[10]=e.m.turn==='left'?near:0;I[11]=e.m.turn==='right'?near:0;
      for(const o of this.around(N.x,N.y)){if(o===L||(o.x-N.x)**2+(o.y-N.y)**2>1900)continue;const oe=o.ev.find(x=>x.t==='node'&&x.n===e.n);if(!oe||o.s>oe.end)continue;const p=1-clamp(Math.hypot(o.x-L.x,o.y-L.y)/55,0,1);
        if(N.type==='round'){if(this.occ[e.n].has(o))see(18,p,o)}
        else{const cr=oe.m.ux*(-e.m.uy)+oe.m.uy*e.m.ux;if(cr<-.5)see(12,p,o);else if(cr>.5)see(14,p,o);else if(oe.m.ux*e.m.ux+oe.m.uy*e.m.uy<0)see(16,p,o)}}}}
  const z=L.ev.find(x=>x.t==='zebra'&&x.s-L.s-front>-2);if(z&&z.s-L.s-front<40){I[20]=1-clamp((z.s-L.s-front)/40,0,1);if(this.zpeds[z.z]>0)I[21]=1}
  const g=L.gap=this.gapAhead(L,55);if(g){I[22]=1-g.d/55;I[23]=g.o.v/30;I[24]=g.o.dx*L.dx+g.o.dy*L.dy}
  for(const o of this.sirens){const dx=o.x-L.x,dy=o.y-L.y,p=1-Math.hypot(dx,dy)/55;if(p>I[25]){I[25]=p;I[26]=(dx*L.dx+dy*L.dy)/55;I[27]=(dy*L.dx-dx*L.dy)/55}}
  if(!KINDS.learner.bike)for(const o of this.around(L.x,L.y)){if(!KINDS[o.kind].bike)continue;const dx=o.x-L.x,dy=o.y-L.y,ah=dx*L.dx+dy*L.dy,rt=dy*L.dx-dx*L.dy;if(rt>2.5&&rt<8&&ah>-12&&ah<14&&o.dx*L.dx+o.dy*L.dy>.6)see2(o,ah)}
  function see2(o,ah){const p=1-Math.abs(ah)/15;if(p>I[28]){I[28]=p;I[29]=o.v/10}}
  if(L.cur.kind==='motorway'){I[30]=1;I[31]=L.lane;const c=this.crossAhead(L);if(c)I[c.lane===0?32:33]=1-c.d/200;
    for(const o of this.around(L.x,L.y)){if(o===L||o.dx*L.dx+o.dy*L.dy<.5)continue;const dx=o.x-L.x,dy=o.y-L.y,ah=dx*L.dx+dy*L.dy,side=dy*L.dx-dx*L.dy;if(Math.abs(side)<2.4||Math.abs(side)>6||ah<-25||ah>25)continue;const i=side<0?34:35;I[i]=Math.max(I[i],1-Math.abs(ah)/27)}}
  return I}
 driveLearner(dt){const L=this.learner,S=this.stats,H=this.sense(),I=L.brain.mode==='facts'?this.senseFacts():H,out=L.brain.forward(I);L.inputs=I;L.out=out[0];L.out2=out[1];
  const a=out[0]>0?out[0]*KINDS.learner.acc:out[0]*9;L.v=clamp(L.v+a*dt,0,KINDS.learner.vmax);
  // second output: which motorway lane to use
  L.changeT-=dt;if(L.cur.kind==='motorway'&&!L.inNodes.length){const want=out[1]>0?1:0;if(want!==L.lane&&L.changeT<=0&&L.v>3){L.lane=want;L.changeT=2.5}}
  if(L.v>L.limit/3.6*1.1){L.over+=dt;if(L.over>1)this.fine('speed')}else L.over=0;
  const g=L.gap,tail=g&&L.v>3&&g.o.dx*L.dx+g.o.dy*L.dy>.6&&g.d<L.v*.8+1;if(tail){L.tail=(L.tail||0)+dt;if(L.tail>1.2)this.fine('distance')}else L.tail=0;
  if(L.cur.kind==='motorway'){const c=this.crossAhead(L);if(c&&c.d===0&&L.lat<-2===(c.lane===1)&&Math.abs(L.lat+LANE*c.lane)<1.8)this.fine('cross');
    if(L.lat<-2.5&&this.laneFree(L,0)&&!(c&&c.lane===0)){L.hog+=dt;if(L.hog>6)this.fine('keepleft')}else L.hog=0}
  const reason=L.parking||H[4]>.5||H[15]>.3||H[16]>.6||H[10]||H[11]>.3||H[12]>.3||H[13]>.3||H[18]>.2||H[25]>0;
  const fast=L.cur.kind==='motorway'&&L.v<14&&!reason&&H[16]<.2;
  if((L.v<1&&!reason)||fast){L.stuck+=dt;if(L.stuck>(fast?6:4))this.fine('block')}else if(L.v>2)L.stuck=0;
  if(L.v<1){L.idle=(L.idle||0)+dt;if(L.idle>20)this.fine('block')}else L.idle=0}
 learnerEnters(e){const L=this.learner,n=e.n,lt=this.lights[n];
  if(e.t==='merge'){const o=e.i.kind==='ramp'&&this.mergeBusy(L,e);if(o&&L.v>1)this.fine('yield');return}
  if(lt&&!(lt.broken>0)){const st=this.lightState(n,Math.abs(e.m.ux)>.5?'h':'v');if(st==='red'){this.fine('red');return}if(st==='amber'&&L.v<5)this.fine('red')}
  if(this.sirenNear(n,L)){this.fine('emergency');return}
  if(this.cyclistBeside(L,e)&&L.v>1){this.fine('bike');return}
  const o=this.mustYield(L,e,false);if(o&&o.v>.5)this.fine('yield')}
 damage(amount,what,x,y){const S=this.stats;if(S.wreck)return;S.damage=Math.min(100,S.damage+amount);S.count.crash++;this.events.push({type:'crash',x,y,t:this.t,text:'CRASH with '+what+' (+'+Math.round(amount)+'% damage)'});if(S.damage>=100){S.wreck=true;this.events.push({type:'wreck',x,y,t:this.t,text:'Car wrecked'})}}
 spawnPed(i){const a=this.pedSpot(),p={a,b:a,prev:-1,z:-1,t:0,len:1,v:1.1+this.r()*.8,on:false,pause:0,down:0,hue:this.r()*360,duck:i<6,x:WALK.pts[a].x,y:WALK.pts[a].y};
  this.nextLeg(p,a);if(p.z<0)p.t=this.r();this.peds.push(p);this.movePed(p,0)}
 pedSpot(){const L=this.opt.focus&&this.learner;for(let t=0;t<60;t++){const a=this.r()*WALK.pts.length|0;if(!L)return a;const d=Math.hypot(WALK.pts[a].x-L.x,WALK.pts[a].y-L.y);if(d>20&&d<170)return a}return this.r()*WALK.pts.length|0}
 nextLeg(p,a){let o=WALK.adj[a].filter(e=>e.to!==p.prev);if(!o.length)o=WALK.adj[a];const w=o.map(e=>e.z<0?1:this.opt.crossP);let x=this.r()*w.reduce((m,n)=>m+n),k=0;while(k<o.length-1&&(x-=w[k])>0)k++;
  const e=o[k],A=WALK.pts[a],B=WALK.pts[e.to];p.prev=a;p.a=a;p.b=e.to;p.z=e.z;p.t=0;p.on=false;p.len=Math.hypot(B.x-A.x,B.y-A.y)||1}
 movePed(p,dt){if(p.down>0){p.down-=dt;return}if(p.pause>0){p.pause-=dt;return}
  if(p.z>=0&&!p.on&&p.t<1){const z=ZEBRAS[p.z];if(this.sirens)for(const o of this.sirens)if((o.x-z.x)**2+(o.y-z.y)**2<2500&&(z.x-o.x)*o.dx+(z.y-o.y)*o.dy>-4)return;
    this.zpeds[p.z]++;for(const o of this.around(z.x,z.y)){const dx=z.x-o.x,dy=z.y-o.y,d=dx*o.dx+dy*o.dy;if(d>-4&&d<o.v*1.4+4&&Math.abs(dx*o.dy-dy*o.dx)<8&&o.v>1)return}p.on=true;this.zpeds[p.z]--}
  p.t+=p.v*(p.duck?.6:1)*dt/p.len;const A=WALK.pts[p.a],B=WALK.pts[p.b],t=Math.min(1,p.t);p.x=A.x+(B.x-A.x)*t;p.y=A.y+(B.y-A.y)*t;
  if(p.on&&p.t<.85)this.zpeds[p.z]++;
  if(p.t>=1){this.nextLeg(p,p.b);if(this.r()<.05)p.pause=2+this.r()*6}}
 // training only: keep traffic and walkers around the practising car
 recycle(){const L=this.learner;let k=0;for(const o of this.vehicles){if(o!==L&&(o.x-L.x)**2+(o.y-L.y)**2>250*250){this.remove(o);this.spawnNPC();if(++k>2)break}}
  for(const p of this.peds)if((p.x-L.x)**2+(p.y-L.y)**2>230*230){const a=this.pedSpot();p.prev=-1;p.x=WALK.pts[a].x;p.y=WALK.pts[a].y;p.down=0;p.pause=0;this.nextLeg(p,a)}}
 step(dt){this.t+=dt;this.rebuild();
  this.lights.forEach(L=>{if(!L)return;if(L.broken>0)L.broken-=dt;else{L.next-=dt;if(L.next<0){L.broken=15+this.r()*25;L.next=40+this.r()*120}}});
  for(const sg of this.signs){if(!sg)continue;sg.t-=dt;if(sg.t<0){if(sg.lane===null&&this.r()<(this.opt.focus?.8:.4)){sg.lane=this.r()<.55?0:1;sg.t=20+this.r()*30}else{sg.lane=null;sg.t=(this.opt.focus?5:20)+this.r()*(this.opt.focus?10:40)}}}
  this.sirens=this.vehicles.filter(v=>v.siren);
  this.zpeds.fill(0);for(const p of this.peds)this.movePed(p,dt);
  this.makeWay(dt);
  const L=this.learner;
  for(const v of this.vehicles){if(v.gone)continue;
   if(v===L){if(this.stats.wreck){v.v=0;continue}if(this.needRoute)this.reroute();if(!(v.parked>0||v.leaving))this.driveLearner(dt);if(this.delivering)this.park(dt)}
   else{const tg=this.npcSpeed(v,dt),acc=KINDS[v.kind].acc;v.v=tg>v.v?Math.min(tg,v.v+acc*dt):Math.max(tg,v.v-9*dt)}
   v.s+=v.v*dt;if(v===L)this.stats.dist+=v.v*dt;
   if(v.ghost>0)v.ghost-=dt;
   if(v!==L){if(v.v<.3&&v.stopFor<=0){v.wait+=dt;if(v.wait>(v.siren?3:18)){v.ghost=3;v.wait=0}}else if(v.v>2)v.wait=0}
   const front=v.len/2;
   for(let i=0;i<v.ev.length;i++){const e=v.ev[i];if(e.s>v.s+front)break;
    if(e.t==='link'){if(v.s>=e.s){v.cur=e.l;v.curS=e.s;v.limit=e.l.limit;v.ev.splice(i--,1)}}
    else if(e.t==='zebra'){if(v===L&&!e.done&&v.s+front>e.s+1.5){e.done=true;if(this.zpeds[e.z]>0)this.fine('zebra')}if(v.s>e.end)v.ev.splice(i--,1)}
    else if(e.t==='gantry'||e.t==='drop'){if(v.s>e.end)v.ev.splice(i--,1)}
    else{if(!e.done){e.done=true;if(v===L)this.learnerEnters(e);this.occ[e.n].add(v);v.inNodes.push(e.n)}
      if(v.s-front>e.end-2){this.occ[e.n].delete(v);v.inNodes=v.inNodes.filter(x=>x!==e.n);v.ev.splice(i--,1)}}}
   this.extend(v);this.place(v)}
  if(L&&!this.stats.wreck)this.collide();
  if(this.opt.focus&&(this.tick=(this.tick||0)+1)%8===0)this.recycle()}
 collide(){const L=this.learner,h=L.len/2-L.wid/2;
  for(const o of this.around(L.x,L.y)){if(o===L||o.lvl!==L.lvl||o.ghost>0)continue;if((o.x-L.x)**2+(o.y-L.y)**2>110)continue;const oh=Math.max(0,o.len/2-o.wid/2),r=(L.wid+o.wid)/2*.9;let hit=false;
   for(const a of[-1,0,1])for(const b of[-1,0,1])if((L.x+L.dx*h*a-o.x-o.dx*oh*b)**2+(L.y+L.dy*h*a-o.y-o.dy*oh*b)**2<r*r)hit=true;
   if(hit){const rel=Math.hypot(L.v*L.dx-o.v*o.dx,L.v*L.dy-o.v*o.dy);if(rel<1.5){o.ghost=2;continue}
     this.damage(15+rel*3,o.kind,L.x,L.y);L.v=0;this.remove(o);this.spawnNPC();break}}
  for(const p of this.peds){if(!p.on||p.down>0)continue;if((p.x-L.x-L.dx*h)**2+(p.y-L.y-L.dy*h)**2<3.2&&L.v>1){this.damage(100,p.duck?'a duck':'a pedestrian',p.x,p.y);p.on=false;p.down=8}}}
 remove(o){o.gone=true;const i=this.vehicles.indexOf(o);if(i>=0)this.vehicles.splice(i,1);for(const n of o.inNodes)this.occ[n].delete(o)}
 blinker(v){if(v.parked>0)return 2;if(v.leaving)return -1;if(v.parking)return 1;if(v.cur.kind==='motorway'&&Math.abs(v.lat+LANE*v.lane)>.6)return v.lane?-1:1;if(v.pull&&v.lat<1.6&&!v.inNodes.length)return 1;
  const e=v.ev.find(x=>x.t==='node'||x.t==='merge');if(!e)return 0;const d=e.s-v.s-v.len/2;if(d>35)return 0;const t=e.m.turn;
  if(e.t==='merge')return e.i.kind==='ramp'?-1:0;
  if(NODES[e.n].type!=='round')return t==='left'?-1:t==='right'?1:0;
  const leaving=e.end-v.s<(t==='right'?99:t==='straight'?21:24);if(e.done&&leaving)return 1;return t==='right'?1:t==='left'?-1:0}
}
// ================= neural network =================
const MODES={hints:{nin:27,nhid:12},facts:{nin:36,nhid:16}},NOUT=2;
const sizeOf=(n,h)=>(n+1)*h+NOUT*((h+1)+n);
class Brain{
 constructor(w,mode='facts'){this.mode=mode;Object.assign(this,MODES[mode]);this.w=w||new Float32Array(sizeOf(this.nin,this.nhid))}
 static random(r,mode){const b=new Brain(null,mode);for(let i=0;i<b.w.length;i++)b.w[i]=gauss(r)*.4;return b}
 forward(I){const w=this.w,n=this.nin,m=this.nhid;let k=0;const h=this.h||(this.h=new Array(m)),out=this.o||(this.o=[0,0]);
  for(let j=0;j<m;j++){let s=w[k++];for(let i=0;i<n;i++)s+=w[k++]*I[i];h[j]=Math.tanh(s)}
  for(let q=0;q<NOUT;q++){let s=w[k++];for(let j=0;j<m;j++)s+=w[k++]*h[j];for(let i=0;i<n;i++)s+=w[k++]*I[i];out[q]=Math.tanh(s)}
  return out}
}
function gauss(r){return Math.sqrt(-2*Math.log(r()+1e-12))*Math.cos(6.283185*r())}
// ================= evolution =================
class Trainer{
 constructor(seed=7,o={}){this.r=mulberry(seed);this.mode=o.mode||'facts';this.N=48;this.eps=3;this.T=40;this.gen=0;this.history=[];
  this.pop=Array.from({length:this.N},()=>{const b=Brain.random(this.r,this.mode),h=(b.nin+1)*b.nhid;b.w[h]+=.6;b.w[h+b.nhid+1+b.nin]-=.6;return b});
  this.champion=this.pop[0];this.i=0;this.ep=0;this.scores=new Array(this.N).fill(0);this.acc=this.blank();this.world=null;this.ticks=0;this.newSeeds()}
 blank(){return Object.assign({fines:0,dist:0,damage:0,wreck:0,n:0},Object.fromEntries(RULES.map(k=>[k,0])))}
 newSeeds(){this.seeds=Array.from({length:this.eps},()=>this.r()*1e9|0)}
 score(S){return S.dist*.06-S.fines*.06-S.damage*1.2-(S.wreck?20:0)}
 tick(){if(!this.world){this.world=new World(this.seeds[this.ep],{npc:30,peds:40,crossP:.9,brain:this.pop[this.i],emergency:.5,focus:true});this.ticks=0}
  const w=this.world;w.step(.12);w.events.length=0;this.ticks++;if(this.ticks*.12<this.T&&!w.stats.wreck)return false;
  const S=w.stats;this.scores[this.i]+=this.score(S)/this.eps;const a=this.acc;a.n++;a.fines+=S.fines;a.dist+=S.dist;a.damage+=S.damage;a.wreck+=S.wreck?1:0;for(const k in S.count)a[k]+=S.count[k];
  this.world=null;if(++this.ep<this.eps)return false;this.ep=0;if(++this.i<this.N)return false;this.evolve();return true}
 evolve(){const order=this.pop.map((b,i)=>i).sort((a,b)=>this.scores[b]-this.scores[a]),elite=order.slice(0,8).map(i=>this.pop[i]);this.champion=elite[0];
  const a=this.acc,km=Math.max(.1,a.dist/1000),m={gen:++this.gen,score:this.scores[order[0]],avg:this.scores.reduce((x,y)=>x+y)/this.N,finesKm:a.fines/km,wreck:a.wreck/a.n,speedKmh:a.dist/a.n/this.T*3.6,per:Object.fromEntries(RULES.map(k=>[k,a[k]/km]))};
  this.history.push(m);const r=this.r,sig=Math.max(.07,.3*Math.pow(.98,this.gen)),next=elite.slice(0,4);
  while(next.length<this.N){const p=elite[r()*elite.length|0],q=elite[r()*elite.length|0],c=new Brain(null,this.mode);for(let i=0;i<c.w.length;i++){c.w[i]=r()<.5?p.w[i]:q.w[i];if(r()<.15)c.w[i]+=gauss(r)*sig}next.push(c)}
  this.pop=next;this.i=0;this.scores=new Array(this.N).fill(0);this.acc=this.blank();this.newSeeds()}
}
if(typeof module!=='undefined')module.exports={MODES,WALK,World,Trainer,Brain,NODES,LINKS,ROADS,ZEBRAS,mulberry};
