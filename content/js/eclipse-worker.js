importScripts('https://cdn.jsdelivr.net/npm/astronomy-engine@2.1.19/astronomy.browser.min.js');
onmessage=function(ev){var d=ev.data;try{var now=d.now,date=new Date(now),obs=new Astronomy.Observer(d.lat,d.lon,0),fd=function(x){return x.toLocaleDateString([],{year:'numeric',month:'short',day:'numeric'})},ft=function(x){return x.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})},c;
if(d.name==='Sun'){var g=Astronomy.SearchGlobalSolarEclipse(date),gp=g.peak.date,e=Astronomy.SearchLocalSolarEclipse(date,obs),p=e.peak.time.date;c={t:Math.min(gp.getTime(),p.getTime()),s:['next solar eclipse (anywhere): '+fd(gp)+' · '+g.kind,'next one here: '+fd(p)+' '+ft(p)+' · '+e.kind+(e.peak.altitude<0?' (Sun below horizon)':'')]};}
else{var e=Astronomy.SearchLunarEclipse(date),p=e.peak.date;c={t:p.getTime(),s:['next lunar eclipse: '+fd(p)+' '+ft(p)+' · '+e.kind,'']};}
postMessage({id:d.id,name:d.name,loc:d.loc,result:c});
}catch(err){postMessage({id:d.id,name:d.name,loc:d.loc,error:String(err&&err.message||err)});}};
