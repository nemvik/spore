import type { Vec3 } from './types';

/** A short motion trace belongs only to a device record. Timestamps are
 * simulated milliseconds and the three coordinates are in twentieths of a metre. */
export type CurrentReplay = { path:number[]; splits:number[] };
const capacity=320;
const maxTime=3600000;
const precision=20;
const maxPosition=8192*precision;

export function validReplay(value:unknown,seconds:number):value is CurrentReplay{
  if(!value||typeof value!=='object')return false;
  const {path,splits}=value as CurrentReplay;
  const end=Math.round(seconds*1000);
  if(!Array.isArray(path)||path.length<8||path.length>capacity*4||path.length%4!==0||
    !Array.isArray(splits)||splits.length!==10||end<1||end>maxTime||
    path[0]!==0||path.at(-4)!==end||splits.at(-1)!==end)return false;
  return splits.every((t,i)=>Number.isInteger(t)&&t>(splits[i-1]??0))&&
    path.every((n,i)=>Number.isInteger(n)&&(i%4?Math.abs(n)<=maxPosition:n>(path[i-4]??-1)));
}

export class CurrentRecorder {
  readonly replay:CurrentReplay={path:[],splits:[]};
  private interval=100;
  record(p:Vec3,seconds:number,checkpoint:boolean){
    const t=Math.round(seconds*1000);
    if(t>maxTime)return;
    const {path,splits}=this.replay;
    if(checkpoint)splits.push(t);
    const previous=path.at(-4);
    if(previous!==undefined && (t<=previous || t-previous<this.interval&&!checkpoint))return;
    if(path.length===capacity*4){
      // Long detours lower the sampling rate, never extend the allocation.
      for(let i=1;i<capacity/2;i++)path.copyWithin(i*4,i*8,i*8+4);
      path.length=capacity*2;
      this.interval*=2;
    }
    path.push(t,Math.round(p.x*precision),Math.round(p.y*precision),Math.round(p.z*precision));
  }
}

/** Linear interpolation within an actual recorded segment. No extrapolation
 * before the start or after the finish, no effects on collision or steering. */
export function replayPosition(replay:CurrentReplay,seconds:number,out:Vec3):boolean {
  const t=seconds*1000,a=replay.path;
  if(!Number.isFinite(t)||t<0||t>a[a.length-4])return false;
  let left=0,right=a.length/4-1;
  while(right>left+1){
    const m=Math.floor((left+right)/2);
    if(a[m*4]>t)right=m;else left=m;
  }
  const i=left*4,j=right*4,u=(t-a[i])/(a[j]-a[i]);
  out.x=(a[i+1]+(a[j+1]-a[i+1])*u)/precision;
  out.y=(a[i+2]+(a[j+2]-a[i+2])*u)/precision;
  out.z=(a[i+3]+(a[j+3]-a[i+3])*u)/precision;
  return true;
}
