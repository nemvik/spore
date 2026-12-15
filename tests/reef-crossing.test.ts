import { readFileSync } from 'node:fs';
import { describe,expect,it } from 'vitest';
import { stepHunters } from '../src/game/encounter-ai';
import { worldSpecies } from '../src/game/npc-genome';
import { distance, horizontalDistance } from '../src/game/random';
import { cloneGenome } from '../src/game/genome';
import { journeyAction, journeyRequirements, offerReefRation, reefRation, REEF_RATION_COST } from '../src/game/journey';
import { parseGame,serializeGame } from '../src/game/persistence';
import { evolve,step,tryTransition } from '../src/game/simulation';
import { EMPTY_INPUT,type FeedSelection,type GameState } from '../src/game/types';
import { gap, Wayfinder } from '../src/ui/wayfinder';

const load=(part:string)=>parseGame(readFileSync('tests/fixtures/evolution/'+part+'-reef.save.json','utf8'));

// No coordinate, cooldown, resource or discovery edits. Allow a short reaction
// time on every change of instruction as well as a delay between key presses.
function follow(s:GameState,way:Wayfinder,stopAt:string,delay=12){
  let last='',response=0,next=0;
  const visited=new Set<string>();
  for(let i=0;i<60*155&&!s.deathReason;i++){
    if(i%6===0){
      const goal=way.refresh(s);
      if(!goal)break;
      const stamp=goal.id+'/'+(goal.key??'');
      visited.add(stamp);
      if(stamp===stopAt)return visited;
      if(stamp!==last){last=stamp;response=i+delay;}
      if(i>=response&&!goal.key&&!way.moving&&gap(s,goal.pos)>goal.radius)way.begin(s);
    }
    const key=i>=response&&i>=next?way.goal?.key:undefined;
    if(key)next=i+12;
    if(key==='B'){
      expect(offerReefRation(s,way.goal!.ration!)).toBe(true);
      way.release();
    }
    step(s,way.input(s,{...EMPTY_INPUT,tend:key==='T',offer:key==='E',feed:key==='Mezerník'}));
  }
  throw Error('Route stopped at '+last+' before '+stopAt+' '+(s.deathReason??''));
}

