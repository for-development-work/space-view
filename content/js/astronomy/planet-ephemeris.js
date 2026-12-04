/* Select and calculate equatorial coordinates for the main body catalogue. */
export function createPlanetEphemerisCalculator(Astronomy,dwarfEquator){
 return function calculatePlanetEquatorialPositions(date,observer,bodies){
  return bodies.map(body=>body.kepler
   ? dwarfEquator(body.kepler,date)
   : Astronomy.Equator(body.name,date,observer,true,true));
 };
}
