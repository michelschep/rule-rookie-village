const {LINKS,NODES,WALK,ZEBRAS,World,Brain,mulberry}=require('../src/sim.js');
// every link must be reachable from every link, for cars and for bikes
for(const[name,ok]of[['car',l=>true],['bike',l=>l.kind==='street']]){const set=LINKS.filter(ok);const nx=i=>{let o=NODES[i.to].out.filter(o=>ok(o)&&!(o.to===i.from&&!(o.kind==='ramp'||i.kind==='ramp')));if(!o.length)o=NODES[i.to].out.filter(ok);return o};
 let bad=0,dead=0;for(const s of set){const seen=new Set([s]),q=[s];while(q.length)for(const o of nx(q.pop()))if(!seen.has(o)){seen.add(o);q.push(o)}if(seen.size<set.length)bad++;if(!nx(s).length)dead++}console.log(name,'links',set.length,'not strongly connected',bad,'dead',dead)}
const seen=new Set([0]),q=[0];while(q.length)for(const e of WALK.adj[q.pop()])if(!seen.has(e.to)){seen.add(e.to);q.push(e.to)}console.log('walk',seen.size,WALK.pts.length,'zebras',ZEBRAS.length);
const w=new World(3,{});let t=Date.now(),g=0,st=0,n=0,sir=0,sirst=0;const gh={};for(let i=0;i<4000;i++){w.step(.05);for(const v of w.vehicles){if(v.ghost>2.99){g++;const k=v.cur.kind+(v.inNodes.length?':'+NODES[v.inNodes[0]].type:'');gh[k]=(gh[k]||0)+1}if(i%20==0){n++;if(v.v<.3)st++;if(v.siren){sir++;if(v.v<1)sirst++}}}}
console.log('ms/step',(Date.now()-t)/4000,'ghosts in 200s',g,gh,'stopped',(st/n).toFixed(2),'siren stopped',(sirst/sir).toFixed(3),'vehicles',w.vehicles.length);
