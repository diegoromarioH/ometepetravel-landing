import React,{useMemo,useState,useEffect,useRef}from'react';
import{createRoot}from'react-dom/client';
import{Bus,Search,CalendarDays,Star,ArrowUpRight,ChevronDown,ChevronLeft,Menu,X,Globe2,Users,Heart,Mail,Send,Clock,SlidersHorizontal,Palmtree,Route,ShieldCheck,Bell,ShoppingBag,Check,CheckCircle2,Music,Sun,TreePine,Flame,Fish,Tent,AlertTriangle,Newspaper,MessageCircle,Play,Pause,House,BedDouble}from'lucide-react';
import{Hotel,Bike,Ship,MapPin,Mountain,Utensils,Compass,Camera,Waves,Footprints,Landmark}from './origen-icons';
import'./styles.css';
import './components.css';
import './home-immersive.css';
import './accommodation-cards.css';
import './destination-cards.css';
import './transport-schedule.css';
import './ferry-special.css';
import {localFerryDate,ferryExceptions,departuresForDate,findNextFerry,ferryRowState} from './utils/ferryExceptions.js';
import './public-refinement.css';
import './experience-postcards.css';
import './landing-polish.css';
import './premium-preview.css';
import './editorial-travel.css';
import './public-app.css';
import './reference-scenes.css';
import './public-consistency.css';
import './navigation-polish.css';
import './blog-polish.css';
import './destinations-polish.css';
import './blog-prototype.css';
import './moto-centering.css';
import './moto-cards-layout.css';
import './editorial-typography.css';
import './blog-article-editorial.css';
import './schedules-editorial.css';
import {LazyMotion,domAnimation,useReducedMotion} from 'framer-motion';
import * as motion from 'framer-motion/m';
const publicMotionFeatures=domAnimation;
import {SaveButton,SavedSheet,ActivePills,CatalogSearch,DateRangeCalendar,spring} from './components/PublicMotion';
import {groupTransportDepartures} from './utils/transportSchedule.js';
import{transportRouteStops,itineraries}from'./utils/busGeometry.mjs';
const BusRouteMap=React.lazy(()=>import('./components/BusRouteMap.jsx'));
import ImmersiveGallery from './components/ImmersiveGallery';
import{initExternalAnalytics,trackEvent as trackBusinessEvent,trackPageView,recordFunnelStep,getAnalyticsConsent,setAnalyticsConsent}from'./services/analytics.service';
import{createServiceRequest,verifyRequestEmail,resendRequestVerification,changeRequestEmail}from'./services/requests.service';
import{subscribeNewsletter}from'./services/subscribe.service';
import{sendContactMessage}from'./services/contact.service';
import{getActiveBenefits}from'./services/benefits.service';
import{applySeo,touristDestinationSchema}from'./utils/seo';
import{SITE,LANGS,STATIC_ROUTES,DETAIL_ROUTES,PARENT_ROUTE,pageInfo,pageFaq,faqTitle,localizedPath,splitLanguage}from'./content/seoContent';
import{renderEditorialHTML}from'./content/editorial';
import{fetchLiveHotels,fetchLiveMotorcycles,fetchLiveExperiences,fetchLiveEvents,fetchLiveBlogPosts,fetchLiveFerrySchedules,fetchLiveLandTransport,fetchLiveGallery,fetchLiveTourGuides,fetchLiveBoatOperators,fetchLiveDestinations,fetchLiveTravelGuides,fetchSiteSettings,fetchContentTranslations,fetchPublishedPageSlugs}from'./services/content.service';
import{hasSupabase}from'./services/supabaseClient';
import{getGuestSession,onGuestAuthChange,sendGuestMagicLink,signOutGuest,fetchMyTrips}from'./services/guest.service';
import{startCoreWebVitals}from'./services/webVitals.service';
import{catalogKeysForRoute,shouldFetchCatalogTranslations}from'./services/catalogRouting';
import{mergeLandTransportReference}from'./content/landTransportReference.js';
import{heroImageAssets}from'./services/heroImages';
import{LocationPinPicker,AccommodationMap}from'./components/OmetepeMap';
import{detailSeoMeta}from'./content/detailSeoMeta.js';
import{defaultPublishedPages,isPublishedRoute,normalizePublicRoute}from'./content/publicPageVisibility.js';
import{parseDayMonthYear,displayDate}from'./utils/dateLocale.js';

// --- Estado de datos "live" (para mostrar skeletons mientras Supabase responde) ---
let liveReady=false;
let ferrySettingsReady=false;
let ferrySettingsFailed=false;
const catalogErrors = new Set();
const catalogReady = new Set();
const liveListeners=new Set();
function setLiveReady(v){liveReady=v;liveListeners.forEach(f=>f())}
function useLiveReady(){const[,force]=useState(0);useEffect(()=>{const f=()=>force(x=>x+1);liveListeners.add(f);return()=>liveListeners.delete(f)},[]);return liveReady}

const DATA={
settings:{brand:'Ometepe Travel',tagline:'Planifica tu viaje a la isla',emails:{alliances:'alianzas@ometepetravel.com',support:'soporte@ometepetravel.com'}},
hero:{fallback:'https://nnhhdxknriatpzzvuglq.supabase.co/storage/v1/object/public/home/site_settings/1787986469101-0e20b4-49772ca751614714bb63bea6785e3e99-mv2.png'},
hotels:[], benefits:[], motos:[], ferry:[], transport:[], experiences:[], destinations:[], guides:[], tourGuides:[], boatOperators:[], posts:[], events:[], gallery:[]
};
const ORIGINAL_CATALOG={};
let CATALOG_TRANSLATIONS=[];
let publicPageSlugs=defaultPublishedPages();
const publicRouteVisible=route=>isPublishedRoute(route,publicPageSlugs);
const TRANSLATION_TYPES={hotels:'accommodations',motos:'motorcycles',experiences:'experiences',destinations:'destinations',guides:'travel_guides',posts:'blog_posts',events:'events'};
function translateCatalogRow(key,row,lang){
 if(lang==='es'||!row?.id)return row;
 const match=CATALOG_TRANSLATIONS.find(t=>t.active&&t.entity_type===TRANSLATION_TYPES[key]&&t.entity_id===row.id&&t.lang===lang);
 if(!match)return row;
 const result={...row,desc:match.description||row.desc,translationAvailable:true,...(key==='posts'?{seoTitle:match.title||row.title,seoDescription:match.description||row.desc}:{})};
 if(key==='guides'||key==='posts'||key==='events')result.title=match.title||row.title;
 else result.name=match.title||row.name;
 if(match.body?.trim()){
  if(key==='posts'){
   result.body=renderEditorialHTML(match.body);
   result.blocks=[];
  } else result.body=match.body;
 }
 return result;
}
function relocalizeCatalog(lang){
 for(const [key,rows] of Object.entries(ORIGINAL_CATALOG)){
  DATA[key]=(key in TRANSLATION_TYPES)?rows.map(row=>translateCatalogRow(key,row,lang)):rows;
 }
}
function activeDetailLanguages(route){
 const [prefix,slug]=route.split('/');
 const table=DETAIL_ROUTES[prefix];
 if(!table||!slug)return ['es'];
 const collection=Object.keys(TRANSLATION_TYPES).find(k=>TRANSLATION_TYPES[k]===table);
 const original=ORIGINAL_CATALOG[collection]?.find(row=>row.slug===decodeURIComponent(slug));
 if(!original)return ['es'];
 const langs=['es',...CATALOG_TRANSLATIONS.filter(t=>t.entity_type===table&&t.entity_id===original.id&&t.active).map(t=>t.lang)];
 return [...new Set(langs)];
}

const txt={es:{home:'Inicio',hotels:'Alojamientos',motos:'Motos',guides:'Guías',events:'Eventos y promociones',sched:'Horarios y transporte',barcos:'Horario de barcos',transport:'Transporte terrestre',destinations:'Destinos',activities:'Actividades',blog:'Blog',contact:'Contacto',hero:'Descubre Ometepe a tu ritmo',heroSub:'Encuentra dónde hospedarte, cómo llegar y qué hacer en la isla. Todo lo que necesitas para empezar a planificar tu viaje.',search:'Buscar alojamiento, zona, actividad o guía',book:'Solicitar',avail:'Solicitar disponibilidad',review:'Reseñar',from:'Desde',next:'Próximas salidas de barcos',leaves:'Sale en',newsletter:'Recibe guías y novedades de Ometepe',email:'Correo electrónico',name:'Nombre',send:'Suscribirme',seoIntro:'Información actualizada para organizar tu viaje a Isla de Ometepe, Nicaragua.'},en:{home:'Home',hotels:'Stays',motos:'Motorbikes',guides:'Guides',events:'Events & deals',sched:'Schedules & transport',barcos:'Ferry schedule',transport:'Ground transport',destinations:'Destinations',activities:'Activities',blog:'Blog',contact:'Contact',hero:'Plan your trip to Ometepe',heroSub:'Find stays, ferry schedules, transport, motorbikes, activities and local travel guides for Ometepe Island.',search:'Search stay, area, activity or guide',book:'Book',avail:'Request availability',review:'Review',from:'From',next:'Upcoming ferry departures',leaves:'Leaves in',newsletter:'Get Ometepe guides and updates',email:'Email address',name:'Name',send:'Subscribe',seoIntro:'Updated travel information to plan your visit to Ometepe Island, Nicaragua.'}};

