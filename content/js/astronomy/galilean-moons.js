import { createEquatorialPosition } from './equatorial-position.js';

/* Equatorial ephemerides for Jupiter's Galilean moons. */
export function createGalileanMoonEphemerisCalculator(Astronomy,GALILEAN){
 return function calculateGalileanMoonEquatorialPositions(date){
  const moons=Astronomy.JupiterMoons(date),jupiter=Astronomy.GeoVector('Jupiter',date,true),rotation=Astronomy.Rotation_EQJ_EQD(date);
  return GALILEAN.map(([name,key])=>{
   const q=moons[key],v=new Astronomy.Vector(jupiter.x+q.x,jupiter.y+q.y,jupiter.z+q.z,jupiter.t);
   const eq=Astronomy.EquatorFromVector(Astronomy.RotateVector(rotation,v));
   return createEquatorialPosition({
    targetId:name,
    date,
    equatorial:eq,
    origin:'geocentric',
    providerId:'astronomy-engine-galilean'
   });
  });
 };
}
