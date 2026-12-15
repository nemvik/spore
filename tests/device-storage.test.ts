import { describe, it, expect } from 'vitest';
import { deviceStorage } from '../src/ui/device-storage';
import { readCreatureLibrary } from '../src/game/creature-library';
import { currentRecords } from '../src/ui/currents';
import { mainMenuMarkup } from '../src/ui/menu';

describe('browser data restrictions',()=>{
  it('can still start with an empty library if the localStorage getter is blocked',()=>{
    const store=deviceStorage({get localStorage():Storage {throw new DOMException('Denied','SecurityError');}});
    expect(store.blocked).toBe(true);
    expect(readCreatureLibrary(store.storage).entries).toEqual([]);
    expect(currentRecords(store.storage).size).toBe(0);
    expect(()=>store.storage.setItem('test','a')).toThrow('zablokované');
    expect(()=>store.storage.removeItem('test')).toThrow('zablokované');
    const menu=mainMenuMarkup([],'','',store.blocked);
    expect(menu).toContain('Esc → Export linie');
    expect(menu).not.toContain('ukládáno na tomto zařízení');
    expect(menu).toContain('id="start-btn"');
  });
  it('passes through existing storage without writing or claiming success',()=>{
    const localStorage={get length(){return 0;}} as Storage;
    const store=deviceStorage({localStorage});
    expect(store.blocked).toBe(false);
    expect(store.storage).toBe(localStorage);
  });
});