txt.de={"home":"Startseite","hotels":"Unterkünfte","motos":"Motorräder","guides":"Reiseführer","events":"Veranstaltungen & Angebote","sched":"Fahrpläne & Verkehr","barcos":"Fährfahrplan","transport":"Landverkehr","destinations":"Reiseziele","activities":"Aktivitäten","blog":"Blog","contact":"Kontakt","hero":"Plane deine Reise nach Ometepe","heroSub":"Finde Unterkünfte, Fährfahrpläne, Verkehrsmittel, Motorräder, Aktivitäten und lokale Reiseführer für die Insel Ometepe.","search":"Unterkunft, Gebiet, Aktivität oder Reiseführer suchen","book":"Anfragen","avail":"Verfügbarkeit anfragen","review":"Bewerten","from":"Ab","next":"Nächste Abfahrt","leaves":"Abfahrt in","newsletter":"Reiseführer und Neuigkeiten aus Ometepe","email":"E-Mail-Adresse","name":"Name","send":"Abonnieren","seoIntro":"Aktuelle Reiseinformationen für die Insel Ometepe, Nicaragua."};
const uiTranslations={ "Planificar viaje":{"en":"Plan your trip","de":"Reise planen"},"Días de renta":{"en":"Rental days","de":"Miettage"},"día":{"en":"day","de":"Tag"},"días":{"en":"days","de":"Tage"},"Precio estimado":{"en":"Estimated price","de":"Geschätzter Preis"},"No hay coincidencias con estos filtros. Te mostramos otras opciones.":{"en":"No matches for these filters. Here are other options.","de":"Keine Treffer für diese Filter. Hier sind andere Optionen."},"Consulta otras opciones para tu viaje.":{"en":"Explore other options for your trip.","de":"Entdecke weitere Optionen für deine Reise."},"Descubre Ometepe":{"en":"Discover Ometepe","de":"Entdecke Ometepe"},"a tu ritmo":{"en":"at your own pace","de":"in deinem Tempo"},"Descubre Ometepe, planifica tu viaje y conecta con la naturaleza, la cultura y las experiencias locales.":{"en":"Discover Ometepe, plan your trip and connect with nature, culture and local experiences.","de":"Entdecke Ometepe, plane deine Reise und erlebe Natur, Kultur und lokale Angebote."},"Síguenos":{"en":"Follow us","de":"Folge uns"},"Alianzas comerciales":{"en":"Business partnerships","de":"Geschäftspartnerschaften"},"Atención al viajero":{"en":"Traveler support","de":"Reiseservice"},"Todos los derechos reservados.":{"en":"All rights reserved.","de":"Alle Rechte vorbehalten."},"Isla de Ometepe, Nicaragua":{"en":"Ometepe Island, Nicaragua","de":"Insel Ometepe, Nicaragua"},"Planifica tu llegada o regreso de Ometepe. Consulta los horarios, las próximas salidas y el estado del servicio para viajar con tranquilidad.":{"en":"Plan your arrival or return from Ometepe. Check schedules, upcoming departures and service updates.","de":"Plane deine An- oder Rückreise von Ometepe. Informiere dich über Fahrpläne, Abfahrten und den Betriebsstatus."},"Consultar horarios de barcos":{"en":"View ferry schedules","de":"Fährfahrpläne ansehen"},"Recorre senderos, navega en kayak y descubre la cocina y las tradiciones de Ometepe. Consulta cada experiencia según tus fechas y el número de viajeros.":{"en":"Explore trails, go kayaking and discover Ometepe’s food and traditions. Enquire about experiences for your dates and group size.","de":"Entdecke Wanderwege, Kajaktouren, Küche und Traditionen Ometepes. Frage Erlebnisse für deine Reisedaten und Gruppengröße an."},"Encuentra tu lugar en la isla":{"en":"Find your place on the island","de":"Finde deinen Lieblingsort auf der Insel"},"Desde cabañas rodeadas de naturaleza hasta alojamientos frente al lago, descubre opciones para tu viaje y consulta disponibilidad.":{"en":"From cabins surrounded by nature to lakeside stays, explore your options and enquire about availability.","de":"Von naturnahen Hütten bis zu Unterkünften am See: Entdecke passende Angebote und frage die Verfügbarkeit an."},"Encuentra tu próximo alojamiento en Ometepe":{"en":"Find your next stay on Ometepe","de":"Finde deine nächste Unterkunft auf Ometepe"},"Explora hoteles, cabañas y alojamientos frente al lago. Conoce sus habitaciones, servicios y condiciones antes de consultar disponibilidad.":{"en":"Explore hotels, cabins and lakeside stays. Discover rooms, amenities and conditions before enquiring about availability.","de":"Entdecke Hotels, Hütten und Unterkünfte am See. Informiere dich über Zimmer, Ausstattung und Bedingungen."},"Gestionamos tu consulta a través de Ometepe Travel. El alojamiento confirmará la disponibilidad y las condiciones de tu estadía.":{"en":"We handle your enquiry through Ometepe Travel. The property will confirm availability and stay conditions.","de":"Wir bearbeiten deine Anfrage über Ometepe Travel. Die Unterkunft bestätigt Verfügbarkeit und Aufenthaltsbedingungen."},"Explora Ometepe a tu ritmo. Encuentra opciones de alquiler de motos y consulta disponibilidad para tus fechas.":{"en":"Explore Ometepe at your own pace. Find motorbike rentals and enquire about availability for your dates.","de":"Erkunde Ometepe in deinem Tempo. Entdecke Motorradvermietungen und frage die Verfügbarkeit an."},"Descubre Ometepe a través de su gente, sus paisajes y sus tradiciones. Elige una actividad y consulta disponibilidad para tu grupo.":{"en":"Discover Ometepe through its people, landscapes and traditions. Choose an activity and enquire about availability for your group.","de":"Entdecke Ometepe durch seine Menschen, Landschaften und Traditionen. Wähle eine Aktivität und frage die Verfügbarkeit an."},"Consejos, rutas e historias para preparar tu viaje y descubrir lo mejor de Ometepe.":{"en":"Tips, routes and stories to plan your trip and discover Ometepe.","de":"Tipps, Routen und Geschichten für deine Reise nach Ometepe."},"Cuéntanos cómo te gustaría vivir Ometepe. Organiza tu viaje según tus días disponibles, presupuesto e intereses.":{"en":"Tell us how you want to experience Ometepe. Plan your trip around your time, budget and interests.","de":"Erzähle uns, wie du Ometepe erleben möchtest. Plane deine Reise nach Zeit, Budget und Interessen."},"Descubre la isla a través de las imágenes de fotógrafos y colaboradores locales.":{"en":"Discover the island through images by local photographers and contributors.","de":"Entdecke die Insel durch Bilder lokaler Fotografen und Mitwirkender."},"Recibe ideas de viaje, eventos y novedades de Ometepe directamente en tu correo.":{"en":"Get travel ideas, events and Ometepe updates in your inbox.","de":"Erhalte Reiseideen, Veranstaltungen und Neuigkeiten aus Ometepe per E-Mail."},"¡Gracias por tu solicitud! Consultaremos la disponibilidad y te contactaremos por correo y WhatsApp con una propuesta.":{"en":"Thank you for your enquiry! We’ll check availability and contact you by email and WhatsApp with a proposal.","de":"Vielen Dank für deine Anfrage! Wir prüfen die Verfügbarkeit und melden uns per E-Mail und WhatsApp mit einem Angebot."},"Te ayudamos a descubrir Ometepe, organizar tu viaje y conectar con alojamientos, transporte y experiencias locales.":{"en":"We help you discover Ometepe, plan your trip and connect with local stays, transport and experiences.","de":"Wir helfen dir, Ometepe zu entdecken, deine Reise zu planen und lokale Unterkünfte, Verkehrsmittel und Erlebnisse zu finden."},"Tu viaje comienza aquí":{"en":"Your journey starts here","de":"Hier beginnt deine Reise"},"Próximas salidas de barcos":{"en":"Upcoming ferry departures","de":"Nächste Fährabfahrten"},"Consultar todos los horarios":{"en":"View all ferry schedules","de":"Alle Fährfahrpläne ansehen"},"Servicio con normalidad":{"en":"Operating normally","de":"Regulärer Betrieb"},"Tiempo para la salida":{"en":"Time until departure","de":"Zeit bis zur Abfahrt"},"Hora local de Nicaragua":{"en":"Nicaragua local time","de":"Ortszeit in Nicaragua"},"Última confirmación":{"en":"Last confirmed","de":"Zuletzt bestätigt"},"Inicio":{"en":"Home","de":"Startseite"},"Alojamientos":{"en":"Stays","de":"Unterkünfte"},"Motos":{"en":"Motorbikes","de":"Motorräder"},"Horarios y transporte":{"en":"Schedules & transport","de":"Fahrpläne & Verkehr"},"Barcos":{"en":"Ferries","de":"Fähren"},"Experiencias":{"en":"Experiences","de":"Erlebnisse"},"Guías":{"en":"Guides","de":"Reiseführer"},"Destinos":{"en":"Destinations","de":"Reiseziele"},"Actividades":{"en":"Activities","de":"Aktivitäten"},"Eventos y promociones":{"en":"Events & deals","de":"Veranstaltungen & Angebote"},"Contacto":{"en":"Contact","de":"Kontakt"},"Transporte terrestre":{"en":"Ground transport","de":"Landverkehr"},"Planifica tu viaje":{"en":"Plan your trip","de":"Plane deine Reise"},"Mis viajes":{"en":"My trips","de":"Meine Reisen"},"Iniciar sesión":{"en":"Sign in","de":"Anmelden"},"Viajes":{"en":"Trips","de":"Reisen"},"Entrar":{"en":"Sign in","de":"Anmelden"},"Cerrar":{"en":"Close","de":"Schließen"},"Menú":{"en":"Menu","de":"Menü"},"Llegada":{"en":"Check-in","de":"Anreise"},"Salida":{"en":"Check-out","de":"Abreise"},"Viajeros":{"en":"Travelers","de":"Reisende"},"Ver alojamientos":{"en":"View stays","de":"Unterkünfte ansehen"},"Qué hacer":{"en":"Things to do","de":"Aktivitäten"},"Cruce a la isla":{"en":"Crossing to the island","de":"Überfahrt zur Insel"},"Ver horario completo":{"en":"View full schedule","de":"Alle Fahrpläne ansehen"},"Estado sin confirmar":{"en":"Status unconfirmed","de":"Status unbestätigt"},"Zarpes con normalidad":{"en":"Ferries operating normally","de":"Fährbetrieb normal"},"Pueden haber retrasos por clima":{"en":"Possible weather delays","de":"Wetterbedingte Verspätungen möglich"},"Cancelado por clima hasta nuevo aviso":{"en":"Canceled due to weather until further notice","de":"Wetterbedingt bis auf Weiteres eingestellt"},"Sin próxima salida confirmada":{"en":"No confirmed next departure","de":"Keine bestätigte nächste Abfahrt"},"Consulta el horario directamente con el operador.":{"en":"Check the schedule with the operator.","de":"Bitte Fahrplan beim Betreiber erfragen."},"Experiencias en Ometepe":{"en":"Experiences in Ometepe","de":"Erlebnisse auf Ometepe"},"Ver detalles":{"en":"View details","de":"Details ansehen"},"Alojamientos en Ometepe":{"en":"Stays in Ometepe","de":"Unterkünfte auf Ometepe"},"Tipo":{"en":"Type","de":"Art"},"Zona":{"en":"Area","de":"Gebiet"},"Todas":{"en":"All","de":"Alle"},"Precio máximo":{"en":"Maximum price","de":"Höchstpreis"},"Ordenar":{"en":"Sort","de":"Sortieren"},"Destacados":{"en":"Featured","de":"Empfohlen"},"Menor precio":{"en":"Lowest price","de":"Niedrigster Preis"},"Mejor reseña":{"en":"Top rated","de":"Beste Bewertung"},"Comodidades":{"en":"Amenities","de":"Ausstattung"},"Limpiar filtros":{"en":"Clear filters","de":"Filter zurücksetzen"},"Ver alojamiento":{"en":"View stay","de":"Unterkunft ansehen"},"Detalles":{"en":"Details","de":"Details"},"Solicitar":{"en":"Request","de":"Anfragen"},"Disponibilidad sujeta a confirmación":{"en":"Availability subject to confirmation","de":"Verfügbarkeit vorbehaltlich Bestätigung"},"Volver a alojamientos":{"en":"Back to stays","de":"Zurück zu Unterkünften"},"Reserva":{"en":"Booking","de":"Buchung"},"Anticipo":{"en":"Deposit","de":"Anzahlung"},"Cancelación":{"en":"Cancellation","de":"Stornierung"},"Devolución":{"en":"Refund","de":"Erstattung"},"Renta de motos":{"en":"Motorbike rental","de":"Motorradverleih"},"Horario de barcos a Ometepe":{"en":"Ferry schedule to Ometepe","de":"Fährfahrplan nach Ometepe"},"Elegir ruta":{"en":"Choose route","de":"Route auswählen"},"Consultar horario":{"en":"Check schedule","de":"Fahrplan ansehen"},"Consultar tarifa":{"en":"Check fare","de":"Fahrpreis erfragen"},"Guías de viaje":{"en":"Travel guides","de":"Reiseführer"},"Guías turísticos":{"en":"Tour guides","de":"Reiseleiter"},"Ver guía":{"en":"View guide","de":"Reiseführer ansehen"},"Precio":{"en":"Price","de":"Preis"},"Próximamente":{"en":"Coming soon","de":"Demnächst"},"Más información":{"en":"More information","de":"Weitere Informationen"},"Blog de viaje":{"en":"Travel blog","de":"Reiseblog"},"Tipo de viaje":{"en":"Trip type","de":"Reiseart"},"Aventura":{"en":"Adventure","de":"Abenteuer"},"Familia":{"en":"Family","de":"Familie"},"Pareja":{"en":"Couple","de":"Paar"},"Galería":{"en":"Gallery","de":"Galerie"},"Correo electrónico":{"en":"Email address","de":"E-Mail-Adresse"},"WhatsApp o teléfono":{"en":"WhatsApp or phone","de":"WhatsApp oder Telefon"},"Tipo de negocio":{"en":"Business type","de":"Unternehmensart"},"Mensaje":{"en":"Message","de":"Nachricht"},"Cerrar sesión":{"en":"Sign out","de":"Abmelden"},"Adultos":{"en":"Adults","de":"Erwachsene"},"Horario preferido":{"en":"Preferred time","de":"Bevorzugte Uhrzeit"},"Sin preferencia":{"en":"No preference","de":"Keine Präferenz"},"Mañana":{"en":"Morning","de":"Vormittag"},"Tarde":{"en":"Afternoon","de":"Nachmittag"},"Nombre completo":{"en":"Full name","de":"Vollständiger Name"},"País de origen":{"en":"Country of origin","de":"Herkunftsland"},"Comentarios (opcional)":{"en":"Comments (optional)","de":"Anmerkungen (optional)"},"Servicio":{"en":"Service","de":"Leistung"},"Fechas":{"en":"Dates","de":"Reisedaten"},"Habitación":{"en":"Room","de":"Zimmer"},"Nombre":{"en":"Name","de":"Name"},"Correo":{"en":"Email","de":"E-Mail"},"País":{"en":"Country","de":"Land"},"Notas":{"en":"Notes","de":"Notizen"},"Atrás":{"en":"Back","de":"Zurück"},"Siguiente":{"en":"Next","de":"Weiter"},"Información legal":{"en":"Legal information","de":"Rechtliche Informationen"},"Tu privacidad importa":{"en":"Your privacy matters","de":"Deine Privatsphäre ist wichtig"},"Solo necesarias":{"en":"Necessary only","de":"Nur notwendige"},"Aceptar analíticas":{"en":"Accept analytics","de":"Analyse akzeptieren"},"Explorar":{"en":"Explore","de":"Entdecken"},"Horario de barcos":{"en":"Ferry schedule","de":"Fährfahrplan"}};
Object.assign(uiTranslations,{"Las cookies necesarias permiten operar el sitio. Puedes permitir estadísticas o también marketing. Puedes cambiar tu elección en cualquier momento.":{en:"Necessary cookies keep the site working. You can allow analytics or also marketing. You can change your choice at any time.",de:"Notwendige Cookies ermöglichen den Betrieb der Website. Du kannst Statistiken oder zusätzlich Marketing erlauben. Du kannst deine Auswahl jederzeit ändern."},"Preferencia actual:":{en:"Current preference:",de:"Aktuelle Einstellung:"},"Analíticas y marketing":{en:"Analytics and marketing",de:"Analyse und Marketing"}});
Object.assign(uiTranslations,{"Cargando catálogo…":{"en":"Loading catalog…","de":"Katalog wird geladen…"},"El catálogo no está disponible":{"en":"Catalog unavailable","de":"Katalog nicht verfügbar"},"Esta ficha ya no está disponible":{"en":"This listing is no longer available","de":"Dieser Eintrag ist nicht mehr verfügbar"},"Todavía no hay publicaciones en esta sección":{"en":"No listings in this section yet","de":"Noch keine Einträge in diesem Bereich"},"Página no encontrada":{"en":"Page not found","de":"Seite nicht gefunden"},"Volver a intentar":{"en":"Try again","de":"Erneut versuchen"},"Volver al catálogo":{"en":"Back to catalog","de":"Zurück zum Katalog"},"Volver al inicio":{"en":"Back to home","de":"Zurück zur Startseite"},"¿Viajas hacia Ometepe o regresas a tierra firme? Consulta las próximas salidas, los horarios y el estado del servicio para organizar tu viaje con tranquilidad.":{"en":"Check upcoming departures to Ometepe (Moyogalpa or San José del Sur) and Puerto San Jorge before planning your arrival or return.","de":"Prüfe die nächsten Abfahrten nach Ometepe (Moyogalpa oder San José del Sur) und Puerto San Jorge vor deiner An- oder Rückreise."},"No solo visites Ometepe. Vívela.":{"en":"Don't just visit Ometepe. Experience it.","de":"Besuche Ometepe nicht nur. Erlebe die Insel."},"Cotizar experiencia":{"en":"Request an experience quote","de":"Angebot für ein Erlebnis anfragen"},"Encuentra dónde quedarte según tu ruta, presupuesto y estilo de viaje":{"en":"Find a stay that suits your route, budget and travel style","de":"Finde eine Unterkunft passend zu deiner Route, deinem Budget und Reisestil"},"Encuentra el lugar ideal para dormir en la isla":{"en":"Find the perfect place to stay on the island","de":"Finde die ideale Unterkunft auf der Insel"},"Apoya a Ometepe Travel":{"en":"Support Ometepe Travel","de":"Unterstütze Ometepe Travel"},"Donar":{"en":"Donate","de":"Spenden"},"Reseña":{"en":"Rating","de":"Bewertung"},"Consultar disponibilidad para mis fechas":{"en":"Check availability for my dates","de":"Verfügbarkeit für meine Reisedaten prüfen"},"Comodidades y vistas":{"en":"Amenities and views","de":"Ausstattung und Aussicht"},"Habitaciones del alojamiento":{"en":"Rooms","de":"Zimmer der Unterkunft"},"Políticas del alojamiento":{"en":"Property policies","de":"Unterkunftsrichtlinien"},"Mascotas y niños":{"en":"Pets and children","de":"Haustiere und Kinder"},"Renta de motos en Ometepe":{"en":"Motorbike rental in Ometepe","de":"Motorradverleih auf Ometepe"},"Muévete por la isla con libertad":{"en":"Explore the island freely","de":"Erkunde die Insel auf eigene Faust"},"Ferries y lanchas hacia Isla de Ometepe":{"en":"Ferries and boats to Ometepe Island","de":"Fähren und Boote zur Insel Ometepe"},"Contactos de reservación":{"en":"Booking contacts","de":"Buchungskontakte"},"Recomendación":{"en":"Recommendation","de":"Empfehlung"},"Horarios de buses y tarifas para moverse en Ometepe":{"en":"Bus schedules and fares around Ometepe","de":"Busfahrpläne und Fahrpreise auf Ometepe"},"Tarifa:":{"en":"Fare:","de":"Fahrpreis:"},"Escribir por WhatsApp":{"en":"Message on WhatsApp","de":"Per WhatsApp schreiben"},"Elige tu forma de vivir Ometepe":{"en":"Choose how to experience Ometepe","de":"Entscheide, wie du Ometepe erleben möchtest"},"Destinos en Ometepe":{"en":"Destinations in Ometepe","de":"Reiseziele auf Ometepe"},"Lugares que vale la pena visitar":{"en":"Places worth visiting","de":"Sehenswerte Orte"},"Experiencia local":{"en":"Local experience","de":"Lokales Erlebnis"},"Cotización personalizada":{"en":"Personalized quote","de":"Individuelles Angebot"},"Antes de cotizar":{"en":"Before requesting a quote","de":"Vor der Angebotsanfrage"},"Punto de encuentro":{"en":"Meeting point","de":"Treffpunkt"},"Confirmación":{"en":"Confirmation","de":"Bestätigung"},"Consejos para planificar tu visita":{"en":"Tips for planning your visit","de":"Tipps für deine Reiseplanung"},"Consultar los horarios de barcos":{"en":"Check ferry schedules","de":"Fährfahrpläne ansehen"},"Asistente de viaje para Ometepe":{"en":"Ometepe trip planner","de":"Reiseplaner für Ometepe"},"Ometepe en imágenes":{"en":"Ometepe in pictures","de":"Ometepe in Bildern"},"Viaja informado":{"en":"Stay informed","de":"Gut informiert reisen"},"Alianzas, soporte y comunicación":{"en":"Partnerships, support and communication","de":"Partnerschaften, Support und Kontakt"},"Acceso para viajeros":{"en":"Traveler access","de":"Reisezugang"},"Consulta tus viajes sin contraseña":{"en":"Access your trips without a password","de":"Greife ohne Passwort auf deine Reisen zu"},"Revisa tu correo":{"en":"Check your email","de":"Prüfe deine E-Mails"},"Recibir enlace de acceso":{"en":"Receive sign-in link","de":"Anmeldelink erhalten"},"Área del viajero":{"en":"Traveler area","de":"Reisebereich"},"Aún no tienes solicitudes":{"en":"You have no requests yet","de":"Du hast noch keine Anfragen"},"Explorar alojamientos":{"en":"Explore stays","de":"Unterkünfte entdecken"},"Solicitud enviada":{"en":"Request sent","de":"Anfrage gesendet"},"Acceder a Mis viajes":{"en":"Access My trips","de":"Meine Reisen öffnen"},"¿Qué estás buscando?":{"en":"What are you looking for?","de":"Was suchst du?"},"Habitación de tu interés (opcional)":{"en":"Preferred room (optional)","de":"Gewünschtes Zimmer (optional)"},"Cualquiera / no estoy seguro":{"en":"Any / not sure","de":"Beliebig / noch unsicher"},"Cuento con licencia de conducir válida":{"en":"I have a valid driving license","de":"Ich habe einen gültigen Führerschein"},"Cualquier horario":{"en":"Any time","de":"Beliebige Uhrzeit"},"Tus datos de contacto":{"en":"Your contact details","de":"Deine Kontaktdaten"},"WhatsApp con código de país":{"en":"WhatsApp with country code","de":"WhatsApp mit Landesvorwahl"},"Revisa tu solicitud":{"en":"Review your request","de":"Prüfe deine Anfrage"},"Licencia":{"en":"License","de":"Führerschein"},"Horario":{"en":"Time","de":"Uhrzeit"},"Plato elegido":{"en":"Selected dish","de":"Ausgewähltes Gericht"},"Ver transporte terrestre":{"en":"View ground transport","de":"Landverkehr ansehen"},"Hora de Nicaragua":{"en":"Nicaragua time","de":"Ortszeit Nicaragua"},"Consulta con el operador":{"en":"Check with the operator","de":"Beim Betreiber nachfragen"},"Confirmado":{"en":"Confirmed","de":"Bestätigt"}});
Object.assign(uiTranslations,{"Elige una ruta para consultar sus salidas, embarcaciones y contactos de referencia. Los horarios pueden cambiar por clima, temporada o disposición del puerto.":{"en":"Choose a route to view departures, vessels and contact information. Schedules may change due to weather, season or port authorities' decisions.","de":"Wähle eine Route, um Abfahrten, Schiffe und Kontaktdaten anzuzeigen. Fahrpläne können sich aufgrund des Wetters, der Saison oder behördlicher Anordnungen ändern."},"Administración Ometepe Travel":{"en":"Ometepe Travel administration","de":"Ometepe Travel Verwaltung"},"Operador":{"en":"Operator","de":"Betreiber"},"Teléfono por confirmar":{"en":"Phone number to be confirmed","de":"Telefonnummer noch nicht bestätigt"},"Llegar 40 minutos antes. Si viajas con vehículo, consulta disponibilidad con anticipación.":{"en":"Arrive 40 minutes early. If traveling with a vehicle, check availability in advance.","de":"Sei 40 Minuten vor Abfahrt da. Wenn du mit einem Fahrzeug reist, erkundige dich vorab nach der Verfügbarkeit."},"Importante: el ferry Rey del Cocibolca y la Gran Sultana arriban en Puerto San José del Sur. Horarios sujetos a cambios; confirma por teléfono o en taquilla.":{"en":"Important: Rey del Cocibolca and Gran Sultana ferries arrive at Puerto San José del Sur. Schedules are subject to change; confirm by phone or at the ticket office.","de":"Wichtig: Die Fähren Rey del Cocibolca und Gran Sultana legen in Puerto San José del Sur an. Fahrplanänderungen sind möglich; bitte telefonisch oder am Ticketschalter bestätigen."},"Recibe alertas de horario":{"en":"Get schedule alerts","de":"Fahrplanmeldungen erhalten"},"Suscríbete para recibir avisos cuando haya cambios importantes en barcos, ferries o transporte.":{"en":"Subscribe to receive updates about important changes to boats, ferries or transport.","de":"Abonniere Benachrichtigungen über wichtige Änderungen bei Fähren, Booten und Verkehrsmitteln."},"Información práctica para conectar Moyogalpa, Altagracia, Balgüe, Mérida, San José del Sur y otros puntos de la isla. Los horarios son aproximados y pueden variar.":{"en":"Practical information for traveling between Moyogalpa, Altagracia, Balgüe, Mérida, San José del Sur and other parts of the island. Times are approximate and may vary.","de":"Praktische Informationen für Fahrten zwischen Moyogalpa, Altagracia, Balgüe, Mérida, San José del Sur und anderen Orten der Insel. Die Fahrzeiten sind ungefähre Angaben und können variieren."},"Días por confirmar":{"en":"Days to be confirmed","de":"Verkehrstage noch nicht bestätigt"},"Revisado:":{"en":"Reviewed:","de":"Geprüft:"},"Si esta guía te ha sido útil para planificar tu viaje, considera apoyar el proyecto con una donación.":{"en":"If this guide helped you plan your trip, consider supporting the project with a donation.","de":"Wenn dir dieser Reiseführer bei der Planung geholfen hat, kannst du das Projekt mit einer Spende unterstützen."},"No pudimos guardar tu correo. Intenta de nuevo.":{"en":"We couldn't save your email. Please try again.","de":"Deine E-Mail-Adresse konnte nicht gespeichert werden. Bitte versuche es erneut."},"Lunes":{"en":"Monday","de":"Montag"},"Martes":{"en":"Tuesday","de":"Dienstag"},"Miércoles":{"en":"Wednesday","de":"Mittwoch"},"Jueves":{"en":"Thursday","de":"Donnerstag"},"Viernes":{"en":"Friday","de":"Freitag"},"Sábado":{"en":"Saturday","de":"Samstag"},"Domingo":{"en":"Sunday","de":"Sonntag"},"Todos los días":{"en":"Every day","de":"Täglich"},"Bus":{"en":"Bus","de":"Bus"},"Taxi":{"en":"Taxi","de":"Taxi"},"Información":{"en":"Information","de":"Informationen"},"Privacidad":{"en":"Privacy","de":"Datenschutz"},"Términos y cancelaciones":{"en":"Terms and cancellations","de":"Bedingungen und Stornierungen"},"Política de cookies":{"en":"Cookie policy","de":"Cookie-Richtlinie"},"Preferencias de cookies":{"en":"Cookie preferences","de":"Cookie-Einstellungen"},"Guía local para planificar viajes a Isla de Ometepe: hoteles, barcos, transporte, actividades, eventos y experiencias.":{"en":"Local guide to planning trips to Ometepe Island: hotels, ferries, transport, activities, events and experiences.","de":"Lokaler Reiseführer für die Insel Ometepe: Hotels, Fähren, Verkehrsmittel, Aktivitäten, Veranstaltungen und Erlebnisse."}});
Object.assign(uiTranslations,{"🎁 Beneficio Ometepe Travel":{"en":"🎁 Ometepe Travel benefit","de":"🎁 Ometepe Travel Vorteil"},"Ver beneficio":{"en":"View benefit","de":"Vorteil ansehen"},"Descubre actividades auténticas para conectar con la naturaleza, la cultura y la vida local de la isla: cocina nicaragüense, kayak, senderismo, danza, museos, volcanes y mercados tradicionales. Cada experiencia se cotiza según fecha, cantidad de personas y disponibilidad del aliado local.":{"en":"Discover authentic activities connecting you with island nature, culture and local life: Nicaraguan cooking, kayaking, hiking, dancing, museums, volcanoes and traditional markets. Quotes depend on dates, group size and local partner availability.","de":"Entdecke authentische Aktivitäten rund um Natur, Kultur und Inselleben: nicaraguanische Küche, Kajakfahren, Wandern, Tanz, Museen, Vulkane und traditionelle Märkte. Angebote richten sich nach Termin, Gruppengröße und Verfügbarkeit lokaler Partner."},"Compara hoteles, eco lodges, cabañas y opciones frente al lago en Moyogalpa, Altagracia, Santo Domingo, Balgüe y Mérida. Solicita disponibilidad sin salir de Ometepe Travel.":{"en":"Compare hotels, eco lodges, cabins and lakeside stays in Moyogalpa, Altagracia, Santo Domingo, Balgüe and Mérida. Request availability directly through Ometepe Travel.","de":"Vergleiche Hotels, Ökolodges, Hütten und Unterkünfte am See in Moyogalpa, Altagracia, Santo Domingo, Balgüe und Mérida. Frage die Verfügbarkeit direkt über Ometepe Travel an."},"Explora hoteles, eco lodges, cabañas y alojamientos frente al lago. Revisa habitaciones, comodidades, vistas, políticas y solicita disponibilidad con tu correo y WhatsApp.":{"en":"Explore hotels, eco lodges, cabins and lakeside stays. Check rooms, amenities, views and policies, and request availability using email and WhatsApp.","de":"Entdecke Hotels, Ökolodges, Hütten und Unterkünfte am See. Prüfe Zimmer, Ausstattung, Aussicht und Richtlinien und frage die Verfügbarkeit per E-Mail und WhatsApp an."},"Siguiente foto":{"en":"Next photo","de":"Nächstes Foto"},"4.5+ excelente":{"en":"4.5+ excellent","de":"4,5+ ausgezeichnet"},"4.7+ superior":{"en":"4.7+ exceptional","de":"4,7+ hervorragend"},"/ noche":{"en":"/ night","de":"/ Nacht"},"Anfitrión de este alojamiento":{"en":"Property host","de":"Gastgeber der Unterkunft"},"El alojamiento confirmará las fechas y condiciones.":{"en":"The property will confirm dates and conditions.","de":"Die Unterkunft bestätigt Termine und Bedingungen."},"Vistas y entorno":{"en":"Views and surroundings","de":"Aussicht und Umgebung"},"Los datos de contacto del alojamiento no se muestran públicamente. La comunicación se gestiona desde Ometepe Travel para proteger el flujo de solicitud y confirmación.":{"en":"Property contact details are not public. Communication is managed through Ometepe Travel to protect the request and confirmation process.","de":"Kontaktdaten der Unterkunft sind nicht öffentlich. Die Kommunikation erfolgt über Ometepe Travel, um den Anfrage- und Bestätigungsprozess zu schützen."},"Compara opciones para recorrer playas, pueblos, miradores y rutas naturales de Ometepe. Solicita disponibilidad según tus fechas, tipo de moto y recorrido esperado.":{"en":"Compare options for exploring beaches, villages, viewpoints and nature routes. Request availability for your dates, motorcycle type and planned route.","de":"Vergleiche Möglichkeiten, Strände, Dörfer, Aussichtspunkte und Naturwege zu erkunden. Frage die Verfügbarkeit für deine Reisedaten, den Motorradtyp und die geplante Route an."},"La disponibilidad, condiciones y precios finales pueden variar por temporada, fecha y lugar de entrega.":{"en":"Availability, conditions and final prices may vary by season, date and delivery location.","de":"Verfügbarkeit, Bedingungen und Endpreise können je nach Saison, Datum und Übergabeort variieren."},"Cupo disponible":{"en":"Available slot","de":"Freier Platz"},"Aún no hay un guía asignado aquí. Muy pronto sumaremos más guías turísticos locales.":{"en":"No guide has been assigned here yet. More local tour guides will be added soon.","de":"Hier ist noch kein Reiseleiter zugewiesen. Bald kommen weitere lokale Reiseleiter hinzu."},"Rutas e ideas para planificar mejor tu visita según el tipo de experiencia que buscas.":{"en":"Routes and ideas to plan your visit around the experiences you seek.","de":"Routen und Ideen für deine individuelle Reiseplanung."},"Guías locales certificados que pueden acompañarte en tus recorridos por la isla.":{"en":"Certified local guides who can accompany you around the island.","de":"Zertifizierte lokale Reiseleiter, die dich auf der Insel begleiten können."},"Lugares para descubrir en Ometepe":{"en":"Places to discover in Ometepe","de":"Orte auf Ometepe entdecken"},"Playas, reservas naturales, miradores, pueblos y puntos históricos para organizar tu recorrido.":{"en":"Beaches, nature reserves, viewpoints, villages and historic sites to plan your route.","de":"Strände, Naturschutzgebiete, Aussichtspunkte, Dörfer und historische Orte für deine Route."},"Una selección inicial de puntos naturales, playas y reservas para planificar tu ruta por la isla.":{"en":"An initial selection of natural attractions, beaches and reserves to plan your island route.","de":"Eine erste Auswahl an Naturattraktionen, Stränden und Schutzgebieten für deine Inselroute."},"Vive la isla desde su cultura, naturaleza y comunidad":{"en":"Experience the island through its culture, nature and community","de":"Erlebe die Insel durch ihre Kultur, Natur und Gemeinschaft"},"Más allá de encontrar dónde dormir, Ometepe Travel te ayuda a descubrir actividades locales para convertir tu visita en una experiencia memorable. Cotiza según tus fechas, número de personas y tipo de viaje.":{"en":"Beyond finding a place to stay, Ometepe Travel helps you discover local activities for a memorable visit. Request a quote based on dates, group size and travel style.","de":"Ometepe Travel hilft dir nicht nur bei der Unterkunftssuche, sondern auch dabei, lokale Aktivitäten für einen unvergesslichen Besuch zu entdecken. Frage ein Angebot nach Termin, Gruppengröße und Reiseart an."},"Una experiencia para vivir Ometepe de forma auténtica":{"en":"An authentic Ometepe experience","de":"Ein authentisches Erlebnis auf Ometepe"},"Esta actividad se coordina con aliados locales. Consulta las condiciones para tu fecha y grupo.":{"en":"This activity is coordinated with local partners. Check conditions for your date and group.","de":"Diese Aktivität wird mit lokalen Partnern organisiert. Erfrage die Bedingungen für deinen Termin und deine Gruppe."},"Qué indicar":{"en":"What to include","de":"Benötigte Angaben"},"Fecha deseada, número de personas, horario preferido y si necesitas transporte.":{"en":"Preferred date, group size, time and whether you need transport.","de":"Wunschtermin, Personenzahl, bevorzugte Uhrzeit und ob du Transport benötigst."},"Ometepe Travel revisará disponibilidad con el aliado local y te enviará una propuesta por correo y WhatsApp.":{"en":"Ometepe Travel will check availability with the local partner and send you an offer by email and WhatsApp.","de":"Ometepe Travel prüft die Verfügbarkeit beim lokalen Partner und sendet dir ein Angebot per E-Mail und WhatsApp."},"Solicita con anticipación, especialmente en temporada alta o si viajas en grupo.":{"en":"Request in advance, especially in high season or when traveling in a group.","de":"Frage frühzeitig an, besonders in der Hauptsaison oder bei Gruppenreisen."},"Tienda de souvenirs de Ometepe":{"en":"Ometepe souvenir shop","de":"Souvenirladen Ometepe"},"Estamos preparando un espacio para descubrir recuerdos elaborados por artesanos locales: café, cacao, miel, cerámica, textiles, piezas inspiradas en petroglifos y productos con identidad de la isla.":{"en":"We are preparing a space for souvenirs made by local artisans: coffee, cacao, honey, ceramics, textiles, petroglyph-inspired pieces and island products.","de":"Wir bereiten einen Bereich für Souvenirs lokaler Kunsthandwerker vor: Kaffee, Kakao, Honig, Keramik, Textilien, von Petroglyphen inspirierte Stücke und Inselprodukte."},"Temporadas, ofertas y experiencias locales":{"en":"Seasons, deals and local experiences","de":"Saison, Angebote und lokale Erlebnisse"},"Encuentra actividades culturales, promociones de hospedaje y propuestas de negocios aliados en la isla.":{"en":"Find cultural activities, accommodation deals and offers from island partners.","de":"Entdecke kulturelle Aktivitäten, Unterkunftsangebote und Angebote lokaler Partner."},"Guías prácticas para llegar, moverte, hospedarte y aprovechar mejor tu estadía en Isla de Ometepe.":{"en":"Practical guides for getting to Ometepe, getting around, finding accommodation and making the most of your stay.","de":"Praktische Reiseführer für Anreise, Fortbewegung, Unterkunft und einen gelungenen Aufenthalt auf Ometepe."},"Este artículo todavía no tiene contenido cargado. Muy pronto agregaremos la guía completa.":{"en":"This article has no content yet. The full guide will be added soon.","de":"Dieser Artikel enthält noch keine Inhalte. Der vollständige Reiseführer folgt bald."},"Planifica un itinerario según presupuesto, cantidad de personas, días disponibles y tipo de turismo: relax, aventura, pareja, familia, cultura o fotografía.":{"en":"Plan an itinerary based on budget, group size, available days and travel style: relaxation, adventure, couples, family, culture or photography.","de":"Plane eine Route nach Budget, Gruppengröße, verfügbaren Tagen und Reiseart: Erholung, Abenteuer, Paare, Familie, Kultur oder Fotografie."},"Fotografías y videos con crédito visible para reconocer a creadores, hoteles y aliados locales.":{"en":"Photos and videos with visible credits recognizing creators, hotels and local partners.","de":"Fotos und Videos mit sichtbaren Urheberangaben für Kreative, Hotels und lokale Partner."},"¡Gracias! Ya estás suscrito, pronto recibirás novedades de Ometepe.":{"en":"Thank you! You are subscribed and will receive Ometepe updates soon.","de":"Danke! Du bist angemeldet und erhältst bald Neuigkeiten aus Ometepe."},"Recibe guías, eventos, promociones y novedades útiles para planificar tu visita a la isla.":{"en":"Receive guides, events, deals and useful updates to plan your island visit.","de":"Erhalte Reiseführer, Veranstaltungstipps, Angebote und nützliche Neuigkeiten für deinen Inselbesuch."},"No pudimos enviar tu mensaje. Intenta de nuevo.":{"en":"We couldn't send your message. Please try again.","de":"Deine Nachricht konnte nicht gesendet werden. Bitte versuche es erneut."},"Ometepe Travel conecta viajeros con información turística, hospedajes, transporte y experiencias locales.":{"en":"Ometepe Travel connects travelers with tourist information, accommodation, transport and local experiences.","de":"Ometepe Travel verbindet Reisende mit touristischen Informationen, Unterkünften, Verkehrsmitteln und lokalen Erlebnissen."},"Escribe el mismo correo que utilizaste al solicitar. Te enviaremos un enlace seguro para entrar a tus solicitudes y reservas.":{"en":"Enter the email you used for your request. We will send a secure link to access your requests and bookings.","de":"Gib die E-Mail-Adresse deiner Anfrage ein. Wir senden dir einen sicheren Link zu deinen Anfragen und Buchungen."},"No necesitas crear ni recordar una contraseña.":{"en":"No need to create or remember a password.","de":"Du musst kein Passwort erstellen oder dir merken."},"Accede para ver tus viajes":{"en":"Sign in to view your trips","de":"Melde dich an, um deine Reisen anzusehen"},"Usa el correo con el que enviaste tu solicitud. No necesitas contraseña.":{"en":"Use the email you submitted with your request. No password needed.","de":"Verwende die E-Mail-Adresse deiner Anfrage. Kein Passwort erforderlich."},"Cuando solicites un alojamiento, moto o experiencia, aparecerá aquí.":{"en":"Your accommodation, motorcycle or experience requests will appear here.","de":"Deine Anfragen für Unterkünfte, Motorräder oder Erlebnisse erscheinen hier."},"Tienes información nueva en tu propuesta.":{"en":"Your offer has new information.","de":"Dein Angebot enthält neue Informationen."},"Chat y detalles · próximamente":{"en":"Chat and details · coming soon","de":"Chat und Details · demnächst"},"Recibimos tu solicitud. Revisaremos disponibilidad y te contactaremos por correo y WhatsApp con una propuesta.":{"en":"We received your request. We will check availability and contact you with an offer by email and WhatsApp.","de":"Wir haben deine Anfrage erhalten. Wir prüfen die Verfügbarkeit und senden dir ein Angebot per E-Mail und WhatsApp."},"También enviamos a":{"en":"We also sent to","de":"Wir haben außerdem an"},"un enlace seguro para consultar el estado en Mis viajes.":{"en":"a secure link to check your status in My trips.","de":"einen sicheren Link gesendet, um den Status unter Meine Reisen zu prüfen."},"Detectamos el servicio desde la página que visitaste":{"en":"We identified the service from the page you visited","de":"Wir haben die Leistung anhand der besuchten Seite erkannt"},"Elige un plato para tu experiencia gastronómica":{"en":"Choose a dish for your culinary experience","de":"Wähle ein Gericht für dein kulinarisches Erlebnis"},"Selecciona una opción para tu solicitud.":{"en":"Select an option for your request.","de":"Wähle eine Option für deine Anfrage."},"Muy pronto agregaremos más detalles sobre este destino: ubicación, recomendaciones y negocios cercanos.":{"en":"More details about this destination will be added soon: location, recommendations and nearby businesses.","de":"Bald ergänzen wir weitere Informationen zu diesem Reiseziel: Lage, Empfehlungen und Geschäfte in der Nähe."},"Muy pronto ampliaremos esta guía con una ruta día a día, recomendaciones y negocios locales.":{"en":"We will soon expand this guide with a daily itinerary, recommendations and local businesses.","de":"Bald erweitern wir diesen Reiseführer um eine Tagesroute, Empfehlungen und lokale Unternehmen."},"Última actualización: 7 de septiembre de 2026":{"en":"Last updated: September 7, 2026","de":"Zuletzt aktualisiert: 7. September 2026"},"Usamos almacenamiento necesario para que el sitio funcione. Las analíticas de Google, Meta y Microsoft solo se activan con tu permiso.":{"en":"We use essential storage to operate the website. Google, Meta and Microsoft analytics are enabled only with your permission.","de":"Wir verwenden notwendigen Speicher für den Betrieb der Website. Analysedienste von Google, Meta und Microsoft werden nur mit deiner Zustimmung aktiviert."},"Principal":{"en":"Main navigation","de":"Hauptnavigation"},"Navegación móvil":{"en":"Mobile navigation","de":"Mobile Navigation"},"Cerrar suscripción":{"en":"Close subscription","de":"Anmeldung schließen"},"Tu correo":{"en":"Your email","de":"Deine E-Mail-Adresse"},"Planifica tu viaje con información actualizada":{"en":"Plan your trip with up-to-date information","de":"Plane deine Reise mit aktuellen Informationen"},"Recibe ofertas de alojamientos":{"en":"Receive accommodation deals","de":"Unterkunftsangebote erhalten"},"Filtros de alojamientos":{"en":"Accommodation filters","de":"Unterkunftsfilter"},"Cualquier precio":{"en":"Any price","de":"Beliebiger Preis"},"Filtrar por comodidades":{"en":"Filter by amenities","de":"Nach Ausstattung filtern"},"Recibe eventos y promociones":{"en":"Receive events and deals","de":"Veranstaltungen und Angebote erhalten"},"Cantidad de personas":{"en":"Number of people","de":"Personenzahl"},"Presupuesto estimado":{"en":"Estimated budget","de":"Geschätztes Budget"},"Alianzas":{"en":"Partnerships","de":"Partnerschaften"},"Soporte":{"en":"Support","de":"Support"}});
Object.assign(uiTranslations,{"Alquiler de motos":{"en":"Motorbike rentals","de":"Motorradverleih"},"Artículo no disponible":{"en":"Article unavailable","de":"Artikel nicht verfügbar"},"Blog":{"en":"Blog","de":"Blog"},"Buscar artículos":{"en":"Search articles","de":"Artikel suchen"},"Compartir artículo":{"en":"Share article","de":"Artikel teilen"},"Foto anterior":{"en":"Previous photo","de":"Vorheriges Foto"},"Historias de una isla":{"en":"Stories from an island","de":"Geschichten einer Insel"},"Leer artículo":{"en":"Read article","de":"Artikel lesen"},"No hay artículos disponibles.":{"en":"No articles available yet.","de":"Noch keine Artikel verfügbar."},"Sigue explorando":{"en":"Keep exploring","de":"Weiter entdecken"},"Todos":{"en":"All","de":"Alle"},"Ver galería":{"en":"View gallery","de":"Galerie ansehen"},"Volver al blog":{"en":"Back to blog","de":"Zurück zum Blog"},"Fechas de consulta":{"en":"Enquiry dates","de":"Anfragedaten"},"fechas por confirmar":{"en":"dates to be confirmed","de":"Termine noch zu bestätigen"},"Estas fechas se incluirán automáticamente al solicitar disponibilidad.":{"en":"These dates will be included automatically when you request availability.","de":"Diese Termine werden bei der Verfügbarkeitsanfrage automatisch übernommen."},"Quitar filtro":{"en":"Remove filter","de":"Filter entfernen"},"hasta":{"en":"up to","de":"bis zu"},"personas":{"en":"people","de":"Personen"},"reseñas":{"en":"reviews","de":"Bewertungen"},"Anfitrión":{"en":"Host","de":"Gastgeber"},"Alojamiento en":{"en":"Accommodation in","de":"Unterkunft in"},"Mascotas":{"en":"Pets","de":"Haustiere"},"Niños":{"en":"Children","de":"Kinder"},"Recibe novedades de barcos, eventos y promociones para visitar Ometepe.":{"en":"Get ferry updates, events and offers for your visit to Ometepe.","de":"Erhalte Fährinformationen, Veranstaltungen und Angebote für deine Ometepe-Reise."},"Por noche":{"en":"Per night","de":"Pro Nacht"},"El alojamiento confirmará los precios y las condiciones.":{"en":"The accommodation will confirm prices and terms.","de":"Die Unterkunft bestätigt Preise und Bedingungen."}});
Object.assign(uiTranslations,{"Por confirmar":{"en":"To be confirmed","de":"Noch zu bestätigen"},"Consultar con el operador":{"en":"Ask the operator","de":"Beim Betreiber nachfragen"},"Desde":{"en":"From","de":"Ab"},"Entrega:":{"en":"Delivery:","de":"Übergabe:"},"Depósito:":{"en":"Deposit:","de":"Kaution:"},"Requisitos:":{"en":"Requirements:","de":"Anforderungen:"},"Enviando…":{"en":"Sending…","de":"Wird gesendet…"},"dd/mm/aaaa":{"en":"dd/mm/yyyy","de":"TT/MM/JJJJ"},"Abrir calendario":{"en":"Open calendar","de":"Kalender öffnen"},"Ingresa una fecha válida con el formato día/mes/año.":{"en":"Enter a valid date in day/month/year format.","de":"Bitte Datum im Format Tag/Monat/Jahr eingeben."},"Elige una salida posterior a la llegada.":{"en":"Choose a check-out date after check-in.","de":"Wähle ein Abreisedatum nach der Ankunft."},"alojamiento encontrado":{"en":"accommodation found","de":"Unterkunft gefunden"},"alojamientos encontrados":{"en":"accommodations found","de":"Unterkünfte gefunden"},"Puedes abrir cada ficha para ver habitaciones, comodidades, vistas, políticas y solicitar disponibilidad.":{"en":"Open a listing to check rooms, amenities, views, policies and enquire about availability.","de":"Öffne die Unterkunft, um Zimmer, Ausstattung, Aussicht und Bedingungen zu prüfen und Verfügbarkeit anzufragen."},"No pudimos cargar los alojamientos.":{"en":"We could not load the accommodations.","de":"Die Unterkünfte konnten nicht geladen werden."},"Te avisamos cuando haya nuevas opciones, promociones y disponibilidad para viajar a Ometepe.":{"en":"Get updates about new stays, offers and availability on Ometepe.","de":"Erhalte Nachrichten über neue Unterkünfte, Angebote und Verfügbarkeit auf Ometepe."},"Te avisamos sobre actividades culturales, temporadas y promociones de negocios locales.":{"en":"Get updates about cultural activities, seasonal events and offers from local businesses.","de":"Erhalte Nachrichten zu Kulturveranstaltungen, Saisonangeboten und Aktionen lokaler Betriebe."},"Recibe novedades de Ometepe":{"en":"Get Ometepe updates","de":"Neuigkeiten von Ometepe"},"Déjanos tu correo para recibir guías, eventos y avisos útiles para planificar tu viaje.":{"en":"Leave your email to receive guides, events and helpful travel updates.","de":"Gib deine E-Mail-Adresse ein, um Reiseführer, Veranstaltungen und nützliche Reisetipps zu erhalten."},"Página no publicada":{"en":"Page not published","de":"Seite nicht veröffentlicht"},"Guías turísticos":{"en":"Local tour guides","de":"Lokale Reiseleiter"}});
Object.assign(uiTranslations,{"Ampliar foto":{"en":"Enlarge photo","de":"Foto vergrößern"},"Seleccionar foto":{"en":"Select photo","de":"Foto auswählen"},"Foto":{"en":"Photo","de":"Foto"}});
Object.assign(uiTranslations,{"Reproducir galería":{"en":"Play slideshow","de":"Diashow abspielen"},"Pausar galería":{"en":"Pause slideshow","de":"Diashow pausieren"},"Categoría":{"en":"Category","de":"Kategorie"},"Gastronomía":{"en":"Food and dining","de":"Gastronomie"},"Naturaleza":{"en":"Nature","de":"Natur"},"Todas":{"en":"All","de":"Alle"}});
function initialLanguage(){return splitLanguage(location.pathname).lang}
Object.assign(uiTranslations,{"Isla de Ometepe · Nicaragua":{"en":"Ometepe Island · Nicaragua","de":"Insel Ometepe · Nicaragua"},"viajero":{"en":"traveller","de":"Reisender"},"viajeros":{"en":"travellers","de":"Reisende"},"Servicio seleccionado":{"en":"Selected service","de":"Ausgewählte Leistung"},"Fecha de actividad":{"en":"Activity date","de":"Datum der Aktivität"},"Fecha de inicio":{"en":"Start date","de":"Startdatum"},"Fecha de devolución":{"en":"Return date","de":"Rückgabedatum"},"Fecha de llegada":{"en":"Arrival date","de":"Anreisedatum"},"Fecha de salida":{"en":"Departure date","de":"Abreisedatum"},"Fecha de salida (opcional)":{"en":"Departure date (optional)","de":"Abreisedatum (optional)"},"Fechas de renta":{"en":"Rental dates","de":"Mietdaten"},"Fechas y viajeros":{"en":"Dates and travellers","de":"Reisedaten und Reisende"},"Tus datos":{"en":"Your details","de":"Deine Angaben"},"Revisar y enviar":{"en":"Review and send","de":"Prüfen und senden"},"Cotización de experiencia":{"en":"Experience quote","de":"Erlebnisanfrage"},"Solicitud de disponibilidad":{"en":"Availability request","de":"Verfügbarkeitsanfrage"},"Cotiza una experiencia local en Ometepe":{"en":"Request a local experience in Ometepe","de":"Ein lokales Erlebnis auf Ometepe anfragen"},"Solicita una propuesta para tu viaje a Ometepe":{"en":"Request a proposal for your Ometepe trip","de":"Ein Angebot für deine Ometepe-Reise anfragen"},"Enviar solicitud de cotización":{"en":"Send quote request","de":"Angebot anfragen"},"Enviar solicitud":{"en":"Send request","de":"Anfrage senden"},"Horario habitual":{"en":"Regular schedule","de":"Regulärer Fahrplan"}});
Object.assign(uiTranslations,{"imperdibles":{en:"unmissable",de:"unvergesslich"}});
Object.assign(uiTranslations,{
  "Lectura destacada":{en:"Featured reading",de:"Empfohlene Lektüre"},
  "El blog no está disponible temporalmente":{en:"The blog is temporarily unavailable",de:"Der Blog ist vorübergehend nicht verfügbar"},
  "Intenta de nuevo en unos minutos.":{en:"Please try again in a few minutes.",de:"Bitte versuche es in einigen Minuten erneut."},
  "Prueba con otra búsqueda o categoría.":{en:"Try another search or category.",de:"Versuche eine andere Suche oder Kategorie."},
  "Muy pronto agregaremos nuevas historias de Ometepe.":{en:"New Ometepe stories are coming soon.",de:"Bald erscheinen neue Geschichten aus Ometepe."}
});
Object.assign(uiTranslations,{
  "Propuesta":{en:"Offer",de:"Angebot"},
  "Precio total":{en:"Total price",de:"Gesamtpreis"},
  "Depósito solicitado":{en:"Deposit requested",de:"Anzahlung erforderlich"},
  "No se solicita depósito":{en:"No deposit requested",de:"Keine Anzahlung erforderlich"},
  "Métodos de pago":{en:"Payment methods",de:"Zahlungsmethoden"},
  "Plazo de pago":{en:"Payment deadline",de:"Zahlungsfrist"},
  "Propuesta válida hasta":{en:"Offer valid until",de:"Angebot gültig bis"},
  "Instrucciones de pago":{en:"Payment instructions",de:"Zahlungshinweise"},
  "Política de cancelación":{en:"Cancellation policy",de:"Stornierungsbedingungen"},
  "Política de devolución":{en:"Refund policy",de:"Erstattungsbedingungen"},
  "Mensaje del alojamiento":{en:"Message from the accommodation",de:"Nachricht der Unterkunft"},
  "Aún no hay una propuesta":{en:"There is no offer yet",de:"Noch kein Angebot vorhanden"},
  "horas para pagar":{en:"hours to pay",de:"Stunden zur Zahlung"},
  "Pago coordinado directamente con el alojamiento":{en:"Payment is arranged directly with the accommodation",de:"Die Zahlung wird direkt mit der Unterkunft vereinbart"}
});
let currentLanguage=initialLanguage();
Object.assign(uiTranslations,{'Horario de referencia':{en:'Reference schedule',de:'Referenzfahrplan'},'Horario revisado':{en:'Reviewed schedule',de:'Geprüfter Fahrplan'},'Última revisión':{en:'Last review',de:'Letzte Prüfung'},'Todos los días':{en:'Every day',de:'Täglich'},'Horarios':{en:'Schedules',de:'Fahrpläne'},'Alquiler':{en:'Rentals',de:'Verleih'},'Buses':{en:'Buses',de:'Busse'},'en Ometepe':{en:'on Ometepe',de:'auf Ometepe'},'Transporte':{en:'Transport',de:'Verkehr'},'Alquiler de vehículos':{en:'Vehicle rentals',de:'Fahrzeugverleih'},'Alquiler de vehículos en Ometepe':{en:'Vehicle rentals on Ometepe',de:'Fahrzeugverleih auf Ometepe'},'Explora Ometepe a tu ritmo. Encuentra motos, scooters y cuatrimotos disponibles en el catálogo y consulta por tus fechas.':{en:'Explore Ometepe at your own pace. Browse motorcycles, scooters and ATVs and enquire about your dates.',de:'Erkunde Ometepe in deinem Tempo. Entdecke Motorräder, Roller und Quads und frage für deine Reisedaten an.'}});
Object.assign(uiTranslations,{
  "opcional":{en:"optional",de:"optional"},
  "Acepto que Ometepe Travel me contacte por WhatsApp sobre esta solicitud.":{en:"I agree that Ometepe Travel may contact me on WhatsApp about this request.",de:"Ich stimme zu, dass Ometepe Travel mich zu dieser Anfrage per WhatsApp kontaktieren darf."},
  "consentimiento aceptado":{en:"consent given",de:"Einwilligung erteilt"}
});
function tr(value){return uiTranslations[value]?.[currentLanguage]||value}
function LanguagePicker({lang,onLanguage}){const[open,setOpen]=useState(false);const ref=useRef(null);useEffect(()=>{const close=e=>{if(ref.current&&!ref.current.contains(e.target))setOpen(false)};document.addEventListener('mousedown',close);return()=>document.removeEventListener('mousedown',close)},[]);const options=[['es','ES','Español'],['en','EN','English'],['de','DE','Deutsch']];return <div ref={ref} className="ot-language"><Globe2 size={17}/><button type="button" className="ot-language-toggle" aria-label="Language / Idioma / Sprache" aria-expanded={open} onClick={()=>setOpen(v=>!v)}><span>{lang.toUpperCase()}</span><ChevronDown size={15}/></button>{open&&<div className="ot-language-menu" role="menu">{options.map(([value,short,label])=><button type="button" role="menuitem" className={value===lang?'active':''} key={value} onClick={()=>{onLanguage(value);setOpen(false)}}><span>{short}</span><small>{label}</small></button>)}</div>}</div>}
function usePath(){const current=()=>location.pathname+location.search+location.hash;const[p,setP]=useState(current());useEffect(()=>{history.scrollRestoration='manual';const f=()=>setP(current());addEventListener('popstate',f);return()=>removeEventListener('popstate',f)},[]);React.useLayoutEffect(()=>{if(!location.hash)window.scrollTo({top:0,behavior:'instant'});else requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView({behavior:'instant'}));},[p]);return[p,(path)=>{if(path===current())return;history.pushState({},'',path);setP(path)}]}

