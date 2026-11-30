import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkForUpdate, activateUpdate, waitForInstall} from './updates.ts';
class Worker extends EventTarget {
 state = 'installing';
 posted: unknown[] = [];
 postMessage(value: unknown) { this.posted.push(value); }
}
test('checking distinguishes downloaded, offline, current and failed updates', async()=>{
 let calls=0;
 const r:any={waiting:null,installing:null,update:async()=>{calls++}};
 assert.equal(await checkForUpdate(r,false),'offline'); assert.equal(calls,0);
 assert.equal(await checkForUpdate(r,true),'current'); assert.equal(calls,1);
 r.waiting={}; assert.equal(await checkForUpdate(r,false),'available'); assert.equal(calls,1);
 r.waiting=null;r.update=async()=>{throw Error('Network failure')}; assert.equal(await checkForUpdate(r,true),'error');
});
test('checking waits for successful download and rejects a failed installation',async()=>{
 const worker=new Worker();const r:any={waiting:null,installing:worker,update:async()=>{setTimeout(()=>{r.waiting=worker;worker.state='installed';worker.dispatchEvent(new Event('statechange'))},5)}};
 assert.equal(await checkForUpdate(r,true),'available');
 const failed=new Worker();const waiting=waitForInstall(failed as any,100);failed.state='redundant';failed.dispatchEvent(new Event('statechange'));await assert.rejects(waiting,/failed/);
 await assert.rejects(waitForInstall(new Worker() as any,5),/timed out/);
});
test('activation saves first and reloads only when the selected worker takes control',async()=>{
 const worker=new Worker();const container:any=new EventTarget();container.controller={};let saved=false,reloads=0;
 const applying=activateUpdate({waiting:worker} as any,container,async()=>{saved=true},()=>reloads++,100);
 await Promise.resolve();assert.equal(saved,true);assert.deepEqual(worker.posted,[{type:'SKIP_WAITING'}]);assert.equal(reloads,0);
 container.dispatchEvent(new Event('controllerchange'));assert.equal(reloads,0);
 container.controller=worker;container.dispatchEvent(new Event('controllerchange'));await applying;assert.equal(reloads,1);
 container.dispatchEvent(new Event('controllerchange'));assert.equal(reloads,1);
});
test('save errors never activate, missing workers and activation timeouts remain recoverable',async()=>{
 const worker=new Worker();const container:any=new EventTarget();let reloads=0;
 await assert.rejects(activateUpdate({waiting:worker} as any,container,async()=>{throw Error('Storage failure')},()=>reloads++),/Storage/);assert.equal(worker.posted.length,0);
 await assert.rejects(activateUpdate({waiting:null} as any,container,async()=>{},()=>reloads++),/No downloaded/);
 await assert.rejects(activateUpdate({waiting:worker} as any,container,async()=>{},()=>reloads++,5),/could not activate/);assert.equal(reloads,0);
});
