/* Equatorial positions sampled along each configured orbital path. */
export function createOrbitEphemerisCalculator(Astronomy,dwarfHelioVector,ON){
 return function calculateOrbitEquatorialPositions(date,orbitDescriptors){
  const rot=Astronomy.Rotation_EQJ_EQD(date),earth=Astronomy.HelioVector('Earth',date);
  return orbitDescriptors.map(ob=>{
   const ra=new Float32Array(ON),dec=new Float32Array(ON),periodMs=ob.periodDays*864e5;
   for(let i=0;i<ON;i++){
    const t=new Date(date.getTime()+periodMs*i/ON);let v;
    if(ob.name==='Moon')v=Astronomy.GeoMoon(t);
    else{
     const h=ob.kepler?dwarfHelioVector(ob.kepler,t):Astronomy.HelioVector(ob.name,t);
     v=new Astronomy.Vector(h.x-earth.x,h.y-earth.y,h.z-earth.z,h.t);
    }
    const e=Astronomy.EquatorFromVector(Astronomy.RotateVector(rot,v));
    ra[i]=e.ra;dec[i]=e.dec;
   }
   return {ra,dec};
  });
 };
}