Object.assign(uiTranslations,{"Capacidad":{en:"Capacity",de:"Kapazität"},"Programado":{en:"Scheduled",de:"Geplant"},"Próxima salida":{en:"Next departure",de:"Nächste Abfahrt"},"Proyecto independiente":{en:"Independent project",de:"Unabhängiges Projekt"}});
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
    <div><span>{tr("🎁 Beneficio Ometepe Travel")}</span><h3>{benefit.title}</h3><p>{benefit.description}</p></div>
    <button className="btn small" onClick={()=>trackEvent('ViewBenefitDetail',{slug:targetSlug,benefit:benefit.title})}>{tr("Ver beneficio")}</button>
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
  return {label,type,slug:hotel||moto||exp||service||null,checkin:q.get('checkin')||'',checkout:q.get('checkout')||'',adults:q.get('adults')||'',days:Math.min(30,Math.max(0,Number.parseInt(q.get('days'),10)||0))};
}

function routeWeatherSummary(routes){
  const entries=DATA.ferry.filter(row=>[routes].flat().includes(row.route));
  const report=entries.find(row=>row.weatherStatus==='cancelled') || entries.find(row=>row.weatherStatus==='delay') || entries.find(row=>row.weatherStatus==='unknown') || entries[0];
  return {status:report?.weatherStatus || 'unknown', note:report?.weatherNote, source:report?.source, updated:report?.updatedAt};
}
function nextDeparture(routes) {
  return ferrySettingsReady&&catalogReady.has("ferry")&&!catalogErrors.has("ferry")?findNextFerry(DATA.ferry,DATA.settings.ferryScheduleExceptions,routes):undefined;
}
function useMinuteClock(){
  const [,tick]=useState(0);
  useEffect(()=>{const id=setInterval(()=>tick(n=>n+1),60000);return ()=>clearInterval(id)},[]);
}
function setSeo(title,desc,schema=null,image=null){useEffect(()=>{
 const {lang,route}=splitLanguage(location.pathname);
 const info=STATIC_ROUTES.includes(route)?pageInfo(route,lang):null;
 const translatedTitle=info?.title||title;
 const translatedDescription=info?.description||desc;
 const languages=info?LANGS:activeDetailLanguages(route);
 const alternate=languages.map(l=>({lang:l,url:SITE+localizedPath(l,route)}));
 const pathCanonical=SITE+localizedPath(lang,route);
 const isMissing=lang!=='es'&&!info&&!languages.includes(lang);
 const canonical=isMissing?SITE+localizedPath('es',route):pathCanonical;
 const img=image||DATA.settings.og||'/optimized/ometepe-share.jpg';
 applySeo({title:translatedTitle,description:translatedDescription,canonical,image:img,
  lang,alternates:alternate,robots:isMissing?'noindex,follow':'index,follow',
  schema:info?{'@type':'WebPage',name:translatedTitle,description:translatedDescription,url:canonical}
   :schema||touristDestinationSchema({title:translatedTitle,description:translatedDescription,url:canonical,image:img})});
},[title,desc,image,DATA.settings.og,currentLanguage])}
function App(){React.useLayoutEffect(()=>{document.documentElement.classList.remove('ot-home-starting')},[]);const[lang,setLang]=useState(initialLanguage);currentLanguage=lang;useEffect(()=>{document.documentElement.lang=lang;try{localStorage.setItem('ot-language',lang)}catch{}},[lang]);const[path,go]=usePath();useEffect(()=>{const newLang=splitLanguage(path.split(/[?#]/)[0]).lang;if(newLang!==lang)setLang(newLang)},[path]);const[menu,setMenu]=useState(false);const[guestSession,setGuestSession]=useState(null);const[authReady,setAuthReady]=useState(!hasSupabase);const[,bumpLive]=useState(0);useEffect(()=>{initTracking()},[]);useEffect(()=>startCoreWebVitals(),[]);useEffect(()=>{if(!GUEST_ACCESS_ENABLED){setAuthReady(true);return;}let active=true;getGuestSession().then(s=>{if(active)setGuestSession(s)}).catch(()=>{}).finally(()=>{if(active)setAuthReady(true)});const stop=onGuestAuthChange(s=>{setGuestSession(s);setAuthReady(true)});return()=>{active=false;stop()}},[]);const inFlight=useRef(new Map());
 const translationsRequest=useRef(null);
 const mounted=useRef(true);
 useEffect(()=>()=>{mounted.current=false;},[]);
 const jobs={hotels:fetchLiveHotels,hotelDetails:()=>fetchLiveHotels({details:true}),motos:fetchLiveMotorcycles,experiences:fetchLiveExperiences,
  events:fetchLiveEvents,posts:fetchLiveBlogPosts,ferry:fetchLiveFerrySchedules,
  transport:fetchLiveLandTransport,gallery:fetchLiveGallery,
  tourGuides:fetchLiveTourGuides,boatOperators:fetchLiveBoatOperators,
  destinations:fetchLiveDestinations,guides:fetchLiveTravelGuides};
 function ensureCatalog(key){
  if(catalogReady.has(key))return Promise.resolve();
  const existing=inFlight.current.get(key);
  if(existing)return existing;
  const fetcher=jobs[key];
  if(!fetcher)return Promise.resolve();
  const pending=Promise.resolve().then(fetcher).then(rows=>{
   if(!mounted.current)return;
   if(!Array.isArray(rows))throw Error('Catalog unavailable');
   // Full hotel data must never be overwritten by a slower listing response.
   if(key==='hotels'&&catalogReady.has('hotelDetails'))return;
   const dataKey=key==='hotelDetails'?'hotels':key;
   const catalogRows=key==='transport'?mergeLandTransportReference(rows):rows;
   ORIGINAL_CATALOG[dataKey]=key==='experiences'?catalogRows.map(e=>({...e,icon:EXPERIENCE_ICONS[e.iconName]||Compass})):catalogRows;
   DATA[dataKey]=(dataKey in TRANSLATION_TYPES)?ORIGINAL_CATALOG[dataKey].map(row=>translateCatalogRow(dataKey,row,currentLanguage)):ORIGINAL_CATALOG[dataKey];
   catalogErrors.delete(key);
   if(key==='hotelDetails')catalogErrors.delete('hotels');
  }).catch(()=>{
   if(mounted.current)catalogErrors.add(key);
  }).finally(()=>{
   if(mounted.current){
    catalogReady.add(key);
    if(key==='hotelDetails'&&!catalogErrors.has('hotelDetails'))catalogReady.add('hotels');
    bumpLive(x=>x+1);
   }
  });
  inFlight.current.set(key,pending);
  return pending;
 }
 function ensureTranslations(){
  if(translationsRequest.current)return translationsRequest.current;
  const pending=fetchContentTranslations().then(rows=>{
   if(!mounted.current)return;
   CATALOG_TRANSLATIONS=rows;
   relocalizeCatalog(currentLanguage);
   bumpLive(x=>x+1);
  }).catch(()=>{});
  translationsRequest.current=pending;
  return pending;
 }
 useEffect(()=>{
  const {route}=splitLanguage(path.split('?')[0].split('#')[0]);
  const cleanRoute=route||'inicio';
  const needed=catalogKeysForRoute(cleanRoute,location.search);
  Promise.allSettled(needed.map(key=>ensureCatalog(key))).then(()=>{
   if(mounted.current)setLiveReady(true);
  });
  if(shouldFetchCatalogTranslations(cleanRoute,lang))void ensureTranslations();
  // The gallery is below the fold; do not compete with ferry/stay data at first paint.
  if(cleanRoute==='inicio'){
   const idle=setTimeout(()=>{if(mounted.current)void ensureCatalog('gallery');},1300);
   return()=>clearTimeout(idle);
  }
 },[path,lang]);
 useEffect(()=>{
  let active=true;
  fetchPublishedPageSlugs().then(slugs=>{
   if(active){publicPageSlugs=new Set(slugs);bumpLive(x=>x+1);}
  }).catch(()=>{});
  return()=>{active=false;};
 },[]);
 useEffect(()=>{
  let active=true;
  fetchSiteSettings().then(settings=>{
   if(!active)return;
   ferrySettingsReady=true;
   if(!settings){bumpLive(x=>x+1);return;}
   Object.assign(DATA.settings,Object.fromEntries(Object.entries(settings).filter(([,v])=>v)));
   if(settings.favicon){
    const icon=document.querySelector('link[rel="icon"]')||document.head.appendChild(document.createElement('link'));
    icon.rel='icon';icon.href="/brand/icon-color.svg?v=2027";
   }
   if(settings.heroImageUrl){
    DATA.hero.fallback=settings.heroImageUrl;
    try{localStorage.setItem('ro_hero_image',settings.heroImageUrl)}catch{}
   }
   if(settings.heroVideoUrl)DATA.hero.video=settings.heroVideoUrl;
   bumpLive(x=>x+1);
  }).catch(()=>{if(active){ferrySettingsFailed=true;bumpLive(x=>x+1);}});
  return()=>{active=false;};
 },[]);
 useEffect(()=>{relocalizeCatalog(lang);bumpLive(x=>x+1)},[lang]);useEffect(()=>{trackPage(path)},[path]);useEffect(()=>{const c=splitLanguage(path.split('?')[0].split('#')[0]).route||'inicio';document.body.classList.toggle('ro-has-sticky-cta',['hotel/','experiencia/','actividad/','moto/'].some(x=>c.startsWith(x)))},[path]);const L=txt[lang];const clean=splitLanguage(path.split('?')[0].split('#')[0]).route||'inicio';useEffect(()=>{if(location.hash==='#galeria')requestAnimationFrame(()=>document.getElementById('galeria')?.scrollIntoView())},[path]);
 const nav=p=>{const url=new URL(p,location.origin);const route=normalizePublicRoute(splitLanguage(url.pathname).route);go(localizedPath(lang,route)+url.search+url.hash);setMenu(false)};
 const switchLanguage=choice=>{
  if(!LANGS.includes(choice)||choice===lang)return;
  const route=splitLanguage(location.pathname).route;
  const [prefix,slug]=route.split('/');
  if(choice!=='es'&&DETAIL_ROUTES[prefix]&&slug&&!activeDetailLanguages(route).includes(choice)){
   setLang(choice);go(localizedPath(choice,PARENT_ROUTE[prefix]));return;
  }
  setLang(choice);go(localizedPath(choice,route)+location.search);
 };
 useEffect(()=>{
  const listener=e=>{
   const a=e.target instanceof Element?e.target.closest('a[href^="/"]'):null;
   if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target||a.hasAttribute('download'))return;
   const href=a.getAttribute('href');
   if(!href||href.startsWith('//')||/^\/(?:api|assets|brand)\//.test(href)||/\.(?:png|jpg|jpeg|svg|ico|pdf)$/.test(href))return;
   e.preventDefault();e.stopPropagation();nav(href);
  };
  document.addEventListener('click',listener,true);
  return()=>document.removeEventListener('click',listener,true);
 },[lang]);
 useEffect(()=>{
  const root=document.getElementById('root');if(!root)return;
  const rewrite=()=>{
   root.querySelectorAll('a[href^="/"]').forEach(a=>{
    const href=a.getAttribute('href');
    if(!href||href.startsWith('//')||/^\/(?:api|assets|brand)\//.test(href)||/\.(?:png|jpg|jpeg|svg|ico|pdf)$/.test(href))return;
    const u=new URL(href,location.origin);
    const route=normalizePublicRoute(splitLanguage(u.pathname).route);
    const localized=localizedPath(lang,route)+u.search+u.hash;
    if(localized!==href)a.setAttribute('href',localized);
   });
  };
  rewrite();const obs=new MutationObserver(rewrite);obs.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['href']});
  return()=>obs.disconnect();
 },[lang,clean]);
 return <><Nav home={clean==='inicio'||clean==='destinos'} lang={lang} onLanguage={switchLanguage} L={L} go={nav} menu={menu} setMenu={setMenu} session={guestSession}/><MobileIsland routeKey={path} lang={lang} onLanguage={switchLanguage} L={L} go={nav} session={guestSession}/><main className={'ot-route ot-app-public ot-app-'+clean.split('/')[0]+(clean==='inicio'?' ot-home':'')}><CookieConsent/><div className="ot-route-content" key={path.split("#")[0]}><Router clean={clean} L={L} go={nav} session={guestSession} authReady={authReady}/><EditorialFaq route={clean==='inicio'?'':clean} lang={lang}/>{clean==='inicio'&&<DonateBanner/>}</div></main><Footer L={L} go={nav} session={guestSession}/></>}
function Router({clean,L,go,session,authReady}){
  if(clean==='confirmar-solicitud')return <RequestEmailVerification go={go}/>;
  if(!publicRouteVisible(clean==='inicio'?'':clean))return <StatusPage title="Página no publicada"/>;
  const [section,slug] = clean.split('/');
  const collections = {hoteles:'hotels',favoritos:'hotels',hotel:'hotels',alquiler:'motos',moto:'motos',
    actividades:'experiences',experiencias:'experiences',actividad:'experiences',experiencia:'experiences',
    destinos:'destinations',destino:'destinations',guias:'guides',guia:'guides',blog:'posts',
    eventos:'events','eventos-y-promociones':'events',evento:'events','horario-barcos':'ferry','transporte-terrestre':'transport'};
  const listings={hotels:'hoteles',motos:'alquiler',experiences:'actividades',destinations:'destinos',guides:'guias',events:'eventos',posts:'blog'};
  const query=new URLSearchParams(location.search);
  const requested=section==='reservar' && ['hotel','moto','experience','actividad'].find(k=>query.has(k));
  const collection=collections[requested || section] || (requested==='experience'?'experiences':null);
  if(collection && section!=='guias'){
    const catalog=DATA[collection];
    const target=requested ? query.get(requested) : slug;
    const needsHotelDetails=collection==='hotels'&&(section==='hotel'||requested==='hotel');
    if(needsHotelDetails&&!catalogReady.has('hotelDetails'))return <CatalogLoading/>;
    if(needsHotelDetails&&catalogErrors.has('hotelDetails'))return <StatusPage title="El catálogo no está disponible" retry/>;
    if(!catalogReady.has(collection)) return <CatalogLoading/>;
    if(catalogErrors.has(collection) && !(section==='guias' && DATA.tourGuides.length)) return <StatusPage title="El catálogo no está disponible" retry/>;
    if(target && !catalog.some(row=>String(row.slug).toLowerCase()===String(target).toLowerCase())) return <StatusPage title="Esta ficha ya no está disponible" back={listings[collection]}/>;
    if(!catalog.length && !['ferry','guides'].includes(collection)) return <StatusPage title="Todavía no hay publicaciones en esta sección"/>;
  }
  if(clean==='confirmar-solicitud')return <RequestEmailVerification go={go}/>;if(clean==='privacidad')return <LegalPage type="privacy"/>;if(clean==='terminos')return <LegalPage type="terms"/>;if(clean==='cookies')return <LegalPage type="cookies"/>;if(clean==='iniciar-sesion'||clean==='mis-viajes'){if(!GUEST_ACCESS_ENABLED)return <Home L={L} go={go}/>;return clean==='iniciar-sesion'?<GuestLogin session={session} go={go}/>:<MyTrips session={session} authReady={authReady} go={go}/>;}if(clean==='hoteles'||clean==='favoritos')return <Hotels L={L} go={go}/>;if(clean.startsWith('hotel/'))return <HotelDetail slug={clean.split('/')[1]} L={L} go={go}/>;if(clean==='alquiler')return <Motos L={L} go={go}/>;if(clean.startsWith('moto/'))return <MotoDetail slug={clean.split('/')[1]} L={L} go={go}/>;if(clean==='horario-barcos')return <SchedulePage L={L}/>;if(clean==='transporte-terrestre')return <Transport L={L}/>;if(clean==='guias')return <Guides L={L} go={go}/>;if(clean.startsWith('guia/'))return <GuideDetail slug={clean.split('/')[1]} go={go}/>;if(clean==='destinos')return <Destinations go={go}/>;if(clean.startsWith('destino/'))return <GenericDetail kind="Destino" item={DATA.destinations.find(x=>String(x.slug).toLowerCase()===String(clean.split('/')[1]).toLowerCase())}/>;if(clean==='actividades'||clean==='experiencias')return <Activities L={L} go={go}/>;if(clean.startsWith('actividad/')||clean.startsWith('experiencia/'))return <ExperienceDetail slug={clean.split('/')[1]} go={go}/>;if(clean==='eventos'||clean==='eventos-y-promociones')return <Events go={go}/>;if(clean.startsWith('evento/'))return <EventDetail slug={clean.split('/')[1]} go={go}/>;if(clean==='blog')return <Blog go={go}/>;if(clean.startsWith('blog/'))return <Post slug={clean.split('/')[1]} L={L}/>;if(clean==='contacto')return <Contact L={L}/>;if(clean==='reservar')return <ReservePage L={L} session={session} go={go}/>;return clean==='inicio'?<Home L={L} go={go}/>:<StatusPage title="Página no encontrada"/>}
function EditorialFaq({route,lang}){
 const items=STATIC_ROUTES.includes(route)?pageFaq(route,lang):[];
 if(!items.length)return null;
 return <section className="seo-faq ot-faq-section" aria-labelledby="faq-heading"><div className="head"><p className="eyebrow">Ometepe Travel</p><h2 id="faq-heading">{faqTitle(lang)}</h2></div><div className="seo-faq-grid">{items.map(x=><details key={x.question}><summary>{x.question}<ChevronDown size={18}/></summary><p>{x.answer}</p></details>)}</div></section>;
}
function CatalogLoading(){return <section className="page white" aria-busy="true" aria-label={tr('Cargando catálogo…')}><div className="ot-loading-grid">{Array.from({length:6},(_,i)=><div className="ot-loading-card" key={i}><div/><span/><span/></div>)}</div></section>}
function StatusPage({title, back, retry}) {
  title=tr(title);
  setSeo(title+' | Ometepe Travel',title);
  return <section className="page white ot-global-status"><Compass size={42}/><h1>{title}</h1><p>{tr("Consulta otras opciones para tu viaje.")}</p>{retry&&<button className="btn" onClick={()=>location.reload()}>{tr("Volver a intentar")}</button>} <a href={'/'+(back||'')}>{tr(back?'Volver al catálogo':'Volver al inicio')}</a></section>;
}
const navigation = [
  ['Alojamientos','/hoteles'],
  ['Alquiler','/alquiler'],['Horarios',[['Barcos','/horario-barcos'],['Buses','/transporte-terrestre']]],
  ['Experiencias',[['Guías de viaje','/guias'],['Destinos','/destinos'],['Actividades','/actividades']]],
  ['Blog','/blog'],['Contacto','/contacto']
];
const visibleNavigation=()=>navigation.map(([name,dest])=>[name,Array.isArray(dest)?dest.filter(([,url])=>publicRouteVisible(url.slice(1))):dest])
 .filter(([,dest])=>Array.isArray(dest)?dest.length:publicRouteVisible(dest==='/'?'':dest.slice(1)));
function navActive(url){const p='/'+splitLanguage(location.pathname).route;if(p===url)return true;const aliases={'/hoteles':['/hotel/','/favoritos'],'/alquiler':['/moto/'],'/guias':['/guia/'],'/destinos':['/destino/'],'/actividades':['/actividad/','/experiencia/','/experiencias'],'/eventos-y-promociones':['/evento/','/eventos'],'/blog':['/blog/']};return (aliases[url]||[]).some(x=>x.endsWith('/')?p.startsWith(x):p===x)}
function Nav({session,lang,onLanguage,home=false}){
  const [atTop,setAtTop]=useState(()=>window.scrollY<70);
  useEffect(()=>{
    if(!home)return;
    const sync=()=>setAtTop(window.scrollY<70);
    sync();window.addEventListener('scroll',sync,{passive:true});
    return()=>window.removeEventListener('scroll',sync);
  },[home]);
  const glass=home&&atTop;
  const [savedOpen,setSavedOpen]=useState(false);
  const [open,setOpen]=useState('');
  useEffect(()=>setOpen(''),[location.pathname]);
  const nav=React.useRef(null);
  useEffect(()=>{
    if(!open)return;
    const close=e=>{if(!nav.current?.contains(e.target))setOpen('')};
    document.addEventListener('pointerdown',close);
    return ()=>document.removeEventListener('pointerdown',close);
  },[open]);
  return <header className={'nav ot-premium-nav'+(home?' ot-home-nav':'')+(glass?' ot-home-nav-glass':'')}>
    <a className="brand" href={localizedPath(lang,"/")} aria-label={"Ometepe Travel — "+tr("Volver al inicio")} aria-current={navActive("/")?"page":undefined}><span className="ot-brand-icon"><img src="/brand/logo-white.svg" width="150" height="52" alt="Ometepe Travel"/></span><span className="ot-premium-wordmark" aria-hidden="true">Ometepe<span>travel</span></span></a>
    <nav ref={nav} aria-label={tr("Principal")} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setOpen('')}} onKeyDown={e=>{
      if(e.key==='Escape'){nav.current.querySelector('[aria-expanded="true"]')?.focus();setOpen('')}
    }}>{visibleNavigation().map(([name,destination])=>typeof destination==='string'
      ? <a href={localizedPath(lang,destination)} key={name} aria-current={navActive(destination)?"page":undefined}>{tr(name)}</a>
      : <div className="nav-group" key={name}><button className={destination.some(([,url])=>navActive(url))?"ot-nav-active":undefined} aria-expanded={open===name} onClick={()=>setOpen(open===name?'':name)}>{tr(name)}<ChevronDown size={15}/></button>
        {open===name&&<div className="nav-submenu">{destination.map(([label,url])=><a href={localizedPath(lang,url)} key={url} aria-current={navActive(url)?"page":undefined}>{tr(label)}</a>)}</div>}</div>)}</nav>
  <div className="ot-nav-actions"><button type="button" className="ot-app-nav-save" aria-label={({es:"Guardados",en:"Saved",de:"Gespeichert"})[lang]} onClick={()=>setSavedOpen(true)}><Heart size={21}/></button><LanguagePicker lang={lang} onLanguage={onLanguage}/><a className="ot-global-plan" aria-current={navActive("/reservar")?"page":undefined} href={localizedPath(lang,"/reservar")}>{tr("Planificar viaje")}</a></div><SavedSheet lang={lang} open={savedOpen} onClose={()=>setSavedOpen(false)}/></header>;
}
function MobileIsland({session,lang,onLanguage,routeKey}){
  const [open,setOpen]=useState(false);
  const [savedOpen,setSavedOpen]=useState(false);
  const reduce=useReducedMotion();
  const trigger=React.useRef(null);
  useEffect(()=>setOpen(false),[routeKey]);
  useEffect(()=>{
    document.body.classList.toggle('mobile-menu-open',open);
    function escape(e){if(e.key==='Escape'){setOpen(false);trigger.current?.focus()}}
    document.addEventListener('keydown',escape);
    return ()=>{document.body.classList.remove('mobile-menu-open');document.removeEventListener('keydown',escape)};
  },[open]);
  const links=visibleNavigation().flatMap(([name,dest])=>typeof dest==='string'?[[name,dest]]:dest);
  const names=({es:{home:'Inicio',explore:'Explorar',stays:'Estadías',boats:'Barcos',more:'Más',close:'Cerrar'},en:{home:'Home',explore:'Explore',stays:'Stays',boats:'Ferries',more:'More',close:'Close'},de:{home:'Start',explore:'Entdecken',stays:'Unterkünfte',boats:'Fähren',more:'Mehr',close:'Schließen'}})[lang]||{};
  const primary=[[names.home,'/',House],[names.explore,'/actividades',Compass]].filter(([,url])=>url==='/'?publicRouteVisible(''):links.some(([,visible])=>visible===url));
  const schedules=visibleNavigation().find(([name])=>name==='Horarios');
  const savedLabel=({es:'Guardados',en:'Saved',de:'Gespeichert'})[lang];
  return <div className={'mobile-island ot-premium-mobile ot-app-dock'+(open?' open':'')}>
    <div className="ot-premium-tabbar" role="navigation" aria-label={tr("Navegación móvil")}>
      {primary.map(([label,url,Icon])=><a key={url} href={localizedPath(lang,url)} onClick={()=>setOpen(false)} aria-current={navActive(url)?'page':undefined}><span className="ot-premium-tab-icon">{navActive(url)&&!open&&!savedOpen&&<motion.i className="ot-app-dock-active" initial={false}/>}<Icon size={21}/></span><span>{label}</span></a>)}
      {schedules&&<button type="button" aria-expanded={open==='schedules'} aria-controls="mobile-navigation" onClick={()=>setOpen(v=>v==='schedules'?false:'schedules')}><span className="ot-premium-tab-icon"><Ship size={21}/></span><span>{tr('Horarios')}</span></button>}
      <motion.button whileTap={reduce?undefined:{scale:.96}} type="button" className="ot-app-saved-trigger" onClick={()=>{setOpen(false);setSavedOpen(true)}}><span className="ot-premium-tab-icon"><Heart size={21}/></span><span>{savedLabel}</span></motion.button>
      <button ref={trigger} type="button" className="island-trigger" aria-expanded={open==='menu'} aria-controls="mobile-navigation" onClick={()=>setOpen(v=>v==='menu'?false:'menu')}><span className="ot-premium-tab-icon">{open==='menu'?<X size={21}/>:<Menu size={21}/>}</span><span>{open==='menu'?names.close:names.more}</span></button>
    </div>
    {open&&<><div className="island-backdrop" onClick={()=>setOpen(false)}></div><nav id="mobile-navigation" className="island-panel" aria-label={tr("Navegación móvil")}>{(open==='schedules'?[schedules].filter(Boolean):visibleNavigation()).map(([name,dest])=>Array.isArray(dest)?<div className="ot-mobile-nav-group" key={name}><span>{tr(name)}</span>{dest.map(([label,url])=><a href={localizedPath(lang,url)} key={url} aria-current={navActive(url)?'page':undefined} onClick={()=>setOpen(false)}>{tr(label)}</a>)}</div>:<a href={localizedPath(lang,dest)} key={dest} aria-current={navActive(dest)?'page':undefined} onClick={()=>setOpen(false)}>{tr(name)}</a>)}{open!=='schedules'&&<>{GUEST_ACCESS_ENABLED&&<a href={localizedPath(lang,session?'/mis-viajes':'/iniciar-sesion')}>{tr(session?'Mis viajes':'Iniciar sesión')}</a>}<a href={localizedPath(lang,"/")+"#galeria"}>{tr("Galería")}</a><a href={localizedPath(lang,"/reservar")} aria-current={navActive("/reservar")?"page":undefined}>{tr("Planificar viaje")}</a><LanguagePicker lang={lang} onLanguage={onLanguage}/></>}</nav></>}
    <SavedSheet lang={lang} open={savedOpen} onClose={()=>setSavedOpen(false)}/>
  </div>;
}
// The newsletter is available in the footer; do not obscure the travel task with timed overlays.
function SubscribePrompt(){return null}
function SearchDateField({label,value,onChange,min}){
 const [display,setDisplay]=useState(()=>displayDate(value));
 const inputRef=useRef(null),picker=useRef(null);
 useEffect(()=>{const expected=displayDate(value);if(expected&&expected!==display)setDisplay(expected);if(!value&&!display.trim())setDisplay('');},[value]);
 function write(next){
  setDisplay(next);
  inputRef.current?.setCustomValidity('');
  const iso=parseDayMonthYear(next);
  if(iso&&(!min||iso>=min))onChange(iso);
  else if(!next.trim())onChange('');
 }
 const invalid=display.trim()&&(!parseDayMonthYear(display)||min&&parseDayMonthYear(display)<min);
 return <label className="hero-search-field"><span>{label}</span><div className="ot-datefield">
  <input ref={inputRef} type="text" autoComplete="off" inputMode="numeric"
    pattern="[0-3][0-9]/[0-1][0-9]/[0-9]{4}" placeholder={tr('dd/mm/aaaa')}
    aria-label={label} value={display} onChange={e=>write(e.target.value)}
    onBlur={()=>inputRef.current?.setCustomValidity(invalid?tr('Ingresa una fecha válida con el formato día/mes/año.'):'' )}/>
  <button type="button" className="ot-datefield-calendar" aria-label={tr('Abrir calendario')}
    onClick={()=>{try{picker.current?.showPicker?.()}catch{picker.current?.focus()}}}><CalendarDays size={18}/></button>
  <input ref={picker} type="date" className="ot-native-calendar" tabIndex={-1} aria-hidden="true"
    min={min} value={value} onChange={e=>{onChange(e.target.value);setDisplay(displayDate(e.target.value));}}/>
 </div></label>;
}

function HeroSearch({L,go}){
  const[checkin,setCheckin]=useState('');
  const[checkout,setCheckout]=useState('');
  const[adults,setAdults]=useState('2');
  const[dateError,setDateError]=useState('');
  const submit=e=>{
    e.preventDefault();
    if(checkin && checkout && checkout<=checkin){setDateError(tr('Elige una salida posterior a la llegada.'));return}setDateError('');
    trackEvent('HomeSearch' ,{checkin,checkout,adults});
    const params=new URLSearchParams();
    if(checkin)params.set('checkin',checkin);
    if(checkout)params.set('checkout',checkout);
    if(adults)params.set('adults',adults);
    go('/hoteles'+(params.toString()?'?'+params.toString():''));
  };
  return <form className="search hero-search" onSubmit={submit}>
    <SearchDateField label={tr('Llegada')} min={todayNI()} value={checkin} onChange={setCheckin}/>
    <SearchDateField label={tr('Salida')} min={checkin||todayNI()} value={checkout} onChange={setCheckout}/>
    <label className="hero-search-field"><span>{tr("Viajeros")}</span><select value={adults} onChange={e=>setAdults(e.target.value)}>{[1,2,3,4,5,6].map(n=><option key={n} value={n}>{pluralize(n,tr('viajero'),tr('viajeros'))}</option>)}</select></label>
    <button type="submit">{tr("Ver alojamientos")}<ArrowUpRight size={17}/></button>{dateError&&<small className="ot-date-error" role="alert">{dateError}</small>}
  </form>;
}
function EditorialDiscovery({go}){
  useLiveReady();
  if(!DATA.destinations.length)return null;
  return <section className="ref-discovery" id="descubre"><DestinationExplorer destinations={DATA.destinations} go={go} home/></section>
}
function Home({L,go}){const[datesOpen,setDatesOpen]=useState(false);useMinuteClock();const [reduceMotion]=useState(()=>matchMedia("(prefers-reduced-motion: reduce)").matches);setSeo(DATA.settings.seoTitle || 'Ometepe Travel | Hoteles, horarios de barcos y guía de viaje',DATA.settings.seoDescription || 'Planifica tu viaje a Isla de Ometepe con hoteles, horarios de barcos, motos, transporte, actividades, eventos y guías locales.');useLiveReady();const[heroVideoFailed,setHeroVideoFailed]=useState(false);const toOmetepe=['San Jorge → Moyogalpa','San Jorge → San José del Sur'];const toSanJorge=['Moyogalpa → San Jorge','San José del Sur → San Jorge'];const nextSJ=nextDeparture(toOmetepe);const nextOM=nextDeparture(toSanJorge);const wSJ=routeWeatherSummary(toOmetepe);const wOM=routeWeatherSummary(toSanJorge);const showHeroVideo=DATA.hero.video&&!heroVideoFailed&&!reduceMotion&&!matchMedia("(max-width: 640px)").matches;const heroAsset=heroImageAssets(DATA.hero.fallback);return <div className="reference-home">
<section className="ref-hero">
  <div className="ref-hero-media">{showHeroVideo?<video autoPlay muted loop playsInline preload="metadata" poster={DATA.hero.fallback} onError={()=>setHeroVideoFailed(true)}><source src={DATA.hero.video}/></video>:<img src={heroAsset.src} srcSet={heroAsset.srcSet||undefined} sizes={heroAsset.srcSet?"(max-width: 640px) 360px, 100vw":undefined} width="1000" height="667" fetchPriority="high" loading="eager" decoding="async" alt="Isla de Ometepe, Nicaragua" onError={e=>{if(heroAsset.optimized&&e.currentTarget.dataset.fallback!=='used'){e.currentTarget.dataset.fallback='used';e.currentTarget.removeAttribute('srcset');e.currentTarget.src=heroAsset.original;}}}/>}</div>
  <div className="ref-hero-shade" aria-hidden="true"/>
  <div className="ref-hero-copy"><p className="ref-location"><MapPin size={17}/> {tr("Isla de Ometepe · Nicaragua")}</p><h1>{tr("Descubre Ometepe")} <em>{tr("a tu ritmo")}</em></h1><p className="ref-intro">{L.heroSub}</p><a className="ref-explore" href="#galeria">{tr("Explora Ometepe")}<ChevronDown size={19}/></a></div>
<div className="ref-hero-bottom"><div className="ref-tools"><div className="ref-search"><div className="ref-mobile-search"><CatalogSearch lang={currentLanguage} openFilters={()=>setDatesOpen(v=>!v)} items={[...DATA.destinations.map(d=>({...d,href:localizedPath(currentLanguage,'destino/'+d.slug)})),...DATA.hotels.map(d=>({...d,href:localizedPath(currentLanguage,'hotel/'+d.slug)})),...DATA.experiences.map(d=>({...d,href:localizedPath(currentLanguage,'experiencia/'+d.slug)})),...DATA.motos.map(d=>({...d,href:localizedPath(currentLanguage,'moto/'+d.slug)}))]}/></div><div className="ref-date-panel" data-open={datesOpen}><HeroSearch L={L} go={go}/></div></div>
<div className="ref-pills" aria-label={tr("Explora Ometepe")}>
  {[[Hotel,L.hotels,'/hoteles'],[Ship,tr("Barcos"),'/horario-barcos'],[Bike,tr("Alquiler de vehículos"),'/alquiler'],[Compass,tr("Experiencias"),'/actividades'],[Camera,tr("Galería"),"#galeria"]].map(([Icon,label,path])=><button key={path} onClick={()=>path[0]==="#"?document.querySelector(path)?.scrollIntoView({behavior:reduceMotion?"auto":"smooth"}):go(path)}><Icon size={22}/><span>{label}</span><ArrowUpRight size={16}/></button>)}
</div></div><div className="ref-live"><NextCard next={nextSJ} weather={wSJ} L={L}/><a href={localizedPath(currentLanguage,"horario-barcos")}>{tr("Consultar horarios de barcos")}<ArrowUpRight size={15}/></a></div></div>
</section>
<div className="ref-experiences"><Experiences go={go}/></div>
<div className="ref-stays"><HotelsPreview L={L} go={go}/></div>
<EditorialDiscovery go={go}/>
<Motos L={L} go={go} home/>
<section className="ref-ferry"><div className="ref-ferry-copy"><h2>{tr("Próximas salidas de barcos")}</h2><p>{tr("Planifica tu llegada o regreso de Ometepe. Consulta los horarios, las próximas salidas y el estado del servicio para viajar con tranquilidad.")}</p><button onClick={()=>go('/horario-barcos')} className="btn">{tr("Consultar horarios de barcos")}<ArrowUpRight size={17}/></button></div><div className="dual-next"><NextCard next={nextSJ} weather={wSJ} L={L}/><NextCard next={nextOM} weather={wOM} L={L}/></div></section>
<div className="ref-gallery" id="galeria"><Gallery/></div>
<SubscribePrompt section="home" title={tr("Planifica tu viaje con información actualizada")} text={tr("Recibe novedades de barcos, eventos y promociones para visitar Ometepe.")}/>
</div>}

const WEATHER_INFO={unknown:{label:'Estado sin confirmar',cls:'unknown'},normal:{label:'Servicio con normalidad',cls:'normal'},delay:{label:'Pueden haber retrasos por clima',cls:'delay'},cancelled:{label:'Cancelado por clima hasta nuevo aviso',cls:'cancelled'}};
function NextCard({next,weather,L,routeView=false,route}){
  const msg=({es:{scheduled:'Próxima salida programada',remaining:'Sale en',unknown:'Estado del servicio sin actualización reciente',empty:'Sin salida programada',today:'Hoy',tomorrow:'Mañana',confirmed:'Reporte del servicio'},en:{scheduled:'Next scheduled departure',remaining:'Departs in',unknown:'No recent service status update',empty:'No scheduled departure',today:'Today',tomorrow:'Tomorrow',confirmed:'Service report'},de:{scheduled:'Nächste geplante Abfahrt',remaining:'Abfahrt in',unknown:'Keine aktuelle Meldung zum Betrieb',empty:'Keine geplante Abfahrt',today:'Heute',tomorrow:'Morgen',confirmed:'Betriebsmeldung'}})[currentLanguage];
  const pending=!ferrySettingsFailed&&(!ferrySettingsReady||!catalogReady.has('ferry'));
  const unavailable=ferrySettingsFailed||catalogErrors.has('ferry');
  const emptyLabel=pending?({es:'Consultando horarios…',en:'Checking schedules…',de:'Fahrpläne werden geladen…'})[currentLanguage]:unavailable?({es:'Horarios no disponibles',en:'Schedules unavailable',de:'Fahrpläne nicht verfügbar'})[currentLanguage]:msg.empty;
  const report=next?routeWeatherSummary(next.route):weather;
  const w=WEATHER_INFO[report?.status]||WEATHER_INFO.unknown;
  const date=next?.departureDate||next?.specialDate;
  const today=localFerryDate();
  const tomorrow=new Date(today+'T12:00:00Z');tomorrow.setUTCDate(tomorrow.getUTCDate()+1);
  const day=date===today?msg.today:date===tomorrow.toISOString().slice(0,10)?msg.tomorrow:date?ferryDateLabel(date):'';
  if(routeView){
    const [origin,destination]=route.split(' → ');
    return <aside className="ref-ferry-route-card"><div className="ref-ferry-route-top"><span>{next?formatTime12(next.time):'—'}</span><span className="ref-ferry-route-state"><i/>{next?msg.scheduled:emptyLabel}</span><span>{day}</span></div><div className="ref-ferry-route-track"><div><strong>{origin==='San Jorge'?'SJG':origin==='Moyogalpa'?'MYG':'SJS'}</strong><small>{origin}</small></div><div className="ref-ferry-route-line"><span><Ship size={22}/></span></div><div><strong>{destination==='San Jorge'?'SJG':destination==='Moyogalpa'?'MYG':'SJS'}</strong><small>{destination}</small></div></div><div className="ref-ferry-route-footer"><div><b>{next?.boat||emptyLabel}</b><small>{w.cls==='unknown'?msg.unknown:tr(w.label)}</small>{report?.note&&w.cls!=='unknown'&&<small>{report.note}</small>}</div>{next&&<span>{msg.remaining} <strong>{next.h}h {String(next.m).padStart(2,'0')}m</strong></span>}</div></aside>
  }
  return <aside className={'ro-next-card ot-ferry-next '+w.cls}>
    <div className="ot-ferry-next-head"><span className="ot-ferry-ship"><Ship size={22}/></span><div><small>{msg.scheduled}</small><b>{next?.route||emptyLabel}</b></div>{day&&<span className="ot-ferry-next-day">{day}</span>}</div>
    {next?<div className="ot-ferry-next-body"><div className="ot-ferry-port-line"><b>{next.route.split(" → ")[0]}</b><span><Ship size={20}/></span><b>{next.route.split(" → ")[1]}</b></div>
      <div className="ot-ferry-next-time"><b>{formatTime12(next.time)}</b><span>{next.boat}</span></div>
      <div className="ot-ferry-next-wait"><Clock size={15}/><div><small>{msg.remaining}</small><b>{next.h}h {String(next.m).padStart(2,'0')}m</b></div></div>
    </div>:!pending&&<p className="ot-ferry-no-departure">{tr("Consulta el horario directamente con el operador.")}</p>}
    <div className="ot-ferry-next-footer"><span className={'ot-ferry-status '+w.cls}><i aria-hidden="true"/>{w.cls==='unknown'?msg.unknown:tr(w.label)}</span>
      {w.cls!=='unknown'&&report?.updated&&<small>{msg.confirmed}: {new Date(report.updated).toLocaleString(({es:"es-NI",en:"en-US",de:"de-DE"})[currentLanguage],{timeZone:"America/Managua"})}</small>}
    </div>
    {w.cls!=='unknown'&&report?.note&&<p className="ro-next-note">{report.note}</p>}
  </aside>;
}

function ExperienceImg({src,Icon,alt='',priority=false}){
  const[broken,setBroken]=useState(!src);
  useEffect(()=>{setBroken(!src)},[src]);
  if(broken)return <div className="ro-exp-noimg"><Icon size={30}/></div>;
  return <img src={src} alt={alt||'Imagen de experiencia en Ometepe'} loading={priority?'eager':'lazy'} decoding="async" width="960" height="720" onError={()=>setBroken(true)}/>;
}
function ExperienceShowcase({experiences,go,clean=false}){
  const [selected,setSelected]=useState('');
  const [playing,setPlaying]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [hovered,setHovered]=useState(false);
  const [focused,setFocused]=useState(false);
  const [visible,setVisible]=useState(false);
  const [tabVisible,setTabVisible]=useState(()=>!document.hidden);
  const [timerToken,setTimerToken]=useState(0);
  const viewer=useRef(null),gesture=useRef(null),suppressClick=useRef(false);
  const [dragging,setDragging]=useState(false);
  const index=Math.max(0,experiences.findIndex(e=>e.slug===selected));
  const e=experiences[index];
  const Icon=e?.icon||Compass;
  const select=slug=>{setSelected(slug);setTimerToken(v=>v+1)};
  const step=delta=>{if(experiences.length>1)select(experiences[(index+delta+experiences.length)%experiences.length].slug)};
  const running=playing&&!hovered&&!focused&&!dragging&&visible&&tabVisible&&experiences.length>1;
  const cancelGesture=()=>{gesture.current=null;setDragging(false)};
  const startGesture=event=>{
    if(!event.isPrimary||event.button!==0)return;
    suppressClick.current=false;
    gesture.current={id:event.pointerId,x:event.clientX,y:event.clientY};
    setDragging(true);
  };
  const moveGesture=event=>{
    const start=gesture.current;
    if(!start||start.id!==event.pointerId)return;
    const dx=event.clientX-start.x,dy=event.clientY-start.y;
    if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)){
      suppressClick.current=true;
      if(!event.currentTarget.hasPointerCapture(event.pointerId))event.currentTarget.setPointerCapture(event.pointerId);
    }
  };
  const finishGesture=event=>{
    const start=gesture.current;
    if(!start||start.id!==event.pointerId)return;
    const dx=event.clientX-start.x,dy=event.clientY-start.y;
    if(Math.abs(dx)>12&&Math.abs(dx)>Math.abs(dy)){
      suppressClick.current=true;
      if(Math.abs(dx)>=35)step(dx<0?1:-1);
    }
    cancelGesture();
  };
  useEffect(()=>{
    const element=viewer.current;
    if(!element)return;
    if(!('IntersectionObserver' in window)){setVisible(true);return}
    const observer=new IntersectionObserver(entries=>setVisible(entries[0].isIntersecting),{threshold:.15});
    observer.observe(element);
    return()=>observer.disconnect();
  },[!!e]);
  useEffect(()=>{
    const sync=()=>setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange',sync);
    return()=>document.removeEventListener('visibilitychange',sync);
  },[]);
  useEffect(()=>{
    if(!running)return;
    const timer=setTimeout(()=>setSelected(experiences[(index+1)%experiences.length].slug),6500);
    return()=>clearTimeout(timer);
  },[running,index,experiences,timerToken]);
  if(!e)return null;
  const labels=currentLanguage==='de'?['Vorheriges Erlebnis','Nächstes Erlebnis']:currentLanguage==='en'?['Previous experience','Next experience']:['Experiencia anterior','Siguiente experiencia'];
  return <div className="ref-spatial" ref={viewer} onPointerEnter={event=>{if(event.pointerType==='mouse')setHovered(true)}} onPointerLeave={()=>setHovered(false)} onFocusCapture={event=>setFocused(event.target.matches(':focus-visible'))} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setFocused(false)}}>
    <div className="ref-spatial-stage" aria-label={tr('Experiencias en Ometepe')} onPointerDown={startGesture} onPointerMove={moveGesture} onPointerUp={finishGesture} onPointerCancel={cancelGesture} onLostPointerCapture={cancelGesture} onPointerLeave={event=>{if(event.pointerType==='mouse'&&!event.currentTarget.hasPointerCapture(event.pointerId))cancelGesture()}} onDragStart={event=>event.preventDefault()} onClickCapture={event=>{if(suppressClick.current&&event.detail!==0){event.preventDefault();event.stopPropagation();suppressClick.current=false}}}>
      {experiences.map((item,i)=>{
        const raw=(i-index+experiences.length)%experiences.length;
        const offset=raw>experiences.length/2?raw-experiences.length:raw;
        return <article key={item.slug} className="ref-spatial-card" data-active={offset===0} data-visible={Math.abs(offset)<=2} aria-hidden={Math.abs(offset)>2} style={{'--offset':offset,'--distance':Math.abs(offset)}}>
          <ExperienceImg src={item.img} Icon={item.icon||Compass} alt={item.name}/>
          <span className="ref-spatial-name"><small>{item.type}</small><strong>{item.name}</strong>{item.duration&&<span><Clock size={14}/>{item.duration}</span>}</span>
        <button type="button" className="ref-spatial-select" aria-label={item.name} aria-pressed={offset===0} tabIndex={Math.abs(offset)<=2?0:-1} onClick={()=>select(item.slug)}/><button type="button" className="ref-spatial-open" aria-label={tr("Ver detalles")+" · "+item.name} title={tr("Ver detalles")} tabIndex={Math.abs(offset)<=2?0:-1} onClick={()=>go('/experiencia/'+encodeURIComponent(item.slug))}><ArrowUpRight size={17}/></button></article>
      })}
    </div>
    <div className="ref-spatial-controls">
      <button type="button" aria-label={labels[0]} onClick={()=>step(-1)}><ChevronLeft size={22}/></button>
      <span>{String(index+1).padStart(2,'0')} / {String(experiences.length).padStart(2,'0')}</span>
      <button type="button" aria-label={tr(playing?'Pausar galería':'Reproducir galería')} aria-pressed={playing} onClick={()=>{setPlaying(v=>!v);setTimerToken(v=>v+1)}}>{playing?<Pause size={17}/>:<Play size={17}/>}</button>
      <button type="button" aria-label={labels[1]} onClick={()=>step(1)}><ChevronLeft size={22} style={{transform:'rotate(180deg)'}}/></button>
    </div>
    <div className="ref-spatial-details" aria-live={running?'off':'polite'}><p>{e.desc}</p><div><a className="ref-primary" href={localizedPath(currentLanguage,'reservar')+'?experience='+encodeURIComponent(e.slug)}>{tr('Cotizar experiencia')}<ArrowUpRight size={16}/></a></div></div>
    <div className="ref-spatial-previews" role="group" aria-label={tr('Experiencias en Ometepe')}>{experiences.map(item=><button type="button" key={item.slug} aria-pressed={item.slug===e.slug} aria-label={item.name} onClick={()=>select(item.slug)}><ExperienceImg src={item.img} Icon={item.icon||Compass} alt=""/><span>{item.name}</span></button>)}</div>
  </div>;
}

