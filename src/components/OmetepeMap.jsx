import React,{useEffect,useRef,useState} from 'react';

// Lazy-load pinned Leaflet only when a visitor opens a map.
// Tiles are requested only for the currently viewed area, with OSM attribution.
let leafletPromise;
export function loadLeaflet(){
  if(typeof window==='undefined')return Promise.reject(Error('Mapa no disponible'));
  if(window.L)return Promise.resolve(window.L);
  if(leafletPromise)return leafletPromise;
  leafletPromise=new Promise((resolve,reject)=>{
    if(!document.querySelector('link[data-ot-leaflet]')){
      const css=document.createElement('link');css.rel='stylesheet';css.href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';css.dataset.otLeaflet='true';document.head.appendChild(css);
    }
    const script=document.createElement('script');script.src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';script.async=true;
    script.onload=()=>window.L?resolve(window.L):reject(Error('No se pudo iniciar el mapa'));
    script.onerror=()=>reject(Error('No se pudo cargar el mapa. Revisa la conexión.'));
    document.head.appendChild(script);
  }).catch(e=>{leafletPromise=null;throw e});
  return leafletPromise;
}
const ISLAND=[11.51,-85.56];
const valid=(lat,lng)=>Number.isFinite(Number(lat))&&Number.isFinite(Number(lng))&&Number(lat)>=-90&&Number(lat)<=90&&Number(lng)>=-180&&Number(lng)<=180&&lat!==''&&lng!==''&&lat!=null&&lng!=null;
const format=n=>Number(n).toFixed(6);

export function LocationPinPicker({latitude,longitude,onChange}){
  const holder=useRef(null),mapRef=useRef(null),markerRef=useRef(null),callbackRef=useRef(onChange),[error,setError]=useState('');
  callbackRef.current=onChange;
  useEffect(()=>{
    let active=true;
    loadLeaflet().then(L=>{
      if(!active||!holder.current)return;
      const initial=valid(latitude,longitude)?[Number(latitude),Number(longitude)]:ISLAND;
      const map=L.map(holder.current,{scrollWheelZoom:false}).setView(initial,valid(latitude,longitude)?15:11);
      mapRef.current=map;
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19}).addTo(map);
      const setPin=(latlng)=>{
        const p=[Number(format(latlng.lat)),Number(format(latlng.lng))];
        if(!markerRef.current){markerRef.current=L.marker(p,{draggable:true,title:'Ubicación del negocio'}).addTo(map);markerRef.current.on('dragend',()=>{const ll=markerRef.current.getLatLng();callbackRef.current(Number(format(ll.lat)),Number(format(ll.lng)));});}
        else markerRef.current.setLatLng(p);
        callbackRef.current(...p);
      };
      map.on('click',e=>setPin(e.latlng));
      if(valid(latitude,longitude)){const point=L.latLng(latitude,longitude);markerRef.current=L.marker(point,{draggable:true,title:'Ubicación del negocio'}).addTo(map);markerRef.current.on('dragend',()=>{const p=markerRef.current.getLatLng();callbackRef.current(Number(format(p.lat)),Number(format(p.lng)));});}
      setTimeout(()=>{if(active)map.invalidateSize();},100);
    }).catch(e=>{if(active)setError(e.message)});
    return ()=>{active=false;if(mapRef.current){mapRef.current.remove();mapRef.current=null;markerRef.current=null}};
  },[]);
  useEffect(()=>{if(!mapRef.current||!window.L)return;const L=window.L;if(valid(latitude,longitude)){const p=[latitude,longitude];if(!markerRef.current){markerRef.current=L.marker(p,{draggable:true}).addTo(mapRef.current);markerRef.current.on('dragend',()=>{const ll=markerRef.current.getLatLng();callbackRef.current(Number(format(ll.lat)),Number(format(ll.lng)));});}else markerRef.current.setLatLng(p);}else if(markerRef.current){mapRef.current.removeLayer(markerRef.current);markerRef.current=null;}},[latitude,longitude]);
  return <div className="ot-pin-picker">
    <p>Marca tu negocio en el mapa. Haz clic en el lugar correcto o arrastra el pin para ajustarlo.</p>
    <div ref={holder} className="ot-map-canvas" role="group" aria-label="Mapa interactivo para seleccionar la ubicación del negocio"/>
    {error&&<p role="alert">{error}. Puedes introducir las coordenadas manualmente.</p>}
    <div className="ot-pin-coordinates">
      <label>Latitud<input type="number" step="any" min="-90" max="90" value={latitude??''} onChange={e=>onChange(e.target.value,longitude)}/></label>
      <label>Longitud<input type="number" step="any" min="-180" max="180" value={longitude??''} onChange={e=>onChange(latitude,e.target.value)}/></label>
    </div>
    {valid(latitude,longitude)?<p className="ot-pin-success">Ubicación seleccionada: {format(latitude)}, {format(longitude)}</p>:<p className="ot-pin-note">Selecciona un pin para enviar tu solicitud de alianza.</p>}
  </div>;
}
export function AccommodationMap({hotels,go}){
  const holder=useRef(null),mapRef=useRef(null),[error,setError]=useState('');
  const located=hotels.filter(h=>valid(h.latitude,h.longitude));
  useEffect(()=>{
    let active=true;
    if(!located.length)return;
    loadLeaflet().then(L=>{
      if(!active||!holder.current)return;
      const map=L.map(holder.current,{scrollWheelZoom:false}).setView(ISLAND,11);mapRef.current=map;
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',maxZoom:19}).addTo(map);
      const bounds=[];
      for(const h of located){
        const point=[Number(h.latitude),Number(h.longitude)];bounds.push(point);
        const price=h.price==null?'Consultar':((h.currency||'USD')+' '+h.price);
        const icon=L.divIcon({className:'ot-map-price-pin',html:'<span>'+String(price).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))+'</span>',iconSize:[96,36],iconAnchor:[48,18]});
        const marker=L.marker(point,{icon,title:h.name}).addTo(map);
        const popup=document.createElement('div');popup.className='ot-map-popup';
        const name=document.createElement('strong');name.textContent=h.name;popup.appendChild(name);
        const zone=document.createElement('p');zone.textContent=h.zone||'Ometepe';popup.appendChild(zone);
        const link=document.createElement('button');link.type='button';link.textContent='Ver alojamiento';link.onclick=()=>go('/hotel/'+h.slug);popup.appendChild(link);
        marker.bindPopup(popup);
      }
      if(bounds.length>1)map.fitBounds(bounds,{padding:[38,38],maxZoom:14});else map.setView(bounds[0],14);
      setTimeout(()=>{if(active)map.invalidateSize();},90);
    }).catch(e=>{if(active)setError(e.message)});
    return()=>{active=false;mapRef.current?.remove();mapRef.current=null;};
  },[hotels]);
  return <div className="ot-accommodation-map">
    {located.length?<><div ref={holder} className="ot-map-canvas" aria-label="Mapa de alojamientos con ubicación confirmada"/>{error&&<p role="alert">{error}</p>}</>:<div className="ot-map-empty">Todavía no hay alojamientos con un pin confirmado. Las ubicaciones se añadirán conforme los anfitriones las proporcionen.</div>}
    <small>{located.length} de {hotels.length} alojamientos filtrados con ubicación disponible. Los demás no se muestran en el mapa.</small>
  </div>;
}
