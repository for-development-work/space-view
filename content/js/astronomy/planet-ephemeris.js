/* Provider-neutral dispatcher for the main moving-body catalogue. */
export function createPlanetEphemerisCalculator(providers){
 return function calculatePlanetEquatorialPositions(date,observer,bodies){
  return bodies.map(body=>{
   const providerId=body.ephemeris&&body.ephemeris.provider;
   const provider=providers[providerId];
   if(!provider||typeof provider.calculate!=='function'){
    throw new Error('No ephemeris provider registered for '+String(providerId));
   }
   return provider.calculate(body,{date,observer});
  });
 };
}
