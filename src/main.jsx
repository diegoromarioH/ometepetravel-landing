import React,{useMemo,useState,useEffect}from'react';
import{createRoot}from'react-dom/client';
import{Hotel,Bike,Ship,Bus,Search,CalendarDays,MapPin,Star,ArrowUpRight,ChevronDown,ChevronLeft,Menu,X,Globe2,Users,Heart,Camera,Mountain,Utensils,Mail,Send,Clock,SlidersHorizontal,Compass,Palmtree,Route,ShieldCheck,Bell,ShoppingBag,Check,CheckCircle2,Music,Landmark,Waves,Footprints,Sun,TreePine,Flame,Fish,Tent,AlertTriangle,Newspaper}from'lucide-react';
import'./styles.css';
import './components.css';
import{initExternalAnalytics,trackEvent as trackBusinessEvent,trackPageView,recordFunnelStep,getAnalyticsConsent,setAnalyticsConsent}from'./services/analytics.service';
import{createServiceRequest}from'./services/requests.service';
import{subscribeNewsletter}from'./services/subscribe.service';
import{sendContactMessage}from'./services/contact.service';
import{getActiveBenefits}from'./services/benefits.service';
import{applySeo,touristDestinationSchema}from'./utils/seo';
import{fetchLiveHotels,fetchLiveMotorcycles,fetchLiveExperiences,fetchLiveEvents,fetchLiveBlogPosts,fetchLiveFerrySchedules,fetchLiveLandTransport,fetchLiveGallery,fetchLiveTourGuides,fetchLiveBoatOperators,fetchLiveDestinations,fetchLiveTravelGuides,fetchSiteSettings}from'./services/content.service';
import{hasSupabase}from'./services/supabaseClient';
import{getGuestSession,onGuestAuthChange,sendGuestMagicLink,signOutGuest,fetchMyTrips}from'./services/guest.service';

// --- Estado de datos "live" (para mostrar skeletons mientras Supabase responde) ---
let liveReady=false;
const catalogErrors = new Set();
const catalogReady = new Set();
const liveListeners=new Set();
function setLiveReady(v){liveReady=v;liveListeners.forEach(f=>f())}
function useLiveReady(){const[,force]=useState(0);useEffect(()=>{const f=()=>force(x=>x+1);liveListeners.add(f);return()=>liveListeners.delete(f)},[]);return liveReady}

const DATA={
settings:{brand:'Ometepe Travel',tagline:'Planifica tu viaje a la isla',emails:{alliances:'alianzas@ometepetravel.com',support:'soporte@ometepetravel.com'}},
hero:{fallback:(function(){try{return localStorage.getItem('ro_hero_image')||'https://nnhhdxknriatpzzvuglq.supabase.co/storage/v1/object/public/home/site_settings/1787986469101-0e20b4-49772ca751614714bb63bea6785e3e99-mv2.png'}catch{return 'https://nnhhdxknriatpzzvuglq.supabase.co/storage/v1/object/public/home/site_settings/1787986469101-0e20b4-49772ca751614714bb63bea6785e3e99-mv2.png'}})()},
hotels:[], benefits:[], motos:[], ferry:[], transport:[], experiences:[], destinations:[], guides:[], tourGuides:[], boatOperators:[], posts:[], events:[], gallery:[]
};

const txt={es:{home:'Inicio',hotels:'Alojamientos',motos:'Motos',guides:'Guías',events:'Eventos y promociones',sched:'Horarios y transporte',barcos:'Horario de barcos',transport:'Transporte terrestre',destinations:'Destinos',activities:'Actividades',blog:'Blog',contact:'Contacto',hero:'Planifica tu viaje a Ometepe',heroSub:'Encuentra alojamientos, horarios de barcos, transporte, motos, actividades y guías locales para planificar tu viaje a la isla.',search:'Buscar alojamiento, zona, actividad o guía',book:'Solicitar',avail:'Solicitar disponibilidad',review:'Reseñar',from:'Desde',next:'Próxima salida',leaves:'Sale en',newsletter:'Recibe guías y novedades de Ometepe',email:'Correo electrónico',name:'Nombre',send:'Suscribirme',seoIntro:'Información actualizada para organizar tu viaje a Isla de Ometepe, Nicaragua.'},en:{home:'Home',hotels:'Stays',motos:'Motorbikes',guides:'Guides',events:'Events & deals',sched:'Schedules & transport',barcos:'Ferry schedule',transport:'Ground transport',destinations:'Destinations',activities:'Activities',blog:'Blog',contact:'Contact',hero:'Plan your trip to Ometepe',heroSub:'Find stays, ferry schedules, transport, motorbikes, activities and local travel guides for Ometepe Island.',search:'Search stay, area, activity or guide',book:'Book',avail:'Request availability',review:'Review',from:'From',next:'Next departure',leaves:'Leaves in',newsletter:'Get Ometepe guides and updates',email:'Email address',name:'Name',send:'Subscribe',seoIntro:'Updated travel information to plan your visit to Ometepe Island, Nicaragua.'}};

