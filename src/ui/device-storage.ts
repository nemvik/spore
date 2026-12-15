import type { LibraryStorage } from '../game/creature-library';

/** A denied origin can throw on the getter, before the usual read/write
 * handling gets a chance to run. Allow a new game with the built-in species.
 * A write must still report failure so nobody depends on an unsaved slot. */
export function deviceStorage(browser:Pick<Window,'localStorage'>) {
  try {
    const storage:LibraryStorage=browser.localStorage;
    void storage.length;
    return {storage,blocked:false};
  } catch {
    const denied=()=>{throw new Error('Úložiště je zablokované. Exportuj linii do souboru.');};
    const storage:LibraryStorage={
      length:0, key:()=>null, getItem:()=>null, setItem:denied, removeItem:denied,
    };
    return {storage,blocked:true};
  }
}