function Experiences({go,catalog=false}){useLiveReady();const[category,setCategory]=useState('');const reduce=useReducedMotion();const all=DATA.experiences;const types=[...new Set(all.map(e=>e.type).filter(Boolean))];const visible=all.filter(e=>!category||e.type===category);return <section className={"section white ot-experiences"+(catalog?" ot-experiences-catalog":"")}>{!catalog&&<div className="head"><p className="eyebrow">{tr("Experiencias en Ometepe")}</p><h2>{tr("No solo visites Ometepe. Vívela.")}</h2><p>{tr("Recorre senderos, navega en kayak y descubre la cocina y las tradiciones de Ometepe. Consulta cada experiencia según tus fechas y el número de viajeros.")}</p></div>}{catalog?<><ActivePills options={[{value:'',label:tr("Todos")},...types.map(t=>({value:t,label:t}))]} ariaLabel={tr("Experiencias en Ometepe")} value={category} onChange={setCategory} id="experience-pill"/><div className="ot-app-photo-grid">{visible.map((e,i)=><motion.article key={e.slug} initial={reduce?false:{opacity:0,y:12}} animate={{opacity:1,y:0}} transition={reduce?{duration:0}:{duration:.42,delay:Math.min(i,5)*.055,ease:[.22,1,.36,1]}} className="ot-app-photo-card"><a href={localizedPath(currentLanguage,'experiencia/'+e.slug)}><ExperienceImg src={e.img} Icon={e.icon||Compass} alt={e.name} priority={i<4}/><div className="ot-app-photo-info"><span>{e.type}</span><h3>{e.name}</h3>{e.duration&&<small><Clock size={14}/>{e.duration}</small>}</div><span className="ot-app-photo-arrow"><ArrowUpRight size={20}/></span></a><SaveButton label={({es:"Guardar",en:"Save",de:"Speichern"})[currentLanguage]} item={{name:e.name,img:e.img,href:localizedPath(currentLanguage,'experiencia/'+e.slug)}}/></motion.article>)}</div></>:<ExperienceShowcase experiences={all} go={go} clean/>}</section>}
function HotelsPreview({L,go}){return <section className={"section white compact ot-premium-stays"+(DATA.hotels.length===1?" ot-premium-stays-single":"")}><div className="head"><p className="eyebrow">{tr("Alojamientos en Ometepe")}</p><h2>{tr("Encuentra tu lugar en la isla")}</h2><p>{tr("Desde cabañas rodeadas de naturaleza hasta alojamientos frente al lago, descubre opciones para tu viaje y consulta disponibilidad.")}</p></div><div className="ot-premium-stays-content"><HotelGrid L={L} go={go} homePreview/><button onClick={()=>go('/hoteles')} className="btn">{tr("Ver alojamientos")}</button></div></section>}
function Hotels({L,go}){setSeo('Alojamientos en Ometepe | Hoteles, cabañas y eco lodges','Encuentra alojamientos en Ometepe por zona, tipo, precio, comodidades, vistas y disponibilidad. Solicita una propuesta de reserva sin contacto directo del alojamiento.');return <section className="page white"><div className="head"><p className="eyebrow">{tr("Alojamientos en Ometepe")}</p><h1>{tr("Encuentra tu próximo alojamiento en Ometepe")}</h1><p>{tr("Explora hoteles, cabañas y alojamientos frente al lago. Conoce sus habitaciones, servicios y condiciones antes de consultar disponibilidad.")}</p></div><HotelGrid L={L} go={go}/><SubscribePrompt section="alojamientos" title={tr("Recibe ofertas de alojamientos")} text="Te avisamos cuando haya nuevas opciones, promociones y disponibilidad para viajar a Ometepe."/></section>}
function pluralize(n,singular,plural){return `${n} ${n===1?singular:plural}`}
// Mini-carrusel al pasar el mouse (o al tocar en móvil), como las tarjetas de Airbnb/Booking.
function HotelMedia({images,alt,priority=false}){
  const list=(images&&images.length?images:[]).filter(Boolean);
  const[i,setI]=useState(0);
  const[broken,setBroken]=useState(!list.length);
  useEffect(()=>{setBroken(!list.length);setI(0)},[list.join("|")]);
    if(broken||!list.length)return <div className="ro-hcard-noimg"><Hotel size={28}/></div>;
  return <div className="ro-hcard-carousel">
    <img src={list[i]||list[0]} alt={alt} loading={priority?"eager":"lazy"} fetchPriority={priority?"high":"auto"} decoding="async" width="960" height="640" onError={()=>setBroken(true)}/>
    {list.length>1&&<div className="ro-hcard-dots">{list.map((_,d)=><span key={d} className={d===i?'active':''}></span>)}</div>}
    {list.length>1&&<button type="button" aria-label={tr("Siguiente foto")} onClick={()=>setI(x=>(x+1)%list.length)}>{tr("Siguiente foto")}</button>}
  </div>;
}
function DonateBanner({compact=false}){
  const url='https://www.paypal.com/ncp/payment/VBG3D57HEUUWQ';
  return <div className={'ro-donate'+(compact?' compact':'')}>
    <div className="ro-donate-icon"><Heart size={compact?20:26}/></div>
    <div className="ro-donate-text"><small>{tr("Proyecto independiente")}</small><b>{tr("Apoya a Ometepe Travel")}</b><p>{tr("Si esta guía te ha sido útil para planificar tu viaje, considera apoyar el proyecto con una donación.")}</p></div>
    <a href={url} target="_blank" rel="noopener noreferrer" className="btn" onClick={()=>trackEvent('donate_click',{section:compact?'schedule':'home'})}>{tr("Donar")}<ArrowUpRight size={16}/></a>
    
  </div>;
}