txt.de={"home":"Startseite","hotels":"Unterkünfte","motos":"Motorräder","guides":"Reiseführer","events":"Veranstaltungen & Angebote","sched":"Fahrpläne & Verkehr","barcos":"Fährfahrplan","transport":"Landverkehr","destinations":"Reiseziele","activities":"Aktivitäten","blog":"Blog","contact":"Kontakt","hero":"Plane deine Reise nach Ometepe","heroSub":"Finde Unterkünfte, Fährfahrpläne, Verkehrsmittel, Motorräder, Aktivitäten und lokale Reiseführer für die Insel Ometepe.","search":"Unterkunft, Gebiet, Aktivität oder Reiseführer suchen","book":"Anfragen","avail":"Verfügbarkeit anfragen","review":"Bewerten","from":"Ab","next":"Nächste Abfahrt","leaves":"Abfahrt in","newsletter":"Reiseführer und Neuigkeiten aus Ometepe","email":"E-Mail-Adresse","name":"Name","send":"Abonnieren","seoIntro":"Aktuelle Reiseinformationen für die Insel Ometepe, Nicaragua."};
const uiTranslations={"Inicio":{"en":"Home","de":"Startseite"},"Alojamientos":{"en":"Stays","de":"Unterkünfte"},"Motos":{"en":"Motorbikes","de":"Motorräder"},"Horarios y transporte":{"en":"Schedules & transport","de":"Fahrpläne & Verkehr"},"Barcos":{"en":"Ferries","de":"Fähren"},"Experiencias":{"en":"Experiences","de":"Erlebnisse"},"Guías":{"en":"Guides","de":"Reiseführer"},"Destinos":{"en":"Destinations","de":"Reiseziele"},"Actividades":{"en":"Activities","de":"Aktivitäten"},"Eventos y promociones":{"en":"Events & deals","de":"Veranstaltungen & Angebote"},"Contacto":{"en":"Contact","de":"Kontakt"},"Transporte terrestre":{"en":"Ground transport","de":"Landverkehr"},"Planifica tu viaje":{"en":"Plan your trip","de":"Plane deine Reise"},"Mis viajes":{"en":"My trips","de":"Meine Reisen"},"Iniciar sesión":{"en":"Sign in","de":"Anmelden"},"Viajes":{"en":"Trips","de":"Reisen"},"Entrar":{"en":"Sign in","de":"Anmelden"},"Cerrar":{"en":"Close","de":"Schließen"},"Menú":{"en":"Menu","de":"Menü"},"Llegada":{"en":"Check-in","de":"Anreise"},"Salida":{"en":"Check-out","de":"Abreise"},"Viajeros":{"en":"Travelers","de":"Reisende"},"Ver alojamientos":{"en":"View stays","de":"Unterkünfte ansehen"},"Qué hacer":{"en":"Things to do","de":"Aktivitäten"},"Cruce a la isla":{"en":"Crossing to the island","de":"Überfahrt zur Insel"},"Ver horario completo":{"en":"View full schedule","de":"Alle Fahrpläne ansehen"},"Estado sin confirmar":{"en":"Status unconfirmed","de":"Status unbestätigt"},"Zarpes con normalidad":{"en":"Ferries operating normally","de":"Fährbetrieb normal"},"Pueden haber retrasos por clima":{"en":"Possible weather delays","de":"Wetterbedingte Verspätungen möglich"},"Cancelado por clima hasta nuevo aviso":{"en":"Canceled due to weather until further notice","de":"Wetterbedingt bis auf Weiteres eingestellt"},"Sin próxima salida confirmada":{"en":"No confirmed next departure","de":"Keine bestätigte nächste Abfahrt"},"Consulta el horario directamente con el operador.":{"en":"Check the schedule with the operator.","de":"Bitte Fahrplan beim Betreiber erfragen."},"Experiencias en Ometepe":{"en":"Experiences in Ometepe","de":"Erlebnisse auf Ometepe"},"Ver detalles":{"en":"View details","de":"Details ansehen"},"Alojamientos en Ometepe":{"en":"Stays in Ometepe","de":"Unterkünfte auf Ometepe"},"Tipo":{"en":"Type","de":"Art"},"Zona":{"en":"Area","de":"Gebiet"},"Todas":{"en":"All","de":"Alle"},"Precio máximo":{"en":"Maximum price","de":"Höchstpreis"},"Ordenar":{"en":"Sort","de":"Sortieren"},"Destacados":{"en":"Featured","de":"Empfohlen"},"Menor precio":{"en":"Lowest price","de":"Niedrigster Preis"},"Mejor reseña":{"en":"Top rated","de":"Beste Bewertung"},"Comodidades":{"en":"Amenities","de":"Ausstattung"},"Limpiar filtros":{"en":"Clear filters","de":"Filter zurücksetzen"},"Ver alojamiento":{"en":"View stay","de":"Unterkunft ansehen"},"Solicitar":{"en":"Request","de":"Anfragen"},"Disponibilidad sujeta a confirmación":{"en":"Availability subject to confirmation","de":"Verfügbarkeit vorbehaltlich Bestätigung"},"Volver a alojamientos":{"en":"Back to stays","de":"Zurück zu Unterkünften"},"Reserva":{"en":"Booking","de":"Buchung"},"Anticipo":{"en":"Deposit","de":"Anzahlung"},"Cancelación":{"en":"Cancellation","de":"Stornierung"},"Devolución":{"en":"Refund","de":"Erstattung"},"Renta de motos":{"en":"Motorbike rental","de":"Motorradverleih"},"Horario de barcos a Ometepe":{"en":"Ferry schedule to Ometepe","de":"Fährfahrplan nach Ometepe"},"Elegir ruta":{"en":"Choose route","de":"Route auswählen"},"Consultar horario":{"en":"Check schedule","de":"Fahrplan ansehen"},"Guías de viaje":{"en":"Travel guides","de":"Reiseführer"},"Guías turísticos":{"en":"Tour guides","de":"Reiseleiter"},"Ver guía":{"en":"View guide","de":"Reiseführer ansehen"},"Precio":{"en":"Price","de":"Preis"},"Próximamente":{"en":"Coming soon","de":"Demnächst"},"Más información":{"en":"More information","de":"Weitere Informationen"},"Blog de viaje":{"en":"Travel blog","de":"Reiseblog"},"Tipo de viaje":{"en":"Trip type","de":"Reiseart"},"Aventura":{"en":"Adventure","de":"Abenteuer"},"Familia":{"en":"Family","de":"Familie"},"Pareja":{"en":"Couple","de":"Paar"},"Galería":{"en":"Gallery","de":"Galerie"},"Correo electrónico":{"en":"Email address","de":"E-Mail-Adresse"},"WhatsApp o teléfono":{"en":"WhatsApp or phone","de":"WhatsApp oder Telefon"},"Tipo de negocio":{"en":"Business type","de":"Unternehmensart"},"Mensaje":{"en":"Message","de":"Nachricht"},"Cerrar sesión":{"en":"Sign out","de":"Abmelden"},"Adultos":{"en":"Adults","de":"Erwachsene"},"Niños":{"en":"Children","de":"Kinder"},"Horario preferido":{"en":"Preferred time","de":"Bevorzugte Uhrzeit"},"Sin preferencia":{"en":"No preference","de":"Keine Präferenz"},"Mañana":{"en":"Morning","de":"Vormittag"},"Tarde":{"en":"Afternoon","de":"Nachmittag"},"Nombre completo":{"en":"Full name","de":"Vollständiger Name"},"País de origen":{"en":"Country of origin","de":"Herkunftsland"},"Comentarios (opcional)":{"en":"Comments (optional)","de":"Anmerkungen (optional)"},"Servicio":{"en":"Service","de":"Leistung"},"Fechas":{"en":"Dates","de":"Reisedaten"},"Habitación":{"en":"Room","de":"Zimmer"},"Nombre":{"en":"Name","de":"Name"},"Correo":{"en":"Email","de":"E-Mail"},"País":{"en":"Country","de":"Land"},"Notas":{"en":"Notes","de":"Notizen"},"Atrás":{"en":"Back","de":"Zurück"},"Siguiente":{"en":"Next","de":"Weiter"},"Información legal":{"en":"Legal information","de":"Rechtliche Informationen"},"Tu privacidad importa":{"en":"Your privacy matters","de":"Deine Privatsphäre ist wichtig"},"Solo necesarias":{"en":"Necessary only","de":"Nur notwendige"},"Aceptar analíticas":{"en":"Accept analytics","de":"Analyse akzeptieren"},"Explorar":{"en":"Explore","de":"Entdecken"},"Horario de barcos":{"en":"Ferry schedule","de":"Fährfahrplan"}};
Object.assign(uiTranslations,{"Cargando catálogo…":{"en":"Loading catalog…","de":"Katalog wird geladen…"},"El catálogo no está disponible":{"en":"Catalog unavailable","de":"Katalog nicht verfügbar"},"Esta ficha ya no está disponible":{"en":"This listing is no longer available","de":"Dieser Eintrag ist nicht mehr verfügbar"},"Todavía no hay publicaciones en esta sección":{"en":"No listings in this section yet","de":"Noch keine Einträge in diesem Bereich"},"Página no encontrada":{"en":"Page not found","de":"Seite nicht gefunden"},"Volver a intentar":{"en":"Try again","de":"Erneut versuchen"},"Volver al catálogo":{"en":"Back to catalog","de":"Zurück zum Katalog"},"Volver al inicio":{"en":"Back to home","de":"Zurück zur Startseite"},"Consulta las próximas salidas hacia Ometepe (Moyogalpa o San José del Sur) y hacia Puerto San Jorge antes de organizar tu llegada o regreso.":{"en":"Check upcoming departures to Ometepe (Moyogalpa or San José del Sur) and Puerto San Jorge before planning your arrival or return.","de":"Prüfe die nächsten Abfahrten nach Ometepe (Moyogalpa oder San José del Sur) und Puerto San Jorge vor deiner An- oder Rückreise."},"No solo visites Ometepe. Vívela.":{"en":"Don't just visit Ometepe. Experience it.","de":"Besuche Ometepe nicht nur. Erlebe die Insel."},"Cotizar experiencia":{"en":"Request an experience quote","de":"Angebot für ein Erlebnis anfragen"},"Encuentra dónde quedarte según tu ruta, presupuesto y estilo de viaje":{"en":"Find a stay that suits your route, budget and travel style","de":"Finde eine Unterkunft passend zu deiner Route, deinem Budget und Reisestil"},"Encuentra el lugar ideal para dormir en la isla":{"en":"Find the perfect place to stay on the island","de":"Finde die ideale Unterkunft auf der Insel"},"Apoya a Ometepe Travel":{"en":"Support Ometepe Travel","de":"Unterstütze Ometepe Travel"},"Donar":{"en":"Donate","de":"Spenden"},"Reseña":{"en":"Rating","de":"Bewertung"},"Consultar disponibilidad para mis fechas":{"en":"Check availability for my dates","de":"Verfügbarkeit für meine Reisedaten prüfen"},"Comodidades y vistas":{"en":"Amenities and views","de":"Ausstattung und Aussicht"},"Habitaciones del alojamiento":{"en":"Rooms","de":"Zimmer der Unterkunft"},"Políticas del alojamiento":{"en":"Property policies","de":"Unterkunftsrichtlinien"},"Mascotas y niños":{"en":"Pets and children","de":"Haustiere und Kinder"},"Renta de motos en Ometepe":{"en":"Motorbike rental in Ometepe","de":"Motorradverleih auf Ometepe"},"Muévete por la isla con libertad":{"en":"Explore the island freely","de":"Erkunde die Insel auf eigene Faust"},"Ferries y lanchas hacia Isla de Ometepe":{"en":"Ferries and boats to Ometepe Island","de":"Fähren und Boote zur Insel Ometepe"},"Contactos de reservación":{"en":"Booking contacts","de":"Buchungskontakte"},"Recomendación":{"en":"Recommendation","de":"Empfehlung"},"Horarios de buses y tarifas para moverse en Ometepe":{"en":"Bus schedules and fares around Ometepe","de":"Busfahrpläne und Fahrpreise auf Ometepe"},"Tarifa:":{"en":"Fare:","de":"Fahrpreis:"},"Escribir por WhatsApp":{"en":"Message on WhatsApp","de":"Per WhatsApp schreiben"},"Elige tu forma de vivir Ometepe":{"en":"Choose how to experience Ometepe","de":"Entscheide, wie du Ometepe erleben möchtest"},"Destinos en Ometepe":{"en":"Destinations in Ometepe","de":"Reiseziele auf Ometepe"},"Lugares que vale la pena visitar":{"en":"Places worth visiting","de":"Sehenswerte Orte"},"Experiencia local":{"en":"Local experience","de":"Lokales Erlebnis"},"Cotización personalizada":{"en":"Personalized quote","de":"Individuelles Angebot"},"Antes de cotizar":{"en":"Before requesting a quote","de":"Vor der Angebotsanfrage"},"Punto de encuentro":{"en":"Meeting point","de":"Treffpunkt"},"Confirmación":{"en":"Confirmation","de":"Bestätigung"},"Consejos para planificar tu visita":{"en":"Tips for planning your visit","de":"Tipps für deine Reiseplanung"},"Consultar los horarios de barcos":{"en":"Check ferry schedules","de":"Fährfahrpläne ansehen"},"Asistente de viaje para Ometepe":{"en":"Ometepe trip planner","de":"Reiseplaner für Ometepe"},"Ometepe en imágenes":{"en":"Ometepe in pictures","de":"Ometepe in Bildern"},"Viaja informado":{"en":"Stay informed","de":"Gut informiert reisen"},"Alianzas, soporte y comunicación":{"en":"Partnerships, support and communication","de":"Partnerschaften, Support und Kontakt"},"Acceso para viajeros":{"en":"Traveler access","de":"Reisezugang"},"Consulta tus viajes sin contraseña":{"en":"Access your trips without a password","de":"Greife ohne Passwort auf deine Reisen zu"},"Revisa tu correo":{"en":"Check your email","de":"Prüfe deine E-Mails"},"Recibir enlace de acceso":{"en":"Receive sign-in link","de":"Anmeldelink erhalten"},"Área del viajero":{"en":"Traveler area","de":"Reisebereich"},"Aún no tienes solicitudes":{"en":"You have no requests yet","de":"Du hast noch keine Anfragen"},"Explorar alojamientos":{"en":"Explore stays","de":"Unterkünfte entdecken"},"Solicitud enviada":{"en":"Request sent","de":"Anfrage gesendet"},"Acceder a Mis viajes":{"en":"Access My trips","de":"Meine Reisen öffnen"},"¿Qué estás buscando?":{"en":"What are you looking for?","de":"Was suchst du?"},"Habitación de tu interés (opcional)":{"en":"Preferred room (optional)","de":"Gewünschtes Zimmer (optional)"},"Cualquiera / no estoy seguro":{"en":"Any / not sure","de":"Beliebig / noch unsicher"},"Cuento con licencia de conducir válida":{"en":"I have a valid driving license","de":"Ich habe einen gültigen Führerschein"},"Cualquier horario":{"en":"Any time","de":"Beliebige Uhrzeit"},"Tus datos de contacto":{"en":"Your contact details","de":"Deine Kontaktdaten"},"WhatsApp con código de país":{"en":"WhatsApp with country code","de":"WhatsApp mit Landesvorwahl"},"Revisa tu solicitud":{"en":"Review your request","de":"Prüfe deine Anfrage"},"Licencia":{"en":"License","de":"Führerschein"},"Horario":{"en":"Time","de":"Uhrzeit"},"Plato elegido":{"en":"Selected dish","de":"Ausgewähltes Gericht"},"Ver transporte terrestre":{"en":"View ground transport","de":"Landverkehr ansehen"},"Hora de Nicaragua":{"en":"Nicaragua time","de":"Ortszeit Nicaragua"},"Consulta con el operador":{"en":"Check with the operator","de":"Beim Betreiber nachfragen"},"Confirmado":{"en":"Confirmed","de":"Bestätigt"}});
Object.assign(uiTranslations,{"Elige una ruta para consultar sus salidas, embarcaciones y contactos de referencia. Los horarios pueden cambiar por clima, temporada o disposición del puerto.":{"en":"Choose a route to view departures, vessels and contact information. Schedules may change due to weather, season or port authorities' decisions.","de":"Wähle eine Route, um Abfahrten, Schiffe und Kontaktdaten anzuzeigen. Fahrpläne können sich aufgrund des Wetters, der Saison oder behördlicher Anordnungen ändern."},"Administración Ometepe Travel":{"en":"Ometepe Travel administration","de":"Ometepe Travel Verwaltung"},"Operador":{"en":"Operator","de":"Betreiber"},"Teléfono por confirmar":{"en":"Phone number to be confirmed","de":"Telefonnummer noch nicht bestätigt"},"Llegar 40 minutos antes. Si viajas con vehículo, consulta disponibilidad con anticipación.":{"en":"Arrive 40 minutes early. If traveling with a vehicle, check availability in advance.","de":"Sei 40 Minuten vor Abfahrt da. Wenn du mit einem Fahrzeug reist, erkundige dich vorab nach der Verfügbarkeit."},"Importante: el ferry Rey del Cocibolca y la Gran Sultana arriban en Puerto San José del Sur. Horarios sujetos a cambios; confirma por teléfono o en taquilla.":{"en":"Important: Rey del Cocibolca and Gran Sultana ferries arrive at Puerto San José del Sur. Schedules are subject to change; confirm by phone or at the ticket office.","de":"Wichtig: Die Fähren Rey del Cocibolca und Gran Sultana legen in Puerto San José del Sur an. Fahrplanänderungen sind möglich; bitte telefonisch oder am Ticketschalter bestätigen."},"Recibe alertas de horario":{"en":"Get schedule alerts","de":"Fahrplanmeldungen erhalten"},"Suscríbete para recibir avisos cuando haya cambios importantes en barcos, ferries o transporte.":{"en":"Subscribe to receive updates about important changes to boats, ferries or transport.","de":"Abonniere Benachrichtigungen über wichtige Änderungen bei Fähren, Booten und Verkehrsmitteln."},"Información práctica para conectar Moyogalpa, Altagracia, Balgüe, Mérida, San José del Sur y otros puntos de la isla. Los horarios son aproximados y pueden variar.":{"en":"Practical information for traveling between Moyogalpa, Altagracia, Balgüe, Mérida, San José del Sur and other parts of the island. Times are approximate and may vary.","de":"Praktische Informationen für Fahrten zwischen Moyogalpa, Altagracia, Balgüe, Mérida, San José del Sur und anderen Orten der Insel. Die Fahrzeiten sind ungefähre Angaben und können variieren."},"Días por confirmar":{"en":"Days to be confirmed","de":"Verkehrstage noch nicht bestätigt"},"Revisado:":{"en":"Reviewed:","de":"Geprüft:"},"Si esta guía te ha sido útil para planificar tu viaje, considera apoyar el proyecto con una donación.":{"en":"If this guide helped you plan your trip, consider supporting the project with a donation.","de":"Wenn dir dieser Reiseführer bei der Planung geholfen hat, kannst du das Projekt mit einer Spende unterstützen."},"No pudimos guardar tu correo. Intenta de nuevo.":{"en":"We couldn't save your email. Please try again.","de":"Deine E-Mail-Adresse konnte nicht gespeichert werden. Bitte versuche es erneut."},"Recibe novedades de Ometepe":{"en":"Get updates from Ometepe","de":"Neuigkeiten aus Ometepe erhalten"},"Déjanos tu correo para recibir guías, eventos y avisos útiles para planificar tu viaje.":{"en":"Enter your email to receive guides, events and useful travel updates.","de":"Gib deine E-Mail-Adresse ein, um Reiseführer, Veranstaltungstipps und nützliche Reiseinformationen zu erhalten."},"Lunes":{"en":"Monday","de":"Montag"},"Martes":{"en":"Tuesday","de":"Dienstag"},"Miércoles":{"en":"Wednesday","de":"Mittwoch"},"Jueves":{"en":"Thursday","de":"Donnerstag"},"Viernes":{"en":"Friday","de":"Freitag"},"Sábado":{"en":"Saturday","de":"Samstag"},"Domingo":{"en":"Sunday","de":"Sonntag"},"Todos los días":{"en":"Every day","de":"Täglich"},"Bus":{"en":"Bus","de":"Bus"},"Taxi":{"en":"Taxi","de":"Taxi"},"Información":{"en":"Information","de":"Informationen"},"Privacidad":{"en":"Privacy","de":"Datenschutz"},"Términos y cancelaciones":{"en":"Terms and cancellations","de":"Bedingungen und Stornierungen"},"Política de cookies":{"en":"Cookie policy","de":"Cookie-Richtlinie"},"Preferencias de cookies":{"en":"Cookie preferences","de":"Cookie-Einstellungen"},"Guía local para planificar viajes a Isla de Ometepe: hoteles, barcos, transporte, actividades, eventos y experiencias.":{"en":"Local guide to planning trips to Ometepe Island: hotels, ferries, transport, activities, events and experiences.","de":"Lokaler Reiseführer für die Insel Ometepe: Hotels, Fähren, Verkehrsmittel, Aktivitäten, Veranstaltungen und Erlebnisse."}});
function initialLanguage(){try{const saved=localStorage.getItem('ot-language');if(txt[saved])return saved}catch{}const browser=(navigator.language||'es').slice(0,2);return txt[browser]?browser:'es'}
let currentLanguage=initialLanguage();
function tr(value){return uiTranslations[value]?.[currentLanguage]||value}
function LanguagePicker({lang,onLanguage}){return <label className="ot-language"><Globe2 size={17}/><select aria-label="Language / Idioma / Sprache" value={lang} onChange={e=>onLanguage(e.target.value)}><option value="es" label="ES">Español</option><option value="en" label="EN">English</option><option value="de" label="DE">Deutsch</option></select></label>}
function usePath(){const current=()=>location.pathname+location.search;const[p,setP]=useState(current());useEffect(()=>{const f=()=>setP(current());addEventListener('popstate',f);return()=>removeEventListener('popstate',f)},[]);return[p,(path)=>{history.pushState({},'',path);setP(path);scrollTo({top:0,behavior:'smooth'})}]}

function formatTime12(value){
  if(!/^\d{1,2}:\d{2}$/.test(String(value))) return value;
  const [hh,mm]=String(value).split(':').map(Number);
  const period=hh>=12?'PM':'AM';
  const h=hh%12||12;
  return `${h}:${String(mm).padStart(2,'0')} ${period}`;
}
function initTracking(){
  // Los scripts de terceros (GTM, Facebook Pixel, Clarity) no son
  // necesarios para el primer pintado de la página, así que se cargan
  // después del evento "load" en vez de apenas monta la app — esto reduce
  // el bloqueo del hilo principal durante la carga inicial.
  if(document.readyState==='complete'){
    setTimeout(initExternalAnalytics,1);
  }else{
    window.addEventListener('load',()=>setTimeout(initExternalAnalytics,1),{once:true});
  }
}
function trackEvent(name,params={}){trackBusinessEvent(name,params)}

function trackPage(path){trackPageView(path)}

function useBenefits(targetType='accommodation'){
  const fallback=useMemo(()=>DATA.benefits.filter(b=>b.active!==false&&b.target_type===targetType),[targetType]);
  const[benefits,setBenefits]=useState(fallback);
  useEffect(()=>{let mounted=true;getActiveBenefits(targetType).then(rows=>{if(mounted&&Array.isArray(rows)&&rows.length)setBenefits(rows)});return()=>{mounted=false}},[targetType]);
  return benefits;
}
function findBenefit(benefits,targetType,slug){return benefits.find(b=>b.active!==false&&b.target_type===targetType&&(b.target_slug===slug||b.applies_to_all));}
function BenefitRibbon({benefit,targetSlug,compact=false}){
  if(!benefit)return null;
  const label=benefit.badge_text||'Beneficio exclusivo';
  const title=benefit.title||benefit.description||'Beneficio disponible';
  const desc=benefit.description||'Este alojamiento tiene un beneficio especial al solicitar desde Ometepe Travel.';
  return <button type="button" className={compact?'benefit-ribbon compact':'benefit-ribbon'} onClick={(e)=>{e.stopPropagation();trackEvent('ViewBenefit',{slug:targetSlug,benefit:title})}} aria-label={`${label}: ${title}`}>
    <span>🎁 {label}</span>
    <i className="benefit-popover"><b>{title}</b><small>{desc}</small></i>
  </button>
}
function BenefitDetail({benefit,targetSlug}){
  if(!benefit)return null;
  return <div className="benefit-detail">
    <div><span>🎁 Beneficio Ometepe Travel</span><h3>{benefit.title}</h3><p>{benefit.description}</p></div>
    <button className="btn small" onClick={()=>trackEvent('ViewBenefitDetail',{slug:targetSlug,benefit:benefit.title})}>Ver beneficio</button>
  </div>
}

