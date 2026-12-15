import { describe, it, expect } from 'vitest';
import { deviceStorage } from '../src/ui/device-storage';
import { readCreatureLibrary } from '../src/game/creature-library';
import { currentRecords } from '../src/ui/currents';
import { mainMenuMarkup, saveMenuMarkup } from '../src/ui/menu';

describe('browser data restrictions',()=>{
  it('keeps import ahead of long lists and offers a separate backup for each stored lineage',()=>{
    const slots=Array.from({length:9},(_,i)=>({id:'line-7-'+i,name:'Luma <&"',seed:7,stage:3,generation:i+1,updatedAt:i}));
    const menu=saveMenuMarkup(slots,false);
    expect(menu.indexOf('id="import-save"')).toBeGreaterThan(0);
    expect(menu.indexOf('id="import-save"')).toBeLessThan(menu.indexOf('class="save-row"'));
    expect(menu.match(/data-action="backup:/g)).toHaveLength(slots.length);
    expect(menu).toContain('data-action="backup:line-7-8"');
    expect(menu).not.toContain('Luma <');
    expect(menu).toContain('Luma &lt;&amp;&quot;');
    expect(menu).not.toContain('data-action="export"');
    expect(saveMenuMarkup(slots,true)).toContain('data-action="export"');
  });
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
