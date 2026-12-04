/* Equatorial coordinates for the fixed star catalogue. */
export function createStarEphemerisCalculator(Astronomy,STARS){
 return function calculateStarEquatorialPositions(date){
  const rot=Astronomy.Rotation_EQJ_EQD(date),ra=new Float32Array(STARS.length),dec=new Float32Array(STARS.length);
  STARS.forEach((s,i)=>{
   const e=Astronomy.EquatorFromVector(Astronomy.RotateVector(rot,Astronomy.VectorFromSphere(new Astronomy.Spherical(s[2],s[1]*15,1),date)));
   ra[i]=e.ra;dec[i]=e.dec;
  });
  return {ra,dec};
 };
}
