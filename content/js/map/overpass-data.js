/* Convert Overpass building/road records into local east/north map coordinates.
   This module is deliberately independent of Three.js and browser APIs. */
export function createOverpassElementNormalizer(latitude,longitude){
 const longitudeScale=111320*Math.cos(latitude*Math.PI/180);
 const latitudeScale=110574;

 return function normalizeOverpassElement(element){
  if(!element||!element.geometry||element.geometry.length<2)return null;
  const tags=element.tags||{};
  const points=element.geometry.map(point=>[
   (point.lon-longitude)*longitudeScale,
   (point.lat-latitude)*latitudeScale
  ]);

  if(tags.building&&points.length>3){
   points.pop();
   const height=Math.max(3,Math.min(400,
    parseFloat(tags.height)||
    (parseFloat(tags['building:levels'])*3.2)||
    9
   ));
   return {kind:'building',points,tags,height};
  }

  if(tags.highway){
   return {
    kind:'road',
    points,
    name:tags['name:en']||tags.name||''
   };
  }

  return null;
 };
}
