const {World,Trainer}=require('../src/sim.js');
// train a brain briefly, then see whether the van really completes its round
const t=new Trainer(7,{mode:'facts'});while(t.gen<60)t.tick();
for(let s=1;s<=4;s++){const w=new World(s,{brain:t.champion});w.startRound();let n=0,wr=0,times=[],last=0;const labels=[];
 for(let i=0;i<12000;i++){w.step(.05);for(const e of w.events)if(e.type==='drop'){times.push((w.t-last)|0);last=w.t;labels.push(e.text.slice(13))}w.events.length=0;if(w.stats.wreck){wr++;w.respawnLearner(t.champion)}}
 console.log('10 min: delivered',w.delivered,'wrecks',wr,'secs per drop',times.join(','),'| job',w.job.label,Math.round(w.distanceToJob()),'m, speed',w.learner.v.toFixed(1),labels.slice(0,3))}