function HotelSkeletonGrid(){
  return <div className="ro-hcard-grid" aria-hidden="true">{Array.from({length:4}).map((_,i)=><div className="ro-hcard ro-skel" key={i}><div className="ro-skel-media"></div><div className="ro-hcard-body"><div className="ro-skel-line" style={{width:'40%'}}></div><div className="ro-skel-line" style={{width:'80%',height:'18px'}}></div><div className="ro-skel-line" style={{width:'95%'}}></div><div className="ro-skel-line" style={{width:'60%'}}></div></div></div>)}</div>;
}
function HotelGrid({L,go,homePreview=false}){
  const [filtersOpen,setFiltersOpen]=useState(false);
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
  const[mapVisible,setMapVisible]=useState(false);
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
  const noMatches=liveReady&&!hotels.length&&DATA.hotels.length>0;if(noMatches)hotels=DATA.hotels;
  const query=searchIntent.checkin||searchIntent.checkout||searchIntent.adults?'&checkin='+encodeURIComponent(searchIntent.checkin)+'&checkout='+encodeURIComponent(searchIntent.checkout)+'&adults='+encodeURIComponent(searchIntent.adults):'';
  return <>
    {(searchIntent.checkin||searchIntent.adults)&&<p className="ro-search-intent"><CalendarDays size={15}/> {tr("Fechas de consulta")}: {searchIntent.checkin||tr('fechas por confirmar')}{searchIntent.checkout?' → '+searchIntent.checkout:''}{searchIntent.adults?' · '+pluralize(+searchIntent.adults,'viajero','viajeros'):''}. {tr("Estas fechas se incluirán automáticamente al solicitar disponibilidad.")}</p>}
    {!homePreview&&<ActivePills options={types.map(t=>({value:t,label:t==="Todos"?tr("Todos"):t}))} ariaLabel={tr("Tipo")} value={type} onChange={setType} id="hotel-type-pill"/>}<button type="button" className={"ot-premium-filter-toggle"+(!homePreview?" ot-app-hotel-filter-toggle":"")} aria-expanded={filtersOpen} aria-controls="ot-premium-hotel-filter-body" onClick={()=>setFiltersOpen(v=>!v)}><SlidersHorizontal size={16}/>{({es:"Filtros",en:"Filters",de:"Filter"})[currentLanguage]}<ChevronDown size={15}/></button>
    <div className={"ot-premium-filter-body"+(!homePreview?" ot-app-hotel-filter-body":"")} id="ot-premium-hotel-filter-body" hidden={!filtersOpen}>
    <div className="filterbar hotel-filters" aria-label={tr("Filtros de alojamientos")}>
      <SlidersHorizontal/>
      <label><span>{tr("Tipo")}</span><select value={type} onChange={e=>setType(e.target.value)}>{types.map(t=><option key={t}>{t}</option>)}</select></label>
      <label><span>{tr("Zona")}</span><select value={zone} onChange={e=>setZone(e.target.value)}>{zones.map(z=><option key={z}>{z}</option>)}</select></label>
      <label><span>{tr("Reseña")}</span><select value={minRating} onChange={e=>setMinRating(+e.target.value)}><option value="0">{tr("Todas")}</option><option value="4.5">{tr("4.5+ excelente")}</option><option value="4.7">{tr("4.7+ superior")}</option></select></label>
      <label className="price-filter"><span>{tr("Precio máximo")}</span><input type="number" min="0" placeholder={tr("Cualquier precio")} value={max} onChange={e=>setMax(e.target.value)}/></label>
      <label><span>{tr("Ordenar")}</span><select value={sort} onChange={e=>setSort(e.target.value)}><option value="destacados">{tr("Destacados")}</option><option value="precio">{tr("Menor precio")}</option><option value="resena">{tr("Mejor reseña")}</option><option value="area">{tr("Zona")}</option></select></label>
    </div>
    <div className="ro-amenities" aria-label={tr("Filtrar por comodidades")}>
      <span className="ro-amenities-label">{tr("Comodidades")}</span>
      {allAmenities.map(a=><button type="button" key={a} className={'ro-amenity-chip'+(amenities.includes(a)?' active':'')} onClick={()=>toggleAmenity(a)}>{amenities.includes(a)&&<Check size={13}/>}{a}</button>)}
    </div>
    </div>
    {activeChips.length>0&&<div className="ro-active-chips">
      {activeChips.map(c=><span className="ro-chip" key={c.key}>{c.label}<button type="button" aria-label={tr("Quitar filtro")+' '+c.label} onClick={c.clear}><X size={12}/></button></span>)}
      <button type="button" className="ro-clear-chips" onClick={clearFilters}>{tr("Limpiar filtros")}</button>
    </div>}
    <div className="ot-map-toggle-row"><button type="button" className="btn ghost" aria-pressed={mapVisible} onClick={()=>setMapVisible(v=>!v)}><MapPin size={16}/>{mapVisible?tr("Ver solo listado"):tr("Ver alojamientos en el mapa")}</button></div>
    {mapVisible&&liveReady&&<AccommodationMap hotels={hotels} go={go}/>}
    <p className="results-count" role="status">{noMatches?tr("No hay coincidencias con estos filtros. Te mostramos otras opciones."):catalogErrors.has("hotels")?tr("No pudimos cargar los alojamientos.")+" ":null}{!noMatches&&hotels.length>0&&<>{hotels.length} {tr(hotels.length===1?"alojamiento encontrado":"alojamientos encontrados")}. </>} {tr("Puedes abrir cada ficha para ver habitaciones, comodidades, vistas, políticas y solicitar disponibilidad.")}</p>
    {(!liveReady)?<HotelSkeletonGrid/>:<div className={"ro-hcard-grid"+(homePreview?" ot-premium-hotel-grid"+(hotels.length===1?" ot-premium-single-hotel":""):"")}>{hotels.map((h,index)=>{const benefit=findBenefit(benefits,'accommodation',h.slug);return <article className="ro-hcard" key={h.id} role="link" tabIndex="0" onClick={e=>{if(e.target.closest('a,button'))return;go(localizedPath(currentLanguage,"hotel/"+h.slug))}} onKeyDown={e=>{if(e.target!==e.currentTarget)return;if(e.key==="Enter"||e.key===" "){e.preventDefault();go(localizedPath(currentLanguage,"hotel/"+h.slug))}}}>
      <div className="ro-hcard-media-wrap">
        <div className="ro-hcard-media">
          <HotelMedia images={h.images} alt={h.name} priority={!homePreview&&index<3}/>
          <span className="ro-hcard-type">{h.type}</span><SaveButton label={({es:"Guardar",en:"Save",de:"Speichern"})[currentLanguage]} item={{name:h.name,img:h.img,href:localizedPath(currentLanguage,"hotel/"+h.slug)}}/>
          {benefit&&<span className="ro-hcard-benefit" onClick={e=>{e.stopPropagation();trackEvent('ViewBenefit',{slug:h.slug,benefit:benefit.title})}}>🎁 {benefit.badge_text||'Beneficio exclusivo'}</span>}
          {homePreview&&<div className="ot-premium-hotel-overlay"><h3><a href={localizedPath(currentLanguage,"hotel/"+h.slug)}>{h.name}</a></h3><span><MapPin size={13}/>{h.zone}</span></div>}
          {h.reviewSource && h.reviews>0 && <span className="ro-hcard-rating"><Star size={13}/> {h.rating}</span>}
        </div>
      </div>
      <div className="ro-hcard-body">
        {!homePreview&&<h3><a href={"/hotel/"+h.slug}>{h.name}</a></h3>}
        <div className="ro-hcard-top">{!homePreview&&<><MapPin size={14}/><span>{h.zone}</span></>}{h.reviewSource&&h.reviews>0&&<><i aria-hidden="true">·</i><span>{h.reviews} {tr("reseñas")}</span></>}</div>
        <p>{h.desc}</p>
        <div className="tags">{h.tags.slice(0,3).map(t=><small key={t}>{t}</small>)}</div>
        <div className="ro-hcard-facts"><span>{pluralize(h.rooms.length,'habitación','habitaciones')}</span><span>{h.views[0]}</span></div>
        
        <div className="ro-hcard-bottom">
          <div className="ro-hcard-price"><small>{L.from}</small><strong>{tariff(h.price,h.currency)}</strong><small>{tr("/ noche")}</small></div>
          <div className="ro-hcard-actions"><a href={"/hotel/"+h.slug} className="btn ghost small" aria-label={tr("Ver alojamiento")+": "+h.name+" — "+tr("Detalles")}><span className="ro-hcard-cta-full">{tr("Ver alojamiento")}</span><span className="ro-hcard-cta-short">{tr("Detalles")}</span></a><button onClick={()=>{trackEvent('AvailabilityRequestStart',{slug:h.slug,source:'card'});go('/reservar?hotel='+h.slug+query)}} className="btn small">{tr("Solicitar")}</button></div>
        </div>
        <small className="ro-trust"><Clock size={12}/>{tr("Disponibilidad sujeta a confirmación")}</small>
      </div>
    </article>})}</div>}
    
  </>}

function tariff(value,currency){return value==null ? "Consultar tarifa" : [currency || "$", value].join(" ")}
function AppBookingBar({price,label,onClick}){return <div className="ot-app-booking-bar"><div><small>{tr("Desde")}</small><strong>{price}</strong></div><button type="button" className="btn" onClick={onClick}>{label}<ArrowUpRight size={18}/></button></div>}
function StickyBookBar({h,go,query}){
  const[show,setShow]=useState(false);
  useEffect(()=>{
    const onScroll=()=>setShow(true);onScroll();
    addEventListener('scroll',onScroll,{passive:true});
    return()=>removeEventListener('scroll',onScroll);
  },[]);
  return <div className={'ro-sticky-cta'+(show?' show':'')}>
    <div><small>{'Desde'}</small><strong>{tariff(h.price,h.currency)}<span>{tr("/ noche")}</span></strong></div>
    <button onClick={()=>{trackEvent('AvailabilityRequestStart',{slug:h.slug,source:'sticky_mobile'});go('/reservar?hotel='+h.slug+query)}} className="btn">{tr("Consultar disponibilidad para mis fechas")}</button>
  </div>;
}
const amenityKey=value=>String(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,'').replace(/^(vista al? |vista a la )/,'').replace(/ (gratis|gratuito|gratuita)$/,'').replace(/wifi|wi fi/g,'wifi').trim();
function uniqueAmenities(items=[]){const map=new Map();for(const item of items.filter(Boolean)){const key=amenityKey(item);if(!map.has(key)||String(item).length>String(map.get(key)).length)map.set(key,item)}return [...map.values()]}
function HotelDetail({slug,L,go}){useLiveReady();const benefits=useBenefits('accommodation');const h=DATA.hotels.find(x=>String(x.slug).toLowerCase()===String(slug).toLowerCase());const benefit=findBenefit(benefits,'accommodation',h.slug);const qp=new URLSearchParams(location.search);const query=(qp.get('checkin')||qp.get('checkout')||qp.get('adults'))?'&checkin='+encodeURIComponent(qp.get('checkin')||'')+'&checkout='+encodeURIComponent(qp.get('checkout')||'')+'&adults='+encodeURIComponent(qp.get('adults')||''):'';useEffect(()=>trackEvent('ViewAccommodation',{slug:h.slug,zone:h.zone,type:h.type}),[h.slug]);setSeo(detailSeoMeta('hotel',{name:h.name,description:h.desc},currentLanguage).title,detailSeoMeta('hotel',{name:h.name,description:h.desc},currentLanguage).description,{'@type':'LodgingBusiness',name:h.name,description:h.desc,address:{'@type':'PostalAddress',addressLocality:h.zone,addressCountry:'NI'},amenityFeature:(h.amenities||[]).map(name=>({'@type':'LocationFeatureSpecification',name,value:true}))},h.img);return <section className="page white ro-hotel-detail ref-hotel-detail"><button className="ro-back-link" onClick={()=>go('/hoteles')}><ChevronLeft size={16}/>{tr("Volver a alojamientos")}</button><article className="detail ref-hotel-hero"><div className="ro-detail-media-wrap"><HotelMedia images={h.images} alt={h.name} priority/></div><div className="ref-hotel-sheet"><div className="ref-hotel-title"><p className="eyebrow">{tr("Alojamiento en")} {h.zone}</p><h1>{h.name}</h1></div>{h.reviewSource && h.reviews>0 && <p><Star size={16}/> {h.rating} · {h.reviews} {tr("reseñas")} · {h.reviewSource}</p>}<p><MapPin size={16}/> {h.zone} · {h.type}</p>{h.host&&!/^(por confirmar|no confirmado|sin asignar)$/i.test(h.host.trim())&&<div className="ro-host-card"><div className="ro-host-avatar"><Users size={18}/></div><div><small>{tr("Anfitrión de este alojamiento")}</small><b>{h.host}</b></div></div>}<div className="tags">{uniqueAmenities(h.tags).filter(t=>!uniqueAmenities([...h.amenities,...h.views]).some(a=>amenityKey(a)===amenityKey(t))).map(t=><small key={t}>{t}</small>)}</div><p className="ref-hotel-desc">{h.desc}</p><div className="ref-hotel-action"><div><small>{tr("Desde")}</small><strong>{tariff(h.price,h.currency)} <small>{tr("/ noche")}</small></strong></div><button onClick={()=>{trackEvent('AvailabilityRequestStart',{slug:h.slug,source:'detail'});go('/reservar?hotel='+h.slug+query)}} className="btn">{tr("Consultar disponibilidad para mis fechas")}<ArrowUpRight size={16}/></button></div><small className="ro-trust"><Clock size={13}/>{tr("El alojamiento confirmará las fechas y condiciones.")}</small></div></article><BenefitDetail benefit={benefit} targetSlug={h.slug}/><section className="hotel-section"><h2>{tr("Comodidades y vistas")}</h2><div className="featuregrid"><article><b>{tr("Comodidades")}</b><div className="tags">{uniqueAmenities(h.amenities).map(a=><small key={a}>{a}</small>)}</div></article><article><b>{tr("Vistas y entorno")}</b><div className="tags">{uniqueAmenities(h.views).map(v=><small key={v}>{v}</small>)}</div></article></div></section><section className="hotel-section"><h2>{tr("Habitaciones del alojamiento")}</h2><div className="roomgrid">{h.rooms.map(r=><article key={r.name}>{r.img&&<img className="room-photo" src={r.img} alt={r.name} loading="lazy"/>}<h3>{r.name}</h3><p>{r.type} · {tr("hasta")} {r.capacity} {tr("personas")} · {r.beds}</p><div className="tags">{r.amenities.map(a=><small key={a}>{a}</small>)}</div><div className="roombottom"><strong>{tr("Desde")} {tariff(r.price,h.currency)}</strong><button onClick={()=>go('/reservar?hotel='+h.slug+'&room='+encodeURIComponent(r.name)+query)} className="btn small">{tr("Solicitar")}</button></div></article>)}</div></section><section className="hotel-section"><h2>{tr("Políticas del alojamiento")}</h2><div className="policygrid"><article><b>{tr("Reserva")}</b><p>{h.policies.reservation}</p></article>{h.policies.deposit&&!/configurable|por confirmar/i.test(h.policies.deposit)&&<article><b>{tr("Anticipo")}</b><p>{h.policies.deposit}</p></article>}<article><b>{tr("Cancelación")}</b><p>{h.policies.cancellation}</p></article><article><b>{tr("Devolución")}</b><p>{h.policies.refund}</p></article><article><b>Check-in / Check-out</b><p>{h.policies.checkin} · {h.policies.checkout}</p></article><article><b>{tr("Mascotas y niños")}</b><p>{tr("Mascotas")}: {h.policies.pets}. {tr("Niños")}: {h.policies.children}.</p></article></div><p className="note">{tr("Gestionamos tu consulta a través de Ometepe Travel. El alojamiento confirmará la disponibilidad y las condiciones de tu estadía.")}</p></section><StickyBookBar h={h} go={go} query={query}/></section>}
// Optimized copies of the exact current catalog images; CMS replacements remain untouched.
const MOTO_MEDIA={
 'https://nnhhdxknriatpzzvuglq.supabase.co/storage/v1/object/public/media/motorcycles/1787475521415-690920.jpg':'/optimized/moto-atv.webp',
 'https://nnhhdxknriatpzzvuglq.supabase.co/storage/v1/object/public/media/motorcycles/1787475538284-690919.jpg':'/optimized/moto-manual.webp',
 'https://nnhhdxknriatpzzvuglq.supabase.co/storage/v1/object/public/media/motorcycles/1787475505367-690918.jpg':'/optimized/moto-scooter.webp'
};
const motoImage=src=>MOTO_MEDIA[src]||src;
function Motos({L,go,home=false}){
useLiveReady();const[days,setDays]=useState(1);if(!home)setSeo('Renta de motos en Ometepe | Ometepe Travel','Opciones de scooter, motocicleta y cuatrimoto para recorrer Isla de Ometepe con libertad. Cotiza disponibilidad según fecha y ruta.');if(home&&(!publicRouteVisible("alquiler")||!DATA.motos.length))return null;const Title=home?'h2':'h1';return <section className={'ref-moto-section'+(home?'':' ref-moto-page')}><div className="ref-moto-inner"><div className="ref-moto-heading"><div><p className="ref-moto-kicker"><Bike size={15}/>{tr("Alquiler de vehículos en Ometepe")}</p><Title>{tr("Alquiler de vehículos")} <em>{tr("en Ometepe")}</em></Title><p>{tr("Explora Ometepe a tu ritmo. Encuentra motos, scooters y cuatrimotos disponibles en el catálogo y consulta por tus fechas.")}</p></div><div className="ref-moto-days" aria-label={tr("Días de renta")}><span>{tr("Días de renta")}</span><button type="button" disabled={days<=1} aria-label={tr("Días de renta")+" −"} onClick={()=>setDays(d=>d-1)}>−</button><b>{days}</b><button type="button" disabled={days>=30} aria-label={tr("Días de renta")+" +"} onClick={()=>setDays(d=>d+1)}>+</button></div></div><div className="ref-moto-grid">{DATA.motos.map((m,index)=><article key={m.slug}><a className="ref-moto-photo" href={localizedPath(currentLanguage,'moto/'+m.slug)}><ExperienceImg src={motoImage(m.img)} Icon={Bike} alt={m.name} priority={!home&&index<3}/><span>{m.type}</span></a><div className="ref-moto-body"><h3><a href={localizedPath(currentLanguage,'moto/'+m.slug)}>{m.name}</a></h3><p>{m.desc}</p><div className="ref-moto-facts">{m.capacity&&<div><Users size={20}/><span><small>{tr("Capacidad")}</small><b>{m.capacity} {tr("personas")}</b></span></div>}{m.deliveryArea&&<div><MapPin size={20}/><span><small>{tr("Entrega:")}</small><b>{m.deliveryArea}</b></span></div>}{m.depositTerms&&<div><ShieldCheck size={20}/><span><small>{tr("Depósito:")}</small><b>{m.depositTerms}</b></span></div>}</div><div className="ref-moto-bottom"><div><small>{m.price!=null?tariff(m.price,m.currency)+' / '+tr("día")+' · '+days+' '+(days===1?tr("día"):tr("días"))+" de renta":tr("Consultar tarifa")}</small><strong>{m.price==null?tr("Por confirmar"):tariff(Number((Number(m.price)*days).toFixed(2)),m.currency)}</strong></div><button onClick={()=>go('/reservar?moto='+m.slug+'&days='+days)} className="btn">{tr("Solicitar")}<ArrowUpRight size={17}/></button></div></div></article>)}</div>{!DATA.motos.length&&<p>{tr("Todavía no hay publicaciones en esta sección")}</p>}</div></section>}

function MotoDetail({slug,go}){useLiveReady();const m=DATA.motos.find(x=>String(x.slug).toLowerCase()===String(slug).toLowerCase());setSeo(detailSeoMeta('moto',{name:m.name,description:m.desc},currentLanguage).title,detailSeoMeta('moto',{name:m.name,description:m.desc},currentLanguage).description);return <section className="page white ot-app-detail"><div className="head"><p className="eyebrow">{tr("Alquiler de vehículos")}</p><h1>{m.name}</h1><p>{m.desc}</p></div><article className="detail"><div className="experience-icon"><ExperienceImg src={motoImage(m.img)} Icon={Bike} alt={m.name} priority/></div><div><strong>Desde {tariff(m.price,m.currency)} por día</strong>{m.requirements?.length>0&&<p>{tr("Requisitos:")} {m.requirements.join(", ")}</p>}<p>{tr("Entrega:")} {m.deliveryArea||tr("Consultar con el operador")}</p><p>{tr("Depósito:")} {m.depositTerms||tr("Por confirmar")}</p><p>{tr("La disponibilidad, condiciones y precios finales pueden variar por temporada, fecha y lugar de entrega.")}</p><button onClick={()=>go('/reservar?moto='+m.slug)} className="btn">{tr("Consultar disponibilidad para mis fechas")}</button></div></article><AppBookingBar price={tariff(m.price,m.currency)} label={tr("Consultar disponibilidad para mis fechas")} onClick={()=>go("/reservar?moto="+m.slug)}/></section>}
const ferryDateLabel=date=>new Intl.DateTimeFormat(({es:'es-NI',en:'en-US',de:'de-DE'})[currentLanguage],{dateStyle:'long',timeZone:'UTC'}).format(new Date(date+'T12:00:00Z'));
function FerrySpecialNotice({exceptions}){
  const dates=[...new Set(exceptions.filter(e=>e.vesselGroup.trim().toLowerCase()==='ferry ometepe').map(e=>e.date))];
  if(!dates.length)return null;
  const locale=({es:'es-NI',en:'en-US',de:'de-DE'})[currentLanguage];
  const dateList=new Intl.ListFormat(locale,{style:'long',type:'conjunction'}).format(dates.map(ferryDateLabel));
  const msg=({es:{title:'Horarios actualizados · Ferry Ometepe',text:`Se incorporaron los horarios especiales para el ${dateList}, según el comunicado oficial de la naviera. Se aplican automáticamente en la fecha correspondiente. Ferry Ometepe recomienda llegar una hora antes.`},en:{title:'Updated schedules · Ferry Ometepe',text:`The special schedules for ${dateList} have been updated according to the operator’s official announcement. They apply automatically on the corresponding dates. Ferry Ometepe recommends arriving one hour early.`},de:{title:'Aktualisierte Fahrpläne · Ferry Ometepe',text:`Die Sonderfahrpläne für den ${dateList} wurden gemäß der offiziellen Mitteilung der Reederei aktualisiert. Sie gelten automatisch am jeweiligen Datum. Ferry Ometepe empfiehlt, eine Stunde vorher anzukommen.`}})[currentLanguage];
  return <aside className="ot-ferry-notice"><CheckCircle2 size={20} aria-hidden="true"/><div><b>{msg.title}</b><p>{msg.text}</p></div></aside>;
}

