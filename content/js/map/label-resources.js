/* Own map-label sprite creation, scene membership, and GPU-resource disposal.
   Label selection, placement, visibility and scale remain in the application. */
export function createMapLabelResources({THREE,scene,document}){
 const records=[];

 function clear(){
  for(const record of records){
   scene.remove(record.sprite);
   record.texture.dispose();
   record.material.dispose();
  }
  records.length=0;
 }

 function add(text,color,x,y,z){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=64;
  const context=canvas.getContext('2d');
  context.font='600 36px system-ui';
  const width=context.measureText(text).width;
  if(width>496)context.font='600 '+Math.floor(36*496/width)+'px system-ui';
  context.textAlign='center';context.textBaseline='middle';context.lineJoin='round';
  context.lineWidth=8;context.strokeStyle='rgba(0,0,0,.8)';
  context.strokeText(text,256,32);context.fillStyle=color;context.fillText(text,256,32);

  const texture=new THREE.CanvasTexture(canvas);
  let material=null,sprite=null;
  try{
   material=new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false});
   sprite=new THREE.Sprite(material);
   sprite.position.set(x,y,z);sprite.renderOrder=2;
   scene.add(sprite);
   records.push({sprite,texture,material});
   return sprite;
  }catch(error){
   if(sprite)scene.remove(sprite);
   if(material)material.dispose();
   texture.dispose();
   throw error;
  }
 }

 function forEach(callback){for(const record of records)callback(record.sprite)}

 return {add,clear,forEach,get count(){return records.length}};
}