const EXPERIENCE_ICONS={Mountain,Flame,Footprints,Waves,Fish,Palmtree,TreePine,Utensils,Music,Landmark,Bike,Users,Camera,Sun,Tent,Compass};
function getRequestDefaults(){
  const q=new URLSearchParams(location.search);
  const hotel=q.get('hotel');
  const room=q.get('room');
  const moto=q.get('moto');
  const exp=q.get('experience')||q.get('actividad');
  const service=q.get('service');
  let label=service||'Alojamiento o servicio de interés';
  let type='General';
  if(hotel){const h=DATA.hotels.find(x=>x.slug===hotel);label=h?`Alojamiento: ${h.name}`:`Alojamiento: ${hotel}`;type='Alojamiento'}
  if(room){label+=` · Habitación: ${room}`}
  if(moto){const m=DATA.motos.find(x=>x.slug===moto);label=m?`Renta de moto: ${m.name}`:`Renta de moto: ${moto}`;type='Moto'}
  if(exp){const e=DATA.experiences.find(x=>x.slug===exp);label=e?`Experiencia: ${e.name}`:`Experiencia: ${exp}`;type='Experiencia'}
  return {label,type,slug:hotel||moto||exp||service||null,checkin:q.get('checkin')||'',checkout:q.get('checkout')||'',adults:q.get('adults')||''};
}

