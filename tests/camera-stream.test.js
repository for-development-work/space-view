import assert from 'node:assert/strict';
import test from 'node:test';
import { createCameraStreamSource } from '../content/js/camera-stream.js';

function deferred(){
 let resolve,reject;
 const promise=new Promise((yes,no)=>{resolve=yes;reject=no});
 return {promise,resolve,reject};
}
function makeStream(trackCount=1){
 const tracks=Array.from({length:trackCount},()=>({stops:0,stop(){this.stops++}}));
 return {tracks,getTracks(){return tracks}};
}
function makeVideo(){return {srcObject:null}}

test('camera source requests the supplied constraints and attaches the acquired stream',async()=>{
 const video=makeVideo(),stream=makeStream(2),calls=[];
 const source=createCameraStreamSource({
  video,
  mediaDevices:{async getUserMedia(constraints){calls.push(constraints);return stream}}
 });
 const constraints={video:{facingMode:{ideal:'environment'}},audio:false};
 assert.equal(await source.start(constraints),stream);
 assert.deepEqual(calls,[constraints]);
 assert.equal(video.srcObject,stream);
 assert.equal(source.active,true);
});

test('stop detaches the active stream and stops every track exactly once',async()=>{
 const video=makeVideo(),stream=makeStream(2);
 const source=createCameraStreamSource({video,mediaDevices:{async getUserMedia(){return stream}}});
 await source.start({video:true,audio:false});
 source.stop();
 source.stop();
 assert.equal(video.srcObject,null);
 assert.equal(source.active,false);
 assert.deepEqual(stream.tracks.map(track=>track.stops),[1,1]);
});

test('a stream resolving after stop is never attached and its tracks are stopped',async()=>{
 const video=makeVideo(),request=deferred(),stream=makeStream();
 const source=createCameraStreamSource({video,mediaDevices:{getUserMedia(){return request.promise}}});
 const pending=source.start({video:true});
 source.stop();
 request.resolve(stream);
 assert.equal(await pending,null);
 assert.equal(video.srcObject,null);
 assert.equal(source.active,false);
 assert.equal(stream.tracks[0].stops,1);
});

test('a newer request supersedes an older pending request',async()=>{
 const video=makeVideo(),first=deferred(),second=deferred(),streams=[makeStream(),makeStream()];
 let calls=0;
 const source=createCameraStreamSource({video,mediaDevices:{getUserMedia(){return [first,second][calls++].promise}}});
 const oldPending=source.start({video:'old'});
 const newPending=source.start({video:'new'});
 second.resolve(streams[1]);
 assert.equal(await newPending,streams[1]);
 first.resolve(streams[0]);
 assert.equal(await oldPending,null);
 assert.equal(video.srcObject,streams[1]);
 assert.equal(source.active,true);
 assert.equal(streams[0].tracks[0].stops,1);
 assert.equal(streams[1].tracks[0].stops,0);
});

test('a current acquisition error is propagated without leaving an active stream',async()=>{
 const video=makeVideo(),failure=new Error('permission denied');
 const source=createCameraStreamSource({video,mediaDevices:{async getUserMedia(){throw failure}}});
 await assert.rejects(source.start({video:true}),error=>error===failure);
 assert.equal(video.srcObject,null);
 assert.equal(source.active,false);
});

test('an acquisition error from a superseded request is ignored',async()=>{
 const video=makeVideo(),request=deferred(),stream=makeStream();
 let calls=0;
 const source=createCameraStreamSource({video,mediaDevices:{getUserMedia(){return calls++===0?request.promise:Promise.resolve(stream)}}});
 const oldPending=source.start({video:'old'});
 const newPending=source.start({video:'new'});
 assert.equal(await newPending,stream);
 request.reject(new Error('late rejection'));
 assert.equal(await oldPending,null);
 assert.equal(video.srcObject,stream);
 assert.equal(source.active,true);
});

test('missing camera capture support produces a clear error',async()=>{
 const source=createCameraStreamSource({video:makeVideo(),mediaDevices:null});
 await assert.rejects(source.start({video:true}),/Camera capture is not available/);
});
