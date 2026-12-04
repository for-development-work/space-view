/* Own the final Three.js objects generated for the ground map.
   The scene and shared-uniform material factory are injected by the application. */
export function createMapSceneResources({THREE,scene,createMaterial}){
 const objects=[];

 function clear(){
  for(const object of objects){
   scene.remove(object);
   if(object.geometry)object.geometry.dispose();
   if(Array.isArray(object.material))object.material.forEach(material=>material.dispose());
   else if(object.material)object.material.dispose();
  }
  objects.length=0;
 }

 function add(positions,normals,isLine){
  if(!positions||!positions.length)return;
  const geometry=new THREE.BufferGeometry();
  let material=null;
  try{
   geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
   if(normals)geometry.setAttribute('normal',new THREE.BufferAttribute(normals,3));
   material=createMaterial(isLine);
   const object=isLine
    ?new THREE.LineSegments(geometry,material)
    :new THREE.Mesh(geometry,material);
   object.frustumCulled=false;
   objects.push(object);
   scene.add(object);
  }catch(error){
   if(!objects.some(object=>object.geometry===geometry)){
    geometry.dispose();
    if(material)material.dispose();
   }
   throw error;
  }
 }

 function replace(buffers){
  clear();
  try{
   add(buffers.buildingPositions,buffers.buildingNormals,false);
   add(buffers.buildingEdges,null,true);
   add(buffers.roadPositions,null,true);
  }catch(error){
   clear();
   throw error;
  }
 }

 return {replace,clear};
}
