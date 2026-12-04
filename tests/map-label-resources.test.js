import assert from 'node:assert/strict';
import test from 'node:test';
import { createMapLabelResources } from '../content/js/map/label-resources.js';

function makeEnvironment({failAdd=false}={}){
 const calls={canvases:[],textures:[],materials:[],sprites:[],added:[],removed:[]};
 const document={createElement(tag){
  assert.equal(tag,'canvas');
  const context={
   font:'',textAlign:'',textBaseline:'',lineJoin:'',lineWidth:0,strokeStyle:'',fillStyle:'',
   measureText(text){return {width:text.length*20}},
   strokeText(text,x,y){calls.stroke={text,x,y,font:this.font}},
   fillText(text,x,y){calls.fill={text,x,y,color:this.fillStyle}}
  };
  const canvas={width:0,height:0,getContext(type){assert.equal(type,'2d');return context}};
  calls.canvases.push(canvas);return canvas;
 }};
 class CanvasTexture{
  constructor(canvas){this.image=canvas;this.disposed=0;calls.textures.push(this)}
  dispose(){this.disposed++}
 }
 class SpriteMaterial{
  constructor(options){Object.assign(this,options);this.disposed=0;calls.materials.push(this)}
  dispose(){this.disposed++}
 }
 class Sprite{
  constructor(material){this.material=material;this.position={set:(x,y,z)=>{this.position.values=[x,y,z]}};this.scale={set:(x,y,z)=>{this.scale.values=[x,y,z]}};calls.sprites.push(this)}
 }
 const scene={
  add(sprite){if(failAdd)throw new Error('synthetic scene add failure');calls.added.push(sprite)},
  remove(sprite){calls.removed.push(sprite)}
 };
 return {THREE:{CanvasTexture,SpriteMaterial,Sprite},scene,document,calls};
}

test('map label owner preserves canvas styling, sprite placement and scene insertion',()=>{
 const env=makeEnvironment(),owner=createMapLabelResources(env);
 const sprite=owner.add('Main Street','#9fd0ff',12,0.6,-34);
 assert.equal(owner.count,1);
 assert.deepEqual(env.calls.canvases.map(canvas=>[canvas.width,canvas.height]),[[512,64]]);
 assert.equal(env.calls.stroke.text,'Main Street');
 assert.deepEqual(env.calls.fill,{text:'Main Street',x:256,y:32,color:'#9fd0ff'});
 assert.deepEqual(sprite.position.values,[12,0.6,-34]);
 assert.equal(sprite.renderOrder,2);
 assert.equal(sprite.material.transparent,true);
 assert.equal(sprite.material.depthWrite,false);
 assert.equal(env.calls.added[0],sprite);
});

test('long labels retain the existing canvas font-size fitting rule',()=>{
 const env=makeEnvironment(),owner=createMapLabelResources(env);
 owner.add('A very long road name that needs to fit','#9fd0ff',0,0,0);
 const expected=Math.floor(36*496/('A very long road name that needs to fit'.length*20));
 assert.equal(env.calls.stroke.font,'600 '+expected+'px system-ui');
});

test('clear removes sprites and disposes each CanvasTexture and SpriteMaterial exactly once',()=>{
 const env=makeEnvironment(),owner=createMapLabelResources(env);
 owner.add('Building','#ffe9a8',1,2,3);
 owner.add('Road','#9fd0ff',4,5,6);
 const sprites=[...env.calls.sprites];
 owner.clear();
 owner.clear();
 assert.equal(owner.count,0);
 assert.deepEqual(env.calls.removed,sprites);
 assert.equal(env.calls.textures.every(texture=>texture.disposed===1),true);
 assert.equal(env.calls.materials.every(material=>material.disposed===1),true);
});

test('forEach visits only currently owned sprites',()=>{
 const env=makeEnvironment(),owner=createMapLabelResources(env);
 owner.add('One','#fff',0,0,0);
 owner.add('Two','#fff',1,1,1);
 const visited=[];
 owner.forEach(sprite=>visited.push(sprite.position.values));
 assert.deepEqual(visited,[[0,0,0],[1,1,1]]);
 owner.clear();
 owner.forEach(()=>visited.push('stale'));
 assert.equal(visited.length,2);
});

test('a failed scene insertion disposes the partially created label resources',()=>{
 const env=makeEnvironment({failAdd:true}),owner=createMapLabelResources(env);
 assert.throws(()=>owner.add('Failure','#fff',0,0,0),/synthetic scene add failure/);
 assert.equal(owner.count,0);
 assert.equal(env.calls.textures[0].disposed,1);
 assert.equal(env.calls.materials[0].disposed,1);
});
