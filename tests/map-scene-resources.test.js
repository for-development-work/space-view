import assert from 'node:assert/strict';
import test from 'node:test';
import { createMapSceneResources } from '../content/js/map/scene-resources.js';

function makeThree(){
 const calls={added:[],removed:[],geometries:[],materials:[],meshes:0,lines:0};
 class BufferGeometry{
  constructor(){this.attributes={};this.disposed=0;calls.geometries.push(this)}
  setAttribute(name,attribute){this.attributes[name]=attribute;return this}
  dispose(){this.disposed++}
 }
 class BufferAttribute{constructor(array,itemSize){this.array=array;this.itemSize=itemSize}}
 class Mesh{constructor(geometry,material){this.geometry=geometry;this.material=material;calls.meshes++}}
 class LineSegments{constructor(geometry,material){this.geometry=geometry;this.material=material;calls.lines++}}
 const scene={add(object){calls.added.push(object)},remove(object){calls.removed.push(object)}};
 const THREE={BufferGeometry,BufferAttribute,Mesh,LineSegments};
 const createMaterial=isLine=>{
  const material={isLine,disposed:0,dispose(){this.disposed++}};
  calls.materials.push(material);
  return material;
 };
 return {THREE,scene,createMaterial,calls};
}

const buffers=(building=true,edges=true,roads=true)=>({
 buildingPositions:building?new Float32Array([1,2,3]):new Float32Array(),
 buildingNormals:building?new Float32Array([0,1,0]):new Float32Array(),
 buildingEdges:edges?new Float32Array([4,5,6]):new Float32Array(),
 roadPositions:roads?new Float32Array([7,0,8,9,0,10]):new Float32Array()
});

test('scene resource owner creates mesh and line objects with the expected attributes and material modes',()=>{
 const env=makeThree(),owner=createMapSceneResources(env);
 owner.replace(buffers());
 assert.equal(env.calls.added.length,3);
 assert.equal(env.calls.meshes,1);
 assert.equal(env.calls.lines,2);
 assert.deepEqual(env.calls.materials.map(material=>material.isLine),[false,true,true]);
 assert.deepEqual(Object.keys(env.calls.geometries[0].attributes),['position','normal']);
 assert.deepEqual(Object.keys(env.calls.geometries[1].attributes),['position']);
 assert.equal(env.calls.added.every(object=>object.frustumCulled===false),true);
 assert.equal(env.calls.geometries[0].attributes.position.itemSize,3);
});

test('replace and clear detach and dispose every owned geometry and material exactly once',()=>{
 const env=makeThree(),owner=createMapSceneResources(env);
 owner.replace(buffers());
 const firstObjects=[...env.calls.added];
 const firstGeometries=[...env.calls.geometries];
 const firstMaterials=[...env.calls.materials];
 owner.replace(buffers(false,false,true));
 assert.equal(env.calls.removed.length,3);
 assert.equal(firstObjects.every(object=>env.calls.removed.includes(object)),true);
 assert.equal(firstGeometries.every(geometry=>geometry.disposed===1),true);
 assert.equal(firstMaterials.every(material=>material.disposed===1),true);
 assert.equal(env.calls.added.length,4);
 owner.clear();
 owner.clear();
 assert.equal(env.calls.removed.length,4);
 assert.equal(env.calls.geometries.every(geometry=>geometry.disposed===1),true);
 assert.equal(env.calls.materials.every(material=>material.disposed===1),true);
});

test('empty buffers create no scene objects or materials',()=>{
 const env=makeThree(),owner=createMapSceneResources(env);
 owner.replace(buffers(false,false,false));
 assert.equal(env.calls.added.length,0);
 assert.equal(env.calls.geometries.length,0);
 assert.equal(env.calls.materials.length,0);
});

test('a failed material creation cleans partial replacement resources and leaves the owner empty',()=>{
 const env=makeThree();
 let count=0;
 const owner=createMapSceneResources({...env,createMaterial:isLine=>{
  if(++count===2)throw new Error('synthetic material failure');
  return env.createMaterial(isLine);
 }});
 assert.throws(()=>owner.replace(buffers()),/synthetic material failure/);
 assert.equal(env.calls.added.length,1);
 assert.equal(env.calls.removed.length,1);
 assert.equal(env.calls.geometries.every(geometry=>geometry.disposed===1),true);
 assert.equal(env.calls.materials.every(material=>material.disposed===1),true);
});
