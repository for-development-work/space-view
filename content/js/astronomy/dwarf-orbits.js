/* Approximate two-body dwarf-planet orbit calculations. */
export function createDwarfOrbitCalculator(Astronomy,D){
function dwarfHelioVector(k,date){
 const jd=date.getTime()/86400000+2440587.5,n=.01720209895/Math.pow(k.a,1.5);
 const M=((k.M*D+n*(jd-k.epoch))%(2*Math.PI)+2*Math.PI)%(2*Math.PI);let E=M;
 for(let i=0;i<8;i++)E-=(E-k.e*Math.sin(E)-M)/(1-k.e*Math.cos(E));
 const x=k.a*(Math.cos(E)-k.e),y=k.a*Math.sqrt(1-k.e*k.e)*Math.sin(E),w=k.peri*D,O=k.node*D,I=k.i*D,co=Math.cos(O),so=Math.sin(O),cw=Math.cos(w),sw=Math.sin(w),ci=Math.cos(I),si=Math.sin(I);
 const xe=(co*cw-so*sw*ci)*x+(-co*sw-so*cw*ci)*y,ye=(so*cw+co*sw*ci)*x+(-so*sw+co*cw*ci)*y,ze=sw*si*x+cw*si*y,eps=23.439291111*D;
 return new Astronomy.Vector(xe,ye*Math.cos(eps)-ze*Math.sin(eps),ye*Math.sin(eps)+ze*Math.cos(eps),Astronomy.MakeTime(date))
}
function dwarfEquator(k,date){
 const earth=Astronomy.HelioVector('Earth',date);let body=dwarfHelioVector(k,date),geo=new Astronomy.Vector(body.x-earth.x,body.y-earth.y,body.z-earth.z,body.t),lt=geo.Length()*499.004783836/86400;
 body=dwarfHelioVector(k,new Date(date.getTime()-lt*86400000));geo=new Astronomy.Vector(body.x-earth.x,body.y-earth.y,body.z-earth.z,body.t);
 return Astronomy.EquatorFromVector(Astronomy.RotateVector(Astronomy.Rotation_EQJ_EQD(date),geo))
}
return {dwarfHelioVector,dwarfEquator};
}
