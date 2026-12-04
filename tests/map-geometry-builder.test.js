import assert from 'node:assert/strict';
import test from 'node:test';
import { createMapGeometryBuilder } from '../content/js/map/geometry-builder.js';

function makeThree({failExtrusion=false}={}){
 const calls={extrusions:[],edges:0,disposedExtrusions:0,disposedEdges:0};
 class Vector2{constructor(x,y){this.x=x;this.y=y}}
 class Shape{constructor(points){this.points=points}}
 class ExtrudeGeometry{
  constructor(shape,options){
   calls.extrusions.push({shape,options});
   if(failExtrusion)throw new Error('synthetic extrusion failure');
   this.attributes={
    position:{array:new Float32Array([1,2,3,4,5,6])},
    normal:{array:new Float32Array([0,1,0,0,1,0])}
   };
  }
  rotateX(angle){calls.rotation=angle}
  dispose(){calls.disposedExtrusions++}
 }
 class EdgesGeometry{
  constructor(geometry,threshold){calls.edges++;calls.edgeThreshold=threshold;this.attributes={position:{array:new Float32Array([7,8,9])}}}
  dispose(){calls.disposedEdges++}
 }
 return {THREE:{Vector2,Shape,ExtrudeGeometry,EdgesGeometry},calls};
}

test('map geometry builder creates building buffers and road segments while returning minimap records',async()=>{
 const {THREE,calls}=makeThree();
 const build=createMapGeometryBuilder(THREE);
 const buildingPoints=[[1,2],[3,4],[5,6]];
 const roadPoints=[[10,20],[30,40],[50,60]];
 const normalize=element=>element.kind==='building'
  ?{kind:'building',points:buildingPoints,tags:{name:'Hall'},height:12}
  :{kind:'road',points:roadPoints,name:'Main Street'};
 const result=await build([{kind:'building'},{kind:'road'}],normalize);

 assert.deepEqual([...result.buildingPositions],[1,2,3,4,5,6]);
 assert.deepEqual([...result.buildingNormals],[0,1,0,0,1,0]);
 assert.deepEqual([...result.buildingEdges],[7,8,9]);
 assert.deepEqual([...result.roadPositions],[10,0,-20,30,0,-40,30,0,-40,50,0,-60]);
 assert.deepEqual(result.buildings,[{pts:buildingPoints.slice(),t:{name:'Hall'},h:12}]);
 assert.deepEqual(result.roads,[{pts:roadPoints,name:'Main Street'}]);
 assert.equal(result.buildingCount,1);
 assert.equal(result.roadCount,1);
 assert.equal(calls.extrusions[0].options.depth,12);
 assert.equal(calls.extrusions[0].options.bevelEnabled,false);
 assert.equal(calls.rotation,-Math.PI/2);
 assert.equal(calls.edgeThreshold,25);
 assert.equal(calls.disposedExtrusions,1);
 assert.equal(calls.disposedEdges,1);
});

test('failed building extrusion is isolated and later roads are still built',async()=>{
 const {THREE,calls}=makeThree({failExtrusion:true});
 const build=createMapGeometryBuilder(THREE);
 const result=await build([{kind:'building'},{kind:'road'}],element=>element.kind==='building'
  ?{kind:'building',points:[[0,0],[1,0],[1,1]],tags:{},height:9}
  :{kind:'road',points:[[0,0],[2,3]],name:''});
 assert.equal(result.buildings.length,1);
 assert.equal(result.buildingCount,0);
 assert.equal(result.roadCount,1);
 assert.deepEqual([...result.roadPositions],[0,0,-0,2,0,-3]);
 assert.equal(calls.disposedExtrusions,0);
});

test('progress and yielding retain the every-40-elements cadence before processing that element',async()=>{
 const {THREE}=makeThree();
 const build=createMapGeometryBuilder(THREE);
 const events=[];
 const elements=Array.from({length:81},(_,index)=>index);
 const result=await build(elements,element=>{events.push('element:'+element);return null},{
  onProgress:(index,total)=>events.push('progress:'+index+'/'+total),
  yieldControl:async()=>{events.push('yield')}
 });
 assert.deepEqual(events,[
  ...Array.from({length:39},(_,i)=>'element:'+i),
  'progress:40/81','yield','element:39',
  ...Array.from({length:39},(_,i)=>'element:'+(i+40)),
  'progress:80/81','yield','element:79','element:80'
 ]);
 assert.equal(result.buildingCount,0);
 assert.equal(result.roadCount,0);
});
