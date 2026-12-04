/* Owns browser orientation-sensor acquisition and listener lifecycle.
   Quaternion fusion and camera alignment remain in the application layer. */
export function createOrientationSensorSource({
 window,
 onSourceChange,
 onReading,
 onError,
 onDeviceOrientation
}){
 let absoluteSensor=null,relativeSensor=null,fallbackEventType=null;
 const errors={absolute:'',relative:''};

 function startFallback(){
  if(fallbackEventType)return;
  fallbackEventType='ondeviceorientationabsolute' in window
   ?'deviceorientationabsolute'
   :'deviceorientation';
  window.addEventListener(fallbackEventType,onDeviceOrientation);
  onSourceChange('DeviceOrientation events');
 }

 function createSensor(SensorConstructor,absolute){
  if(!SensorConstructor)return null;
  try{
   const sensor=new SensorConstructor({frequency:60});
   sensor.onreading=()=>{
    const quaternion=sensor.quaternion;
    if(!quaternion)return;
    onReading({
     quaternion,
     absolute,
     eventType:absolute?'abs sensor':'rel sensor'
    });
   };
   sensor.onerror=event=>{
    const message=event.error.name+': '+event.error.message;
    errors[absolute?'absolute':'relative']=message;
    onError({absolute,message});
    if(errors.absolute&&errors.relative)startFallback();
   };
   sensor.start();
   return sensor;
  }catch(error){
   const message=error.name+': '+error.message;
   errors[absolute?'absolute':'relative']=message;
   onError({absolute,message});
   return null;
  }
 }

 function start(){
  errors.absolute=errors.relative='';
  onSourceChange('Generic Sensor API');
  absoluteSensor=createSensor(window.AbsoluteOrientationSensor,true);
  relativeSensor=createSensor(window.RelativeOrientationSensor,false);
  if(!absoluteSensor&&!relativeSensor)startFallback();
 }

 function stop(){
  if(absoluteSensor){try{absoluteSensor.stop()}catch(error){}absoluteSensor=null}
  if(relativeSensor){try{relativeSensor.stop()}catch(error){}relativeSensor=null}
  if(fallbackEventType){
   window.removeEventListener(fallbackEventType,onDeviceOrientation);
   fallbackEventType=null;
  }
 }

 return {start,stop};
}
