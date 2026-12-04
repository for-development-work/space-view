import assert from 'node:assert/strict';
import test from 'node:test';
import { createOrientationSensorSource } from '../content/js/orientation-sensors.js';

function fakeWindow(extra={}){
 const listeners=new Map();
 return {
  ...extra,
  listeners,
  addEventListener(type,handler){listeners.set(type,handler)},
  removeEventListener(type,handler){if(listeners.get(type)===handler)listeners.delete(type)}
 };
}

test('orientation source prefers available Generic Sensor APIs and forwards quaternion readings',()=>{
 const instances=[];
 class FakeSensor{
  constructor(options){this.options=options;this.quaternion=null;instances.push(this)}
  start(){this.started=true}
  stop(){this.stopped=true}
 }
 const window=fakeWindow({
  AbsoluteOrientationSensor:FakeSensor,
  RelativeOrientationSensor:FakeSensor
 });
 const sources=[],readings=[],errors=[],deviceEvents=[];
 const source=createOrientationSensorSource({
  window,
  onSourceChange:value=>sources.push(value),
  onReading:value=>readings.push(value),
  onError:value=>errors.push(value),
  onDeviceOrientation:value=>deviceEvents.push(value)
 });

 source.start();
 assert.deepEqual(sources,['Generic Sensor API']);
 assert.equal(instances.length,2);
 assert.deepEqual(instances.map(sensor=>sensor.options),[{frequency:60},{frequency:60}]);

 instances[0].quaternion=[0.1,0.2,0.3,0.4];
 instances[0].onreading();
 instances[1].quaternion=[0.5,0.6,0.7,0.8];
 instances[1].onreading();
 assert.deepEqual(readings,[
  {quaternion:[0.1,0.2,0.3,0.4],absolute:true,eventType:'abs sensor'},
  {quaternion:[0.5,0.6,0.7,0.8],absolute:false,eventType:'rel sensor'}
 ]);
 assert.deepEqual(errors,[]);
 assert.equal(window.listeners.size,0);

 source.stop();
 assert.ok(instances.every(sensor=>sensor.stopped));
});

test('orientation source falls back to absolute device-orientation events when Generic Sensors are unavailable',()=>{
 const window=fakeWindow({ondeviceorientationabsolute:null});
 const sources=[],received=[];
 const handler=event=>received.push(event);
 const source=createOrientationSensorSource({
  window,
  onSourceChange:value=>sources.push(value),
  onReading:()=>{},
  onError:()=>{},
  onDeviceOrientation:handler
 });

 source.start();
 assert.deepEqual(sources,['Generic Sensor API','DeviceOrientation events']);
 assert.deepEqual([...window.listeners.keys()],['deviceorientationabsolute']);
 const event={alpha:10,beta:20,gamma:30,absolute:true};
 window.listeners.get('deviceorientationabsolute')(event);
 assert.deepEqual(received,[event]);

 source.stop();
 assert.equal(window.listeners.size,0);
});

test('orientation source activates fallback after both running sensor sources fail',()=>{
 const instances=[];
 class FakeSensor{
  constructor(){instances.push(this)}
  start(){}
  stop(){}
 }
 const window=fakeWindow({
  AbsoluteOrientationSensor:FakeSensor,
  RelativeOrientationSensor:FakeSensor
 });
 const sources=[],errors=[];
 const source=createOrientationSensorSource({
  window,
  onSourceChange:value=>sources.push(value),
  onReading:()=>{},
  onError:value=>errors.push(value),
  onDeviceOrientation:()=>{}
 });

 source.start();
 instances[0].onerror({error:{name:'NotReadableError',message:'absolute unavailable'}});
 assert.deepEqual(sources,['Generic Sensor API']);
 instances[1].onerror({error:{name:'NotReadableError',message:'relative unavailable'}});
 assert.deepEqual(sources,['Generic Sensor API','DeviceOrientation events']);
 assert.equal(window.listeners.size,1);
 assert.deepEqual(errors,[
  {absolute:true,message:'NotReadableError: absolute unavailable'},
  {absolute:false,message:'NotReadableError: relative unavailable'}
 ]);

 source.stop();
 assert.equal(window.listeners.size,0);
});

test('orientation source falls back when both Generic Sensor constructors fail',()=>{
 const window=fakeWindow({
  AbsoluteOrientationSensor:class{constructor(){throw new Error('absolute blocked')}},
  RelativeOrientationSensor:class{constructor(){throw new Error('relative blocked')}}
 });
 const sources=[],errors=[];
 const source=createOrientationSensorSource({
  window,
  onSourceChange:value=>sources.push(value),
  onReading:()=>{},
  onError:value=>errors.push(value),
  onDeviceOrientation:()=>{}
 });

 source.start();
 assert.deepEqual(sources,['Generic Sensor API','DeviceOrientation events']);
 assert.deepEqual(errors,[
  {absolute:true,message:'Error: absolute blocked'},
  {absolute:false,message:'Error: relative blocked'}
 ]);
 source.stop();
});
