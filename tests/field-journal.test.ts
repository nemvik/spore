import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createGame } from '../src/game/simulation';
import { parseGame } from '../src/game/persistence';
import { decodePlate, exposure, FieldJournal, plates, validPlate } from '../src/ui/field-journal';
import { currentRecords } from '../src/ui/currents';
import { creatureStageFixture } from './fixtures/creature-stage';

const image = new Blob(['jpeg data'],{type:'image/jpeg'});
const photo = {slot:0,subject:'Lumi',generation:1,location:'Lumavora',seed:1234,image};
const load = (name:string) => parseGame(readFileSync('tests/fixtures/'+name+'.save.json','utf8'));

describe('the field journal is independent of the save',()=>{
  it('uses the player’s name, generation and seed without changing the state',()=>{
    const s=creatureStageFixture();
    const before=structuredClone(s);
    expect(exposure(s)).toMatchObject({slot:2,seed:s.seed,generation:s.player.generation,subject:s.player.genome.name});
    expect(s).toEqual(before);
    expect(plates).toHaveLength(9);
    expect(exposure(createGame(8))?.slot).toBe(0);
  });

  it.each([
    ['evolution/spines-reef',1],
    ['evolution/creature-social-tribe-start',3],
    ['evolution/earned-civilization-budget',4],
    ['saves/stable-sandbox',5],
    ['geography/sp-009b-economy',6],
    ['space/native-d3b-ally-suspended',7],
    ['space/native-c3a2-cold-stable',8],
  ] as const)('maps %s to its own album plate',(name,slot)=>{
    const detail=exposure(load(name));
    expect(detail?.slot).toBe(slot);
    expect(validPlate({...detail,image})).toBe(true);
  });

  it('rejects invalid metadata, out of range slots and malformed or oversized images',()=>{
    for(const bad of [{seed:NaN},{subject:'X'.repeat(161)},{slot:9},{slot:-1},{slot:4.5},
      {image:'url'},{image:new Blob([],{type:'image/jpeg'})},{image:new Blob(['body'],{type:'text/html'})},
      {image:new Blob([new Uint8Array(5_000_001)],{type:'image/jpeg'})}]){
      expect(validPlate({...photo,...bad})).toBe(false);
    }
    expect(validPlate(null)).toBe(false);
  });

  it('rehydrates stored JPEG bytes and preserves existing Blob entries',async()=>{
    expect(decodePlate(photo)).toBe(photo);
    const bytes=Uint8Array.of(0xff,0xd8,0xff,0xe0,0x01,0x02,0xff,0xd9).buffer;
    const restored=decodePlate({...photo,image:bytes});
    expect(restored).toMatchObject({subject:photo.subject,slot:0,seed:1234});
    expect(restored?.image.type).toBe('image/jpeg');
    expect(await restored?.image.arrayBuffer()).toEqual(bytes);
  });

  it('rejects invalid raw JPEG entries and the same out-of-range metadata',()=>{
    for(const image of [new ArrayBuffer(0),new ArrayBuffer(5_000_001),
      Uint8Array.of(0xff,0xd8,0xff,0xe0,0x01,0x02).buffer,new Uint8Array(32).buffer]){
      expect(decodePlate({...photo,image})).toBeNull();
    }
    const jpeg=Uint8Array.of(0xff,0xd8,0xff,0xe0,0xff,0xd9).buffer;
    expect(decodePlate({...photo,image:jpeg,slot:9})).toBeNull();
    expect(decodePlate(null)).toBeNull();
  });

  it('falls back to local memory if IndexedDB is missing, never overwriting implicitly',async()=>{
    const journal=new FieldJournal();
    await journal.load();
    expect(journal.temporary).toBe(true);
    for(let i=0;i<plates.length;i++)expect(await journal.save({...photo,slot:i},false)).toBe(true);
    expect(await journal.save({...photo,slot:9},true)).toBe(false);
    expect(await journal.save({...photo,seed:55},false)).toBe(false);
    await journal.load();
    expect(journal.photos.get(0)).toEqual(photo);
    expect(await journal.save({...photo,seed:55},true)).toBe(true);
    expect(journal.photos.get(0)?.seed).toBe(55);
    expect(journal.photos.size).toBe(plates.length);
  });
});

describe('device course records',()=>{
  function records(raw:string){return currentRecords({getItem:()=>raw,setItem:()=>{}});}
  it('tolerates unavailable or malformed local data',()=>{
    expect(currentRecords({getItem(){throw Error('disabled');},setItem(){}}).size).toBe(0);
    for(const broken of ['bad','{}','null','[{},null,[1],["a",null]]'])expect(records(broken).size).toBe(0);
  });
  it('keeps only valid results in the 32 most recent entries',()=>{
    const result={time:81.43,hearts:8};
    expect([...records(JSON.stringify([['bad',{time:-1,hearts:9}],['bad2',{...result,hearts:11}],
      ['bad3',{...result,hearts:2.1}],['reef',{...result,label:'extra'}]]))]).toEqual([['reef',result]]);
    const recent=records(JSON.stringify(Array.from({length:60},(_,i)=>['track-'+i,result])));
    expect(recent.size).toBe(32);expect(recent.has('track-27')).toBe(false);expect(recent.get('track-59')).toEqual(result);
  });
});
