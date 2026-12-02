import test from 'node:test';
import assert from 'node:assert/strict';

test('legacy List preference is ignored while player numbers still persist', async () => {
  const original = globalThis.localStorage;
  let stored = JSON.stringify({courtView:'list',showNumbers:false});
  globalThis.localStorage = {getItem:()=>stored,setItem:(_key,value)=>{stored=value;}};
  try {
    const {settings,setShowNumbers} = await import('../src/settingsStore.js?legacy-list');
    assert.equal(settings.showNumbers,false);
    assert.equal('courtView' in settings,false);
    setShowNumbers(true);
    assert.deepEqual(JSON.parse(stored),{showNumbers:true});
  } finally {globalThis.localStorage=original;}
});
