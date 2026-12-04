import { createEquatorialPosition } from './equatorial-position.js';

/* Adapter for the project's approximate two-body Kepler propagation. */
export function createKeplerOrbitProvider(dwarfEquator){
 return {
  calculate(body,{date}){
   const equatorial=dwarfEquator(body.ephemeris.elements,date);
   return createEquatorialPosition({
    targetId:body.id,
    date,
    equatorial,
    origin:'geocentric',
    providerId:'kepler-two-body'
   });
  }
 };
}