function ScheduleSwitcher({active}){return <div className="ot-schedule-switcher" role="tablist" aria-label={tr("Horarios y transporte")}><a role="tab" aria-selected={active==='ferry'} className={active==='ferry'?'active':''} href={localizedPath(currentLanguage,'horario-barcos')}><Ship size={17}/>{tr("Barcos (Ferry)")}</a><a role="tab" aria-selected={active==='bus'} className={active==='bus'?'active':''} href={localizedPath(currentLanguage,'transporte-terrestre')}><Bus size={17}/>{tr("Buses internos")}</a></div>}
const transportKey = t => JSON.stringify([t?.origin, t?.destination, t?.route, t?.type]);
function relativeDeparture(time){
  const [h,m]=String(time||'').split(':').map(Number);if(!Number.isFinite(h)||!Number.isFinite(m))return '';
  const now=new Date(), target=new Date(now);target.setHours(h,m,0,0);let mins=Math.round((target-now)/60000);if(mins<0)mins+=24*60;
  if(mins===0)return tr("Sale ahora");if(mins<60)return tr("en")+" "+mins+" "+tr("min");return tr("en")+" "+Math.floor(mins/60)+"h "+(mins%60?mins%60+"m":"");
}
Object.assign(uiTranslations,{"Horarios sujetos a confirmación":{en:"Schedules subject to confirmation",de:"Fahrplan vorbehaltlich Bestätigung"},"Horarios de":{"en":"Schedules for","de":"Fahrpläne für"},"barcos y buses":{"en":"ferries and buses","de":"Fähren und Busse"},"Barcos (Ferry)":{"en":"Ferries","de":"Fähren"},"Buses internos":{"en":"Local buses","de":"Innenbusse"},"Rutas actualizadas":{"en":"Routes updated","de":"Routen aktualisiert"},"Consulta salidas de ferry, lanchas y conexiones para planificar tu llegada a la isla.":{"en":"Check ferry departures and connections to plan your arrival on the island.","de":"Prüfe Fährabfahrten und Verbindungen für deine Anreise zur Insel."},"Consulta las rutas, próximas salidas y conexiones para moverte por Ometepe.":{"en":"Check routes, upcoming departures and connections around Ometepe.","de":"Finde Routen, nächste Abfahrten und Verbindungen auf Ometepe."},"Todas las rutas":{"en":"All routes","de":"Alle Routen"},"Desde Moyogalpa":{"en":"From Moyogalpa","de":"Ab Moyogalpa"},"Desde Altagracia":{"en":"From Altagracia","de":"Ab Altagracia"},"Desde Balgüe":{"en":"From Balgüe","de":"Ab Balgüe"},"Mostrando en mapa":{"en":"Showing on map","de":"Auf Karte angezeigt"},"Mapa de rutas de buses":{"en":"Bus route map","de":"Karte der Buslinien"},"Selecciona una ruta":{"en":"Select a route","de":"Route auswählen"},"Tip local":{"en":"Local tip","de":"Lokaler Tipp"},"Llega con tiempo, lleva efectivo en córdobas y confirma el horario antes de salir.":{"en":"Arrive early, carry cash in córdobas and confirm the schedule before leaving.","de":"Komm früh, nimm Bargeld in Córdoba mit und bestätige den Fahrplan vor der Abfahrt."},"min":{"en":"min","de":"Min."},"en":{"en":"in","de":"in"},"Sale ahora":{"en":"Leaves now","de":"Abfahrt jetzt"}});function SchedulePage({L}){useMinuteClock();useLiveReady();setSeo('Horario de barcos a Ometepe | Ferry San Jorge, Moyogalpa y San José del Sur','Consulta horarios completos de barcos y ferries hacia Ometepe, próximas salidas, contactos de reservación y recomendaciones para viajar.');const routes=['San Jorge → Moyogalpa','Moyogalpa → San Jorge','San Jorge → San José del Sur','San José del Sur → San Jorge'];const[route,setRoute]=useState(routes[0]);const now=new Date();const today=localFerryDate(now);const exceptions=ferryExceptions(DATA.settings.ferryScheduleExceptions).filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date));const selectedDate=exceptions.some(e=>e.date===today)?today:'regular';const list=(selectedDate==='regular'?DATA.ferry:departuresForDate(DATA.ferry,exceptions,selectedDate)).filter(f=>f.route===route);const todayRows=departuresForDate(DATA.ferry,exceptions,today);const next=ferrySettingsReady?findNextFerry(DATA.ferry,exceptions,[route],now):undefined;const labels=({es:{past:'Hora pasada',next:'Próxima salida',scheduled:'Programado',other:'Otro día',cancelled:'Cancelado',note:'✓ Hora programada ya transcurrida; no confirma que la embarcación haya salido.'},en:{past:'Past departure time',next:'Next departure',scheduled:'Scheduled',other:'Other day',cancelled:'Cancelled',note:'✓ Scheduled time has passed; actual departure is not confirmed.'},de:{past:'Zeit verstrichen',next:'Nächste Abfahrt',scheduled:'Geplant',other:'Anderer Tag',cancelled:'Abgesagt',note:'✓ Geplante Abfahrtszeit verstrichen; tatsächliche Abfahrt nicht bestätigt.'}})[currentLanguage];const routeWeather=routeWeatherSummary(route);const rw=WEATHER_INFO[routeWeather.status]||WEATHER_INFO.unknown;return <section className="page white ot-ferry-page ref-ferry-schedule"><div className="ot-schedule-header"><div className="ot-live-badge"><span/> {tr("Horario de referencia")}</div><h1>{tr("Horarios de")} <em>{tr("barcos y buses")}</em></h1><p>{tr("Consulta salidas de ferry, lanchas y conexiones para planificar tu llegada a la isla.")}</p></div><ScheduleSwitcher active="ferry"/><div className="ot-ferry-next-label"><h2>{({es:"Próximas salidas desde ahora",en:"Upcoming departures from now",de:"Nächste Abfahrten ab jetzt"})[currentLanguage]}</h2><small>{tr("Hora local de Nicaragua")}</small></div><div className="schedule-hero"><NextCard next={next} weather={routeWeather} L={L} routeView route={route}/></div><FerrySpecialNotice exceptions={exceptions}/><div className="ref-ferry-tabs" role="group" aria-label={tr("Elegir ruta")}><b>{tr("Elegir ruta")}</b><div className="ref-ferry-route-options">{routes.map(r=>{const [origin,destination]=r.split(' → ');return <button type="button" key={r} onClick={()=>setRoute(r)} aria-pressed={route===r} className={route===r?'active':''}><span>{origin} → {destination}</span></button>})}</div></div><section className="routegroup ref-ferry-list"><div className="ot-ferry-route-heading"><h2>{route}</h2><span>{selectedDate==='regular'?tr('Horario habitual')+' · '+ferryDateLabel(today):ferryDateLabel(selectedDate)}</span></div>{(selectedDate==='regular'||selectedDate===today)&&['delay','cancelled'].includes(routeWeather.status)&&<div className={'ro-route-alert '+rw.cls}><AlertTriangle size={16}/><div><b>{tr(rw.label)}</b>{routeWeather.note&&<span>{routeWeather.note}</span>}</div></div>}{next&&next.departureDate!==today&&<p className="ot-ferry-tomorrow">{({es:"La próxima salida corresponde al",en:"The next departure is on",de:"Die nächste Abfahrt ist am"})[currentLanguage]} {ferryDateLabel(next.departureDate)} · {formatTime12(next.time)} · {next.boat}</p>}<div className="schedlist ot-ferry-departures">{list.slice().sort((a,b)=>a.time.localeCompare(b.time)).map((f,i)=>{const state=ferryRowState(f,todayRows,next,now);return <article className="ref-ferry-row" data-next={state==='next'} data-status={state} key={i}><span className="ref-ferry-row-icon">{state==='past'?<Check size={21}/>:<Ship size={21}/>}</span><span className="ref-ferry-row-info"><time dateTime={f.time}>{formatTime12(f.time)}</time><strong>{f.boat}</strong>{f.contact&&<small>{f.contact}</small>}{f.note&&<small>{f.note}</small>}{selectedDate==='regular'&&f.days?.length>0&&f.days.length<7&&<small>{f.days.map(tr).join(' · ')}</small>}</span><span className="ref-ferry-row-status">{labels[state]}</span></article>})}{!list.length&&<p>{tr('Por confirmar')}</p>}</div>{list.some(f=>ferryRowState(f,todayRows,next,now)==='past')&&<p className="ref-ferry-past-note">{labels.note}</p>}</section><div className="contacts"><h2>{tr("Contactos de reservación")}</h2><div>{DATA.boatOperators.map((o,i)=><article key={i}><b>{o.name}</b><p>{o.phone&&/^\+?[0-9 ()-]{7,25}$/.test(o.phone)?<a href={"tel:"+o.phone.replace(/[^+\d]/g,"")}>{o.phone}</a>:o.phone||tr("Teléfono por confirmar")}</p></article>)}<article><b>{tr("Recomendación")}</b><p>{tr("Llegar 40 minutos antes. Si viajas con vehículo, consulta disponibilidad con anticipación.")}</p></article></div></div><p className="note">{tr("Importante: el ferry Rey del Cocibolca y la Gran Sultana arriban en Puerto San José del Sur. Horarios sujetos a cambios; confirma por teléfono o en taquilla.")}</p><DonateBanner compact/><SubscribePrompt section="barcos" title={tr("Recibe alertas de horario")} text={tr("Suscríbete para recibir avisos cuando haya cambios importantes en barcos, ferries o transporte.")}/></section>}

