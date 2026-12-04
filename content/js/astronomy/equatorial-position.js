/* Provider-neutral equatorial position contract used by moving celestial objects. */
export function createEquatorialPosition({targetId,date,equatorial,origin,providerId}){
 const position={
  targetId,
  epochMs:date.getTime(),
  frame:'equatorial-of-date',
  rightAscensionDegrees:equatorial.ra*15,
  declinationDegrees:equatorial.dec,
  origin,
  providerId
 };
 if(Number.isFinite(equatorial.dist))position.distanceAu=equatorial.dist;
 return position;
}
