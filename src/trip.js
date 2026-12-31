import { validCoordinate } from './geo.js';
export const MAX_TRIP_STOPS=3;
export function navigationUrl(origin,destination,stops=[]) {
 if(!origin||!destination)throw new Error('Origin and destination required');
 const url=new URL('https://www.google.com/maps/dir/');
 const p=url.searchParams;p.set('api','1');p.set('origin',origin);p.set('destination',destination);p.set('travelmode','driving');
 const points=stops.slice(0,MAX_TRIP_STOPS).filter(s=>validCoordinate(s.coordinates)).map(s=>s.coordinates.slice(0,2).reverse().join(','));
 if(points.length)p.set('waypoints',points.join('|'));return url.href;
}
export function orderedTripStops(markers,ids) {
 return markers.filter(m=>ids.has(m.id)).sort((a,b)=>(a.alongKm??Infinity)-(b.alongKm??Infinity)||a.name.localeCompare(b.name)).slice(0,MAX_TRIP_STOPS);
}
export function stableSavedMarkerIds(saved) {
 return new Set([...saved].map(id=>String(id).replace(/^(\d{10})-\d+$/,'$1')));
}