function routeWeatherSummary(routes){
  const entries=DATA.ferry.filter(row=>[routes].flat().includes(row.route));
  const report=entries.find(row=>row.weatherStatus==='cancelled') || entries.find(row=>row.weatherStatus==='delay') || entries.find(row=>row.weatherStatus==='unknown') || entries[0];
  return {status:report?.weatherStatus || 'unknown', note:report?.weatherNote, source:report?.source, updated:report?.updatedAt};
}
function nextDeparture(routes) {
  const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Managua',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());
  const minutes=time=>Number(time.slice(0,2))*60+Number(time.slice(3,5));
  const weekdays=['dom','lun','mar','mie','jue','vie','sab'];
  const weekday=new Intl.DateTimeFormat('es-NI',{timeZone:'America/Managua',weekday:'short'}).format(new Date()).normalize('NFD').replace(/[\u0300-\u036f]/g,'').slice(0,3);
  const today=weekdays.indexOf(weekday);
  const departures=DATA.ferry.flatMap(row=>{
    if(!routes.includes(row.route)||row.weatherStatus==='cancelled'||!/^\d{2}:\d{2}$/.test(row.time))return [];
    const days=row.days.map(day=>String(day).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').slice(0,3));
    for(let offset=0;offset<=7;offset++){
      const wait=offset*1440+minutes(row.time)-minutes(clock);
      if(wait>=0 && days.includes(weekdays[(today+offset)%7]))return [{...row,wait}];
    }
    return [];
  }).sort((a,b)=>a.wait-b.wait);
  const next=departures[0];
  return next && {...next,h:Math.floor(next.wait/60),m:next.wait%60};
}
function useMinuteClock(){
  const [,tick]=useState(0);
  useEffect(()=>{const id=setInterval(()=>tick(n=>n+1),60000);return ()=>clearInterval(id)},[]);
}
function setSeo(title,desc,schema=null,image=null){useEffect(()=>{const img=image||DATA.settings.og||'/RO.png';applySeo({title,description:desc,canonical:location.origin+location.pathname,image:img,schema:schema||touristDestinationSchema({title,description:desc,url:location.origin+location.pathname,image:img})})},[title,desc,image,DATA.settings.og])}
function App(){const[lang,setLang]=useState(initialLanguage);currentLanguage=lang;useEffect(()=>{document.documentElement.lang=lang;try{localStorage.setItem('ot-language',lang)}catch{}},[lang]);const[path,go]=usePath();const[menu,setMenu]=useState(false);const[guestSession,setGuestSession]=useState(null);const[authReady,setAuthReady]=useState(!hasSupabase);const[,bumpLive]=useState(0);useEffect(()=>{initTracking()},[]);useEffect(()=>{let active=true;getGuestSession().then(s=>{if(active)setGuestSession(s)}).catch(()=>{}).finally(()=>{if(active)setAuthReady(true)});const stop=onGuestAuthChange(s=>{setGuestSession(s);setAuthReady(true)});return()=>{active=false;stop()}},[]);useEffect(()=>{let active=true;const jobs={hotels:fetchLiveHotels,motos:fetchLiveMotorcycles,experiences:fetchLiveExperiences,events:fetchLiveEvents,posts:fetchLiveBlogPosts,ferry:fetchLiveFerrySchedules,transport:fetchLiveLandTransport,gallery:fetchLiveGallery,tourGuides:fetchLiveTourGuides,boatOperators:fetchLiveBoatOperators,destinations:fetchLiveDestinations,guides:fetchLiveTravelGuides};const tasks=Object.entries(jobs).map(async ([key,fetcher])=>{try{const rows=await fetcher();if(!active)return;if(!Array.isArray(rows))throw Error('Catalog unavailable');DATA[key]=key==='experiences'?rows.map(e=>({...e,icon:EXPERIENCE_ICONS[e.iconName]||Compass})):rows;catalogErrors.delete(key)}catch{if(active)catalogErrors.add(key)}finally{if(active){catalogReady.add(key);bumpLive(x=>x+1)}}});fetchSiteSettings().then(settings=>{if(!active||!settings)return;Object.assign(DATA.settings,Object.fromEntries(Object.entries(settings).filter(([,v])=>v)));if(settings.favicon){const icon=document.querySelector('link[rel="icon"]')||document.head.appendChild(document.createElement('link'));icon.rel='icon';icon.href=settings.favicon}if(settings.heroImageUrl){DATA.hero.fallback=settings.heroImageUrl;try{localStorage.setItem('ro_hero_image',settings.heroImageUrl)}catch{}}if(settings.heroVideoUrl)DATA.hero.video=settings.heroVideoUrl;bumpLive(x=>x+1)}).catch(()=>{});Promise.allSettled(tasks).then(()=>{if(active){setLiveReady(true);bumpLive(x=>x+1)}});return()=>{active=false}},[]);useEffect(()=>{trackPage(path)},[path]);useEffect(()=>{const c=path.split('?')[0].split('#')[0].replace(/^\//,'').replace(/\/$/,'')||'inicio';document.body.classList.toggle('ro-has-sticky-cta',c.startsWith('hotel/'))},[path]);const L=txt[lang];const clean=path.split('?')[0].split('#')[0].replace(/^\//,'').replace(/\/$/,'')||'inicio';const nav=p=>{go(p);setMenu(false)};return <><Nav lang={lang} onLanguage={setLang} L={L} go={nav} menu={menu} setMenu={setMenu} session={guestSession}/><MobileIsland lang={lang} onLanguage={setLang} L={L} go={nav} session={guestSession}/><main><Router clean={clean} L={L} go={nav} session={guestSession} authReady={authReady}/></main><Footer L={L} go={nav} session={guestSession}/></>}
function Router({clean,L,go,session,authReady}){
  const [section,slug] = clean.split('/');
  const collections = {hoteles:'hotels',favoritos:'hotels',hotel:'hotels',motos:'motos',moto:'motos',
    actividades:'experiences',experiencias:'experiences',actividad:'experiences',experiencia:'experiences',
    destinos:'destinations',destino:'destinations',guias:'guides',guia:'guides',blog:'posts',
    eventos:'events','eventos-y-promociones':'events',evento:'events','horario-barcos':'ferry','transporte-terrestre':'transport'};
  const listings={hotels:'hoteles',motos:'motos',experiences:'actividades',destinations:'destinos',guides:'guias',events:'eventos',posts:'blog'};
  const query=new URLSearchParams(location.search);
  const requested=section==='reservar' && ['hotel','moto','experience','actividad'].find(k=>query.has(k));
  const collection=collections[requested || section] || (requested==='experience'?'experiences':null);
  if(collection){
    const catalog=DATA[collection];
    const target=requested ? query.get(requested) : slug;
    if(!catalogReady.has(collection)) return <CatalogLoading/>;
    if(catalogErrors.has(collection) && !(section==='guias' && DATA.tourGuides.length)) return <StatusPage title="El catálogo no está disponible" retry/>;
    if(target && !catalog.some(row=>row.slug===target)) return <StatusPage title="Esta ficha ya no está disponible" back={listings[collection]}/>;
    if(!catalog.length && !['ferry','guides'].includes(collection)) return <StatusPage title="Todavía no hay publicaciones en esta sección"/>;
  }
  if(clean==='privacidad')return <LegalPage type="privacy"/>;if(clean==='terminos')return <LegalPage type="terms"/>;if(clean==='cookies')return <LegalPage type="cookies"/>;if(clean==='iniciar-sesion')return <GuestLogin session={session} go={go}/>;if(clean==='mis-viajes')return <MyTrips session={session} authReady={authReady} go={go}/>;if(clean==='hoteles'||clean==='favoritos')return <Hotels L={L} go={go}/>;if(clean.startsWith('hotel/'))return <HotelDetail slug={clean.split('/')[1]} L={L} go={go}/>;if(clean==='motos')return <Motos L={L} go={go}/>;if(clean.startsWith('moto/'))return <MotoDetail slug={clean.split('/')[1]} L={L} go={go}/>;if(clean==='horario-barcos')return <SchedulePage L={L}/>;if(clean==='transporte-terrestre')return <Transport L={L}/>;if(clean==='guias')return <Guides L={L} go={go}/>;if(clean.startsWith('guia/'))return <GuideDetail slug={clean.split('/')[1]} go={go}/>;if(clean==='destinos')return <Destinations go={go}/>;if(clean.startsWith('destino/'))return <GenericDetail kind="Destino" item={DATA.destinations.find(x=>x.slug===clean.split('/')[1])}/>;if(clean==='actividades'||clean==='experiencias')return <Activities L={L} go={go}/>;if(clean.startsWith('actividad/')||clean.startsWith('experiencia/'))return <ExperienceDetail slug={clean.split('/')[1]} go={go}/>;if(clean==='eventos'||clean==='eventos-y-promociones')return <Events go={go}/>;if(clean.startsWith('evento/'))return <EventDetail slug={clean.split('/')[1]} go={go}/>;if(clean==='blog')return <Blog go={go}/>;if(clean.startsWith('blog/'))return <Post slug={clean.split('/')[1]} L={L}/>;if(clean==='contacto')return <Contact L={L}/>;if(clean==='reservar')return <ReservePage L={L} session={session} go={go}/>;return clean==='inicio'?<Home L={L} go={go}/>:<StatusPage title="Página no encontrada"/>}
function CatalogLoading(){return <section className="page white" aria-busy="true" aria-label={tr('Cargando catálogo…')}><div className="ot-loading-grid">{Array.from({length:6},(_,i)=><div className="ot-loading-card" key={i}><div/><span/><span/></div>)}</div></section>}
function StatusPage({title, back, retry}) {
  title=tr(title);
  setSeo(title+' | Ometepe Travel',title);
  return <section className="page white"><h1>{title}</h1>{retry&&<button className="btn" onClick={()=>location.reload()}>{tr("Volver a intentar")}</button>} <a href={'/'+(back||'')}>{tr(back?'Volver al catálogo':'Volver al inicio')}</a></section>;
}
const navigation = [
  ['Inicio','/'],['Alojamientos','/hoteles'],['Motos','/motos'],
  ['Horarios y transporte',[['Barcos','/horario-barcos'],['Transporte terrestre','/transporte-terrestre']]],
  ['Experiencias',[['Guías','/guias'],['Destinos','/destinos'],['Actividades','/actividades'],['Blog','/blog']]],
  ['Eventos y promociones','/eventos-y-promociones'],['Contacto','/contacto']
];
function Nav({session,lang,onLanguage}){
  const [open,setOpen]=useState('');
  const nav=React.useRef(null);
  useEffect(()=>{
    if(!open)return;
    const close=e=>{if(!nav.current?.contains(e.target))setOpen('')};
    document.addEventListener('pointerdown',close);
    return ()=>document.removeEventListener('pointerdown',close);
  },[open]);
  return <header className="nav">
    <a className="brand" href="/"><img src={DATA.settings.logo||'/RO.png'} alt=""/><span><b>{DATA.settings.brand}</b><small>{tr("Planifica tu viaje")}</small></span></a>
    <nav ref={nav} aria-label="Principal" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen('')}} onKeyDown={e=>{
      if(e.key==='Escape'){nav.current.querySelector('[aria-expanded="true"]')?.focus();setOpen('')}
    }}>{navigation.map(([name,destination])=>typeof destination==='string'
      ? <a href={destination} key={name}>{tr(name)}</a>
      : <div className="nav-group" key={name}><button aria-expanded={open===name} onClick={()=>setOpen(open===name?'':name)}>{tr(name)}<ChevronDown size={15}/></button>
        {open===name&&<div className="nav-submenu">{destination.map(([label,url])=><a href={url} key={url}>{tr(label)}</a>)}</div>}</div>)}</nav>
  <LanguagePicker lang={lang} onLanguage={onLanguage}/></header>;
}
function MobileIsland({session,lang,onLanguage}){
  const [open,setOpen]=useState(false);
  const trigger=React.useRef(null);
  useEffect(()=>{
    document.body.classList.toggle('mobile-menu-open',open);
    function escape(e){if(e.key==='Escape'){setOpen(false);trigger.current?.focus()}}
    document.addEventListener('keydown',escape);
    return ()=>{document.body.classList.remove('mobile-menu-open');document.removeEventListener('keydown',escape)};
  },[open]);
  const links=navigation.flatMap(([name,dest])=>typeof dest==='string'?[[name,dest]]:dest);
  return <div className={'mobile-island'+(open?' open':'')}><button ref={trigger} type="button" className="island-trigger" aria-expanded={open} aria-controls="mobile-navigation" onClick={()=>setOpen(v=>!v)}><img src={DATA.settings.logo||'/RO.png'} alt=""/>{tr(open?'Cerrar':'Menú')}</button>{open&&<><div className="island-backdrop" onClick={()=>setOpen(false)}></div><nav id="mobile-navigation" className="island-panel" aria-label="Navegación móvil">{[...links,session?['Mis viajes','/mis-viajes']:['Iniciar sesión','/iniciar-sesion']].map(([name,url])=><a href={url} key={url} aria-current={location.pathname===url?'page':undefined} onClick={()=>setOpen(false)}>{tr(name)}</a>)}<LanguagePicker lang={lang} onLanguage={onLanguage}/></nav></>}</div>;
}
function SubscribePrompt({section='general',title='Recibe novedades de Ometepe',text='Déjanos tu correo para recibir guías, eventos y avisos útiles para planificar tu viaje.'}){const[show,setShow]=useState(false);const[done,setDone]=useState(false);const[email,setEmail]=useState('');const[sending,setSending]=useState(false);const[err,setErr]=useState(false);const promptKey='ro-sub-prompt-seen-at';useEffect(()=>{const lastSeen=Number(localStorage.getItem(promptKey)||0);const thirtyDays=30*24*60*60*1000;if(lastSeen&&Date.now()-lastSeen<thirtyDays)return;const t=setTimeout(()=>{localStorage.setItem(promptKey,String(Date.now()));setShow(true)},15000);return()=>clearTimeout(t)},[]);if(!show||done)return null;const save=async(e)=>{e.preventDefault();setSending(true);setErr(false);try{await subscribeNewsletter({email,interest:section,source:section});localStorage.setItem(promptKey,String(Date.now()));trackEvent('newsletter_signup',{section});setDone(true)}catch{setErr(true)}finally{setSending(false)}};return <div className="sub-alert"><button className="sub-close" aria-label="Cerrar suscripción" onClick={()=>setShow(false)}>×</button><div><Bell/><b>{title}</b><p>{text}</p></div><form onSubmit={save}><input required aria-label="Correo electrónico" placeholder="Tu correo" type="email" value={email} onChange={e=>setEmail(e.target.value)}/><button disabled={sending}>{sending?'Enviando…':'Suscribirme'}</button></form>{err&&<small style={{color:'var(--red)',display:'block',marginTop:'8px'}}>{tr("No pudimos guardar tu correo. Intenta de nuevo.")}</small>}</div>}

function HeroSearch({L,go}){
  const[checkin,setCheckin]=useState('');
  const[checkout,setCheckout]=useState('');
  const[adults,setAdults]=useState('2');
  const submit=e=>{
    e.preventDefault();
    if(checkin && checkout && checkout<=checkin){e.currentTarget.querySelectorAll('input')[1].setCustomValidity('Elige una salida posterior a la llegada.');e.currentTarget.reportValidity();return}
    trackEvent('HomeSearch' ,{checkin,checkout,adults});
    const params=new URLSearchParams();
    if(checkin)params.set('checkin',checkin);
    if(checkout)params.set('checkout',checkout);
    if(adults)params.set('adults',adults);
    go('/hoteles'+(params.toString()?'?'+params.toString():''));
  };
  return <form onChange={e=>e.currentTarget.querySelectorAll('input')[1].setCustomValidity('')} className="search hero-search" onSubmit={submit}>
    <label className="hero-search-field"><span>{tr("Llegada")}</span><input type="date" min={todayNI()} value={checkin} onChange={e=>setCheckin(e.target.value)}/></label>
    <label className="hero-search-field"><span>{tr("Salida")}</span><input type="date" min={checkin||todayNI()} value={checkout} onChange={e=>setCheckout(e.target.value)}/></label>
    <label className="hero-search-field"><span>{tr("Viajeros")}</span><select value={adults} onChange={e=>setAdults(e.target.value)}>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>{pluralize(n,'viajero','viajeros')}</option>)}</select></label>
    <button type="submit">{tr("Ver alojamientos")}<ArrowUpRight size={17}/></button>
  </form>;
}
function Home({L,go}){useMinuteClock();const [reduceMotion]=useState(()=>matchMedia("(prefers-reduced-motion: reduce)").matches);setSeo(DATA.settings.seoTitle || 'Ometepe Travel | Hoteles, horarios de barcos y guía de viaje',DATA.settings.seoDescription || 'Planifica tu viaje a Isla de Ometepe con hoteles, horarios de barcos, motos, transporte, actividades, eventos y guías locales.');useLiveReady();const[heroVideoFailed,setHeroVideoFailed]=useState(false);const toOmetepe=['San Jorge → Moyogalpa','San Jorge → San José del Sur'];const toSanJorge=['Moyogalpa → San Jorge','San José del Sur → San Jorge'];const nextSJ=nextDeparture(toOmetepe);const nextOM=nextDeparture(toSanJorge);const wSJ=routeWeatherSummary(toOmetepe);const wOM=routeWeatherSummary(toSanJorge);const showHeroVideo=DATA.hero.video&&!heroVideoFailed&&!reduceMotion;return <><section className="hero">{showHeroVideo?<video className="hero-bg" autoPlay muted loop playsInline poster={DATA.hero.fallback} onError={()=>setHeroVideoFailed(true)}><source src={DATA.hero.video}/></video>:<img className="hero-bg" src={DATA.hero.fallback} alt="Isla de Ometepe, Nicaragua"/>}<div className="shade"></div><div className="hero-inner"><p className="eyebrow">{DATA.settings.brand}</p><h1>{L.hero}</h1><p>{L.heroSub}</p><div className="quick"><button onClick={()=>go('/hoteles')}><Hotel/>{L.hotels}</button><button onClick={()=>go('/horario-barcos')}><Ship/>{tr("Barcos")}</button><button onClick={()=>go('/motos')}><Bike/>{tr("Motos")}</button><button onClick={()=>go('/actividades')}><MapPin/>{tr("Qué hacer")}</button></div><HeroSearch L={L} go={go}/></div></section><section className="next green"><div><p className="eyebrow">{tr("Cruce a la isla")}</p><h2>{L.next}</h2><p>{tr("Consulta las próximas salidas hacia Ometepe (Moyogalpa o San José del Sur) y hacia Puerto San Jorge antes de organizar tu llegada o regreso.")}</p><button onClick={()=>go('/horario-barcos')} className="btn">{tr("Ver horario completo")}<ArrowUpRight size={17}/></button></div><div className="dual-next"><NextCard next={nextSJ} weather={wSJ} L={L}/><NextCard next={nextOM} weather={wOM} L={L}/></div></section><DonateBanner/><SubscribePrompt section="home" title="Planifica tu viaje con información actualizada" text="Recibe novedades de barcos, eventos y promociones para visitar Ometepe."/><Experiences go={go}/><HotelsPreview L={L} go={go}/><Planner/><DestinationsPreview go={go}/><Gallery/><Newsletter L={L}/></>}
const WEATHER_INFO={unknown:{label:'Estado sin confirmar',cls:'unknown'},normal:{label:'Zarpes con normalidad',cls:'normal'},delay:{label:'Pueden haber retrasos por clima',cls:'delay'},cancelled:{label:'Cancelado por clima hasta nuevo aviso',cls:'cancelled'}};
function NextCard({next,weather,L}){
  const w=WEATHER_INFO[weather?.status]||WEATHER_INFO.unknown;
  return <aside className={'ro-next-card '+w.cls}>
    <div className="ro-next-top"><Ship size={22}/><span className={'ro-next-badge '+w.cls}>{tr(w.label)}</span></div>
    {next?<>
      <small className="ro-next-route">{next.route}</small>
      <b className="ro-next-countdown">{String(next.h).padStart(2,'0')}h {String(next.m).padStart(2,'0')}m</b>
      <span className="ro-next-meta">{next.boat?`${next.boat} · `:''}{formatTime12(next.time)}</span>
    </>:<div className="ro-next-empty"><b>{tr("Sin próxima salida confirmada")}</b><span>{tr("Consulta el horario directamente con el operador.")}</span></div>}
    <small>{tr("Hora de Nicaragua")} · {weather.updated ? tr(weather.source||"Operador")+" · "+tr("Confirmado")+" "+new Date(weather.updated).toLocaleString(({es:"es-NI",en:"en-US",de:"de-DE"})[currentLanguage],{timeZone:"America/Managua"}) : tr("Consulta con el operador")}</small>{weather?.note&&<p className="ro-next-note">{weather.note}</p>}
    
  </aside>;
}

function ExperienceImg({src,Icon,alt=''}){
  const[broken,setBroken]=useState(!src);
  useEffect(()=>{setBroken(!src)},[src]);
  if(broken)return <div className="ro-exp-noimg"><Icon size={30}/></div>;
  return <img src={src} alt={alt||'Imagen de experiencia en Ometepe'} loading="lazy" onError={()=>setBroken(true)}/>;
}
function Experiences({go}){useLiveReady();return <section className="section white"><div className="head"><p className="eyebrow">{tr("Experiencias en Ometepe")}</p><h2>{tr("No solo visites Ometepe. Vívela.")}</h2><p>Descubre actividades auténticas para conectar con la naturaleza, la cultura y la vida local de la isla: cocina nicaragüense, kayak, senderismo, danza, museos, volcanes y mercados tradicionales. Cada experiencia se cotiza según fecha, cantidad de personas y disponibilidad del aliado local.</p></div><div className="expgrid">{DATA.experiences.map(e=>{const Icon=e.icon;return <article key={e.slug} className="ro-exp-card"><div className="ro-exp-media"><ExperienceImg src={e.img} Icon={Icon}/><span className="ro-exp-badge"><Icon size={16}/></span></div><div className="ro-exp-body"><span>{e.type}</span><b>{e.name}</b><p>{e.desc}</p><small className="mini">{e.duration} · {e.ideal}</small><div className="cardactions"><button className="btn small" onClick={()=>go?.('/reservar?experience='+e.slug)}>{tr("Cotizar experiencia")}</button><button className="btn ghost small" onClick={()=>go?.('/experiencia/'+e.slug)}>{tr("Ver detalles")}</button></div></div></article>})}</div><SouvenirSoon/></section>}
function HotelsPreview({L,go}){return <section className="section white compact"><div className="head"><p className="eyebrow">{tr("Alojamientos en Ometepe")}</p><h2>{tr("Encuentra dónde quedarte según tu ruta, presupuesto y estilo de viaje")}</h2><p>Compara hoteles, eco lodges, cabañas y opciones frente al lago en Moyogalpa, Altagracia, Santo Domingo, Balgüe y Mérida. Solicita disponibilidad sin salir de Ometepe Travel.</p></div><HotelGrid L={L} go={go}/><br/><button onClick={()=>go('/hoteles')} className="btn">{tr("Ver alojamientos")}</button></section>}
function Hotels({L,go}){setSeo('Alojamientos en Ometepe | Hoteles, cabañas y eco lodges','Encuentra alojamientos en Ometepe por zona, tipo, precio, comodidades, vistas y disponibilidad. Solicita una propuesta de reserva sin contacto directo del alojamiento.');return <section className="page white"><div className="head"><p className="eyebrow">{tr("Alojamientos en Ometepe")}</p><h1>{tr("Encuentra el lugar ideal para dormir en la isla")}</h1><p>Explora hoteles, eco lodges, cabañas y alojamientos frente al lago. Revisa habitaciones, comodidades, vistas, políticas y solicita disponibilidad con tu correo y WhatsApp.</p></div><HotelGrid L={L} go={go}/><SubscribePrompt section="alojamientos" title="Recibe ofertas de alojamientos" text="Te avisamos cuando haya nuevas opciones, promociones y disponibilidad para viajar a Ometepe."/></section>}
function pluralize(n,singular,plural){return `${n} ${n===1?singular:plural}`}
// Mini-carrusel al pasar el mouse (o al tocar en móvil), como las tarjetas de Airbnb/Booking.
function HotelMedia({images,alt}){
  const list=(images&&images.length?images:[]).filter(Boolean);
  const[i,setI]=useState(0);
  const[broken,setBroken]=useState(!list.length);
  useEffect(()=>{setBroken(!list.length)},[list.length]);
    if(broken||!list.length)return <div className="ro-hcard-noimg"><Hotel size={28}/></div>;
  return <div className="ro-hcard-carousel">
    <img src={list[i]||list[0]} alt={alt} loading="lazy" onError={()=>setBroken(true)}/>
    {list.length>1&&<div className="ro-hcard-dots">{list.map((_,d)=><span key={d} className={d===i?'active':''}></span>)}</div>}
    {list.length>1&&<button type="button" aria-label="Siguiente foto" onClick={()=>setI(x=>(x+1)%list.length)}>Siguiente foto</button>}
  </div>;
}
function DonateBanner({compact=false}){
  const url='https://www.paypal.com/ncp/payment/VBG3D57HEUUWQ';
  return <div className={'ro-donate'+(compact?' compact':'')}>
    <div className="ro-donate-icon"><Heart size={compact?20:26}/></div>
    <div className="ro-donate-text"><b>{tr("Apoya a Ometepe Travel")}</b><p>{tr("Si esta guía te ha sido útil para planificar tu viaje, considera apoyar el proyecto con una donación.")}</p></div>
    <a href={url} target="_blank" rel="noopener noreferrer" className="btn" onClick={()=>trackEvent('donate_click',{section:compact?'schedule':'home'})}>{tr("Donar")}</a>
    
  </div>;
}

function HotelSkeletonGrid(){
  return <div className="ro-hcard-grid" aria-hidden="true">{Array.from({length:4}).map((_,i)=><div className="ro-hcard ro-skel" key={i}><div className="ro-skel-media"></div><div className="ro-hcard-body"><div className="ro-skel-line" style={{width:'40%'}}></div><div className="ro-skel-line" style={{width:'80%',height:'18px'}}></div><div className="ro-skel-line" style={{width:'95%'}}></div><div className="ro-skel-line" style={{width:'60%'}}></div></div></div>)}</div>;
}
function HotelGrid({L,go}){
  const benefits=useBenefits('accommodation');
  const liveReady=useLiveReady();
  const q=useMemo(()=>new URLSearchParams(location.search),[]);
  const searchIntent=useMemo(()=>({checkin:q.get('checkin')||'',checkout:q.get('checkout')||'',adults:q.get('adults')||''}),[q]);
  const[type,setType]=useState('Todos');
  const[zone,setZone]=useState('Todas');
  const[max,setMax]=useState('');
  const[minRating,setMinRating]=useState(0);
  const[sort,setSort]=useState('destacados');
  const[amenities,setAmenities]=useState([]);
  const types=['Todos',...new Set(DATA.hotels.map(h=>h.type))];
  const zones=['Todas',...new Set(DATA.hotels.map(h=>h.zone))];
  const allAmenities=[...new Set(DATA.hotels.flatMap(h=>h.amenities||[]))].slice(0,10);
  const toggleAmenity=a=>setAmenities(prev=>prev.includes(a)?prev.filter(x=>x!==a):[...prev,a]);
  const clearFilters=()=>{setType('Todos');setZone('Todas');setMax('');setMinRating(0);setAmenities([])};
  let hotels=DATA.hotels.filter(h=>(type==='Todos'||h.type===type)&&(zone==='Todas'||h.zone===zone)&&(max==='' || (h.price!=null && h.price<=Number(max)))&&h.rating>=minRating&&amenities.every(a=>(h.amenities||[]).includes(a)));
  hotels=[...hotels].sort((a,b)=>{
    if(sort==='precio')return a.price-b.price;
    if(sort==='resena')return b.rating-a.rating;
    if(sort==='area')return a.zone.localeCompare(b.zone);
    return b.reviews-a.reviews;
  });
  const activeChips=[
    type!=='Todos'&&{key:'type',label:type,clear:()=>setType('Todos')},
    zone!=='Todas'&&{key:'zone',label:zone,clear:()=>setZone('Todas')},
    minRating>0&&{key:'rating',label:minRating+'+ reseña',clear:()=>setMinRating(0)},
    max!==''&&{key:'price',label:'Hasta $'+max,clear:()=>setMax('')},
    ...amenities.map(a=>({key:'am-'+a,label:a,clear:()=>toggleAmenity(a)})),
  ].filter(Boolean);
  const query=searchIntent.checkin||searchIntent.checkout||searchIntent.adults?'&checkin='+encodeURIComponent(searchIntent.checkin)+'&checkout='+encodeURIComponent(searchIntent.checkout)+'&adults='+encodeURIComponent(searchIntent.adults):'';
  return <>
    {(searchIntent.checkin||searchIntent.adults)&&<p className="ro-search-intent"><CalendarDays size={15}/> Fechas de consulta: {searchIntent.checkin||'fechas por confirmar'}{searchIntent.checkout?' → '+searchIntent.checkout:''}{searchIntent.adults?' · '+pluralize(+searchIntent.adults,'viajero','viajeros'):''}. Estas fechas se incluirán automáticamente al solicitar disponibilidad.</p>}
    <div className="filterbar hotel-filters" aria-label="Filtros de alojamientos">
      <SlidersHorizontal/>
      <label><span>{tr("Tipo")}</span><select value={type} onChange={e=>setType(e.target.value)}>{types.map(t=><option key={t}>{t}</option>)}</select></label>
      <label><span>{tr("Zona")}</span><select value={zone} onChange={e=>setZone(e.target.value)}>{zones.map(z=><option key={z}>{z}</option>)}</select></label>
      <label><span>{tr("Reseña")}</span><select value={minRating} onChange={e=>setMinRating(+e.target.value)}><option value="0">{tr("Todas")}</option><option value="4.5">4.5+ excelente</option><option value="4.7">4.7+ superior</option></select></label>
      <label className="price-filter"><span>{tr("Precio máximo")}</span><input type="number" min="0" placeholder="Cualquier precio" value={max} onChange={e=>setMax(e.target.value)}/></label>
      <label><span>{tr("Ordenar")}</span><select value={sort} onChange={e=>setSort(e.target.value)}><option value="destacados">{tr("Destacados")}</option><option value="precio">{tr("Menor precio")}</option><option value="resena">{tr("Mejor reseña")}</option><option value="area">{tr("Zona")}</option></select></label>
    </div>
    <div className="ro-amenities" aria-label="Filtrar por comodidades">
      <span className="ro-amenities-label">{tr("Comodidades")}</span>
      {allAmenities.map(a=><button type="button" key={a} className={'ro-amenity-chip'+(amenities.includes(a)?' active':'')} onClick={()=>toggleAmenity(a)}>{amenities.includes(a)&&<Check size={13}/>}{a}</button>)}
    </div>
    {activeChips.length>0&&<div className="ro-active-chips">
      {activeChips.map(c=><span className="ro-chip" key={c.key}>{c.label}<button type="button" aria-label={'Quitar filtro '+c.label} onClick={c.clear}><X size={12}/></button></span>)}
      <button type="button" className="ro-clear-chips" onClick={clearFilters}>{tr("Limpiar filtros")}</button>
    </div>}
    <p className="results-count">{catalogErrors.has("hotels")?"No pudimos cargar los alojamientos. ":null}{hotels.length} alojamientos encontrados. Puedes abrir cada ficha para ver habitaciones, comodidades, vistas, políticas y solicitar disponibilidad.</p>
    {(!liveReady)?<HotelSkeletonGrid/>:<div className="ro-hcard-grid">{hotels.map(h=>{const benefit=findBenefit(benefits,'accommodation',h.slug);return <article className="ro-hcard" key={h.id}>
      <div className="ro-hcard-media-wrap">
        <div className="ro-hcard-media">
          <HotelMedia images={h.images} alt={h.name}/>
          <span className="ro-hcard-type">{h.type}</span>
          {benefit&&<span className="ro-hcard-benefit" onClick={e=>{e.stopPropagation();trackEvent('ViewBenefit',{slug:h.slug,benefit:benefit.title})}}>🎁 {benefit.badge_text||'Beneficio exclusivo'}</span>}
          {h.reviewSource && h.reviews>0 && <span className="ro-hcard-rating"><Star size={13}/> {h.rating}</span>}
        </div>
      </div>
      <div className="ro-hcard-body">
        <div className="ro-hcard-top"><MapPin size={14}/><span>{h.zone}</span><i>·</i>{h.reviewSource&&<span>{h.reviews} reseñas</span>}</div>
        <h3><a href={"/hotel/"+h.slug}>{h.name}</a></h3>
        <p>{h.desc}</p>
        <div className="tags">{h.tags.slice(0,3).map(t=><small key={t}>{t}</small>)}</div>
        <div className="ro-hcard-facts"><span>{pluralize(h.rooms.length,'habitación','habitaciones')}</span><span>{h.views[0]}</span></div>
        
        <div className="ro-hcard-bottom">
          <div className="ro-hcard-price"><small>{L.from}</small><strong>{tariff(h.price,h.currency)}</strong><small>/ noche</small></div>
          <div className="ro-hcard-actions"><a href={"/hotel/"+h.slug} className="btn ghost small">{tr("Ver alojamiento")}</a><button onClick={()=>{trackEvent('AvailabilityRequestStart',{slug:h.slug,source:'card'});go('/reservar?hotel='+h.slug+query)}} className="btn small">{tr("Solicitar")}</button></div>
        </div>
        <small className="ro-trust"><Clock size={12}/>{tr("Disponibilidad sujeta a confirmación")}</small>
      </div>
    </article>})}</div>}
    
  </>}

function tariff(value,currency){return value==null ? "Consultar tarifa" : [currency || "$", value].join(" ")}
function StickyBookBar({h,go,query}){
  const[show,setShow]=useState(false);
  useEffect(()=>{
    const onScroll=()=>setShow(window.scrollY>420);
    addEventListener('scroll',onScroll,{passive:true});
    return()=>removeEventListener('scroll',onScroll);
  },[]);
  return <div className={'ro-sticky-cta'+(show?' show':'')}>
    <div><small>{'Desde'}</small><strong>{tariff(h.price,h.currency)}<span> / noche</span></strong></div>
    <button onClick={()=>{trackEvent('AvailabilityRequestStart',{slug:h.slug,source:'sticky_mobile'});go('/reservar?hotel='+h.slug+query)}} className="btn">{tr("Consultar disponibilidad para mis fechas")}</button>
  </div>;
}
function HotelDetail({slug,L,go}){useLiveReady();const benefits=useBenefits('accommodation');const h=DATA.hotels.find(x=>x.slug===slug);const benefit=findBenefit(benefits,'accommodation',h.slug);const qp=new URLSearchParams(location.search);const query=(qp.get('checkin')||qp.get('checkout')||qp.get('adults'))?'&checkin='+encodeURIComponent(qp.get('checkin')||'')+'&checkout='+encodeURIComponent(qp.get('checkout')||'')+'&adults='+encodeURIComponent(qp.get('adults')||''):'';useEffect(()=>trackEvent('ViewAccommodation',{slug:h.slug,zone:h.zone,type:h.type}),[h.slug]);setSeo(`${h.name} | Alojamiento en ${h.zone}, Ometepe`,`${h.name}: ${h.desc} Revisa habitaciones, comodidades, vistas, políticas y solicita disponibilidad en Ometepe Travel.`,null,h.img);return <section className="page white ro-hotel-detail"><button className="ro-back-link" onClick={()=>go('/hoteles')}><ChevronLeft size={16}/>{tr("Volver a alojamientos")}</button><div className="head"><p className="eyebrow">Alojamiento en {h.zone}</p><h1>{h.name}</h1><p>{h.desc}</p></div><article className="detail"><div className="ro-detail-media-wrap"><HotelMedia images={h.images} alt={h.name}/></div><div>{h.reviewSource && h.reviews>0 && <p><Star size={16}/> {h.rating} · {h.reviews} reseñas · {h.reviewSource}</p>}<p><MapPin size={16}/> {h.zone} · {h.type}</p><div className="ro-host-card"><div className="ro-host-avatar"><Users size={18}/></div><div><small>Anfitrión de este alojamiento</small><b>{h.host}</b></div></div><div className="tags">{h.tags.map(t=><small key={t}>{t}</small>)}</div><button onClick={()=>{trackEvent('AvailabilityRequestStart',{slug:h.slug,source:'detail'});go('/reservar?hotel='+h.slug+query)}} className="btn">{tr("Consultar disponibilidad para mis fechas")}</button><small className="ro-trust"><Clock size={13}/> El alojamiento confirmará las fechas y condiciones.</small></div></article><BenefitDetail benefit={benefit} targetSlug={h.slug}/><section className="hotel-section"><h2>{tr("Comodidades y vistas")}</h2><div className="featuregrid"><article><b>{tr("Comodidades")}</b><div className="tags">{h.amenities.map(a=><small key={a}>{a}</small>)}</div></article><article><b>Vistas y entorno</b><div className="tags">{h.views.map(v=><small key={v}>{v}</small>)}</div></article></div></section><section className="hotel-section"><h2>{tr("Habitaciones del alojamiento")}</h2><div className="roomgrid">{h.rooms.map(r=><article key={r.name}>{r.img&&<img className="room-photo" src={r.img} alt={r.name} loading="lazy"/>}<h3>{r.name}</h3><p>{r.type} · hasta {r.capacity} personas · {r.beds}</p><div className="tags">{r.amenities.map(a=><small key={a}>{a}</small>)}</div><div className="roombottom"><strong>Desde {tariff(r.price,h.currency)}</strong><button onClick={()=>go('/reservar?hotel='+h.slug+'&room='+encodeURIComponent(r.name)+query)} className="btn small">{tr("Solicitar")}</button></div></article>)}</div></section><section className="hotel-section"><h2>{tr("Políticas del alojamiento")}</h2><div className="policygrid"><article><b>{tr("Reserva")}</b><p>{h.policies.reservation}</p></article><article><b>{tr("Anticipo")}</b><p>{h.policies.deposit}</p></article><article><b>{tr("Cancelación")}</b><p>{h.policies.cancellation}</p></article><article><b>{tr("Devolución")}</b><p>{h.policies.refund}</p></article><article><b>Check-in / Check-out</b><p>{h.policies.checkin} · {h.policies.checkout}</p></article><article><b>{tr("Mascotas y niños")}</b><p>Mascotas: {h.policies.pets}. Niños: {h.policies.children}.</p></article></div><p className="note">Los datos de contacto del alojamiento no se muestran públicamente. La comunicación se gestiona desde Ometepe Travel para proteger el flujo de solicitud y confirmación.</p></section><StickyBookBar h={h} go={go} query={query}/></section>}
function Motos({L,go}){useLiveReady();setSeo('Renta de motos en Ometepe | Ometepe Travel','Opciones de scooter, motocicleta y cuatrimoto para recorrer Isla de Ometepe con libertad. Cotiza disponibilidad según fecha y ruta.');return <section className="page white"><div className="head"><p className="eyebrow">{tr("Renta de motos en Ometepe")}</p><h1>{tr("Muévete por la isla con libertad")}</h1><p>Compara opciones para recorrer playas, pueblos, miradores y rutas naturales de Ometepe. Solicita disponibilidad según tus fechas, tipo de moto y recorrido esperado.</p></div><div className="motogrid">{DATA.motos.map(m=><article key={m.slug}><img src={m.img} alt={m.name}/><div><span>{m.type}</span><h3>{m.name}</h3><p>{m.desc}</p><strong>Desde {tariff(m.price,m.currency)} por día</strong><button onClick={()=>go('/reservar?moto='+m.slug)} className="btn small">{tr("Consultar disponibilidad para mis fechas")}</button></div></article>)}</div></section>}
function MotoDetail({slug,go}){useLiveReady();const m=DATA.motos.find(x=>x.slug===slug);setSeo(`${m.name} en Ometepe | Ometepe Travel`,`${m.desc} Consulta precio, disponibilidad y recomendaciones para moverte por la isla.`);return <section className="page white"><div className="head"><p className="eyebrow">{tr("Renta de motos")}</p><h1>{m.name}</h1><p>{m.desc}</p></div><article className="detail"><img src={m.img} alt={m.name}/><div><strong>Desde {tariff(m.price,m.currency)} por día</strong>{m.requirements?.length>0&&<p>Requisitos: {m.requirements.join(", ")}</p>}<p>Entrega: {m.deliveryArea||"Consultar con el operador"}</p><p>Depósito: {m.depositTerms||"Por confirmar"}</p><p>La disponibilidad, condiciones y precios finales pueden variar por temporada, fecha y lugar de entrega.</p><button onClick={()=>go('/reservar?moto='+m.slug)} className="btn">{tr("Consultar disponibilidad para mis fechas")}</button></div></article></section>}
function SchedulePage({L}){useMinuteClock();useLiveReady();setSeo('Horario de barcos a Ometepe | Ferry San Jorge, Moyogalpa y San José del Sur','Consulta horarios completos de barcos y ferries hacia Ometepe, próximas salidas, contactos de reservación y recomendaciones para viajar.');const toOmetepe=['San Jorge → Moyogalpa','San Jorge → San José del Sur'];const toSanJorge=['Moyogalpa → San Jorge','San José del Sur → San Jorge'];const nextSJ=nextDeparture(toOmetepe);const nextOM=nextDeparture(toSanJorge);const wSJ=routeWeatherSummary(toOmetepe);const wOM=routeWeatherSummary(toSanJorge);const routes=['San Jorge → Moyogalpa','Moyogalpa → San Jorge','San Jorge → San José del Sur','San José del Sur → San Jorge'];const[route,setRoute]=useState(routes[0]);const list=DATA.ferry.filter(f=>f.route===route);const routeWeather=routeWeatherSummary(route);const rw=WEATHER_INFO[routeWeather.status]||WEATHER_INFO.unknown;return <section className="page white"><div className="head"><p className="eyebrow">{tr("Horario de barcos a Ometepe")}</p><h1>{tr("Ferries y lanchas hacia Isla de Ometepe")}</h1><p>{tr("Elige una ruta para consultar sus salidas, embarcaciones y contactos de referencia. Los horarios pueden cambiar por clima, temporada o disposición del puerto.")}</p></div><div className="schedule-hero"><NextCard next={nextSJ} weather={wSJ} L={L}/><NextCard next={nextOM} weather={wOM} L={L}/></div><div className="routefilters"><b>{tr("Elegir ruta")}</b>{routes.map(r=><button key={r} onClick={()=>setRoute(r)} className={route===r?'active':''}>{r}</button>)}</div><section className="routegroup"><h2>{route}</h2>{routeWeather.status!=='normal'&&<div className={'ro-route-alert '+rw.cls}><AlertTriangle size={16}/><div><b>{tr(rw.label)}</b>{routeWeather.note&&<span>{routeWeather.note}</span>}</div></div>}<div className="schedlist">{list.map((f,i)=><div key={i}><span>{f.route}</span><b>{formatTime12(f.time)}</b><small>{f.boat}</small><em>{f.contact}</em></div>)}</div></section><div className="contacts"><h2>{tr("Contactos de reservación")}</h2><div>{DATA.boatOperators.map((o,i)=><article key={i}><b>{o.name}</b><p>{o.phone||tr("Teléfono por confirmar")}</p></article>)}<article><b>{tr("Recomendación")}</b><p>{tr("Llegar 40 minutos antes. Si viajas con vehículo, consulta disponibilidad con anticipación.")}</p></article></div></div><p className="note">{tr("Importante: el ferry Rey del Cocibolca y la Gran Sultana arriban en Puerto San José del Sur. Horarios sujetos a cambios; confirma por teléfono o en taquilla.")}</p><DonateBanner compact/><SubscribePrompt section="barcos" title={tr("Recibe alertas de horario")} text={tr("Suscríbete para recibir avisos cuando haya cambios importantes en barcos, ferries o transporte.")}/></section>}

function Transport(){useLiveReady();setSeo('Horario de buses y transporte terrestre en Ometepe | Ometepe Travel','Consulta horarios de buses, tarifas de transporte, taxis y conexiones para moverte dentro de Isla de Ometepe.');return <section className="page white"><div className="head"><p className="eyebrow">{tr("Transporte terrestre")}</p><h1>{tr("Horarios de buses y tarifas para moverse en Ometepe")}</h1><p>{tr("Información práctica para conectar Moyogalpa, Altagracia, Balgüe, Mérida, San José del Sur y otros puntos de la isla. Los horarios son aproximados y pueden variar.")}</p></div><div className="transportgrid">{DATA.transport.map((t,i)=><article key={i} className="transportcard"><div><Bus/><span>{t.type}</span></div><h3>{t.route}</h3><p>{[t.origin,t.destination].filter(Boolean).join(" → ")}</p><p><b>{tr("Tarifa:")}</b> {t.fare}</p><div className="times">{t.times.length?t.times.map((x,j)=><small key={j}>{formatTime12(x.time)} · {x.days.map(tr).join(", ")||tr("Días por confirmar")}</small>):<small>{tr("Consultar horario")}</small>}</div><p>{t.note}</p>{t.reviewed&&<small>{tr("Revisado:")} {t.reviewed}</small>}</article>)}</div></section>}
function TourGuideCard({guide}){
  if(!guide)return <article className="ro-tg-card ro-tg-empty"><div className="ro-tg-photo ro-tg-photo-empty"><Users size={26}/></div><b>Cupo disponible</b><p>Aún no hay un guía asignado aquí. Muy pronto sumaremos más guías turísticos locales.</p></article>;
  return <article className="ro-tg-card">
    <div className="ro-tg-photo">{guide.photo?<img src={guide.photo} alt={guide.name}/>:<Users size={26}/>}</div>
    <b>{guide.name}</b>
    {guide.specialty&&<span className="ro-tg-specialty">{guide.specialty}</span>}
    {guide.languages&&<small className="ro-tg-lang">Idiomas: {guide.languages}</small>}
    {guide.bio&&<p>{guide.bio}</p>}
    {guide.whatsapp&&<a className="btn small ghost" href={`https://wa.me/${guide.whatsapp.replace(/[^0-9]/g,'')}`} target="_blank" rel="noopener noreferrer">{tr("Escribir por WhatsApp")}</a>}
  </article>;
}
function Guides({go}){useLiveReady();setSeo('Guías de viaje para Ometepe | Ometepe Travel','Guías para viajar a Ometepe según tu estilo: pareja, aventura, familia, fotografía, relax y cultura.');const slots=Math.max(DATA.tourGuides.length,4);return <section className="page white"><div className="head"><p className="eyebrow">{tr("Guías de viaje")}</p><h1>{tr("Elige tu forma de vivir Ometepe")}</h1><p>Rutas e ideas para planificar mejor tu visita según el tipo de experiencia que buscas.</p></div><div className="guidegrid">{DATA.guides.map(g=><article key={g.slug}><span>{g.type}</span><h3>{g.title}</h3><p>{g.desc}</p><button className="btn small" onClick={()=>go('/guia/'+g.slug)}>{tr("Ver guía")}</button></article>)}</div><div className="hotel-section"><h2>{tr("Guías turísticos")}</h2><p className="mini" style={{marginBottom:'22px'}}>Guías locales certificados que pueden acompañarte en tus recorridos por la isla.</p><div className="ro-tg-grid">{Array.from({length:slots}).map((_,i)=><TourGuideCard key={i} guide={DATA.tourGuides[i]}/>)}</div></div><Planner/></section>}

function DestinationsPreview({go}){return <section className="section white"><div className="head"><p className="eyebrow">{tr("Destinos")}</p><h2>Lugares para descubrir en Ometepe</h2><p>Playas, reservas naturales, miradores, pueblos y puntos históricos para organizar tu recorrido.</p></div><div className="eventgrid">{DATA.destinations.slice(0,3).map(d=><article key={d.slug} onClick={()=>go('/destino/'+d.slug)}><Compass/><span>{d.type}</span><h3>{d.name}</h3><p>{d.desc}</p></article>)}</div></section>}
function Destinations({go}){useLiveReady();setSeo('Destinos en Ometepe | Ometepe Travel','Explora destinos en Ometepe como Punta Jesús María, Ojo de Agua, Charco Verde y Playa Santo Domingo.');return <section className="page white"><div className="head"><p className="eyebrow">{tr("Destinos en Ometepe")}</p><h1>{tr("Lugares que vale la pena visitar")}</h1><p>Una selección inicial de puntos naturales, playas y reservas para planificar tu ruta por la isla.</p></div><div className="eventgrid">{DATA.destinations.map(d=><article key={d.slug} onClick={()=>{trackEvent('ViewDestination',{slug:d.slug});go('/destino/'+d.slug)}}><Compass/><span>{d.type}</span><h3>{d.name}</h3><p>{d.desc}</p></article>)}</div></section>}
function Activities({go}){setSeo('Experiencias en Ometepe | Cocina, kayak, senderismo, museos y volcanes','Cotiza experiencias auténticas en Ometepe: cocinar comida nicaragüense, kayak, senderismo, danza nicaragüense, visitas a museos, escalar volcanes y recorrer mercados locales.');return <section className="page white"><div className="head"><p className="eyebrow">{tr("Experiencias en Ometepe")}</p><h1>Vive la isla desde su cultura, naturaleza y comunidad</h1><p>Más allá de encontrar dónde dormir, Ometepe Travel te ayuda a descubrir actividades locales para convertir tu visita en una experiencia memorable. Cotiza según tus fechas, número de personas y tipo de viaje.</p></div><Experiences go={go}/></section>}
function ExperienceDetail({slug,go}){useLiveReady();const e=DATA.experiences.find(x=>x.slug===slug);const Icon=e.icon;setSeo(`${e.name} en Ometepe | Ometepe Travel`,`${e.desc} Cotiza esta experiencia local en Isla de Ometepe según fecha, número de personas y disponibilidad.`);return <section className="page white"><div className="head"><p className="eyebrow">{tr("Experiencia local")}</p><h1>{e.name}</h1><p>{e.desc}</p></div><article className="detail experience-detail"><div className="experience-icon"><ExperienceImg src={e.img} Icon={Icon}/><span className="ro-exp-badge large"><Icon size={22}/></span></div><div><span className="eyebrow">{e.type}</span><h2>Una experiencia para vivir Ometepe de forma auténtica</h2><p>Esta actividad se coordina con aliados locales. Consulta las condiciones para tu fecha y grupo.</p><div className="tags"><small>{e.duration}</small><small>{e.ideal}</small>{e.zone&&<small>{e.zone}</small>}{e.includes?.length>0&&<small>Incluye: {e.includes.join(", ")}</small>}<small>{tr("Cotización personalizada")}</small></div><button onClick={()=>go('/reservar?experience='+e.slug)} className="btn">{tr("Cotizar experiencia")}</button></div></article><section className="hotel-section"><h2>{tr("Antes de cotizar")}</h2><div className="policygrid"><article><b>{tr("Punto de encuentro")}</b><p>{e.meetingPoint||"Se confirma con la propuesta"}</p><b>Qué indicar</b><p>Fecha deseada, número de personas, horario preferido y si necesitas transporte.</p></article><article><b>{tr("Confirmación")}</b>{e.operator&&<p>Operador: {e.operator}</p>}<p>Ometepe Travel revisará disponibilidad con el aliado local y te enviará una propuesta por correo y WhatsApp.</p></article><article><b>{tr("Recomendación")}</b><p>Solicita con anticipación, especialmente en temporada alta o si viajas en grupo.</p></article><article><b>{tr("Precio")}</b><p>{tariff(e.price,e.currency)} {e.unit}. El total se confirma en la propuesta.</p></article></div></section></section>}
function SouvenirSoon(){return <section className="souvenir"><div><p className="eyebrow">{tr("Próximamente")}</p><h2>Tienda de souvenirs de Ometepe</h2><p>Estamos preparando un espacio para descubrir recuerdos elaborados por artesanos locales: café, cacao, miel, cerámica, textiles, piezas inspiradas en petroglifos y productos con identidad de la isla.</p></div><button className="btn soon" disabled>{tr("Próximamente")}</button></section>}

function Events({go}){useLiveReady();setSeo('Eventos y promociones en Ometepe | Ometepe Travel','Eventos culturales, promociones de hoteles, restaurantes, tours y experiencias locales en Isla de Ometepe.');return <section className="page white"><div className="head"><p className="eyebrow">{tr("Eventos y promociones")}</p><h1>Temporadas, ofertas y experiencias locales</h1><p>Encuentra actividades culturales, promociones de hospedaje y propuestas de negocios aliados en la isla.</p></div><div className="expgrid">{DATA.events.map(e=><article key={e.slug} className="ro-exp-card" onClick={()=>{trackEvent('ViewEvent',{slug:e.slug});go('/evento/'+e.slug)}} style={{cursor:'pointer'}}><div className="ro-exp-media"><ExperienceImg src={e.img} Icon={CalendarDays}/></div><div className="ro-exp-body"><span>{e.date}</span><b>{e.title}</b><p>{e.desc}</p>{e.location&&<small className="mini"><MapPin size={13}/> {e.location}</small>}</div></article>)}</div><SubscribePrompt section="eventos" title="Recibe eventos y promociones" text="Te avisamos sobre actividades culturales, temporadas y promociones de negocios locales."/></section>}
function EventDetail({slug,go}){useLiveReady();const e=DATA.events.find(x=>x.slug===slug);setSeo(`${e.title} | Ometepe Travel`,e.desc);return <section className="page white"><div className="head"><p className="eyebrow">{e.type}</p><h1>{e.title}</h1><p>{e.desc}</p></div><article className="article">{e.img&&<img src={e.img} alt={e.title} style={{width:'100%',maxHeight:'420px',objectFit:'cover',borderRadius:'28px',marginBottom:'24px'}}/>}<div className="tags">{e.date&&<small><CalendarDays size={13}/> {e.date}{e.endsAt?` – ${e.endsAt}`:''}</small>}{e.location&&<small><MapPin size={13}/> {e.location}</small>}</div>{e.desc&&<p>{e.desc}</p>}<button onClick={()=>go('/contacto')} className="btn" style={{marginTop:'12px'}}>{tr("Más información")}</button></article></section>}
function Blog({go}){useLiveReady();setSeo('Blog de viaje Ometepe | Ometepe Travel','Artículos y consejos para viajar a Ometepe: cómo llegar, dónde hospedarse, transporte, actividades y recomendaciones locales.');return <section className="page white"><div className="head"><p className="eyebrow">{tr("Blog de viaje")}</p><h1>{tr("Consejos para planificar tu visita")}</h1><p>Guías prácticas para llegar, moverte, hospedarte y aprovechar mejor tu estadía en Isla de Ometepe.</p></div><div className="expgrid">{DATA.posts.map(p=><article key={p.slug} className="ro-exp-card" onClick={()=>go('/blog/'+p.slug)} style={{cursor:'pointer'}}><div className="ro-exp-media"><ExperienceImg src={p.img} Icon={Newspaper}/></div><div className="ro-exp-body"><span>{p.cat}</span><b>{p.title}</b><p>{p.desc}</p></div></article>)}</div></section>}
function Post({slug}){useLiveReady();const p=DATA.posts.find(x=>x.slug===slug);setSeo(`${p.title} | Ometepe Travel`,p.desc);return <section className="page white"><div className="head"><p className="eyebrow">{p.cat}{(p.author||p.readingMinutes)&&<span className="ro-post-meta">{p.author?` · ${p.author}`:''}{p.readingMinutes?` · ${p.readingMinutes} min de lectura`:''}</span>}</p><h1>{p.title}</h1>{p.reviewed&&<small>Actualizado: {new Date(p.reviewed).toLocaleDateString("es-NI")}</small>}<p>{p.desc}</p></div><article className="article">{p.img&&<img src={p.img} alt={p.title} style={{width:'100%',maxHeight:'440px',objectFit:'cover',borderRadius:'28px',marginBottom:'26px'}}/>}{p.body?<div dangerouslySetInnerHTML={{__html:p.body}}/>:<p>Este artículo todavía no tiene contenido cargado. Muy pronto agregaremos la guía completa.</p>}<a href="/horario-barcos">{tr("Consultar los horarios de barcos")}</a></article></section>}
function Planner(){return <section className="planner"><div><p className="eyebrow">{tr("Próximamente")}</p><h2>{tr("Asistente de viaje para Ometepe")}</h2><p>Planifica un itinerario según presupuesto, cantidad de personas, días disponibles y tipo de turismo: relax, aventura, pareja, familia, cultura o fotografía.</p></div><form><input placeholder="Cantidad de personas" aria-label="Cantidad de personas"/><input placeholder="Presupuesto estimado" aria-label="Presupuesto estimado"/><select aria-label="Tipo de viaje"><option>{tr("Tipo de viaje")}</option><option>{tr("Aventura")}</option><option>Relax</option><option>{tr("Familia")}</option><option>{tr("Pareja")}</option></select><button className="btn soon" type="button" disabled>{tr("Próximamente")}</button></form></section>}
function Gallery(){useLiveReady();const[i,setI]=useState(0),g=DATA.gallery[i];if(!g)return null;return <section className="gallery"><div className="head"><p className="eyebrow">{tr("Galería")}</p><h2>{tr("Ometepe en imágenes")}</h2><p>Fotografías y videos con crédito visible para reconocer a creadores, hoteles y aliados locales.</p></div><figure><img src={g.img} alt={g.place||'Ometepe'}/><small>{g.credit}</small><figcaption><b>{g.place}</b></figcaption><button className="prev" onClick={()=>setI((i+DATA.gallery.length-1)%DATA.gallery.length)}>‹</button><button className="nextbtn" onClick={()=>setI((i+1)%DATA.gallery.length)}>›</button></figure></section>}
function Newsletter({L}){const[name,setName]=useState('');const[email,setEmail]=useState('');const[sending,setSending]=useState(false);const[done,setDone]=useState(false);const[err,setErr]=useState(false);const save=async(e)=>{e.preventDefault();setSending(true);setErr(false);try{await subscribeNewsletter({name,email,interest:'newsletter_home',source:'home_newsletter'});trackEvent('newsletter_signup',{section:'home_footer'});setDone(true)}catch{setErr(true)}finally{setSending(false)}};if(done)return <section className="newsletter"><div><p className="eyebrow">{tr("Viaja informado")}</p><h2>{L.newsletter}</h2><p>¡Gracias! Ya estás suscrito, pronto recibirás novedades de Ometepe.</p></div></section>;return <section className="newsletter"><div><p className="eyebrow">{tr("Viaja informado")}</p><h2>{L.newsletter}</h2><p>Recibe guías, eventos, promociones y novedades útiles para planificar tu visita a la isla.</p>{err&&<p style={{color:'#ffb4b4',fontWeight:900}}>{tr("No pudimos guardar tu correo. Intenta de nuevo.")}</p>}</div><form onSubmit={save}><input required aria-label="Nombre" placeholder={L.name} value={name} onChange={e=>setName(e.target.value)}/><input required type="email" aria-label="Correo electrónico" placeholder={L.email} value={email} onChange={e=>setEmail(e.target.value)}/><button disabled={sending}>{sending?'Enviando…':L.send}</button></form></section>}
const BUSINESS_TYPES=['Hotel','Restaurante','Tour o experiencia','Transporte','Guía turístico','Otro'];
function ContactFormCard({kind,Icon,title,desc}){
  const isAlliance=kind==='alianza';
  const[f,setF]=useState({name:'',email:'',phone:'',businessType:BUSINESS_TYPES[0],message:''});
  const[sending,setSending]=useState(false);
  const[sent,setSent]=useState(false);
  const[err,setErr]=useState(false);
  const up=(k,v)=>setF(prev=>({...prev,[k]:v}));
  async function submit(e){
    e.preventDefault();
    setSending(true);setErr(false);
    try{
      await sendContactMessage({type:kind,name:f.name,email:f.email,phone:isAlliance?f.phone:null,businessType:isAlliance?f.businessType:null,message:f.message});
      trackEvent('contact_form_submitted',{kind});
      setSent(true);
    }catch{setErr(true)}finally{setSending(false)}
  }
  if(sent)return <article className="ro-contact-card ro-contact-done"><Icon/><b>{title}</b><p>¡Gracias! Recibimos tu mensaje, te responderemos pronto{isAlliance?' para conversar sobre la alianza.':'.'}</p></article>;
  return <article className="ro-contact-card">
    <Icon/><b>{title}</b><p>{desc}</p>
    <form onSubmit={submit} className="ro-contact-form">
      <label>{isAlliance?'Nombre del negocio':'Tu nombre'}<input required placeholder={isAlliance?'Nombre del negocio':'Tu nombre'} value={f.name} onChange={e=>up('name',e.target.value)}/></label>
      <label>{tr("Correo electrónico")}<input required type="email" placeholder="Correo electrónico" value={f.email} onChange={e=>up('email',e.target.value)}/></label>
      {isAlliance&&<label>{tr("WhatsApp o teléfono")}<input required placeholder="WhatsApp o teléfono" value={f.phone} onChange={e=>up('phone',e.target.value)}/></label>}
      {isAlliance&&<label>{tr("Tipo de negocio")}<select value={f.businessType} onChange={e=>up('businessType',e.target.value)}>{BUSINESS_TYPES.map(t=><option key={t}>{t}</option>)}</select></label>}
      <label>{tr("Mensaje")}<textarea required placeholder={isAlliance?'Cuéntanos sobre tu negocio: qué ofreces, ubicación y cómo te gustaría aparecer en Ometepe Travel':'Cuéntanos en qué podemos ayudarte'} value={f.message} onChange={e=>up('message',e.target.value)}></textarea></label>
      {err&&<small className="ro-contact-error">No pudimos enviar tu mensaje. Intenta de nuevo.</small>}
      <button className="btn" disabled={sending} type="submit">{sending?'Enviando…':'Enviar mensaje'}</button>
    </form>
  </article>;
}
function Contact(){setSeo('Contacto Ometepe Travel | Alianzas y soporte','Contacta a Ometepe Travel para alianzas con hoteles, restaurantes, tours y soporte a viajeros.');return <section className="page white"><div className="head"><p className="eyebrow">{tr("Contacto")}</p><h1>{tr("Alianzas, soporte y comunicación")}</h1><p>Ometepe Travel conecta viajeros con información turística, hospedajes, transporte y experiencias locales.</p></div><div className="ro-contact-grid"><ContactFormCard kind="alianza" Icon={Mail} title="Alianzas" desc="¿Tienes un hotel, restaurante, tour o servicio de transporte en Ometepe? Cuéntanos y evaluamos publicarte en la plataforma."/><ContactFormCard kind="soporte" Icon={ShieldCheck} title="Soporte" desc="¿Tienes una consulta o un caso relacionado con una reserva o solicitud? Escríbenos y te ayudamos."/></div></section>}

const TRIP_STATUS={received:'Recibida',reviewing:'En revisión',available:'Disponible',proposal_sent:'Propuesta enviada',accepted:'Propuesta aceptada',payment_pending:'Pago pendiente',payment_submitted:'Comprobante enviado',payment_confirmed:'Pago confirmado',confirmed:'Confirmada',completed:'Completada',cancelled:'Cancelada',not_available:'Sin disponibilidad'};
const TRIP_TYPE={accommodation:'Alojamiento',experience:'Experiencia',motorcycle:'Moto',transport:'Transporte',event:'Evento',general:'Solicitud'};
function GuestLogin({session,go}){
  const[email,setEmail]=useState('');const[sending,setSending]=useState(false);const[sent,setSent]=useState(false);const[err,setErr]=useState('');
  setSeo('Iniciar sesión | Ometepe Travel','Accede a tus solicitudes y reservas mediante un enlace seguro enviado a tu correo.');
  useEffect(()=>{if(session)go('/mis-viajes')},[session]);
  async function submit(e){e.preventDefault();setSending(true);setErr('');try{await sendGuestMagicLink(email);setSent(true);trackEvent('guest_magic_link_requested')}catch(error){setErr(error?.message||'No pudimos enviar el enlace. Intenta nuevamente.')}finally{setSending(false)}}
  return <section className="page white guest-page"><div className="guest-auth-card"><div className="guest-auth-icon"><Mail/></div><p className="eyebrow">{tr("Acceso para viajeros")}</p><h1>{tr("Consulta tus viajes sin contraseña")}</h1><p>Escribe el mismo correo que utilizaste al solicitar. Te enviaremos un enlace seguro para entrar a tus solicitudes y reservas.</p>{sent?<div className="guest-success"><CheckCircle2/><div><b>{tr("Revisa tu correo")}</b><span>Enviamos un enlace de acceso a {email}. También revisa la carpeta de spam.</span></div></div>:<form onSubmit={submit}><label>{tr("Correo electrónico")}<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu@correo.com"/></label>{err&&<p className="guest-error">{err}</p>}<button className="btn" disabled={sending}>{sending?'Enviando…':'Enviarme enlace de acceso'}</button></form>}<small>No necesitas crear ni recordar una contraseña.</small></div></section>
}
function MyTrips({session,authReady,go}){
  const[trips,setTrips]=useState([]);const[loading,setLoading]=useState(true);const[err,setErr]=useState('');
  setSeo('Mis viajes | Ometepe Travel','Consulta el estado de tus solicitudes y reservas en Ometepe Travel.');
  useEffect(()=>{if(!authReady)return;if(!session){setLoading(false);return}setLoading(true);fetchMyTrips().then(setTrips).catch(e=>setErr(e?.message||'No pudimos cargar tus viajes.')).finally(()=>setLoading(false))},[session,authReady]);
  if(!authReady||loading)return <section className="page white guest-page"><div className="guest-empty"><span className="skeleton-line"></span><span className="skeleton-line short"></span></div></section>;
  if(!session)return <section className="page white guest-page"><div className="guest-empty"><ShieldCheck size={38}/><h1>Accede para ver tus viajes</h1><p>Usa el correo con el que enviaste tu solicitud. No necesitas contraseña.</p><button className="btn" onClick={()=>go('/iniciar-sesion')}>{tr("Recibir enlace de acceso")}</button></div></section>;
  async function logout(){await signOutGuest();go('/')}
  return <section className="page white guest-page"><div className="guest-header"><div><p className="eyebrow">{tr("Área del viajero")}</p><h1>{tr("Mis viajes")}</h1><p>{session.user.email}</p></div><button className="btn ghost" onClick={logout}>{tr("Cerrar sesión")}</button></div>{err&&<div className="guest-error-box">{err}</div>}{!err&&!trips.length?<div className="guest-empty"><CalendarDays size={38}/><h2>{tr("Aún no tienes solicitudes")}</h2><p>Cuando solicites un alojamiento, moto o experiencia, aparecerá aquí.</p><button className="btn" onClick={()=>go('/hoteles')}>{tr("Explorar alojamientos")}</button></div>:<div className="trip-list">{trips.map(t=><article className="trip-card" key={t.id}><div className="trip-card-top"><span className={'trip-status status-'+t.status}>{TRIP_STATUS[t.status]||t.status}</span><small>{new Date(t.created_at).toLocaleDateString('es-NI',{day:'numeric',month:'short',year:'numeric'})}</small></div><h2>{t.service_name||TRIP_TYPE[t.request_type]||'Solicitud'}</h2><b className="trip-code">{t.code}</b><div className="trip-details"><span><CalendarDays size={16}/>{t.arrival_date||t.requested_date||'Fecha por confirmar'}{t.departure_date?` → ${t.departure_date}`:''}</span><span><Users size={16}/>{Number(t.adults||1)+Number(t.children||0)} viajero(s)</span></div>{t.proposal&&Object.keys(t.proposal).length>0&&<div className="trip-notice"><CheckCircle2 size={17}/>Tienes información nueva en tu propuesta.</div>}<button className="trip-link" disabled>Chat y detalles · próximamente</button></article>)}</div>}</section>
}

const RESERVE_STEP_LABELS=['Servicio','Fechas y viajeros','Tus datos','Revisar y enviar'];
const RESERVE_TYPES=[{v:'General',l:'No estoy seguro / otra cosa'},{v:'Alojamiento',l:'Alojamiento'},{v:'Moto',l:'Moto o cuadraciclo'},{v:'Experiencia',l:'Experiencia o tour'}];
function todayNI(){return new Intl.DateTimeFormat("en-CA",{timeZone:"America/Managua"}).format(new Date())}
function reserveStepValid(step,f){
  if(step===0)return !!f.type;
  if(step===1){if(f.start_date<todayNI() || (f.end_date && f.end_date<=f.start_date))return false;if(f.type==='Moto')return !!f.start_date&&!!f.end_date;return !!f.start_date&&Number(f.adults)>=1}
  if(step===2)return Boolean(f.traveler_name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.traveler_email.trim()) && f.traveler_whatsapp.trim());
  return true;
}
function ReservePage({session,go}){
  const defaults=getRequestDefaults();
  const locked=defaults.type!=='General';
  const matchedHotel=defaults.type==='Alojamiento'?DATA.hotels.find(x=>x.slug===defaults.slug):null;
  const matchedMoto=defaults.type==='Moto'?DATA.motos.find(x=>x.slug===defaults.slug):null;
  const matchedExp=defaults.type==='Experiencia'?DATA.experiences.find(x=>x.slug===defaults.slug):null;
  const [step,setStep]=useState(0);
  const [dish,setDish]=useState('');
  const isGastronomy=defaults.slug==='cocina-nicaraguense';
  const [sent,setSent]=useState(false);
  const [sentCode,setSentCode]=useState('');
  const [accessSent,setAccessSent]=useState(false);
  const [sending,setSending]=useState(false);
  const [f,setF]=useState({type:defaults.type,start_date:defaults.checkin||'',end_date:defaults.checkout||'',adults:defaults.adults||'1',children:'0',traveler_name:'',traveler_email:'',traveler_whatsapp:'',country:'',notes:'',room_preference:'',time_preference:'',has_license:false});
  const isExp=f.type==='Experiencia';
  const isMoto=f.type==='Moto';
  const isHotel=f.type==='Alojamiento';
  const up=(k,v)=>setF(prev=>({...prev,[k]:v}));
  setSeo(isExp?'Cotizar experiencia en Ometepe | Ometepe Travel':'Solicitar disponibilidad en Ometepe | Ometepe Travel',isExp?'Cotiza experiencias locales en Ometepe con fecha, número de personas, correo y WhatsApp.':'Envía una solicitud de disponibilidad para alojamientos, motos o experiencias en Ometepe con correo, WhatsApp, fechas y número de personas.');
  async function submit(){
    setSending(true);
    const extraLines=[
      isHotel&&f.room_preference?`Habitación preferida: ${f.room_preference}`:null,
      isMoto?`Días de renta: ${f.start_date&&f.end_date?Math.max(1,Math.round((new Date(f.end_date)-new Date(f.start_date))/864e5)):'-'}`:null,
      isMoto?`Cuenta con licencia de conducir: ${f.has_license?'Sí':'No confirmado'}`:null,
      isExp&&f.time_preference?`Horario preferido: ${f.time_preference}`:null,
      isGastronomy&&dish?`Plato elegido: ${dish}`:null,
    ].filter(Boolean);
    const finalNotes=[f.notes,...extraLines].filter(Boolean).join(' | ');
    const payload={service_type:f.type,service_label:locked?defaults.label:(RESERVE_TYPES.find(t=>t.v===f.type)?.l||f.type),service_slug:defaults.slug||'',traveler_name:f.traveler_name,traveler_email:f.traveler_email,traveler_whatsapp:f.traveler_whatsapp,country:f.country,start_date:f.start_date,end_date:f.end_date,adults:f.adults,children:f.children,notes:finalNotes};
    try{
      const result=await createServiceRequest(payload);
      
      setSentCode(result?.data?.code||'');
      if(!session){
        try{await sendGuestMagicLink(f.traveler_email);setAccessSent(true);trackEvent('guest_access_sent_after_request')}catch(error){console.warn('[Ometepe Travel] No se pudo enviar acceso a Mis viajes:',error?.message||error)}
      }
      setSent(true);
    }catch(err){
      alert('No pudimos enviar tu solicitud. Revisa tu conexión e inténtalo de nuevo.');
    }finally{setSending(false)}
  }
  if(sent)return <section className="page white"><div className="ro-wizard-done"><CheckCircle2 size={48}/><h1>{tr("Solicitud enviada")}</h1>{sentCode&&<b className="request-code">{sentCode}</b>}<p>Recibimos tu solicitud. Revisaremos disponibilidad y te contactaremos por correo y WhatsApp con una propuesta.</p>{!session&&accessSent&&<p className="access-note"><Mail size={17}/>También enviamos a <b>{f.traveler_email}</b> un enlace seguro para consultar el estado en Mis viajes.</p>}{!session&&!accessSent&&<button className="btn ghost" onClick={()=>go('/iniciar-sesion')}>{tr("Acceder a Mis viajes")}</button>}<button className="btn" onClick={()=>go(session?'/mis-viajes':'/')}>{session?'Ver mis viajes':'Volver al inicio'}</button></div></section>;
  return <section className="page white ro-wizard-page">
    <div className="head"><p className="eyebrow">{isExp?'Cotización de experiencia':'Solicitud de disponibilidad'}</p><h1>{isExp?'Cotiza una experiencia local en Ometepe':'Solicita una propuesta para tu viaje a Ometepe'}</h1></div>
    <div className="ro-wizard">
      <div className="ro-wizard-progress">{RESERVE_STEP_LABELS.map((l,i)=><div key={l} className={'ro-wizard-dot'+(i===step?' active':'')+(i<step?' done':'')}><span>{i<step?<Check size={14}/>:i+1}</span><small>{l}</small></div>)}</div>
      <div className="ro-wizard-body">
        {step===0&&<div className="ro-wizard-step">
          <h3>{tr("¿Qué estás buscando?")}</h3>
          {locked?<div className="ro-wizard-locked">
            {(matchedHotel||matchedMoto)&&<img className="ro-wizard-locked-img" src={(matchedHotel||matchedMoto).img} alt=""/>}
            <div><b>{defaults.label}</b>
              {matchedHotel&&<span>{matchedHotel.zone} · {matchedHotel.type} · desde {tariff(matchedHotel.price,matchedHotel.currency)}/noche</span>}
              {matchedMoto&&<span>{matchedMoto.type} · desde {tariff(matchedMoto.price,matchedMoto.currency)}/día</span>}
              {matchedExp&&<span>{matchedExp.duration}{matchedExp.ideal?` · ${matchedExp.ideal}`:''}</span>}
              {!matchedHotel&&!matchedMoto&&!matchedExp&&<span>Detectamos el servicio desde la página que visitaste</span>}
            </div>
          </div>:
          <div className="ro-wizard-choices">{RESERVE_TYPES.map(t=><button type="button" key={t.v} className={'ro-choice'+(f.type===t.v?' active':'')} onClick={()=>up('type',t.v)}>{t.l}</button>)}</div>}
        </div>}
        {step===1&&<div className="ro-wizard-step">
          <h3>{isMoto?'Fechas de renta':'Fechas y viajeros'}</h3>
          <div className="formrow"><label>{isMoto?'Fecha de inicio':'Fecha de llegada'}<input required type="date" min={todayNI()} value={f.start_date} onChange={e=>up('start_date',e.target.value)}/></label><label>{isMoto?'Fecha de devolución':'Fecha de salida (opcional)'}<input required={isMoto} type="date" min={f.start_date||todayNI()} value={f.end_date} onChange={e=>up('end_date',e.target.value)}/></label></div>
          {!isMoto&&<div className="formrow"><label>{tr("Adultos")}<input required type="number" min="1" value={f.adults} onChange={e=>up('adults',e.target.value)}/></label><label>{tr("Niños")}<input type="number" min="0" value={f.children} onChange={e=>up('children',e.target.value)}/></label></div>}
          {isHotel&&matchedHotel&&matchedHotel.rooms&&matchedHotel.rooms.length>0&&<label className="ro-wizard-field">{tr("Habitación de tu interés (opcional)")}<select value={f.room_preference} onChange={e=>up('room_preference',e.target.value)}><option value="">{tr("Cualquiera / no estoy seguro")}</option>{matchedHotel.rooms.map(r=><option key={r.name} value={r.name}>{r.name} · hasta {r.capacity} personas</option>)}</select></label>}
          {isMoto&&<label className="ro-wizard-check"><input type="checkbox" checked={f.has_license} onChange={e=>up('has_license',e.target.checked)}/>{tr("Cuento con licencia de conducir válida")}</label>}
          {isGastronomy&&<fieldset className="ro-dish-picker"><legend>Elige un plato para tu experiencia gastronómica</legend><p>Selecciona una opción para tu solicitud.</p>{['Indio Viejo','Vigorón','Sugerencia de temporada (plato sorpresa)'].map(option=><label key={option} className={'ro-dish-option'+(dish===option?' selected':'')}><input type="radio" name="gastronomy-dish" value={option} checked={dish===option} onChange={()=>setDish(option)}/><span>{option}</span></label>)}</fieldset>}
          {isExp&&<label className="ro-wizard-field">{tr("Horario preferido")}<select value={f.time_preference} onChange={e=>up('time_preference',e.target.value)}><option value="">{tr("Sin preferencia")}</option><option>{tr("Mañana")}</option><option>{tr("Tarde")}</option><option>{tr("Cualquier horario")}</option></select></label>}
        </div>}
        {step===2&&<div className="ro-wizard-step">
          <h3>{tr("Tus datos de contacto")}</h3>
          <label>{tr("Nombre completo")}<input required placeholder="Nombre completo" value={f.traveler_name} onChange={e=>up('traveler_name',e.target.value)}/></label>
          <label>{tr("Correo electrónico")}<input required type="email" placeholder="Correo electrónico" value={f.traveler_email} onChange={e=>up('traveler_email',e.target.value)}/></label>
          <label>{tr("WhatsApp con código de país")}<input required placeholder="WhatsApp con código de país" value={f.traveler_whatsapp} onChange={e=>up('traveler_whatsapp',e.target.value)}/></label>
          <label>{tr("País de origen")}<input placeholder="País de origen" value={f.country} onChange={e=>up('country',e.target.value)}/></label>
          <label>{tr("Comentarios (opcional)")}<textarea placeholder={isExp?'Cuéntanos intereses, transporte o cualquier detalle para cotizar mejor':isMoto?'¿Necesitas casco extra, entrega en un punto específico u otra necesidad?':'Cuéntanos presupuesto o necesidad especial que tengas'} value={f.notes} onChange={e=>up('notes',e.target.value)}></textarea></label>
        </div>}
        {step===3&&<div className="ro-wizard-step">
          <h3>{tr("Revisa tu solicitud")}</h3>
          <div className="ro-wizard-summary">
            <div><span>{tr("Servicio")}</span><b>{locked?defaults.label:(RESERVE_TYPES.find(t=>t.v===f.type)?.l||f.type)}</b></div>
            <div><span>{tr("Fechas")}</span><b>{f.start_date||'—'}{f.end_date?` → ${f.end_date}`:''}</b></div>
            {!isMoto&&<div><span>{tr("Viajeros")}</span><b>{f.adults} adulto(s){Number(f.children)>0?`, ${f.children} niño(s)`:''}</b></div>}
            {isHotel&&f.room_preference&&<div><span>{tr("Habitación")}</span><b>{f.room_preference}</b></div>}
            {isMoto&&<div><span>{tr("Licencia")}</span><b>{f.has_license?'Confirmada':'No confirmada'}</b></div>}
            {isExp&&f.time_preference&&<div><span>{tr("Horario")}</span><b>{f.time_preference}</b></div>}
            {isGastronomy&&<div><span>{tr("Plato elegido")}</span><b>{dish}</b></div>}
            <div><span>{tr("Nombre")}</span><b>{f.traveler_name}</b></div>
            <div><span>{tr("Correo")}</span><b>{f.traveler_email}</b></div>
            <div><span>WhatsApp</span><b>{f.traveler_whatsapp}</b></div>
            {f.country&&<div><span>{tr("País")}</span><b>{f.country}</b></div>}
            {f.notes&&<div><span>{tr("Notas")}</span><b>{f.notes}</b></div>}
          </div>
          <p className="formnote">{isExp?'La cotización no confirma una reserva. Primero validamos disponibilidad y condiciones con el aliado local.':'La solicitud no confirma una reserva. Primero validamos disponibilidad, luego recibirás una propuesta. Si aceptas, el pago se realiza por transferencia directa al alojamiento según su política.'}</p>
        </div>}
      </div>
      <div className="ro-wizard-nav">
        {step>0?<button type="button" className="btn ghost" onClick={()=>setStep(s=>s-1)}>{tr("Atrás")}</button>:<span/>}
        {step<3?<button type="button" className="btn" disabled={!reserveStepValid(step,f)||(step===1&&isGastronomy&&!dish)} onClick={()=>setStep(s=>s+1)}>{tr("Siguiente")}</button>:<button type="button" className="btn" disabled={sending} onClick={submit}>{sending?'Enviando…':(isExp?'Enviar solicitud de cotización':'Enviar solicitud')}</button>}
      </div>
    </div>
    
  </section>;
}

function GenericDetail({kind,item}){useLiveReady();const it=item;setSeo(`${it.name} | Ometepe Travel`,it.desc);return <section className="page white"><div className="head"><p className="eyebrow">{kind} en Ometepe</p><h1>{it.name}</h1>{it.reviewed&&<small>Actualizado: {new Date(it.reviewed).toLocaleDateString("es-NI")}</small>}<p>{it.desc}</p></div><article className="article">{it.img&&<img src={it.img} alt={it.name} style={{width:'100%',maxHeight:'420px',objectFit:'cover',borderRadius:'28px',marginBottom:'24px'}}/>}{it.body&&it.body!==it.desc?<p>{it.body}</p>:<p>Muy pronto agregaremos más detalles sobre este destino: ubicación, recomendaciones y negocios cercanos.</p>}<a href="/transporte-terrestre">{tr("Ver transporte terrestre")}</a></article></section>}
function GuideDetail({slug,go}){useLiveReady();const g=DATA.guides.find(x=>x.slug===slug);setSeo(`${g.title} | Ometepe Travel`,g.desc);return <section className="page white"><div className="head"><p className="eyebrow">Guía de viaje · {g.type}</p><h1>{g.title}</h1><p>{g.desc}</p></div><article className="article">{g.img&&<img src={g.img} alt={g.title} style={{width:'100%',maxHeight:'420px',objectFit:'cover',borderRadius:'28px',marginBottom:'24px'}}/>}{g.body?<p style={{whiteSpace:'pre-line'}}>{g.body}</p>:<p>Muy pronto ampliaremos esta guía con una ruta día a día, recomendaciones y negocios locales.</p>}<button onClick={()=>go('/reservar')} className="btn" style={{marginTop:'20px'}}>{tr("Consultar disponibilidad para mis fechas")}</button></article></section>}
const LEGAL_CONTENT={privacy:{title:'Política de privacidad',intro:'Explicamos qué información recopilamos y cómo la usamos.',sections:[['Datos que recibimos','Cuando envías una solicitud podemos recibir tu nombre, correo, teléfono, fechas de viaje y preferencias. También registramos datos técnicos básicos para operar y proteger el sitio.'],['Cómo los usamos','Usamos estos datos para atender solicitudes, coordinar servicios con aliados, responder consultas, prevenir abuso y mejorar Ometepe Travel.'],['Terceros y conservación','Compartimos únicamente los datos necesarios con proveedores involucrados en tu solicitud. Conservamos la información durante el tiempo necesario para gestionar el servicio y cumplir obligaciones legales.'],['Tus derechos','Puedes solicitar acceso, corrección o eliminación escribiendo a soporte@ometepetravel.com.']]},terms:{title:'Términos de uso y reserva',intro:'Condiciones básicas para usar Ometepe Travel.',sections:[['Nuestro servicio','Ometepe Travel conecta viajeros con alojamientos y prestadores locales. Una solicitud no constituye una reserva confirmada hasta recibir aceptación y condiciones finales.'],['Precios y pagos','Las tarifas, anticipos y métodos de pago se confirman en cada propuesta. Pueden variar por temporada, proveedor y características del servicio.'],['Cambios y cancelaciones','Las políticas aplicables se informan antes de confirmar. Los reembolsos dependen de la política aceptada y del proveedor correspondiente.'],['Responsabilidad','Cada prestador es responsable de ejecutar el servicio confirmado. Te ayudaremos a coordinar y resolver incidencias relacionadas con una solicitud.']]},cookies:{title:'Política de cookies',intro:'Usamos almacenamiento necesario y, solo con tu permiso, herramientas de medición.',sections:[['Necesarias','Guardamos preferencias como idioma y estado del consentimiento para que el sitio funcione correctamente.'],['Analíticas opcionales','Google Analytics, Meta Pixel y Microsoft Clarity solo se cargan si eliges “Aceptar analíticas”. Puedes rechazarlas y seguir usando todo el sitio.'],['Cambiar tu elección','Usa “Preferencias de cookies” en el pie de página para volver a decidir en cualquier momento.']]}};
function LegalPage({type}){const page=LEGAL_CONTENT[type]||LEGAL_CONTENT.privacy;setSeo(`${page.title} | Ometepe Travel`,page.intro);return <section className="page white ro-legal"><div className="head"><p className="eyebrow">{tr("Información legal")}</p><h1>{page.title}</h1><p>{page.intro}</p><small>Última actualización: 7 de septiembre de 2026</small></div><article className="article">{page.sections.map(([title,text])=><section key={title}><h2>{title}</h2><p>{text}</p></section>)}</article></section>}
function CookieConsent(){const[choice,setChoice]=useState(()=>getAnalyticsConsent());const[open,setOpen]=useState(()=>!getAnalyticsConsent());useEffect(()=>{const show=()=>setOpen(true);window.addEventListener('ro:open-cookie-settings',show);return()=>window.removeEventListener('ro:open-cookie-settings',show)},[]);if(!open)return null;const choose=value=>{setAnalyticsConsent(value);setChoice(value);setOpen(false)};return <aside className="ro-cookie" role="dialog" aria-modal="true" aria-label="Preferencias de cookies"><div><b>{tr("Tu privacidad importa")}</b><p>Usamos almacenamiento necesario para que el sitio funcione. Las analíticas de Google, Meta y Microsoft solo se activan con tu permiso.</p>{choice&&<small>Preferencia actual: {choice==='accepted'?'analíticas aceptadas':'solo necesarias'}.</small>}</div><div className="ro-cookie-actions"><button className="btn ghost small" onClick={()=>choose('rejected')}>{tr("Solo necesarias")}</button><button className="btn small" onClick={()=>choose('accepted')}>{tr("Aceptar analíticas")}</button></div></aside>}
function Footer({L,go,session}){return <><footer><div><img className="footer-logo" src={DATA.settings.whiteLogo || "/logo-white.png"} alt="Ometepe Travel"/><h3>{DATA.settings.brand}</h3><p>{tr("Guía local para planificar viajes a Isla de Ometepe: hoteles, barcos, transporte, actividades, eventos y experiencias.")}</p></div><div><b>{tr("Explorar")}</b><a href="/hoteles" onClick={e=>{e.preventDefault();go('/hoteles')}}>{tr("Alojamientos")}</a><a href="/horario-barcos" onClick={e=>{e.preventDefault();go('/horario-barcos')}}>{tr("Horario de barcos")}</a><a href="/destinos" onClick={e=>{e.preventDefault();go('/destinos')}}>{tr("Destinos")}</a><a href="/actividades" onClick={e=>{e.preventDefault();go('/actividades')}}>{tr("Actividades")}</a></div><div><b>{tr("Información")}</b><a href={session?"/mis-viajes":"/iniciar-sesion"}>{tr(session?"Mis viajes":"Iniciar sesión")}</a><a href="/privacidad" onClick={e=>{e.preventDefault();go('/privacidad')}}>{tr("Privacidad")}</a><a href="/terminos" onClick={e=>{e.preventDefault();go('/terminos')}}>{tr("Términos y cancelaciones")}</a><a href="/cookies" onClick={e=>{e.preventDefault();go('/cookies')}}>{tr("Política de cookies")}</a><button className="ro-cookie-link" onClick={()=>window.dispatchEvent(new Event('ro:open-cookie-settings'))}>{tr("Preferencias de cookies")}</button></div><div><b>{tr("Contacto")}</b>{DATA.settings.social?.map(([name,url])=><a key={name} href={url}>{name}</a>)}{DATA.settings.whatsapp && <a href={"https://wa.me/"+String(DATA.settings.whatsapp).replace(/\D/g,"")}>WhatsApp</a>}<a href={"mailto:"+(DATA.settings.alliances || DATA.settings.emails.alliances)}>{DATA.settings.alliances || DATA.settings.emails.alliances}</a><a href={"mailto:"+(DATA.settings.support || DATA.settings.emails.support)}>{DATA.settings.support || DATA.settings.emails.support}</a></div></footer><CookieConsent/></>}

createRoot(document.getElementById('root')).render(<App/>);