function Transport(){
  useMinuteClock();useLiveReady();setSeo('Horario de buses y transporte terrestre en Ometepe | Ometepe Travel','Consulta horarios de buses, tarifas de transporte, taxis y conexiones para moverte dentro de Isla de Ometepe.');
  const routes=DATA.transport||[];
  const [originFilter,setOriginFilter]=useState('Todas las rutas');
  const [selectedKey,setSelectedKey]=useState(null);
  const origins=['Todas las rutas',...new Set(routes.map(r=>r.origin).filter(Boolean))];
  const visible=originFilter==='Todas las rutas'?routes:routes.filter(r=>r.origin===originFilter);
  const selected=visible.find(r=>transportKey(r)===selectedKey)||visible[0]||null;
  const setSelected=t=>setSelectedKey(transportKey(t));
  return <section className="page white ot-schedule-page ot-land-transport">
    <div className="ot-schedule-header"><div className="ot-live-badge"><span/> {tr("Horarios sujetos a confirmación")}</div><h1>{tr("Horarios de")} <em>{tr("barcos y buses")}</em></h1><p>{tr("Consulta las rutas, próximas salidas y conexiones para moverte por Ometepe.")}</p></div>
    <ScheduleSwitcher active="bus"/>
    <React.Suspense fallback={<p role="status">{tr("Mapa de rutas de buses")}</p>}>
      <BusRouteMap route={selected} routes={visible} language={currentLanguage} onChange={setSelected}/>
    </React.Suspense>
    <div className="ot-route-filters" role="group" aria-label={tr("Filtrar por origen")}>{origins.map(o=><button key={o} className={originFilter===o?'active':''} onClick={()=>{setOriginFilter(o);setSelectedKey(null)}}>{tr(o)}</button>)}</div>
    <div className="ot-route-cards">{visible.map((t,i)=>{const stops=transportRouteStops(t);const groups=groupTransportDepartures(t.times);const next=groups.flatMap(g=>g.times).sort()[0];const confidence=t.verification==='reviewed'?tr('Horario revisado'):tr('Horario de referencia');return <article key={transportKey(t)+i} role="button" aria-pressed={selected===t} className={'ot-route-card'+(selected===t?' selected':'')} onClick={()=>setSelected(t)} tabIndex="0" onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected(t)}}}><div className="ot-route-card-head"><div><span className="ot-route-selection">{selected===t&&itineraries(t).length?'● '+tr('Mostrando en mapa'):tr(t.type||'Bus')}</span><h2>{t.route||stops.join(' → ')}</h2></div><div className="ot-route-badges"><span>~45 min</span><span>{t.fare||'C$ 35–45'}</span></div></div><div className="ot-route-timeline">{stops.map((s,j)=><React.Fragment key={s+j}><span className={j===0||j===stops.length-1?'endpoint':''}>{s}</span>{j<stops.length-1&&<i/>}</React.Fragment>)}</div><div className="ot-route-confidence"><span className={t.verification==='reviewed'?'reviewed':'reference'}>{confidence}</span>{t.reviewed&&<small>{tr('Última revisión')}: {t.reviewed}</small>}</div><div className="ot-route-times">{groups.map(group=><div className="ot-route-time-group" key={group.key}><small className="ot-route-days">{group.everyDay?tr('Todos los días'):group.days.join(' · ')}</small><div>{group.times.sort().map(time=><span key={time} className={time===next?'next':''}>{formatTime12(time)}{time===next&&<small>{relativeDeparture(time)}</small>}</span>)}</div></div>)}</div>{t.note&&<p className="ot-route-note">{t.note}</p>}</article>})}</div>
    <aside className="ot-local-tip"><strong>✧ {tr("Tip local")}</strong><p>{tr("Llega con tiempo, lleva efectivo en córdobas y confirma el horario antes de salir.")}</p></aside>
  </section>;
}
const guideDirectoryCopy={
 es:{title:"Guías locales",intro:"Descubre Ometepe de la mano de quienes mejor conocen la isla.",search:"Buscar por nombre o especialidad",specialty:"Especialidad",allSpecialties:"Todas las especialidades",languages:"Idiomas",allLanguages:"Todos los idiomas",years:"años de experiencia",year:"año de experiencia",contact:"Consultar disponibilidad",empty:"Pronto encontrarás aquí los perfiles de nuestros guías locales.",noMatches:"No encontramos guías con estos filtros.",clear:"Limpiar filtros",unavailable:"No pudimos cargar el directorio. Inténtalo más tarde.",loading:"Cargando guías…",travelEmpty:"Pronto publicaremos nuevas guías de viaje.",travelIntro:"Rutas, recomendaciones e ideas para organizar tu visita."},
 en:{title:"Local guides",intro:"Discover Ometepe with the people who know the island best.",search:"Search by name or specialty",specialty:"Specialty",allSpecialties:"All specialties",languages:"Languages",allLanguages:"All languages",years:"years of experience",year:"year of experience",contact:"Check availability",empty:"Local guide profiles will be available here soon.",noMatches:"No guides match these filters.",clear:"Clear filters",unavailable:"We couldn't load the directory. Please try again later.",loading:"Loading guides…",travelEmpty:"New travel guides will be published soon.",travelIntro:"Routes, recommendations and ideas to plan your visit."},
 de:{title:"Lokale Reiseleiter",intro:"Entdecke Ometepe mit den Menschen, die die Insel am besten kennen.",search:"Nach Name oder Fachgebiet suchen",specialty:"Fachgebiet",allSpecialties:"Alle Fachgebiete",languages:"Sprachen",allLanguages:"Alle Sprachen",years:"Jahre Erfahrung",year:"Jahr Erfahrung",contact:"Verfügbarkeit anfragen",empty:"Hier findest du bald die Profile unserer lokalen Reiseleiter.",noMatches:"Keine Reiseleiter entsprechen diesen Filtern.",clear:"Filter zurücksetzen",unavailable:"Das Verzeichnis konnte nicht geladen werden. Bitte versuche es später erneut.",loading:"Reiseleiter werden geladen…",travelEmpty:"Neue Reiseführer erscheinen in Kürze.",travelIntro:"Routen, Empfehlungen und Ideen für deinen Besuch."}
};
function TourGuideCard({guide,go,copy}){
  const [photoFailed,setPhotoFailed]=useState(false);
  const phone=String(guide.whatsapp||'').replace(/[^0-9]/g,'');
  const years=Number(guide.years);
  return <article className="ot-guide-card">
    <div className="ot-guide-portrait">{guide.photo&&!photoFailed?<img src={guide.photo} alt={guide.name} width="320" height="320" decoding="async" onError={()=>setPhotoFailed(true)}/>:<Users size={36} aria-hidden="true"/>}</div>
    <div className="ot-guide-card-body">
      {guide.specialty&&<span className="ot-guide-specialty">{guide.specialty}</span>}
      <h3>{guide.name}</h3>
      <div className="ot-guide-facts">
        {guide.languages&&<span><Globe2 size={15} aria-hidden="true"/>{guide.languages}</span>}
        {Number.isFinite(years)&&years>0&&<span><Compass size={15} aria-hidden="true"/>{years} {years===1?copy.year:copy.years}</span>}
      </div>
      {guide.bio&&<p>{guide.bio}</p>}
      {/^\d{7,15}$/.test(phone)?<a className="ot-guide-contact" href={`https://wa.me/${phone}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} aria-hidden="true"/>{tr("Escribir por WhatsApp")}<ArrowUpRight size={15} aria-hidden="true"/></a>:<a className="ot-guide-contact" href={localizedPath(currentLanguage,"contacto")}><MessageCircle size={17} aria-hidden="true"/>{copy.contact}<ArrowUpRight size={15} aria-hidden="true"/></a>}
    </div>
  </article>;
}
function Guides({go}){
  useLiveReady();
  setSeo('Guías de viaje para Ometepe | Ometepe Travel','Guías para viajar a Ometepe según tu estilo: pareja, aventura, familia, fotografía, relax y cultura.');
  const copy=guideDirectoryCopy[currentLanguage]||guideDirectoryCopy.es;
  const [query,setQuery]=useState(''),[specialty,setSpecialty]=useState(''),[language,setLanguage]=useState('');
  const guides=DATA.tourGuides;
  const languageList=g=>g.languageList||String(g.languages||'').split(',').map(x=>x.trim()).filter(Boolean);
  const options=values=>[...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b,currentLanguage));
  const specialties=options(guides.map(g=>g.specialty)), languages=options(guides.flatMap(languageList));
  const normalize=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const filtered=guides.filter(g=>(!specialty||g.specialty===specialty)&&(!language||languageList(g).includes(language))&&normalize([g.name,g.specialty,g.bio,g.languages].join(' ')).includes(normalize(query.trim())));
  return <section className="page white ot-guides-page">
    <div className="head"><p className="eyebrow">{tr("Guías de viaje")}</p><h1>{tr("Elige tu forma de vivir Ometepe")}</h1><p>{tr("Rutas e ideas para planificar mejor tu visita según el tipo de experiencia que buscas.")}</p></div>
    <div className="ot-guide-jumps"><a href="#guias-viaje"><Compass size={17}/>{tr("Guías de viaje")}</a><a href="#guias-turisticos"><Users size={17}/>{copy.title}<ArrowUpRight size={15}/></a></div>
    <section className="ot-guide-section" id="guias-viaje">
      <h2>{tr("Guías de viaje")}</h2><p>{copy.travelIntro}</p>
      {!catalogReady.has('guides')?<p role="status">{copy.loading}</p>:catalogErrors.has('guides')?<p role="status">{copy.unavailable}</p>:DATA.guides.length?<div className="guidegrid">{DATA.guides.map(g=><article key={g.slug}><span>{g.type}</span><h3>{g.title}</h3><p>{g.desc}</p><button className="btn small" onClick={()=>go('/guia/'+g.slug)}>{tr("Ver guía")}</button></article>)}</div>:<p className="ot-guide-empty">{copy.travelEmpty}</p>}
    </section>
    <section className="ot-guide-section ot-guide-directory" id="guias-turisticos">
      <h2>{copy.title}</h2><p>{copy.intro}</p>
      {!catalogReady.has('tourGuides')?<p role="status" className="ot-guide-empty">{copy.loading}</p>:catalogErrors.has('tourGuides')?<p role="status" className="ot-guide-empty">{copy.unavailable}</p>:guides.length===0?<p className="ot-guide-empty">{copy.empty}</p>:<>
        <div className="ot-guide-filters">
          <label className="ot-guide-search"><Search size={18} aria-hidden="true"/><input type="search" aria-label={copy.search} placeholder={copy.search} value={query} onChange={e=>setQuery(e.target.value)}/></label>
          {specialties.length>0&&<select aria-label={copy.specialty} value={specialty} onChange={e=>setSpecialty(e.target.value)}><option value="">{copy.allSpecialties}</option>{specialties.map(x=><option key={x}>{x}</option>)}</select>}
          {languages.length>0&&<select aria-label={copy.languages} value={language} onChange={e=>setLanguage(e.target.value)}><option value="">{copy.allLanguages}</option>{languages.map(x=><option key={x}>{x}</option>)}</select>}
        </div>
        {filtered.length>0?<div className="ot-guide-cards">{filtered.map(g=><TourGuideCard key={g.id||g.name} guide={g} go={go} copy={copy}/>)}</div>:<div className="ot-guide-empty" role="status">{copy.noMatches} <button type="button" onClick={()=>{setQuery('');setSpecialty('');setLanguage('')}}>{copy.clear}</button></div>}
      </>}
    </section>
  </section>;
}

function DestinationCard({d,go}){const icons={Naturaleza:TreePine,Playa:Waves,Cultura:Landmark,Aventura:Mountain,Mirador:Camera,Atardecer:Sun};const Icon=icons[d.type]||Compass;return <article className="destination-card"><button type="button" onClick={()=>{trackEvent('ViewDestination',{slug:d.slug});go('/destino/'+d.slug)}}>{d.img?<img src={d.img} alt={d.name} loading="lazy" decoding="async" width="960" height="720" onError={e=>{e.currentTarget.hidden=true;e.currentTarget.nextElementSibling.hidden=false}}/>:null}<div className="destination-placeholder" hidden={!!d.img}><Icon/></div><div className="destination-copy"><h3>{d.name}</h3><div className="destination-type"><Icon aria-hidden="true"/><span>{d.type}</span></div><span className="destination-arrow" aria-hidden="true"><ArrowUpRight size={16}/></span></div></button><SaveButton label={({es:"Guardar",en:"Save",de:"Speichern"})[currentLanguage]} item={{name:d.name,img:d.img,href:localizedPath(currentLanguage,"destino/"+d.slug)}}/></article>}
// The immersive explorer belongs to the destinations section, never the main hero.
function DestinationExplorer({destinations,go,home=false}){
  const [selected,setSelected]=useState('');
  const [category,setCategory]=useState('');
  const types=[...new Set(destinations.map(d=>d.type).filter(Boolean))];
  const scenes=destinations.filter(d=>!category||d.type===category);
  useEffect(()=>{if(!selected&&scenes[0]?.slug)setSelected(scenes[0].slug);},[selected,scenes]);
  const active=scenes.find(d=>d.slug===selected)||scenes[0];
  const Title=home?'h2':'h1';
  const image=active?.img||'/optimized/ometepe-hero-1000.webp';
  const open=d=>{trackEvent('ViewDestination',{slug:d.slug});go('/destino/'+d.slug)};
  return <div className="ref-destination">
    <img key={image} className="ref-dest-backdrop" src={image} alt="" decoding="async" onError={e=>{if(!e.currentTarget.src.endsWith('/optimized/ometepe-hero-1000.webp'))e.currentTarget.src='/optimized/ometepe-hero-1000.webp'}}/>
    <div className="ref-dest-copy" aria-live="polite">
      <span className="ref-dest-eyebrow"><MapPin size={16}/>{active?.type||tr('Destinos en Ometepe')}</span>
      <Title><span>{tr('Destinos')}</span> <em>{tr('imperdibles')}</em></Title>
      <p>{active?.desc||tr('Playas, reservas naturales, miradores, pueblos y puntos históricos para organizar tu recorrido.')}</p>
      <div className="ref-dest-actions">{active?<><button type="button" className="ref-dest-cta" onClick={()=>open(active)}>{tr('Ver detalles')}<ArrowUpRight size={18}/></button><SaveButton label={({es:'Guardar',en:'Save',de:'Speichern'})[currentLanguage]} item={{name:active.name,img:active.img,href:localizedPath(currentLanguage,'destino/'+active.slug)}}/></>:home?<a className="ref-dest-cta" href={localizedPath(currentLanguage,'destinos')}>{tr('Destinos')}<ArrowUpRight size={18}/></a>:<span className="ref-dest-country">Nicaragua</span>}</div>
    </div>
    <div className="ref-dest-bottom">
      {!home&&types.length>1&&<ActivePills options={[{value:'',label:tr('Todos')},...types.map(t=>({value:t,label:t}))]} ariaLabel={tr('Destinos')} value={category} onChange={v=>{setCategory(v);setSelected('')}} id="destination-cinema-pill"/>}
      <div className="ref-dest-rail" role="group" aria-label={tr('Destinos')}>
        {scenes.map(d=>{const rating=d.rating||d.rating_avg||d.ratingAverage;return <button type="button" key={d.slug} className="ref-dest-card" aria-pressed={active?.slug===d.slug} aria-label={d.name} onClick={()=>setSelected(d.slug)}>
          {d.img?<img src={d.img} alt={d.name} loading="lazy" decoding="async" onError={e=>{e.currentTarget.hidden=true}}/>:<Compass/>}{rating&&<span className="ref-dest-rating">★ {rating}</span>}<span><strong>{d.name}</strong>{d.type&&<small>{d.type}</small>}</span><ArrowUpRight size={19}/>
        </button>})}
      </div>
    </div>
  </div>;
}
function Destinations({go}){useLiveReady();setSeo('Destinos en Ometepe | Ometepe Travel','Explora destinos en Ometepe como Punta Jesús María, Ojo de Agua, Charco Verde y Playa Santo Domingo.');return <section className="ref-destination-page"><DestinationExplorer destinations={DATA.destinations} go={go}/></section>}
function Activities({go}){setSeo('Experiencias en Ometepe | Cocina, kayak, senderismo, museos y volcanes','Cotiza experiencias auténticas en Ometepe: cocinar comida nicaragüense, kayak, senderismo, danza nicaragüense, visitas a museos, escalar volcanes y recorrer mercados locales.');return <section className="page white"><div className="head"><p className="eyebrow">{tr("Experiencias en Ometepe")}</p><h1>{tr("Vive la isla desde su cultura, naturaleza y comunidad")}</h1><p>{tr("Descubre Ometepe a través de su gente, sus paisajes y sus tradiciones. Elige una actividad y consulta disponibilidad para tu grupo.")}</p></div><Experiences go={go} catalog/></section>}
function ExperienceDetail({slug,go}){useLiveReady();const e=DATA.experiences.find(x=>String(x.slug).toLowerCase()===String(slug).toLowerCase());const Icon=e.icon;setSeo(detailSeoMeta('experiencia',{name:e.name,description:e.desc},currentLanguage).title,detailSeoMeta('experiencia',{name:e.name,description:e.desc},currentLanguage).description,{'@type':'TouristTrip',name:e.name,description:e.desc},e.img);return <section className="page white ot-app-detail"><div className="head"><p className="eyebrow">{tr("Experiencia local")}</p><h1>{e.name}</h1><p>{e.desc}</p></div><article className="detail experience-detail"><div className="experience-icon"><ExperienceImg src={e.img} Icon={Icon}/><span className="ro-exp-badge large"><Icon size={22}/></span><SaveButton label={({es:"Guardar",en:"Save",de:"Speichern"})[currentLanguage]} item={{name:e.name,img:e.img,href:localizedPath(currentLanguage,"experiencia/"+e.slug)}}/></div><div><span className="eyebrow">{e.type}</span><h2>{tr("Una experiencia para vivir Ometepe de forma auténtica")}</h2><p>{tr("Esta actividad se coordina con aliados locales. Consulta las condiciones para tu fecha y grupo.")}</p><div className="tags">{e.duration&&<small><Clock size={15}/>{e.duration}</small>}{e.ideal&&<small><Users size={15}/>{e.ideal}</small>}{e.zone&&<small>{e.zone}</small>}{e.includes?.length>0&&<small>Incluye: {e.includes.join(", ")}</small>}<small>{tr("Cotización personalizada")}</small></div><button onClick={()=>go('/reservar?experience='+e.slug)} className="btn">{tr("Cotizar experiencia")}</button></div></article><section className="hotel-section"><h2>{tr("Antes de cotizar")}</h2><div className="policygrid"><article><b>{tr("Punto de encuentro")}</b><p>{e.meetingPoint||"Se confirma con la propuesta"}</p><b>{tr("Qué indicar")}</b><p>{tr("Fecha deseada, número de personas, horario preferido y si necesitas transporte.")}</p></article><article><b>{tr("Confirmación")}</b>{e.operator&&<p>Operador: {e.operator}</p>}<p>{tr("Ometepe Travel revisará disponibilidad con el aliado local y te enviará una propuesta por correo y WhatsApp.")}</p></article><article><b>{tr("Recomendación")}</b><p>{tr("Solicita con anticipación, especialmente en temporada alta o si viajas en grupo.")}</p></article><article><b>{tr("Precio")}</b><p>{tariff(e.price,e.currency)} {e.unit}. El total se confirma en la propuesta.</p></article></div></section><AppBookingBar price={tariff(e.price,e.currency)} label={tr("Cotizar experiencia")} onClick={()=>go("/reservar?experience="+e.slug)}/></section>}
function SouvenirSoon(){return <section className="souvenir"><div><p className="eyebrow">{tr("Próximamente")}</p><h2>{tr("Tienda de souvenirs de Ometepe")}</h2><p>{tr("Estamos preparando un espacio para descubrir recuerdos elaborados por artesanos locales: café, cacao, miel, cerámica, textiles, piezas inspiradas en petroglifos y productos con identidad de la isla.")}</p></div><button className="btn soon" disabled>{tr("Próximamente")}</button></section>}

function Events({go}){useLiveReady();setSeo('Eventos y promociones en Ometepe | Ometepe Travel','Eventos culturales, promociones de hoteles, restaurantes, tours y experiencias locales en Isla de Ometepe.');return <section className="page white"><div className="head"><p className="eyebrow">{tr("Eventos y promociones")}</p><h1>{tr("Temporadas, ofertas y experiencias locales")}</h1><p>{tr("Encuentra actividades culturales, promociones de hospedaje y propuestas de negocios aliados en la isla.")}</p></div><div className="expgrid">{DATA.events.map(e=><article key={e.slug} className="ro-exp-card" onClick={()=>{trackEvent('ViewEvent',{slug:e.slug});go('/evento/'+e.slug)}} style={{cursor:'pointer'}}><div className="ro-exp-media"><ExperienceImg src={e.img} Icon={CalendarDays}/></div><div className="ro-exp-body"><span>{e.date}</span><b>{e.title}</b><p>{e.desc}</p>{e.location&&<small className="mini"><MapPin size={13}/> {e.location}</small>}</div></article>)}</div><SubscribePrompt section="eventos" title={tr("Recibe eventos y promociones")} text="Te avisamos sobre actividades culturales, temporadas y promociones de negocios locales."/></section>}
function EventDetail({slug,go}){useLiveReady();const e=DATA.events.find(x=>x.slug===slug);setSeo(`${e.title} | Ometepe Travel`,e.desc);return <section className="page white"><div className="head"><p className="eyebrow">{e.type}</p><h1>{e.title}</h1><p>{e.desc}</p></div><article className="article">{e.img&&<img src={e.img} alt={e.title} style={{width:'100%',maxHeight:'420px',objectFit:'cover',borderRadius:'28px',marginBottom:'24px'}}/>}<div className="tags">{e.date&&<small><CalendarDays size={13}/> {e.date}{e.endsAt?` – ${e.endsAt}`:''}</small>}{e.location&&<small><MapPin size={13}/> {e.location}</small>}</div>{e.desc&&<p>{e.desc}</p>}<button onClick={()=>go('/contacto')} className="btn" style={{marginTop:'12px'}}>{tr("Más información")}</button></article></section>}
function Blog({go}){
  useLiveReady();
  const [q,setQ]=useState('');
  const [cat,setCat]=useState('');
  const currentLang=splitLanguage(location.pathname).lang;
  const loading=!catalogReady.has('posts')&&!catalogErrors.has('posts');
  const failed=catalogErrors.has('posts')&&!DATA.posts?.length;
  const posts=(DATA.posts||[]).filter(p=>currentLang==='es'||p.translationAvailable);
  const cats=[...new Set(posts.map(p=>p.cat).filter(Boolean))];
  const filtered=[...posts].sort((a,b)=>Number(b.featured)-Number(a.featured)).filter(p=>(!cat||p.cat===cat)&&[p.title,p.desc,p.cat].join(' ').toLowerCase().includes(q.toLowerCase().trim()));
  setSeo('Blog de viaje Ometepe | Ometepe Travel','Guías y consejos para viajar a Ometepe');
  const PostCard=({p,featured=false})=><article className={'ro-exp-card ot-blog-card'+(featured?' ot-blog-featured':'')}>
    <a href={localizedPath(currentLang,'blog/'+p.slug)} onClick={e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();go(localizedPath(currentLang,'blog/'+p.slug))}}}>
      <div className="ro-exp-media"><ExperienceImg src={p.img||'/optimized/ometepe-hero-666.webp'} Icon={Newspaper}/>{featured&&<span className="ot-blog-featured-label">{tr('Lectura destacada')}</span>}</div>
      <div className="ro-exp-body"><span>{p.cat}{p.readingMinutes?' · '+p.readingMinutes+' min':''}</span><b>{p.title}</b><p>{p.desc}</p><strong>{tr('Leer artículo')} <ArrowUpRight size={15}/></strong></div>
    </a>
  </article>;
  return <section className="page white ot-blog" aria-busy={loading}>
    <div className="ot-blog-hero"><p className="eyebrow">{tr('Blog de viaje')}</p><h1>{tr('Historias de una isla')}</h1><p>{tr('Consejos, rutas e historias para preparar tu viaje y descubrir lo mejor de Ometepe.')}</p></div>
    <div className="ot-blog-filters" role="search"><input type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder={tr('Buscar artículos')} aria-label={tr('Buscar artículos')}/><button className="btn ghost" aria-pressed={!cat} onClick={()=>setCat('')}>{tr('Todos')}</button>{cats.map(x=><button key={x} className="btn ghost" aria-pressed={cat===x} onClick={()=>setCat(x)}>{x}</button>)}</div>
    {loading&&<div className="ot-blog-loading" role="status"><span/><span/><span/></div>}
    {!loading&&failed&&<div className="ot-blog-status" role="status"><Newspaper size={26}/><h2>{tr('El blog no está disponible temporalmente')}</h2><p>{tr('Intenta de nuevo en unos minutos.')}</p><button className="btn" onClick={()=>location.reload()}>{tr('Volver a intentar')}</button></div>}
    {!loading&&!failed&&!filtered.length&&<div className="ot-blog-status" role="status"><Newspaper size={26}/><h2>{tr('No hay artículos disponibles.')}</h2><p>{q||cat?tr('Prueba con otra búsqueda o categoría.'):tr('Muy pronto agregaremos nuevas historias de Ometepe.')}</p></div>}
    {!loading&&!failed&&filtered.length>0&&<div className="ot-blog-grid">{filtered.map((p,i)=><PostCard key={p.slug} p={p} featured={i===0&&Boolean(p.featured)}/>)}</div>}
  </section>;
}
function SafeArticle({html}){const doc=new DOMParser().parseFromString(String(html||''),'text/html');const tags=new Set(['p','h2','h3','h4','ul','ol','li','blockquote','strong','b','em','i','br','hr','figure','figcaption','a','img','pre','code','table','thead','tbody','tr','th','td']);const blocked=new Set(['script','style','iframe','object','embed','svg','math','template','form']);const safeUrl=(v,image=false)=>{try{const u=new URL(v,location.origin);return (image?['https:']:['https:','http:','mailto:']).includes(u.protocol)?u.href:undefined}catch{return undefined}};function render(n,i){if(n.nodeType===3)return n.textContent;if(n.nodeType!==1)return null;const t=n.tagName.toLowerCase();if(blocked.has(t))return null;const children=Array.from(n.childNodes).map(render);if(!tags.has(t))return <React.Fragment key={i}>{children}</React.Fragment>;if(t==='img'){const src=safeUrl(n.getAttribute('src')||'',true);return src?<img key={i} src={src} alt={n.getAttribute('alt')||''} loading="lazy" data-ot-size={['small','medium','wide','full'].includes(n.getAttribute('data-ot-size'))?n.getAttribute('data-ot-size'):undefined} data-ot-align={['left','center','right'].includes(n.getAttribute('data-ot-align'))?n.getAttribute('data-ot-align'):undefined}/>:null}if(t==='a'){const href=safeUrl(n.getAttribute('href')||'');return href?<a key={i} href={href} rel="noopener noreferrer">{children}</a>:<React.Fragment key={i}>{children}</React.Fragment>}return React.createElement(t,{key:i},['br','hr'].includes(t)?undefined:children)}return <div className="ot-rich-article">{Array.from(doc.body.childNodes).map(render)}</div>}
function Post({slug}){
  useLiveReady();
  const p=(DATA.posts||[]).find(x=>String(x.slug).toLowerCase()===String(slug).toLowerCase());
  if(!p)return <section className="ot-post-shell"><main className="ot-post-main"><h1>{tr("Artículo no disponible")}</h1><a href="/blog">{tr("Volver al blog")}</a></main></section>;
  const currentLang=splitLanguage(location.pathname).lang;
  if(currentLang!=='es'&&!p.translationAvailable)return <section className="ot-post-shell"><main className="ot-post-main ot-post-unavailable"><h1>{currentLang==='en'?'Translation not available yet':'Übersetzung noch nicht verfügbar'}</h1><p>{currentLang==='en'?'This article is currently available in Spanish.':'Dieser Artikel ist derzeit auf Spanisch verfügbar.'}</p><a href={"/blog/"+p.slug} onClick={e=>{e.preventDefault();location.href="/blog/"+p.slug}}>{currentLang==='en'?'Read in Spanish':'Auf Spanisch lesen'}</a></main></section>;
  setSeo(p.seoTitle||p.title+' | Ometepe Travel',p.seoDescription||p.desc,null,p.img);
  const plain=p.body?new DOMParser().parseFromString(String(p.body),'text/html').body.textContent:'';
  const dateLabel=p.reviewed?new Intl.DateTimeFormat(currentLang==='en'?'en-US':currentLang==='de'?'de-DE':'es-NI',{month:'short',year:'numeric'}).format(new Date(p.reviewed)).toUpperCase():'';
  const readLabel=p.readingMinutes?`${p.readingMinutes} min ${tr("lectura")}`:"";
  const goBlog=()=>{location.href=localizedPath(currentLang,"blog")};
  return <section className="ot-post-shell">
    <header className="ot-post-topbar">
      <a href={localizedPath(currentLang,"blog")} className="ot-post-back" onClick={e=>{e.preventDefault();goBlog()}}><span aria-hidden="true">←</span> {tr("Volver al blog")}</a>
      <div className="ot-post-category">{p.cat||tr("Guías de viaje")}</div>
      <button type="button" className="ot-post-close" aria-label={tr("Cerrar")} onClick={goBlog}>×</button>
    </header>
    <main className="ot-post-main">
      <div className="ot-post-hero">
        <p className="ot-post-meta">{dateLabel}{dateLabel&&readLabel?' · ':''}{readLabel}</p>
        <h1>{p.title}</h1>
        {p.desc&&<p className="ot-post-deck">{p.desc}</p>}
        <img src={p.img||'/optimized/ometepe-hero-666.webp'} alt={p.title} className="ot-post-cover" loading="lazy" onError={e=>{e.currentTarget.src='/optimized/ometepe-hero-666.webp'}}/>
      </div>
      <article className="ot-post-content">
        {plain?<SafeArticle html={p.body}/>:p.blocks?.length?<div className="ot-rich-article">{p.blocks.map((b,i)=>b.type==='heading'?<h2 key={i}>{b.text}</h2>:<p key={i}>{b.text}</p>)}</div>:<p>{tr("Este artículo todavía no tiene contenido cargado. Muy pronto agregaremos la guía completa.")}</p>}
        {p.localTip&&<aside className="ot-post-tip"><strong>✧ {tr("Tip local")}</strong><p>{p.localTip}</p></aside>}
        {p.recommendation?.title&&<aside className="ot-post-recommendation"><div><small>{tr("Recomendado en esta guía")}</small><b>{p.recommendation.title}</b>{p.recommendation.description&&<p>{p.recommendation.description}</p>}</div>{p.recommendation.href&&<a className="btn" href={p.recommendation.href}>{p.recommendation.cta||tr("Explorar ahora")} <span aria-hidden="true">→</span></a>}</aside>}
        <a className="ot-post-cta" href="/horario-barcos">{tr("Consultar los horarios de barcos")}</a>
      </article>
      <button className="btn ghost ot-post-share" onClick={()=>{if(navigator.share)navigator.share({title:p.title,url:location.href}).catch(()=>{});else navigator.clipboard?.writeText(location.href)}}>{tr("Compartir artículo")}</button>
      {(DATA.posts||[]).some(x=>x.slug!==slug)&&<aside className="ot-related"><h2>{tr("Sigue explorando")}</h2><div className="ot-blog-grid">{(DATA.posts||[]).filter(x=>x.slug!==slug).sort((a,b)=>Number(b.cat===p.cat)-Number(a.cat===p.cat)).slice(0,3).map(x=><article key={x.slug}><a href={localizedPath(currentLang,"blog/"+x.slug)}><div className="ro-exp-media"><ExperienceImg src={x.img||'/optimized/ometepe-hero-666.webp'} Icon={Newspaper}/></div><div className="ro-exp-body"><span>{x.cat}</span><b>{x.title}</b></div></a></article>)}</div></aside>}
    </main>
  </section>;
}
function Planner(){return <section className="planner"><div><p className="eyebrow">{tr("Próximamente")}</p><h2>{tr("Asistente de viaje para Ometepe")}</h2><p>{tr("Cuéntanos cómo te gustaría vivir Ometepe. Organiza tu viaje según tus días disponibles, presupuesto e intereses.")}</p></div><form><input placeholder={tr("Cantidad de personas")} aria-label={tr("Cantidad de personas")}/><input placeholder={tr("Presupuesto estimado")} aria-label={tr("Presupuesto estimado")}/><select aria-label={tr("Tipo de viaje")}><option>{tr("Tipo de viaje")}</option><option>{tr("Aventura")}</option><option>Relax</option><option>{tr("Familia")}</option><option>{tr("Pareja")}</option></select><button className="btn soon" type="button" disabled>{tr("Próximamente")}</button></form></section>}
function Gallery(){useLiveReady();const photos=(DATA.gallery||[]).filter(g=>g.img);return <ImmersiveGallery photos={photos} tr={tr}/>}
function Newsletter({L}){const[name,setName]=useState('');const[email,setEmail]=useState('');const[sending,setSending]=useState(false);const[done,setDone]=useState(false);const[err,setErr]=useState(false);const save=async(e)=>{e.preventDefault();setSending(true);setErr(false);try{await subscribeNewsletter({name,email,interest:'newsletter_home',source:'home_newsletter'});trackEvent('newsletter_signup',{section:'home_footer'});setDone(true)}catch{setErr(true)}finally{setSending(false)}};if(done)return <section className="newsletter"><div><p className="eyebrow">{tr("Viaja informado")}</p><h2>{L.newsletter}</h2><p>{tr("¡Gracias! Ya estás suscrito, pronto recibirás novedades de Ometepe.")}</p></div></section>;return <section className="newsletter"><div><p className="eyebrow">{tr("Viaja informado")}</p><h2>{L.newsletter}</h2><p>{tr("Recibe ideas de viaje, eventos y novedades de Ometepe directamente en tu correo.")}</p>{err&&<p style={{color:'#ffb4b4',fontWeight:900}}>{tr("No pudimos guardar tu correo. Intenta de nuevo.")}</p>}</div><form onSubmit={save}><input required aria-label={tr("Nombre")} placeholder={L.name} value={name} onChange={e=>setName(e.target.value)}/><input required type="email" aria-label={tr("Correo electrónico")} placeholder={L.email} value={email} onChange={e=>setEmail(e.target.value)}/><button disabled={sending}>{sending?'Enviando…':L.send}</button></form></section>}
const BUSINESS_TYPES=['Hotel','Restaurante','Tour o experiencia','Transporte','Guía turístico','Otro'];
function ContactFormCard({kind,Icon,title,desc}){
  const isAlliance=kind==='alianza';
  const[f,setF]=useState({name:'',email:'',phone:'',businessType:BUSINESS_TYPES[0],message:'',latitude:'',longitude:''});
  const[sending,setSending]=useState(false);
  const[sent,setSent]=useState(false);
  const[err,setErr]=useState(false);
  const up=(k,v)=>setF(prev=>({...prev,[k]:v}));
  async function submit(e){
    e.preventDefault();
    if(isAlliance&&(!Number.isFinite(Number(f.latitude))||!Number.isFinite(Number(f.longitude))||f.latitude===''||f.longitude===''||Number(f.latitude)<-90||Number(f.latitude)>90||Number(f.longitude)<-180||Number(f.longitude)>180)){setErr(true);return;}
    setSending(true);setErr(false);
    try{
      await sendContactMessage({type:kind,name:f.name,email:f.email,phone:isAlliance?f.phone:null,businessType:isAlliance?f.businessType:null,message:f.message,latitude:isAlliance?f.latitude:null,longitude:isAlliance?f.longitude:null});
      trackEvent('contact_form_submitted',{kind});
      setSent(true);
    }catch{setErr(true)}finally{setSending(false)}
  }
  if(sent)return <article className="ro-contact-card ro-contact-done"><Icon/><b>{title}</b><p>¡Gracias! Recibimos tu mensaje, te responderemos pronto{isAlliance?' para conversar sobre la alianza.':'.'}</p></article>;
  return <article className="ro-contact-card">
    <Icon/><b>{title}</b><p>{desc}</p>
    <form onSubmit={submit} className="ro-contact-form">
      <label>{isAlliance?'Nombre del negocio':'Tu nombre'}<input required placeholder={isAlliance?'Nombre del negocio':'Tu nombre'} value={f.name} onChange={e=>up('name',e.target.value)}/></label>
      <label>{tr("Correo electrónico")}<input required type="email" placeholder={tr("Correo electrónico")} value={f.email} onChange={e=>up('email',e.target.value)}/></label>
      {isAlliance&&<label>{tr("WhatsApp o teléfono")}<input required placeholder={tr("WhatsApp o teléfono")} value={f.phone} onChange={e=>up('phone',e.target.value)}/></label>}
      {isAlliance&&<label>{tr("Tipo de negocio")}<select value={f.businessType} onChange={e=>up('businessType',e.target.value)}>{BUSINESS_TYPES.map(t=><option key={t}>{t}</option>)}</select></label>}
      {isAlliance&&<div className="ro-contact-location"><strong><MapPin size={18}/> Ubicación exacta del negocio *</strong><LocationPinPicker latitude={f.latitude} longitude={f.longitude} onChange={(latitude,longitude)=>setF(prev=>({...prev,latitude,longitude}))}/></div>}
      <label>{tr("Mensaje")}<textarea required placeholder={isAlliance?'Cuéntanos sobre tu negocio: qué ofreces, ubicación y cómo te gustaría aparecer en Ometepe Travel':'Cuéntanos en qué podemos ayudarte'} value={f.message} onChange={e=>up('message',e.target.value)}></textarea></label>
      {err&&<small className="ro-contact-error">{tr("No pudimos enviar tu mensaje. Intenta de nuevo.")}</small>}
      <button className="btn" disabled={sending||(isAlliance&&(f.latitude===''||f.longitude===''))} type="submit">{sending?'Enviando…':'Enviar mensaje'}</button>
    </form>
  </article>;
}
function Contact(){setSeo('Contacto Ometepe Travel | Alianzas y soporte','Contacta a Ometepe Travel para alianzas con hoteles, restaurantes, tours y soporte a viajeros.');return <section className="page white"><div className="head"><p className="eyebrow">{tr("Contacto")}</p><h1>{tr("Alianzas, soporte y comunicación")}</h1><p>{tr("Te ayudamos a descubrir Ometepe, organizar tu viaje y conectar con alojamientos, transporte y experiencias locales.")}</p></div><div className="ro-contact-grid"><ContactFormCard kind="alianza" Icon={Mail} title={tr("Alianzas")} desc="¿Tienes un hotel, restaurante, tour o servicio de transporte en Ometepe? Cuéntanos y evaluamos publicarte en la plataforma."/><ContactFormCard kind="soporte" Icon={ShieldCheck} title={tr("Soporte")} desc="¿Tienes una consulta o un caso relacionado con una reserva o solicitud? Escríbenos y te ayudamos."/></div></section>}

// The passwordless traveler area is now ready: requests are linked to the
// guest's Supabase Auth account by email and proposals appear in Mis viajes.
const GUEST_ACCESS_ENABLED = true;
const TRIP_STATUS={received:'Recibida',reviewing:'En revisión',available:'Disponible',proposal_sent:'Propuesta enviada',accepted:'Propuesta aceptada',payment_pending:'Pago pendiente',payment_submitted:'Comprobante enviado',payment_confirmed:'Pago confirmado',confirmed:'Confirmada',completed:'Completada',cancelled:'Cancelada',not_available:'Sin disponibilidad'};
const TRIP_TYPE={accommodation:'Alojamiento',experience:'Experiencia',motorcycle:'Moto',transport:'Transporte',event:'Evento',general:'Solicitud'};
Object.assign(uiTranslations,{
  'Confirma tu correo para enviar la solicitud':{en:'Confirm your email to send the request',de:'Bestätige deine E-Mail, um die Anfrage zu senden'},
  'Revisa tu correo':{en:'Check your email',de:'Prüfe deine E-Mail'},
  'Escribe el código de 6 dígitos que te enviamos.':{en:'Enter the 6-digit code we sent you.',de:'Gib den 6-stelligen Code ein, den wir dir gesendet haben.'},
  'Confirmar correo':{en:'Confirm email',de:'E-Mail bestätigen'},
  'Reenviar código':{en:'Resend code',de:'Code erneut senden'},
  'Cambiar correo':{en:'Change email',de:'E-Mail ändern'},
  'Guardar correo':{en:'Save email',de:'E-Mail speichern'},
  'Código enviado':{en:'Code sent',de:'Code gesendet'},
  'Tu solicitud ya fue confirmada':{en:'Your request has been confirmed',de:'Deine Anfrage wurde bestätigt'},
  'Ahora revisaremos disponibilidad y te contactaremos por correo.':{en:'We will now check availability and contact you by email.',de:'Wir prüfen jetzt die Verfügbarkeit und kontaktieren dich per E-Mail.'},
  'El código expiró o ya no es válido. Solicita uno nuevo.':{en:'The code expired or is no longer valid. Request a new one.',de:'Der Code ist abgelaufen oder nicht mehr gültig. Fordere einen neuen an.'},
  'Solicitud pendiente de confirmación':{en:'Request pending email confirmation',de:'Anfrage wartet auf E-Mail-Bestätigung'}
});
function RequestVerificationCard({requestId,email,onVerified,onEmailChanged}){
  const[code,setCode]=useState('');const[currentEmail,setCurrentEmail]=useState(email);const[newEmail,setNewEmail]=useState(email);const[showChange,setShowChange]=useState(false);const[busy,setBusy]=useState(false);const[err,setErr]=useState('');const[seconds,setSeconds]=useState(0);
  useEffect(()=>{if(seconds<=0)return;const id=setInterval(()=>setSeconds(v=>Math.max(0,v-1)),1000);return()=>clearInterval(id)},[seconds]);
  async function confirm(e){e?.preventDefault();if(!/^\d{6}$/.test(code)||busy)return;setBusy(true);setErr('');try{await verifyRequestEmail({requestId,code});onVerified()}catch(error){setErr(error?.message||tr('El código expiró o ya no es válido. Solicita uno nuevo.'))}finally{setBusy(false)}}
  async function resend(){if(seconds>0||busy)return;setBusy(true);setErr('');try{await resendRequestVerification(requestId);setSeconds(60)}catch(error){setErr(error?.message||'No pudimos reenviar el código.')}finally{setBusy(false)}}
  async function changeEmail(e){e.preventDefault();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail.trim())||busy)return;setBusy(true);setErr('');try{await changeRequestEmail({requestId,email:newEmail});const normalized=newEmail.trim().toLowerCase();setCurrentEmail(normalized);setShowChange(false);setCode('');setSeconds(60);onEmailChanged?.(normalized)}catch(error){setErr(error?.message||'No pudimos cambiar el correo.')}finally{setBusy(false)}}
  return <div className="guest-auth-card request-verification-card"><div className="guest-auth-icon"><Mail/></div><p className="eyebrow">Ometepe Travel</p><h1>{tr('Confirma tu correo para enviar la solicitud')}</h1><p>{tr('Revisa tu correo')} <b>{currentEmail}</b></p><p>{tr('Escribe el código de 6 dígitos que te enviamos.')}</p><form onSubmit={confirm}><input className="request-code-input" inputMode="numeric" autoComplete="one-time-code" maxLength="6" pattern="[0-9]{6}" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))} placeholder="000000" aria-label="Código de verificación"/>{err&&<p className="guest-error">{err}</p>}<button className="btn" disabled={busy||code.length!==6}>{busy?'Verificando…':tr('Confirmar correo')}</button></form><div className="request-verification-actions"><button type="button" className="btn ghost small" disabled={busy||seconds>0} onClick={resend}>{seconds>0?`${tr('Código enviado')} (${seconds}s)`:tr('Reenviar código')}</button><button type="button" className="btn ghost small" disabled={busy} onClick={()=>setShowChange(v=>!v)}>{tr('Cambiar correo')}</button></div>{showChange&&<form className="request-change-email" onSubmit={changeEmail}><input type="email" autoComplete="email" value={newEmail} onChange={e=>setNewEmail(e.target.value)} aria-label={tr('Correo electrónico')}/><button className="btn ghost small" disabled={busy}>{tr('Guardar correo')}</button></form>}<small>El código es válido durante 15 minutos.</small></div>
}
function RequestEmailVerification({go}){
  const params=new URLSearchParams(location.search);const requestId=params.get('request_id');const token=params.get('token');const[status,setStatus]=useState(token?'checking':'idle');const[err,setErr]=useState('');
  useEffect(()=>{if(!token||!requestId)return;let active=true;verifyRequestEmail({requestId,token}).then(()=>{if(active)setStatus('verified')}).catch(error=>{if(active){setErr(error?.message||tr('El código expiró o ya no es válido. Solicita uno nuevo.'));setStatus('error')}});return()=>{active=false}},[requestId,token]);
  setSeo('Confirmar correo | Ometepe Travel','Confirma tu correo para activar tu solicitud en Ometepe Travel.');
  if(status==='checking')return <section className="page white guest-page"><div className="guest-empty"><Mail size={38}/><h1>{tr('Revisa tu correo')}</h1><p>Estamos confirmando tu solicitud…</p></div></section>;
  if(status==='verified')return <section className="page white guest-page"><div className="guest-empty"><CheckCircle2 size={48}/><h1>{tr('Tu solicitud ya fue confirmada')}</h1><p>{tr('Ahora revisaremos disponibilidad y te contactaremos por correo.')}</p><button className="btn" onClick={()=>go('/mis-viajes')}>{tr('Mis viajes')}</button></div></section>;
  return <section className="page white guest-page"><div className="guest-empty"><ShieldCheck size={38}/><h1>{tr('No pudimos confirmar el correo')}</h1><p>{err||'El enlace no es válido o ya expiró.'}</p><button className="btn" onClick={()=>go('/')}>{tr('Volver al inicio')}</button></div></section>;
}
function GuestLogin({session,go}){
  const[email,setEmail]=useState('');const[sending,setSending]=useState(false);const[sent,setSent]=useState(false);const[err,setErr]=useState('');
  setSeo('Iniciar sesión | Ometepe Travel','Accede a tus solicitudes y reservas mediante un enlace seguro enviado a tu correo.');
  useEffect(()=>{if(session)go('/mis-viajes')},[session]);
  async function submit(e){e.preventDefault();setSending(true);setErr('');try{await sendGuestMagicLink(email);setSent(true);trackEvent('guest_magic_link_requested')}catch(error){setErr(error?.message||'No pudimos enviar el enlace. Intenta nuevamente.')}finally{setSending(false)}}
  return <section className="page white guest-page"><div className="guest-auth-card"><div className="guest-auth-icon"><Mail/></div><p className="eyebrow">{tr("Acceso para viajeros")}</p><h1>{tr("Consulta tus viajes sin contraseña")}</h1><p>{tr("Escribe el mismo correo que utilizaste al solicitar. Te enviaremos un enlace seguro para entrar a tus solicitudes y reservas.")}</p>{sent?<div className="guest-success"><CheckCircle2/><div><b>{tr("Revisa tu correo")}</b><span>Enviamos un enlace de acceso a {email}. También revisa la carpeta de spam.</span></div></div>:<form onSubmit={submit}><label>{tr("Correo electrónico")}<input required type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="tu@correo.com"/></label>{err&&<p className="guest-error">{err}</p>}<button className="btn" disabled={sending}>{sending?'Enviando…':'Enviarme enlace de acceso'}</button></form>}<small>{tr("No necesitas crear ni recordar una contraseña.")}</small></div></section>
}
function formatProposalMoney(amount,currency='USD'){
  if(amount===null||amount===undefined||amount==='')return null;
  const value=Number(amount);if(!Number.isFinite(value))return null;
  return new Intl.NumberFormat(currentLanguage==='de'?'de-DE':'es-NI',{style:'currency',currency,maximumFractionDigits:2}).format(value);
}
function formatProposalDate(value){
  if(!value)return null;const date=new Date(value);if(Number.isNaN(date.getTime()))return null;
  return date.toLocaleString(currentLanguage==='de'?'de-DE':currentLanguage==='en'?'en-US':'es-NI',{dateStyle:'medium',timeStyle:'short'});
}
function TripProposal({proposal}){
  if(!proposal||typeof proposal!=='object'||!Object.keys(proposal).length)return null;
  const total=formatProposalMoney(proposal.total_amount,proposal.currency||'USD');
  const deposit=formatProposalMoney(proposal.deposit_amount,proposal.currency||'USD');
  const expires=formatProposalDate(proposal.expires_at);
  return <div className="trip-proposal"><div className="trip-proposal-title"><CheckCircle2 size={18}/><b>{tr("Propuesta")}</b></div>{total&&<div className="trip-proposal-total"><span>{tr("Precio total")}</span><strong>{total}</strong></div>}<div className="trip-proposal-grid">{proposal.deposit_required?<div><small>{tr("Depósito solicitado")}</small><b>{proposal.deposit_type==='percentage'&&proposal.deposit_amount!==''?`${proposal.deposit_amount}%`:deposit||tr("Según indicaciones")}</b></div>:<div><small>{tr("Depósito solicitado")}</small><b>{tr("No se solicita depósito")}</b></div>}{proposal.payment_methods?.length>0&&<div><small>{tr("Métodos de pago")}</small><b>{proposal.payment_methods.join(' · ')}</b></div>}{proposal.payment_due_hours&&<div><small>{tr("Plazo de pago")}</small><b>{proposal.payment_due_hours} {tr("horas para pagar")}</b></div>}{expires&&<div><small>{tr("Propuesta válida hasta")}</small><b>{expires}</b></div>}</div>{proposal.payment_instructions&&<div className="trip-proposal-copy"><small>{tr("Instrucciones de pago")}</small><p>{proposal.payment_instructions}</p></div>}{(proposal.check_in_time||proposal.check_out_time)&&<div className="trip-proposal-copy"><small>{tr("Horarios")}</small><p>{proposal.check_in_time&&`${tr("Llegada")}: ${proposal.check_in_time}`}{proposal.check_in_time&&proposal.check_out_time?' · ':''}{proposal.check_out_time&&`${tr("Salida")}: ${proposal.check_out_time}`}</p></div>}{proposal.cancellation_policy&&<div className="trip-proposal-copy"><small>{tr("Política de cancelación")}</small><p>{proposal.cancellation_policy}</p></div>}{proposal.refund_policy&&<div className="trip-proposal-copy"><small>{tr("Política de devolución")}</small><p>{proposal.refund_policy}</p></div>}{proposal.message&&<div className="trip-proposal-message"><small>{tr("Mensaje del alojamiento")}</small><p>{proposal.message}</p></div>}<small className="trip-proposal-footnote">{tr("Pago coordinado directamente con el alojamiento")}</small></div>
}
function MyTrips({session,authReady,go}){
  const[trips,setTrips]=useState([]);const[loading,setLoading]=useState(true);const[err,setErr]=useState('');
  setSeo('Mis viajes | Ometepe Travel','Consulta el estado de tus solicitudes y reservas en Ometepe Travel.');
  useEffect(()=>{if(!authReady)return;if(!session){setLoading(false);return}setLoading(true);fetchMyTrips().then(setTrips).catch(e=>setErr(e?.message||'No pudimos cargar tus viajes.')).finally(()=>setLoading(false))},[session,authReady]);
  if(!authReady||loading)return <section className="page white guest-page"><div className="guest-empty"><span className="skeleton-line"></span><span className="skeleton-line short"></span></div></section>;
  if(!session)return <section className="page white guest-page"><div className="guest-empty"><ShieldCheck size={38}/><h1>{tr("Accede para ver tus viajes")}</h1><p>{tr("Usa el correo con el que enviaste tu solicitud. No necesitas contraseña.")}</p><button className="btn" onClick={()=>go('/iniciar-sesion')}>{tr("Recibir enlace de acceso")}</button></div></section>;
  async function logout(){await signOutGuest();go('/')}
  return <section className="page white guest-page"><div className="guest-header"><div><p className="eyebrow">{tr("Área del viajero")}</p><h1>{tr("Mis viajes")}</h1><p>{session.user.email}</p></div><button className="btn ghost" onClick={logout}>{tr("Cerrar sesión")}</button></div>{err&&<div className="guest-error-box">{err}</div>}{!err&&!trips.length?<div className="guest-empty"><CalendarDays size={38}/><h2>{tr("Aún no tienes solicitudes")}</h2><p>{tr("Cuando solicites un alojamiento, moto o experiencia, aparecerá aquí.")}</p><button className="btn" onClick={()=>go('/hoteles')}>{tr("Explorar alojamientos")}</button></div>:<div className="trip-list">{trips.map(t=><article className="trip-card" key={t.id}><div className="trip-card-top"><span className={'trip-status status-'+t.status}>{TRIP_STATUS[t.status]||t.status}</span><small>{new Date(t.created_at).toLocaleDateString('es-NI',{day:'numeric',month:'short',year:'numeric'})}</small></div><h2>{t.service_name||TRIP_TYPE[t.request_type]||'Solicitud'}</h2><b className="trip-code">{t.code}</b><div className="trip-details"><span><CalendarDays size={16}/>{t.arrival_date||t.requested_date||'Fecha por confirmar'}{t.departure_date?` → ${t.departure_date}`:''}</span><span><Users size={16}/>{Number(t.adults||1)+Number(t.children||0)} viajero(s)</span></div>{t.proposal&&Object.keys(t.proposal).length>0?<TripProposal proposal={t.proposal}/>:<div className="trip-notice"><CheckCircle2 size={17}/>{tr("Aún no hay una propuesta")}</div>}<button className="trip-link" disabled>{tr("Chat y detalles · próximamente")}</button></article>)}</div>}</section>
}

const RESERVE_STEP_LABELS=['Servicio','Fechas y viajeros','Tus datos','Revisar y enviar'];
const RESERVE_TYPES=[{v:'General',l:'No estoy seguro / otra cosa'},{v:'Alojamiento',l:'Alojamiento'},{v:'Moto',l:'Moto o cuadraciclo'},{v:'Experiencia',l:'Experiencia o tour'}];
function todayNI(){return new Intl.DateTimeFormat("en-CA",{timeZone:"America/Managua"}).format(new Date())}
function reserveStepValid(step,f){
  if(step===0)return !!f.type;
  if(step===1){if(f.start_date<todayNI() || (f.end_date && f.end_date<=f.start_date))return false;if(f.type==='Moto'||f.type==='Alojamiento')return !!f.start_date&&!!f.end_date&&Number(f.adults)>=1;return !!f.start_date&&Number(f.adults)>=1&&Number(f.adults)<=100&&Number(f.children)>=0&&Number(f.children)<=100}
  // WhatsApp is optional; email remains the required contact channel.
  if(step===2)return Boolean(f.traveler_name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.traveler_email.trim()));
  return true;
}
function ReservePage({session,go}){
  const defaults=getRequestDefaults();
  const locked=defaults.type!=='General';
  const matchedHotel=defaults.type==='Alojamiento'?DATA.hotels.find(x=>x.slug===defaults.slug):null;
  const matchedMoto=defaults.type==='Moto'?DATA.motos.find(x=>x.slug===defaults.slug):null;
  const matchedExp=defaults.type==='Experiencia'?DATA.experiences.find(x=>x.slug===defaults.slug):null;
  const [step,setStep]=useState(locked?1:0);
  const [dish,setDish]=useState('');
  const isGastronomy=defaults.slug==='cocina-nicaraguense';
  const [sent,setSent]=useState(false);
  const [sentCode,setSentCode]=useState('');
  const [verificationRequest,setVerificationRequest]=useState(null);
  const [verified,setVerified]=useState(false);
  const [accessSent,setAccessSent]=useState(false);
  const [sending,setSending]=useState(false);
  const [f,setF]=useState({type:defaults.type,start_date:defaults.checkin||'',end_date:defaults.type==='Experiencia'?'':defaults.checkout||'',adults:defaults.adults||'1',children:'0',traveler_name:'',traveler_email:'',traveler_whatsapp:'',whatsapp_opt_in:false,country:'',notes:'',room_preference:new URLSearchParams(location.search).get('room')||'',time_preference:'',has_license:false});
  const isExp=f.type==='Experiencia';
  const isMoto=f.type==='Moto';
  const isHotel=f.type==='Alojamiento';
  const rentalDays=f.start_date&&f.end_date?Math.max(1,Math.round((new Date(f.end_date)-new Date(f.start_date))/864e5)):defaults.days;
  const up=(k,v)=>setF(prev=>{if(k==='type')return {...prev,type:v,end_date:v==='Experiencia'?'':prev.end_date};if(k==='start_date'&&v&&isMoto&&defaults.days){const end=new Date(v+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+defaults.days);return {...prev,start_date:v,end_date:end.toISOString().slice(0,10)}}return {...prev,[k]:v}});
  setSeo(isExp?'Cotizar experiencia en Ometepe | Ometepe Travel':'Solicitar disponibilidad en Ometepe | Ometepe Travel',isExp?'Cotiza experiencias locales en Ometepe con fecha, número de personas, correo y WhatsApp.':'Envía una solicitud de disponibilidad para alojamientos, motos o experiencias en Ometepe con correo, WhatsApp, fechas y número de personas.');
  async function submit(){
    if(!reserveStepValid(1,f)||!reserveStepValid(2,f)||sending)return;
    setSending(true);
    const extraLines=[
      isHotel&&f.room_preference?`Habitación preferida: ${f.room_preference}`:null,
      isMoto?`Días de renta: ${f.start_date&&f.end_date?Math.max(1,Math.round((new Date(f.end_date)-new Date(f.start_date))/864e5)):'-'}`:null,
      isMoto?`Cuenta con licencia de conducir: ${f.has_license?'Sí':'No confirmado'}`:null,
      isExp&&f.time_preference?`Horario preferido: ${f.time_preference}`:null,
      isGastronomy&&dish?`Plato elegido: ${dish}`:null,
    ].filter(Boolean);
    const finalNotes=[f.notes,...extraLines].filter(Boolean).join(' | ');
    const payload={service_type:f.type,service_label:locked?defaults.label:(RESERVE_TYPES.find(t=>t.v===f.type)?.l||f.type),service_slug:defaults.slug||'',traveler_name:f.traveler_name,traveler_email:f.traveler_email,traveler_whatsapp:f.traveler_whatsapp,whatsapp_opt_in:Boolean(f.traveler_whatsapp.trim()&&f.whatsapp_opt_in),whatsapp_opt_in_version:'v1',country:f.country,start_date:f.start_date,end_date:isExp?'':f.end_date,adults:f.adults,children:f.children,notes:finalNotes};
    try{
      const result=await createServiceRequest(payload);
      
      setSentCode(result?.data?.code||'');
      setVerificationRequest({id:result?.data?.id,email:f.traveler_email});
      setSent(true);
    }catch(err){
      alert('No pudimos enviar tu solicitud. Revisa tu conexión e inténtalo de nuevo.');
    }finally{setSending(false)}
  }
  if(sent&&!verified)return <section className="page white"><RequestVerificationCard requestId={verificationRequest?.id} email={verificationRequest?.email||f.traveler_email} onEmailChanged={value=>{setF(prev=>({...prev,traveler_email:value}));setVerificationRequest(prev=>({...prev,email:value}))}} onVerified={async()=>{setVerified(true);if(GUEST_ACCESS_ENABLED&&!session){try{await sendGuestMagicLink(f.traveler_email);setAccessSent(true);trackEvent('guest_access_sent_after_request')}catch(error){console.warn('[Ometepe Travel] No se pudo enviar acceso a Mis viajes:',error?.message||error)}}}}/></section>;
  if(sent)return <section className="page white"><div className="ro-wizard-done"><CheckCircle2 size={48}/><h1>{tr("Solicitud enviada")}</h1>{sentCode&&<b className="request-code">{sentCode}</b>}<p>{tr("¡Gracias por tu solicitud! Consultaremos la disponibilidad y te contactaremos por correo y WhatsApp con una propuesta.")}</p>{GUEST_ACCESS_ENABLED&&!session&&accessSent&&<p className="access-note"><Mail size={17}/>{tr("También enviamos a")}<b>{f.traveler_email}</b>{tr("un enlace seguro para consultar el estado en Mis viajes.")}</p>}{GUEST_ACCESS_ENABLED&&!session&&!accessSent&&<button className="btn ghost" onClick={()=>go('/iniciar-sesion')}>{tr("Acceder a Mis viajes")}</button>}<button className="btn" onClick={()=>go(GUEST_ACCESS_ENABLED&&session?'/mis-viajes':'/')}>{GUEST_ACCESS_ENABLED&&session?'Ver mis viajes':'Volver al inicio'}</button></div></section>;
  return <section className="page white ro-wizard-page">
    <div className="head"><p className="eyebrow">{tr(isExp?'Cotización de experiencia':'Solicitud de disponibilidad')}</p><h1>{tr(isExp?'Cotiza una experiencia local en Ometepe':'Solicita una propuesta para tu viaje a Ometepe')}</h1></div>
    <div className="ro-wizard">
      <div className="ro-wizard-progress">{RESERVE_STEP_LABELS.map((l,i)=><div key={l} className={'ro-wizard-dot'+(i===step?' active':'')+(i<step?' done':'')}><span>{i<step?<Check size={14}/>:i+1}</span><small>{tr(l)}</small></div>)}</div>
      <div className="ro-wizard-body">
        {step===0&&<div className="ro-wizard-step">
          <h3>{tr("¿Qué estás buscando?")}</h3>
          {locked?<div className="ro-wizard-locked">
            {(matchedHotel||matchedMoto||matchedExp)&&<img className="ro-wizard-locked-img" src={(matchedHotel||matchedMoto||matchedExp).img} alt=""/>}
            <div><b>{defaults.label}</b>
              {matchedHotel&&<span>{matchedHotel.zone} · {matchedHotel.type} · desde {tariff(matchedHotel.price,matchedHotel.currency)}/noche</span>}
              {matchedMoto&&<span>{matchedMoto.type} · desde {tariff(matchedMoto.price,matchedMoto.currency)}/día</span>}
              {matchedExp&&<span>{matchedExp.duration}{matchedExp.ideal?` · ${matchedExp.ideal}`:''}</span>}
              {!matchedHotel&&!matchedMoto&&!matchedExp&&<span>{tr("Detectamos el servicio desde la página que visitaste")}</span>}
            </div>
          </div>:
          <div className="ro-wizard-choices">{RESERVE_TYPES.map(t=><button type="button" key={t.v} className={'ro-choice'+(f.type===t.v?' active':'')} onClick={()=>up('type',t.v)}>{tr(t.l)}</button>)}</div>}
        </div>}
        {step===1&&<div className="ro-wizard-step">
          {locked&&<div className="ot-reserve-context"><strong>{(matchedHotel||matchedMoto||matchedExp)?.name||defaults.label}</strong><span>{tr("Servicio seleccionado")}</span></div>}<h3>{tr(isMoto?'Fechas de renta':isExp?'Fecha de actividad':'Fechas y viajeros')}</h3>{isMoto&&rentalDays>0&&<p className="ot-rental-estimate">{tr("Días de renta")}: {rentalDays} · {tr("Precio estimado")}: {tariff(matchedMoto?.price==null?null:Number((Number(matchedMoto.price)*rentalDays).toFixed(2)),matchedMoto?.currency)}</p>}<DateRangeCalendar single={isExp} rental={isMoto} lang={currentLanguage} min={todayNI()} start={f.start_date} end={f.end_date} onStart={v=>up("start_date",v)} onEnd={v=>{if(v||!isMoto||!defaults.days||f.start_date)up("end_date",v)}}/>
          <div className="formrow"><label>{tr(isMoto?'Fecha de inicio':isExp?'Fecha de actividad':'Fecha de llegada')}<input required type="date" min={todayNI()} value={f.start_date} onChange={e=>up('start_date',e.target.value)}/></label>{!isExp&&<label>{tr(isMoto?'Fecha de devolución':isHotel?'Fecha de salida':'Fecha de salida (opcional)')}<input required={isMoto||isHotel} type="date" min={f.start_date||todayNI()} value={f.end_date} onChange={e=>up('end_date',e.target.value)}/></label>}</div>
          {!isMoto&&<div className="formrow"><label>{tr("Adultos")}<input required type="number" min="1" value={f.adults} onChange={e=>up('adults',e.target.value)}/></label><label>{tr("Niños")}<input type="number" min="0" value={f.children} onChange={e=>up('children',e.target.value)}/></label></div>}
          {isHotel&&matchedHotel&&matchedHotel.rooms&&matchedHotel.rooms.length>0&&<label className="ro-wizard-field">{tr("Habitación de tu interés (opcional)")}<select value={f.room_preference} onChange={e=>up('room_preference',e.target.value)}><option value="">{tr("Cualquiera / no estoy seguro")}</option>{matchedHotel.rooms.map(r=><option key={r.name} value={r.name}>{r.name} · hasta {r.capacity} personas</option>)}</select></label>}
          {isMoto&&<label className="ro-wizard-check"><input type="checkbox" checked={f.has_license} onChange={e=>up('has_license',e.target.checked)}/>{tr("Cuento con licencia de conducir válida")}</label>}
          {isGastronomy&&<fieldset className="ro-dish-picker"><legend>{tr("Elige un plato para tu experiencia gastronómica")}</legend><p>{tr("Selecciona una opción para tu solicitud.")}</p>{['Indio Viejo','Vigorón','Sugerencia de temporada (plato sorpresa)'].map(option=><label key={option} className={'ro-dish-option'+(dish===option?' selected':'')}><input type="radio" name="gastronomy-dish" value={option} checked={dish===option} onChange={()=>setDish(option)}/><span>{option}</span></label>)}</fieldset>}
          {isExp&&<label className="ro-wizard-field">{tr("Horario preferido")}<select value={f.time_preference} onChange={e=>up('time_preference',e.target.value)}><option value="">{tr("Sin preferencia")}</option><option>{tr("Mañana")}</option><option>{tr("Tarde")}</option><option>{tr("Cualquier horario")}</option></select></label>}
        </div>}
        {step===2&&<div className="ro-wizard-step">
          <h3>{tr("Tus datos de contacto")}</h3>
          <label>{tr("Nombre completo")}<input required placeholder={tr("Nombre completo")} value={f.traveler_name} onChange={e=>up('traveler_name',e.target.value)}/></label>
          <label>{tr("Correo electrónico")}<input required type="email" placeholder={tr("Correo electrónico")} value={f.traveler_email} onChange={e=>up('traveler_email',e.target.value)}/></label>
          <label>{tr("WhatsApp con código de país")} <small className="field-optional">({tr("opcional")})</small><input placeholder={tr("WhatsApp con código de país")} value={f.traveler_whatsapp} onChange={e=>up('traveler_whatsapp',e.target.value)}/></label>
          <label className="ro-wizard-check"><input type="checkbox" checked={Boolean(f.whatsapp_opt_in)} disabled={!f.traveler_whatsapp.trim()} onChange={e=>up('whatsapp_opt_in',e.target.checked)}/>{tr("Acepto que Ometepe Travel me contacte por WhatsApp sobre esta solicitud.")}</label>
          <label>{tr("País de origen")}<input placeholder={tr("País de origen")} value={f.country} onChange={e=>up('country',e.target.value)}/></label>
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
            {f.traveler_whatsapp&&<div><span>WhatsApp</span><b>{f.traveler_whatsapp}{f.whatsapp_opt_in&&<small> · {tr("consentimiento aceptado")}</small>}</b></div>}
            {f.country&&<div><span>{tr("País")}</span><b>{f.country}</b></div>}
            {f.notes&&<div><span>{tr("Notas")}</span><b>{f.notes}</b></div>}
          </div>
          <p className="formnote">{isExp?'La cotización no confirma una reserva. Primero validamos disponibilidad y condiciones con el aliado local.':'La solicitud no confirma una reserva. Primero validamos disponibilidad, luego recibirás una propuesta. Si aceptas, el pago se realiza por transferencia directa al alojamiento según su política.'}</p>
        </div>}
      </div>
      <div className="ro-wizard-nav">
        {step>(locked?1:0)?<button type="button" className="btn ghost" onClick={()=>setStep(s=>s-1)}>{tr("Atrás")}</button>:<span/>}
        {step<3?<button type="button" className="btn" disabled={!reserveStepValid(step,f)||(step===1&&isGastronomy&&!dish)} onClick={()=>setStep(s=>s+1)}>{tr("Siguiente")}</button>:<button type="button" className="btn" disabled={sending} onClick={submit}>{tr(sending?'Enviando…':(isExp?'Enviar solicitud de cotización':'Enviar solicitud'))}</button>}
      </div>
    </div>
    
  </section>;
}

function GenericDetail({kind,item}){useLiveReady();const it=item;setSeo(`${it.name} | Ometepe Travel`,it.desc);return <section className="page white"><div className="head"><p className="eyebrow">{kind} en Ometepe</p><h1>{it.name}</h1>{it.reviewed&&<small>Actualizado: {new Date(it.reviewed).toLocaleDateString("es-NI")}</small>}<p>{it.desc}</p></div><article className="article">{it.img&&<img src={it.img} alt={it.name} style={{width:'100%',maxHeight:'420px',objectFit:'cover',borderRadius:'28px',marginBottom:'24px'}}/>}{it.body&&it.body!==it.desc?<p>{it.body}</p>:<p>{tr("Muy pronto agregaremos más detalles sobre este destino: ubicación, recomendaciones y negocios cercanos.")}</p>}<a href="/transporte-terrestre" className="btn ghost small" style={{display:'inline-flex',width:'fit-content',marginTop:16}}>{tr("Ver transporte terrestre")}</a></article></section>}
function GuideDetail({slug,go}){useLiveReady();const g=DATA.guides.find(x=>x.slug===slug);setSeo(`${g.title} | Ometepe Travel`,g.desc);return <section className="page white"><div className="head"><p className="eyebrow">Guía de viaje · {g.type}</p><h1>{g.title}</h1><p>{g.desc}</p></div><article className="article">{g.img&&<img src={g.img} alt={g.title} style={{width:'100%',maxHeight:'420px',objectFit:'cover',borderRadius:'28px',marginBottom:'24px'}}/>}{g.body?<p style={{whiteSpace:'pre-line'}}>{g.body}</p>:<p>{tr("Muy pronto ampliaremos esta guía con una ruta día a día, recomendaciones y negocios locales.")}</p>}<button onClick={()=>go('/reservar')} className="btn" style={{marginTop:'20px'}}>{tr("Consultar disponibilidad para mis fechas")}</button></article></section>}
const LEGAL_CONTENT={privacy:{title:'Política de privacidad',intro:'Explicamos qué información recopilamos y cómo la usamos.',sections:[['Datos que recibimos','Cuando envías una solicitud podemos recibir tu nombre, correo, teléfono, fechas de viaje y preferencias. También registramos datos técnicos básicos para operar y proteger el sitio.'],['Cómo los usamos','Usamos estos datos para atender solicitudes, coordinar servicios con aliados, responder consultas, prevenir abuso y mejorar Ometepe Travel.'],['Terceros y conservación','Compartimos únicamente los datos necesarios con proveedores involucrados en tu solicitud. Conservamos la información durante el tiempo necesario para gestionar el servicio y cumplir obligaciones legales.'],['Tus derechos','Puedes solicitar acceso, corrección o eliminación escribiendo a soporte@ometepetravel.com.']]},terms:{title:'Términos de uso y reserva',intro:'Condiciones básicas para usar Ometepe Travel.',sections:[['Nuestro servicio','Ometepe Travel conecta viajeros con alojamientos y prestadores locales. Una solicitud no constituye una reserva confirmada hasta recibir aceptación y condiciones finales.'],['Precios y pagos','Las tarifas, anticipos y métodos de pago se confirman en cada propuesta. Pueden variar por temporada, proveedor y características del servicio.'],['Cambios y cancelaciones','Las políticas aplicables se informan antes de confirmar. Los reembolsos dependen de la política aceptada y del proveedor correspondiente.'],['Responsabilidad','Cada prestador es responsable de ejecutar el servicio confirmado. Te ayudaremos a coordinar y resolver incidencias relacionadas con una solicitud.']]},cookies:{title:'Política de cookies',intro:'Usamos almacenamiento necesario y, solo con tu permiso, herramientas de medición.',sections:[['Necesarias','Guardamos preferencias como idioma y estado del consentimiento para que el sitio funcione correctamente.'],['Analíticas opcionales','Las herramientas de análisis se activan solo con tu consentimiento. El seguimiento de marketing requiere elegir “Analíticas y marketing”. Puedes rechazarlas y seguir utilizando el sitio.'],['Cambiar tu elección','Usa “Preferencias de cookies” en el pie de página para volver a decidir en cualquier momento.']]}};
const COOKIES_TRANSLATIONS={
 en:{title:'Cookie policy',intro:'We use essential storage and optional measurement tools only with your permission.',sections:[
  ['Essential storage','We store your language and consent preferences so the website can function correctly.'],
  ['Optional analytics','We activate analytics tools only if you accept analytics or all optional cookies. Marketing tracking requires your separate acceptance of analytics and marketing. You can browse without accepting these.'],
  ['Change your choice','Use Cookie preferences in the footer to review your decision at any time.']]},
 de:{title:'Cookie-Richtlinie',intro:'Wir verwenden notwendige Speicherfunktionen und optionale Analysetools nur mit deiner Einwilligung.',sections:[
  ['Notwendige Speicherung','Wir speichern Spracheinstellungen und Einwilligungsstatus, damit die Website korrekt funktioniert.'],
  ['Optionale Analysen','Analysetools werden nur mit deiner Einwilligung aktiviert. Marketing-Tracking erfordert deine gesonderte Zustimmung zu Analyse und Marketing. Die Website kann auch ohne diese Einwilligung genutzt werden.'],
  ['Einstellungen ändern','Über Cookie-Einstellungen in der Fußzeile kannst du deine Auswahl jederzeit ändern.']]}
};
const LEGAL_TRANSLATIONS={
 en:{privacy:{title:'Privacy policy',intro:'How we collect and use your information.',sections:[['Information we receive','When you submit a request, we may receive your name, email, phone number, travel dates and preferences. We also collect basic technical data to operate and protect the site.'],['How we use it','We use this information to process requests, coordinate services with partners, reply to enquiries, prevent abuse and improve Ometepe Travel.'],['Third parties and retention','We share only the information necessary with providers involved in your request. We retain it for as long as necessary to manage the service and meet legal obligations.'],['Your rights','You may request access, correction or deletion by writing to soporte@ometepetravel.com.']]},terms:{title:'Terms of use and booking',intro:'Basic conditions for using Ometepe Travel.',sections:[['Our service','Ometepe Travel connects travellers with accommodation and local providers. A request is not a confirmed booking until acceptance and final conditions have been received.'],['Prices and payments','Rates, deposits and payment methods are confirmed in each proposal. They may vary by season, provider and service.'],['Changes and cancellations','Applicable policies are communicated before confirmation. Refunds depend on the agreed policy and the relevant provider.'],['Responsibility','Each provider is responsible for delivering the confirmed service. We help coordinate and resolve issues related to your request.']]}},
 de:{privacy:{title:'Datenschutzerklärung',intro:'So erfassen und verwenden wir deine Informationen.',sections:[['Erfasste Daten','Wenn du eine Anfrage sendest, können wir deinen Namen, deine E-Mail-Adresse, Telefonnummer, Reisedaten und Vorlieben erhalten. Wir erfassen außerdem grundlegende technische Daten, um die Website zu betreiben und zu schützen.'],['Verwendung','Wir verwenden diese Daten, um Anfragen zu bearbeiten, Leistungen mit Partnern zu koordinieren, Fragen zu beantworten, Missbrauch vorzubeugen und Ometepe Travel zu verbessern.'],['Dritte und Aufbewahrung','Wir teilen nur die erforderlichen Informationen mit Anbietern, die an deiner Anfrage beteiligt sind. Wir bewahren sie so lange auf, wie es für die Leistung und gesetzliche Pflichten erforderlich ist.'],['Deine Rechte','Du kannst Auskunft, Berichtigung oder Löschung unter soporte@ometepetravel.com beantragen.']]},terms:{title:'Nutzungs- und Buchungsbedingungen',intro:'Grundlegende Bedingungen für die Nutzung von Ometepe Travel.',sections:[['Unser Service','Ometepe Travel verbindet Reisende mit Unterkünften und lokalen Anbietern. Eine Anfrage ist erst nach Erhalt der Annahme und endgültigen Bedingungen eine bestätigte Buchung.'],['Preise und Zahlungen','Preise, Anzahlungen und Zahlungsmethoden werden in jedem Angebot bestätigt. Sie können je nach Saison, Anbieter und Leistung variieren.'],['Änderungen und Stornierungen','Die geltenden Bedingungen werden vor der Bestätigung mitgeteilt. Rückerstattungen hängen von den vereinbarten Bedingungen und dem jeweiligen Anbieter ab.'],['Verantwortung','Jeder Anbieter ist für die Erbringung der bestätigten Leistung verantwortlich. Wir helfen bei der Koordination und bei Problemen im Zusammenhang mit deiner Anfrage.']]}}
};
function LegalPage({type}){const page=type==='cookies'&&COOKIES_TRANSLATIONS[currentLanguage]?COOKIES_TRANSLATIONS[currentLanguage]:LEGAL_TRANSLATIONS[currentLanguage]?.[type]||LEGAL_CONTENT[type]||LEGAL_CONTENT.privacy;setSeo(`${page.title} | Ometepe Travel`,page.intro);return <section className="page white ro-legal"><div className="head"><p className="eyebrow">{tr("Información legal")}</p><h1>{page.title}</h1><p>{page.intro}</p><small>{tr("Última actualización: 7 de septiembre de 2026")}</small></div><article className="article">{page.sections.map(([title,text])=><section key={title}><h2>{title}</h2><p>{text}</p></section>)}</article></section>}
function CookieConsent(){const[choice,setChoice]=useState(()=>getAnalyticsConsent());const[open,setOpen]=useState(()=>!getAnalyticsConsent());const ref=useRef(null);useEffect(()=>{const show=()=>{setOpen(true);requestAnimationFrame(()=>ref.current?.scrollIntoView({block:'start',behavior:'instant'}))};window.addEventListener('ro:open-cookie-settings',show);return()=>window.removeEventListener('ro:open-cookie-settings',show)},[]);if(!open)return null;const choose=value=>{setAnalyticsConsent(value);setChoice(value);setOpen(false)};return <aside ref={ref} className="ro-cookie ot-cookie-inline" aria-label={tr("Preferencias de cookies")}><div><b>{tr("Tu privacidad importa")}</b><p>{tr("Las cookies necesarias permiten operar el sitio. Puedes permitir estadísticas o también marketing. Puedes cambiar tu elección en cualquier momento.")}</p>{choice&&<small>{tr("Preferencia actual:")} {tr(choice==='all'?'Analíticas y marketing':choice==='accepted'?'Aceptar analíticas':'Solo necesarias')}.</small>}</div><div className="ro-cookie-actions"><button className="btn ghost small" onClick={()=>choose('rejected')}>{tr("Solo necesarias")}</button><button className="btn ghost small" onClick={()=>choose('accepted')}>{tr("Aceptar analíticas")}</button><button className="btn ghost small" onClick={()=>choose('all')}>{tr("Analíticas y marketing")}</button></div></aside>}
function SocialIcon({name}){if(name==='Facebook')return <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 22v-9h3l.5-4H14V7c0-1 .4-2 2-2h2V2.3A23 23 0 0 0 15 2c-3 0-5 1.8-5 5v2H7v4h3v9z"/></svg>;if(name==='Instagram')return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>;if(name==='YouTube')return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4"/><path d="m10 9 5 3-5 3z" fill="currentColor"/></svg>;return name==='WhatsApp'?<MessageCircle size={20}/>:<Music size={20}/>}
function Footer({L,go,session}){return <><footer className="ot-footer"><div className="ot-footer-newsletter"><Newsletter L={L}/></div><div className="ot-footer-brand"><img className="footer-logo" width="180" height="90" style={{objectFit:"contain",maxWidth:"100%"}} src="/brand/logo-white.svg" alt="Ometepe Travel"/><h3>{DATA.settings.brand}</h3><p>{tr("Descubre Ometepe, planifica tu viaje y conecta con la naturaleza, la cultura y las experiencias locales.")}</p>{(DATA.settings.social?.length||DATA.settings.whatsapp)?<div className="ot-social-links" aria-label={tr("Síguenos")}>{DATA.settings.social?.filter(([,url])=>/^https?:\/\//i.test(url)).map(([name,url])=><a key={name} href={url} target="_blank" rel="noopener noreferrer" aria-label={name} title={name}><SocialIcon name={name}/></a>)}{DATA.settings.whatsapp&&<a href={"https://wa.me/"+String(DATA.settings.whatsapp).replace(/\D/g,"")} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" title="WhatsApp"><SocialIcon name="WhatsApp"/></a>}</div>:null}</div><div><b>{tr("Explorar")}</b><a href="/hoteles" onClick={e=>{e.preventDefault();go('/hoteles')}}>{tr("Alojamientos")}</a><a href="/horario-barcos" onClick={e=>{e.preventDefault();go('/horario-barcos')}}>{tr("Horario de barcos")}</a><a href="/destinos" onClick={e=>{e.preventDefault();go('/destinos')}}>{tr("Destinos")}</a><a href="/actividades" onClick={e=>{e.preventDefault();go('/actividades')}}>{tr("Experiencias")}</a>{publicRouteVisible('blog')&&<a href="/blog">{tr("Blog")}</a>}<a href="/alquiler">{tr("Alquiler de vehículos")}</a><a href="/transporte-terrestre">{tr("Buses")}</a></div><div><b>{tr("Información")}</b>{GUEST_ACCESS_ENABLED&&<a href={session?"/mis-viajes":"/iniciar-sesion"}>{tr(session?"Mis viajes":"Iniciar sesión")}</a>}<a href="/privacidad" onClick={e=>{e.preventDefault();go('/privacidad')}}>{tr("Privacidad")}</a><a href="/terminos" onClick={e=>{e.preventDefault();go('/terminos')}}>{tr("Términos y cancelaciones")}</a><a href="/cookies" onClick={e=>{e.preventDefault();go('/cookies')}}>{tr("Política de cookies")}</a><button className="ro-cookie-link" onClick={()=>window.dispatchEvent(new Event('ro:open-cookie-settings'))}>{tr("Preferencias de cookies")}</button></div><div><b>{tr("Contacto")}</b><small>{tr("Alianzas comerciales")}</small><a href={"mailto:"+(DATA.settings.alliances || DATA.settings.emails.alliances)}>{DATA.settings.alliances || DATA.settings.emails.alliances}</a><small>{tr("Atención al viajero")}</small><a href={"mailto:"+(DATA.settings.support || DATA.settings.emails.support)}>{DATA.settings.support || DATA.settings.emails.support}</a></div><div className="ot-footer-bottom"><span>© {new Date().getFullYear()} Ometepe Travel. {tr("Todos los derechos reservados.")}</span><span>{tr("Isla de Ometepe, Nicaragua")}</span></div></footer></>}

createRoot(document.getElementById('root')).render(<LazyMotion features={publicMotionFeatures} strict><App/></LazyMotion>);
