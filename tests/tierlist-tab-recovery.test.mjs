import test from 'node:test';
import assert from 'node:assert/strict';
import {TierRoom} from '../tierlist/room.mjs';
import {Transport} from '../uno/transport.mjs';
import {encodeInvite} from '../tierlist/invite.mjs';
const ticket={host:'a'.repeat(64),relay:'https://aps1-1.relay.n0.iroh.link./',room:'b'.repeat(32),secret:'c'.repeat(32)};
async function setup(t,{hidden=false,protocol=6}={}){
 const previous=Object.getOwnPropertyDescriptor(globalThis,'document'),handlers=new Map(),removed=[],closed=[],sent=[],timers=[];let now=1000;
 const document={visibilityState:hidden?'hidden':'visible',addEventListener:(type,fn)=>handlers.set(type,fn),removeEventListener:(type,fn)=>removed.push([type,fn])};
 Object.defineProperty(globalThis,'document',{configurable:true,value:document});t.after(()=>{if(previous)Object.defineProperty(globalThis,'document',previous);else delete globalThis.document;});
 t.mock.method(Date,'now',()=>now);t.mock.method(globalThis,'setTimeout',(fn,delay)=>{const timer={fn,delay,cleared:false};timers.push(timer);return timer;});t.mock.method(globalThis,'clearTimeout',timer=>{if(timer)timer.cleared=true;});
 t.mock.method(Transport,'create',async()=>({close:async()=>{},disconnect:conn=>closed.push(conn),send:(conn,message)=>sent.push({conn,message})}));
 const r=new TierRoom({onState:()=>{},onStatus:()=>{},onError:()=>{}});let dials=0;r.dial=async()=>{dials++;};await r.open('Fixture guest',null,encodeInvite({...ticket,protocol}));
 Object.assign(r,{wasConnected:true,connected:true,connection:'old',resume:'d'.repeat(32)});const board={tiers:[{name:'Keep category',items:['fixture']}],unranked:[]};r.players.set('self',{board,seq:37});
 t.after(()=>r.stop());return {r,board,document,handlers,removed,closed,sent,timers,get dials(){return dials;},advance:ms=>{now+=ms;}};
}
test('ordinary and long tab switches retain a healthy guest transport',async t=>{
 const f=await setup(t);
 for(const hiddenMs of [500,45000]){
  f.document.visibilityState='hidden';f.handlers.get('visibilitychange')();f.advance(hiddenMs);f.document.visibilityState='visible';f.handlers.get('visibilitychange')();
  assert.equal(f.dials,1);assert.deepEqual(f.closed,[]);assert.equal(f.r.connection,'old');assert.equal(f.r.connected,true);
  const ping=f.sent.at(-1);assert.equal(ping.conn,'old');assert.equal(ping.message.type,'ping');assert.match(ping.message.nonce,/^[a-f0-9]{32}$/);
  await f.r.guestMessage({type:'pong',nonce:ping.message.nonce});assert.equal(f.r.visibilityProbe,null);
 }
 assert.equal(f.r.resume,'d'.repeat(32));assert.equal(f.r.players.get('self').board,f.board);assert.equal(f.r.players.get('self').seq,37);
});
test('stale pongs cannot validate the current foreground connection probe',async t=>{
 const f=await setup(t);f.document.visibilityState='hidden';f.handlers.get('visibilitychange')();f.document.visibilityState='visible';f.handlers.get('visibilitychange')();
 const nonce=f.sent.at(-1).message.nonce;await f.r.guestMessage({type:'pong',nonce:'e'.repeat(32)});assert.equal(f.r.visibilityProbe.nonce,nonce);assert.deepEqual(f.closed,[]);
 await f.r.guestMessage({type:'pong',nonce});assert.equal(f.r.visibilityProbe,null);assert.deepEqual(f.closed,[]);assert.equal(f.r.connection,'old');
});
test('a refreshed TL5 guest keeps a pre-probe host connection without imposing a new timeout',async t=>{
 const f=await setup(t,{protocol:5});f.document.visibilityState='hidden';f.handlers.get('visibilitychange')();f.advance(45000);f.document.visibilityState='visible';f.handlers.get('visibilitychange')();
 assert.deepEqual(f.sent.at(-1),{conn:'old',message:{app:'tierlist',v:5,room:ticket.room,type:'ping'}});assert.equal(f.r.visibilityProbe,null);assert(!f.timers.some(timer=>timer.delay===12000&&!timer.cleared));assert.deepEqual(f.closed,[]);assert.equal(f.r.connection,'old');assert.equal(f.dials,1);
});
test('only an unanswered foreground probe falls back to authenticated reconnect',async t=>{
 const f=await setup(t);f.document.visibilityState='hidden';f.handlers.get('visibilitychange')();f.advance(45000);f.document.visibilityState='visible';f.handlers.get('visibilitychange')();
 const timeout=f.timers.findLast(timer=>timer.delay===12000&&!timer.cleared);assert(timeout,'foreground probe timeout is armed');timeout.fn();assert.deepEqual(f.closed,['old']);assert.equal(f.r.connection,'old','disconnect completion owns state transition');
 f.r.event({kind:'closed',connection:'old'});assert.equal(f.r.connection,null);assert.equal(f.r.connected,false);assert.equal(f.r.resume,'d'.repeat(32));assert.equal(f.r.players.get('self').board,f.board);assert.equal(f.r.players.get('self').seq,37);
 const retry=f.timers.findLast(timer=>timer.delay===1000&&!timer.cleared);assert(retry,'existing reconnect backoff is used');retry.fn();assert.equal(f.dials,2);
});
test('a visible disconnected tab retries immediately and lifecycle cleanup adds no freeze hooks',async t=>{
 const f=await setup(t,{hidden:true});Object.assign(f.r,{connected:false,connection:null,dialing:false});f.document.visibilityState='visible';f.handlers.get('visibilitychange')();assert.equal(f.dials,2);assert.deepEqual(f.closed,[]);
 assert(!f.handlers.has('freeze'));assert(!f.handlers.has('resume'));await f.r.stop();assert(f.removed.some(([type,fn])=>type==='visibilitychange'&&fn===f.r.onVisible));f.handlers.get('visibilitychange')();assert.equal(f.dials,2);
});
