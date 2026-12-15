import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { CurrentRecorder,replayPosition,validReplay } from '../src/game/current-replay';
import { parseGame } from '../src/game/persistence';
import { CurrentChallenge,currentRecords } from '../src/ui/currents';
import { CurrentCourse } from '../src/render/current-course';

function trace(){
  const recorder=new CurrentRecorder();
  for(let i=0;i<=2000;i++){
    recorder.record({x:i/20,y:10-i/150,z:-i/50},i*.1,!!i&&i%200===0);
  }
  return recorder.replay;
}

function lap(full=false){
  const game=parseGame(readFileSync('tests/fixtures/evolution/spines-reef.save.json','utf8'));
  const storage={
    value:'[]',
    getItem(){return this.value;},
    setItem(_key:string,v:string){
      if(full&&v.length>300)throw new Error('No space');
      this.value=v;
    },
  };
  const course=new CurrentChallenge(storage);
  course.toggle(game);
  const run=course.run!;
  for(let i=0;i<=10;i++){
    Object.assign(game.player.pos,run.target);
    course.advance(game);
    for(let j=0;j<20;j++)course.advance(game);
  }
  return {game,course,storage,run};
}

describe('personal best trace',()=>{
  it('resamples a long lap without exceeding the budget or changing checkpoint times',()=>{
    const r=trace(),out={x:0,y:0,z:0};
    expect(validReplay(r,200)).toBe(true);
    expect(r.path.length).toBeLessThanOrEqual(320*4);
    expect(r.splits).toEqual(Array.from({length:10},(_,i)=>(i+1)*20000));
    expect(replayPosition(r,-.01,out)).toBe(false);
    expect(replayPosition(r,200.1,out)).toBe(false);
    for(const t of [0,1.26,19.01,69.87,140.12,200]){
      expect(replayPosition(r,t,out)).toBe(true);
      expect(out.x).toBeCloseTo(t/2,4);
      expect(out.z).toBeCloseTo(-t/5,1);
    }
  });
  it('keeps a valid time but rejects corrupt, unordered and unbounded samples',()=>{
    const good=trace();
    for(const bad of [
      null,{...good,path:[0,1,2]}, {...good,path:[...good.path,0,1,2,3]},
      {...good,splits:good.splits.slice().reverse()},{...good,path:good.path.map((x,i)=>i===1?1e20:x)},
      {...good,path:good.path.map((x,i)=>i===4?0:x)},{...good,path:Array(3000).fill(1)},
    ]){
      expect(validReplay(bad,200)).toBe(false);
      const scores=currentRecords({getItem:()=>JSON.stringify([['reef',{time:200,hearts:3,replay:bad}]]),setItem(){}});
      expect(scores.get('reef')).toEqual({time:200,hearts:3});
    }
  });
  it('compares matching gates on retry and hides only the echo, preserving the timer and simulation',()=>{
    const {game,run,course,storage}=lap();
    const previous=currentRecords(storage).get(run.track.key)!;
    expect(previous.time).toBe(run.result!.time);
    expect(previous.replay?.splits).toHaveLength(10);
    const before=JSON.stringify(game);
    course.toggle(game,true);const retry=course.run!;
    expect(retry.opponent).toEqual(previous.replay);
    course.toggleReplay();expect(retry.showReplay).toBe(false);
    expect(JSON.stringify(game)).toBe(before);
    retry.advance(retry.target,1/60);
    retry.advance(retry.target,.75);
    expect(retry.splitDelta).toBe(750-previous.replay!.splits[0]);
    const summary=course.summary(game)!;
    expect(summary.best).toEqual(run.result);
    expect(summary.replay).toBe(false);
    expect(JSON.stringify(summary)).not.toContain('splits');
    const scene=new THREE.Scene(),view=new CurrentCourse(),far={x:55,y:1,z:0};
    try{
      view.update(scene,retry,far,1,false);
      const flecks=scene.children[0].children.find(node=>node instanceof THREE.InstancedMesh) as THREE.InstancedMesh;
      expect(flecks.count).toBe(56);
      course.toggleReplay();
      view.update(scene,retry,far,2,false);
      expect(flecks.count).toBeGreaterThan(56);
      expect(flecks.count).toBeLessThanOrEqual(flecks.instanceMatrix.count);
      expect(flecks.instanceMatrix.array.every(Number.isFinite)).toBe(true);
      view.update(scene,retry,far,3,true);
      expect(flecks.count).toBe(56);
    }finally{view.close();}
    expect(scene.children).toHaveLength(0);
  });
  it('falls back to a compact score if the device cannot store the full path',()=>{
    const {run,storage}=lap(true);
    expect(currentRecords(storage).get(run.track.key)).toEqual(run.result);
  });
});
