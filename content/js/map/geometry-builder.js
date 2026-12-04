/* Prepare normalized Overpass records as transferable map geometry buffers.
   Scene insertion, shared materials, labels and minimap state stay in main.js. */
export function createMapGeometryBuilder(THREE){
 const concatenate=arrays=>{
  const output=new Float32Array(arrays.reduce((sum,array)=>sum+array.length,0));
  let offset=0;
  for(const array of arrays){output.set(array,offset);offset+=array.length}
  return output;
 };

 return async function buildMapGeometry(elements,normalizeElement,{onProgress=()=>{},yieldControl=()=>Promise.resolve()}={}){
  const positions=[],normals=[],edges=[],roadPositions=[],buildings=[],roads=[];
  let buildingCount=0,roadCount=0,index=0;

  for(const element of elements){
   index++;
   if(index%40===0){
    onProgress(index,elements.length);
    await yieldControl();
   }

   const normalized=normalizeElement(element);
   if(!normalized)continue;
   const points=normalized.points;

   if(normalized.kind==='building'){
    const tags=normalized.tags,height=normalized.height;
    buildings.push({pts:points.slice(),t:tags,h:height});
    let geometry=null,edgeGeometry=null;
    try{
     geometry=new THREE.ExtrudeGeometry(
      new THREE.Shape(points.map(point=>new THREE.Vector2(point[0],point[1]))),
      {depth:height,bevelEnabled:false}
     );
     geometry.rotateX(-Math.PI/2);
     positions.push(geometry.attributes.position.array);
     normals.push(geometry.attributes.normal.array);
     edgeGeometry=new THREE.EdgesGeometry(geometry,25);
     edges.push(edgeGeometry.attributes.position.array);
     buildingCount++;
    }catch(error){
     // Keep the original per-building failure isolation and continue with later records.
    }finally{
     if(edgeGeometry)edgeGeometry.dispose();
     if(geometry)geometry.dispose();
    }
   }else if(normalized.kind==='road'){
    const name=normalized.name;
    roads.push({pts:points,name});
    for(let i=0;i<points.length-1;i++){
     roadPositions.push(points[i][0],0,-points[i][1],points[i+1][0],0,-points[i+1][1]);
    }
    roadCount++;
   }
  }

  return {
   buildingPositions:concatenate(positions),
   buildingNormals:concatenate(normals),
   buildingEdges:concatenate(edges),
   roadPositions:new Float32Array(roadPositions),
   buildings,
   roads,
   buildingCount,
   roadCount
  };
 };
}
