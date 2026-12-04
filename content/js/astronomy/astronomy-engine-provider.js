import { createEquatorialPosition } from './equatorial-position.js';

/* Adapter for Astronomy Engine's observer-based apparent equatorial positions. */
export function createAstronomyEngineProvider(Astronomy){
 return {
  calculate(body,{date,observer}){
   const equatorial=Astronomy.Equator(body.ephemeris.target,date,observer,true,true);
   return createEquatorialPosition({
    targetId:body.id,
    date,
    equatorial,
    origin:'topocentric',
    providerId:'astronomy-engine'
   });
  }
 };
}
