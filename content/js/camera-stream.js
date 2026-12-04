/* Own camera MediaStream acquisition, attachment, stale-request handling, and track cleanup.
   Camera controls and visual presentation remain in the application. */
export function createCameraStreamSource({mediaDevices,video}){
 let generation=0,activeStream=null;

 function stopTracks(stream){
  if(!stream)return;
  for(const track of stream.getTracks()){
   try{track.stop()}catch(error){}
  }
 }

 function stop(){
  generation++;
  const stream=activeStream;
  activeStream=null;
  if(stream&&video.srcObject===stream)video.srcObject=null;
  stopTracks(stream);
 }

 async function start(constraints){
  stop();
  const requestGeneration=generation;
  if(!mediaDevices||typeof mediaDevices.getUserMedia!=='function'){
   throw new Error('Camera capture is not available in this browser.');
  }
  let stream;
  try{
   stream=await mediaDevices.getUserMedia(constraints);
  }catch(error){
   if(requestGeneration!==generation)return null;
   throw error;
  }
  if(requestGeneration!==generation){
   stopTracks(stream);
   return null;
  }
  activeStream=stream;
  video.srcObject=stream;
  return stream;
 }

 return {start,stop,get active(){return activeStream!==null}};
}
