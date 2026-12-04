import assert from 'node:assert/strict';
import test from 'node:test';
import { createOverpassElementNormalizer } from '../content/js/map/overpass-data.js';

function close(actual,expected,tolerance=1e-9){
 assert.ok(Math.abs(actual-expected)<=tolerance, `expected ${actual} to be within ${tolerance} of ${expected}`);
}

test('Overpass normalizer converts building geometry to local east/north metres and closes the ring',()=>{
 const normalize=createOverpassElementNormalizer(0,0);
 const tags={building:'yes',height:'12',name:'Test Hall'};
 const result=normalize({
  tags,
  geometry:[
   {lat:0,lon:0},
   {lat:0,lon:0.001},
   {lat:0.001,lon:0.001},
   {lat:0.001,lon:0},
   {lat:0,lon:0}
  ]
 });

 assert.equal(result.kind,'building');
 assert.equal(result.tags,tags);
 assert.equal(result.height,12);
 assert.equal(result.points.length,4);
 close(result.points[1][0],111.32);
 close(result.points[2][1],110.574);
});

test('Overpass normalizer preserves the existing building height fallback and bounds',()=>{
 const normalize=createOverpassElementNormalizer(10,20);
 const ring=[
  {lat:10,lon:20},{lat:10,lon:20.001},
  {lat:10.001,lon:20.001},{lat:10.001,lon:20},
  {lat:10,lon:20}
 ];
 const levels=normalize({tags:{building:'yes','building:levels':'4'},geometry:ring});
 const minimum=normalize({tags:{building:'yes',height:'1'},geometry:ring});
 const maximum=normalize({tags:{building:'yes',height:'900'},geometry:ring});
 assert.equal(levels.height,12.8);
 assert.equal(minimum.height,3);
 assert.equal(maximum.height,400);
});

test('Overpass normalizer extracts road geometry and prefers English road names',()=>{
 const normalize=createOverpassElementNormalizer(0,0);
 const result=normalize({
  tags:{highway:'residential',name:'Local name','name:en':'English name'},
  geometry:[{lat:0,lon:0},{lat:0,lon:0.002}]
 });
 assert.equal(result.kind,'road');
 assert.equal(result.name,'English name');
 assert.equal(result.points.length,2);
 close(result.points[0][0],0);
 close(result.points[0][1],0);
 close(result.points[1][0],222.64);
 close(result.points[1][1],0);
});

test('Overpass normalizer falls back to the ordinary road name and ignores unusable records',()=>{
 const normalize=createOverpassElementNormalizer(0,0);
 const road=normalize({
  tags:{highway:'service',name:'Unnamed Lane'},
  geometry:[{lat:0,lon:0},{lat:0.001,lon:0}]
 });
 assert.equal(road.name,'Unnamed Lane');
 assert.equal(normalize(null),null);
 assert.equal(normalize({tags:{building:'yes'},geometry:[{lat:0,lon:0}]}),null);
 assert.equal(normalize({tags:{landuse:'grass'},geometry:[{lat:0,lon:0},{lat:0,lon:0.001}]}),null);
});

test('an undersized building tagged as a road retains the original road fallback behavior',()=>{
 const normalize=createOverpassElementNormalizer(0,0);
 const result=normalize({
  tags:{building:'yes',highway:'footway'},
  geometry:[{lat:0,lon:0},{lat:0,lon:0.001},{lat:0.001,lon:0}]
 });
 assert.equal(result.kind,'road');
});