describe('a continuous trip from the reef to the shore',()=>{
  it.each([['spines',12],['antenna',45]] as const)('uses the %s body, real visits and a paid land body', (part,delay)=>{
    const s=load(part),way=new Wayfinder();
    const seen=follow(s,way,'prepare-shore/Tab',delay);
    expect(seen.has('crust/Mezerník')).toBe(true);
    expect(seen.has('carry-4-1/T')).toBe(true);
    expect(s.journey.canopy!.releasedAt).not.toBeNull();
    expect(journeyRequirements(s).every(r=>r.met)).toBe(true);
    const draft=cloneGenome(s.player.genome);
    draft.parts.push({id:'walk',kind:'legs',axial:-.25,angle:Math.PI/2,scale:1,mirrored:true},
      {id:'breathe',kind:'lungs',axial:.42,angle:0,scale:1,mirrored:false});
    expect(evolve(s,draft).ok).toBe(true);
    expect(way.refresh(s)?.id).toBe('exit');
    follow(s,way,'exit/G',delay);
    expect(tryTransition(s)).toBe(true);
    expect(parseGame(serializeGame(s)).stage).toBe(2);
  },20000);

  it('only aims an explicitly pressed bite at the real crust and respects a manual selection',()=>{
    const s=load('spines'),way=new Wayfinder();
    follow(s,way,'crust/Mezerník');
    const site=s.journey.sites.find(x=>x.id===4)!;
    const target:FeedSelection={stage:1,kind:'food',id:site.sourceId};
    const manual={...EMPTY_INPUT,feed:true,feedSelection:target};
    const bite={...EMPTY_INPUT,feed:true};
    expect(way.input(s,manual)).toBe(manual);
    expect(way.input(s,EMPTY_INPUT).feed).toBe(false);
    expect(way.refresh(s,{selection:target})?.key).toBeUndefined();
    way.select();way.refresh(s);
    expect(way.input(s,bite,false)).toBe(bite);
    const input=way.input(s,bite);
    expect(input.feedSelection?.id).toBe(s.journey.canopy!.crustId);
    step(s,input);
    expect(s.journey.canopy!.releasedAt).not.toBeNull();
    expect(journeyAction(s)?.operation).toBe('take');
    expect(way.input(s,bite)).toBe(bite);
  });

  it('offers the other real planting site without committing the cargo',()=>{
    const s=load('antenna'),way=new Wayfinder();
    follow(s,way,'carry-4-1/');
    const before=JSON.stringify(s);
    way.cycle();way.refresh(s);
    expect(way.visible?.pos).toEqual(s.journey.sites.find(site=>site.id===4)!.refuges[0]);
    way.cycle(true);way.refresh(s);
    expect(way.visible?.id).toBe('carry-4-1');
    expect(JSON.stringify(s)===before).toBe(true);
  });

  it('swims round a canopy pillar when the ration is visible but the body cannot pass straight through',()=>{
    // Reduced from a real run in world 8675309. Use the same authored reef
    // and one living hunter, leaving prey and the rest of the world still.
    const s=load('spines'),site=s.journey.sites.find(v=>v.id===4)!;
    const c=s.world.creatures.find(v=>v.species==='ribbon'&&v.patch===1)!;
    s.world.creatures=[c];
    c.pos={x:26.433,y:-2.394,z:-15.991};
    c.hunger=76;c.fear=0;c.heading=-1.014;
    const spec=worldSpecies(s.world,c.species);
    const pillar=s.world.obstacles.find(o=>o.pos.x===24&&o.pos.z===-16.95)!;
    const root=s.world.resources.find(r=>r.id===site.sourceId)!;
    site.plantedId=s.world.nextId++;
    s.world.resources.push({...root,id:site.plantedId,pos:{...site.refuges[1]}});
    s.player.pos={x:15.267,y:1.25,z:-9.044};
    expect(offerReefRation(s,4)).toBe(true);
    const ration=s.world.resources.at(-1)!;
    for(let i=0;i<360&&ration.amount;i++){
      const before={...c.pos};
      stepHunters(s,1/60,()=>{throw Error('unexpected death')});
      expect(distance(before,c.pos)).toBeLessThanOrEqual(spec.speed/60+.001);
      expect(horizontalDistance(c.pos,pillar.pos)).toBeGreaterThanOrEqual(pillar.radius+(spec.radius??spec.size*.55)-.001);
    }
    expect(ration.amount).toBe(0);
    expect(distance(c.pos,ration.pos)).toBeLessThan(2);
    expect(c.hunger).toBeLessThan(40);
  });

  it('requires an explicit, affordable offer, keeps real hunger and never pays twice',()=>{
    const s=load('antenna'),way=new Wayfinder();
    follow(s,way,'ration-3/B');
    const site=s.journey.sites.find(x=>x.id===3)!;
    const {hunter}=reefRation(s,site)!;
    const {hunger}=hunter, energy=s.player.energy, id=s.world.nextId;
    way.cycle();way.refresh(s);
    expect(way.goal?.id).toContain('escape-');
    expect(s.world.nextId).toBe(id);
    expect(s.player.energy).toBe(energy);
    way.cycle(true);way.refresh(s);
    expect(way.goal?.key).toBe('B');
    expect(offerReefRation(s,4)).toBe(false);
    s.player.energy=REEF_RATION_COST+9;
    expect(offerReefRation(s,3)).toBe(false);
    s.player.energy=energy;
    expect(offerReefRation(s,3)).toBe(true);
    expect(offerReefRation(s,3)).toBe(false);
    expect(s.player.energy).toBe(energy-REEF_RATION_COST);
    expect(hunter.hunger).toBe(hunger);
    const saved=parseGame(serializeGame(s));
    expect(saved.journey.offerings.at(-1)?.id).toBe(id);
    const portion=saved.world.resources.find(r=>r.id===id)!;
    expect(portion).toMatchObject({kind:'meat',amount:1,regen:0,pos:s.player.pos});
    for(let i=0;i<480&&portion.amount===1;i++)step(saved,EMPTY_INPUT);
    expect(portion.amount).toBe(0);
    expect(saved.world.creatures.find(c=>c.id===hunter.id)!.hunger).toBeLessThan(hunger);
  });
});
