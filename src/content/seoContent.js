// Shared editorial SEO content: visible answers, localized descriptions and stable language URLs.
// No timetable, fare, availability or third-party rating is asserted without live confirmation.
export const SITE = 'https://ometepetravel.com';
export const LANGS = ['es', 'en', 'de'];
export const STATIC_ROUTES = ['', 'hoteles', 'horario-barcos', 'alquiler', 'transporte-terrestre', 'actividades', 'guias', 'destinos', 'eventos-y-promociones', 'blog', 'contacto'];
export const DETAIL_ROUTES = {
  hotel:'accommodations',moto:'motorcycles',experiencia:'experiences',destino:'destinations',
  guia:'travel_guides',blog:'blog_posts',evento:'events'
};
export const PARENT_ROUTE = {
  hotel:'hoteles',moto:'alquiler',experiencia:'actividades',destino:'destinos',
  guia:'guias',blog:'blog',evento:'eventos-y-promociones'
};
export function splitLanguage(pathname) {
  const parts=String(pathname||'/').split('/').filter(Boolean);
  const lang=LANGS.includes(parts[0])?parts.shift():'es';
  return {lang, route:parts.join('/')};
}
export function localizedPath(lang,route=''){
  const cleaned=String(route||'').replace(/^\/+|\/+$/g,'');
  return '/' + (lang==='en'||lang==='de'?lang+(cleaned?'/':''):'') + cleaned;
}
const pages={
 '':[
  ['Ometepe Travel | Guía para viajar a Isla de Ometepe','Organiza tu visita a Ometepe, Nicaragua: alojamientos, horarios de barcos, alquiler de motos, actividades y guías locales.','Planifica tu viaje a Ometepe','Encuentra opciones de alojamiento, rutas de llegada y actividades. Las condiciones y horarios deben confirmarse con cada proveedor.'],
  ['Ometepe Travel | Plan your trip to Ometepe Island','Plan a visit to Ometepe Island, Nicaragua: stays, ferry schedules, motorbike rentals, local activities and travel guides.','Plan your trip to Ometepe Island','Compare stays, travel routes and activities. Confirm schedules and booking conditions directly with the relevant providers.'],
  ['Ometepe Travel | Reiseplanung für die Insel Ometepe','Plane deine Reise zur Insel Ometepe in Nicaragua: Unterkünfte, Fährfahrpläne, Motorräder, Aktivitäten und lokale Tipps.','Plane deine Reise nach Ometepe','Entdecke Unterkünfte, Anreisemöglichkeiten und Aktivitäten. Bestätige Fahrzeiten und Buchungsbedingungen bei den jeweiligen Anbietern.']
 ],
 hoteles:[
  ['Alojamientos en Ometepe | Hoteles y cabañas','Compara alojamientos en Ometepe, consulta habitaciones, servicios y condiciones y solicita disponibilidad.','Dónde alojarse en Ometepe','Consulta tipos de alojamiento, ubicación y servicios antes de solicitar una propuesta.'],
  ['Where to stay on Ometepe Island | Hotels and lodges','Compare places to stay on Ometepe Island, check rooms and amenities, and enquire about availability.','Places to stay on Ometepe','Explore accommodation types, locations and amenities before requesting availability.'],
  ['Unterkünfte auf Ometepe | Hotels und Lodges','Vergleiche Unterkünfte auf Ometepe, Zimmer, Ausstattung und Bedingungen und frage die Verfügbarkeit an.','Unterkünfte auf Ometepe','Entdecke Unterkünfte, Lage und Ausstattung und frage die Verfügbarkeit an.']
 ],
 'horario-barcos':[
  ['Horarios de barcos a Ometepe | Consulta salidas','Consulta los horarios publicados de barcos entre San Jorge y Ometepe. Verifica cambios por clima y confirma con el operador.','Horarios de barcos a Ometepe','Las salidas y el estado del servicio pueden cambiar. Confirma siempre con la empresa operadora antes de viajar.'],
  ['Ometepe ferry schedule | San Jorge crossings','Check listed ferry routes between San Jorge and Ometepe. Confirm departures and possible weather changes with operators.','Ferry schedules to Ometepe','Departure times and operations may change. Always confirm directly with the ferry operator before traveling.'],
  ['Ometepe Fähren | Fahrpläne ab San Jorge','Finde Fährverbindungen zwischen San Jorge und Ometepe. Bestätige Abfahrten und mögliche wetterbedingte Änderungen beim Betreiber.','Fährfahrpläne nach Ometepe','Fahrzeiten und Betrieb können sich ändern. Bitte bestätige die Abfahrt vor der Reise direkt beim Betreiber.']
 ],
 alquiler:[
  ['Alquiler de vehículos en Ometepe | Motos, scooters y ATV','Encuentra alquiler de motos, scooters y cuatrimotos en Ometepe. Consulta requisitos, precios y disponibilidad con cada proveedor.','Alquiler de vehículos en Ometepe','Revisa el tipo de vehículo, requisitos y condiciones antes de solicitar una cotización.'],
  ['Vehicle rentals on Ometepe Island | Motorbikes and ATVs','Find motorbike, scooter and ATV rental options on Ometepe. Confirm requirements, pricing and availability with providers.','Vehicle rentals on Ometepe','Review vehicle types, rental requirements and terms before making an enquiry.'],
  ['Fahrzeugverleih auf Ometepe | Motorräder, Roller und Quads','Finde Motorrad-, Roller- und Quad-Verleih auf Ometepe. Kläre Anforderungen, Preise und Verfügbarkeit mit dem Anbieter.','Fahrzeugverleih auf Ometepe','Prüfe Fahrzeugtyp, Mietbedingungen und Anforderungen, bevor du anfragst.']
 ],
 'transporte-terrestre':[
  ['Transporte terrestre en Ometepe | Rutas y buses','Explora conexiones terrestres en Ometepe, rutas, horarios publicados y opciones de traslado; confirma la información localmente.','Cómo moverse por Ometepe','Consulta las rutas disponibles y verifica los horarios y tarifas con los operadores.'],
  ['Getting around Ometepe | Buses and transport','Explore bus connections and local transport on Ometepe Island. Confirm current schedules and fares before departure.','Transport around Ometepe Island','Check available routes and verify current times and prices with transport providers.'],
  ['Verkehr auf Ometepe | Busse und Transfers','Informiere dich über Busverbindungen und Transportmöglichkeiten auf Ometepe. Bestätige Fahrzeiten und Preise vor Ort.','Unterwegs auf Ometepe','Prüfe Verbindungen und bestätige Fahrzeiten und Tarife bei den Anbietern.']
 ],
 actividades:[
  ['Experiencias en Ometepe | Naturaleza y cultura','Explora actividades en Ometepe: senderismo, kayak, gastronomía y experiencias culturales con aliados locales.','Actividades y experiencias en Ometepe','Elige una experiencia y solicita información sobre fechas, grupo, transporte y condiciones.'],
  ['Things to do on Ometepe | Nature and culture','Explore Ometepe activities including hiking, kayaking, local food and cultural experiences.','Experiences and activities on Ometepe','Choose an activity and enquire about dates, group size, transport and conditions.'],
  ['Aktivitäten auf Ometepe | Natur und Kultur','Entdecke Wanderungen, Kajaktouren, lokale Küche und kulturelle Angebote auf Ometepe.','Aktivitäten und Erlebnisse auf Ometepe','Wähle ein Erlebnis und frage nach Termin, Gruppengröße, Transfer und Bedingungen.']
 ],
 guias:[
  ['Guías de viaje a Ometepe | Rutas y consejos','Encuentra ideas, itinerarios y guías locales para planificar tu visita a Ometepe, Nicaragua.','Guías para descubrir Ometepe','Organiza tus recorridos según tus intereses, el tiempo disponible y las condiciones de cada actividad.'],
  ['Ometepe travel guides | Routes and tips','Discover itineraries, practical travel guidance and local guides for visiting Ometepe Island.','Travel guides for Ometepe','Plan routes for your interests, available time and activity conditions.'],
  ['Ometepe Reiseführer | Routen und Tipps','Entdecke Reiseideen, Routen und lokale Tipps für deinen Besuch auf der Insel Ometepe.','Reiseführer für Ometepe','Plane deine Route nach Interessen, verfügbarer Zeit und den Bedingungen vor Ort.']
 ],
 destinos:[
  ['Destinos de Ometepe | Playas, volcanes y naturaleza','Conoce lugares naturales, playas y pueblos de Ometepe para organizar tu recorrido por la isla.','Lugares para visitar en Ometepe','Explora destinos y revisa su ubicación, características y recomendaciones antes de salir.'],
  ['Places to visit on Ometepe | Beaches and volcanoes','Discover natural areas, beaches and villages on Ometepe Island for your itinerary.','Places to explore on Ometepe','Explore destinations, locations and travel considerations before setting out.'],
  ['Sehenswürdigkeiten auf Ometepe | Natur und Strände','Entdecke Naturgebiete, Strände und Dörfer auf Ometepe und plane deine Route.','Sehenswürdigkeiten auf Ometepe','Informiere dich über Orte, Lage und Hinweise, bevor du aufbrichst.']
 ],
 'eventos-y-promociones':[
  ['Eventos y promociones en Ometepe | Agenda local','Consulta eventos y propuestas de negocios locales en Ometepe; confirma fechas y condiciones antes de asistir.','Eventos y promociones en Ometepe','Consulta actividades publicadas y verifica que las fechas y condiciones sigan vigentes.'],
  ['Ometepe events and offers | Local calendar','Discover listed Ometepe events and local offers. Confirm dates, availability and conditions before attending.','Events and offers on Ometepe','Explore current listings and verify dates and terms with the organizer.'],
  ['Ometepe Veranstaltungen und Angebote','Entdecke Veranstaltungen und lokale Angebote auf Ometepe. Bestätige Termine und Bedingungen vor dem Besuch.','Veranstaltungen und Angebote auf Ometepe','Entdecke Angebote und bestätige Termine und Bedingungen beim Veranstalter.']
 ],
 blog:[
  ['Blog de Ometepe | Consejos y rutas de viaje','Lee artículos y consejos para organizar un viaje a Ometepe: lugares, cultura, experiencias y transporte.','Artículos y consejos sobre Ometepe','Explora historias y recomendaciones locales. Revisa la fecha de actualización de cada publicación.'],
  ['Ometepe travel blog | Tips and itineraries','Read travel articles about Ometepe Island, destinations, culture and practical planning tips.','Travel articles about Ometepe','Discover local stories and travel advice. Check each article’s update date.'],
  ['Ometepe Reiseblog | Tipps und Routen','Lies Reiseartikel über Ometepe, seine Kultur, Sehenswürdigkeiten und praktische Tipps.','Reiseblog über Ometepe','Entdecke lokale Geschichten und Tipps. Beachte das Aktualisierungsdatum der Artikel.']
 ],
 contacto:[
  ['Contacto Ometepe Travel | Viajeros y alianzas','Contacta a Ometepe Travel para consultas turísticas, solicitudes y propuestas de colaboración con negocios locales.','Contacta a Ometepe Travel','Escríbenos para resolver consultas o proponer una alianza; las reservas se confirman según las condiciones del proveedor.'],
  ['Contact Ometepe Travel | Travel enquiries and partners','Contact Ometepe Travel about travel enquiries, booking requests or partnerships with local businesses.','Contact Ometepe Travel','Send your travel question or partnership enquiry. Bookings are confirmed under each provider’s terms.'],
  ['Ometepe Travel kontaktieren | Reiseanfragen','Kontaktiere Ometepe Travel für Reiseanfragen, Reservierungswünsche und lokale Partnerschaften.','Kontaktiere Ometepe Travel','Sende eine Anfrage oder einen Partnervorschlag. Buchungen werden zu den Bedingungen des Anbieters bestätigt.']
 ]
};
const faq={
 '':[
  ['¿Dónde está la isla de Ometepe?','Ometepe está en el lago de Nicaragua. Para organizar tu llegada, consulta las conexiones desde San Jorge y confirma las salidas disponibles.','Where is Ometepe Island?','Ometepe is in Lake Nicaragua. Plan your crossing from San Jorge and confirm the available departures.','Wo liegt die Insel Ometepe?','Ometepe liegt im Nicaraguasee. Plane deine Überfahrt ab San Jorge und bestätige die aktuellen Abfahrten.'],
  ['¿Cómo puedo organizar alojamiento y actividades?','Explora los catálogos y envía una solicitud. El proveedor debe confirmar disponibilidad, precio y condiciones.','How do I plan accommodation and activities?','Explore the listings and send an enquiry. Each provider must confirm availability, pricing and conditions.','Wie plane ich Unterkünfte und Aktivitäten?','Sieh dir die Angebote an und sende eine Anfrage. Anbieter bestätigen Verfügbarkeit, Preise und Bedingungen.']
 ],
 hoteles:[
  ['¿La disponibilidad está confirmada en el sitio?','No. Las fichas permiten solicitar disponibilidad; cada alojamiento confirma las fechas, el precio final y las políticas de reserva.','Are listed rooms available immediately?','Not necessarily. Send an enquiry; the accommodation confirms your dates, final price and booking policies.','Sind die Zimmer sofort verfügbar?','Nicht unbedingt. Frage an; die Unterkunft bestätigt Termine, Endpreis und Buchungsbedingungen.'],
  ['¿Qué debo revisar antes de reservar?','Comprueba ubicación, tipo de habitación, servicios, horario de entrada y salida y condiciones de cancelación.','What should I check before booking?','Review the location, room type, amenities, check-in/out times and cancellation terms.','Was sollte ich vor der Buchung prüfen?','Prüfe Lage, Zimmertyp, Ausstattung, Check-in/Check-out und Stornierungsbedingungen.']
 ],
 'horario-barcos':[
  ['¿Dónde se toma el barco hacia Ometepe?','Hay conexiones desde San Jorge hacia puertos de Ometepe, como Moyogalpa y San José del Sur. Confirma ruta y punto de embarque con el operador.','Where do ferries to Ometepe depart?','Crossings operate from San Jorge to Ometepe ports such as Moyogalpa and San José del Sur. Confirm your route and terminal with the operator.','Wo fahren die Fähren nach Ometepe ab?','Überfahrten starten in San Jorge zu Häfen auf Ometepe wie Moyogalpa und San José del Sur. Bestätige Route und Terminal beim Betreiber.'],
  ['¿Los horarios pueden cambiar por clima?','Sí. Las condiciones del lago y las decisiones operativas pueden modificar o suspender las salidas. Consulta el estado directamente antes de viajar.','Can weather affect the ferry schedule?','Yes. Lake conditions and operator decisions may change or suspend services. Check directly before traveling.','Können Wetterbedingungen den Fahrplan ändern?','Ja. Seebedingungen und Betriebsentscheidungen können Fahrten ändern oder aussetzen. Informiere dich vor der Abfahrt.']
 ],
 alquiler:[
  ['¿Necesito confirmar requisitos para rentar moto?','Sí. Documentos, depósito, cobertura y condiciones dependen del proveedor y del vehículo. Pregunta antes de contratar.','Should I check rental requirements?','Yes. Documents, deposit, coverage and rental terms vary by provider and vehicle. Confirm before booking.','Muss ich Mietbedingungen prüfen?','Ja. Dokumente, Kaution, Versicherungsschutz und Bedingungen variieren je nach Anbieter und Fahrzeug.'],
  ['¿El precio final aparece en la ficha?','Los importes publicados son orientativos cuando así se indiquen. Solicita el total y las condiciones por escrito.','Is the listed price final?','Listed prices may be indicative. Request the final total and terms in writing.','Ist der angezeigte Preis endgültig?','Angezeigte Preise können Richtwerte sein. Frage nach dem Endpreis und den Bedingungen.']
 ],
 actividades:[
  ['¿Cómo solicito una experiencia local?','Elige la actividad y comunica fecha, cantidad de personas y necesidades de transporte. El operador confirmará la propuesta.','How do I book a local activity?','Choose an activity and provide your date, group size and transport needs. The operator will confirm the proposal.','Wie buche ich eine lokale Aktivität?','Wähle eine Aktivität und teile Datum, Gruppengröße und Transferbedarf mit. Der Anbieter bestätigt das Angebot.']
 ],
 guias:[
  ['¿Las recomendaciones sustituyen la información del operador?','No. Las guías ayudan a planificar, pero los horarios, accesos y condiciones deben comprobarse localmente.','Do these guides replace operator information?','No. Guides help with planning; schedules, access and operating conditions must be checked locally.','Ersetzen diese Tipps die Angaben der Betreiber?','Nein. Reiseführer helfen bei der Planung; Zeiten, Zugang und Bedingungen müssen vor Ort bestätigt werden.']
 ],
 destinos:[
  ['¿Cómo elijo los destinos de mi ruta?','Considera distancias, tiempo disponible, clima y condiciones de acceso. Comprueba información reciente antes de salir.','How should I choose places for my route?','Consider distances, available time, weather and access conditions. Check current information before setting out.','Wie wähle ich Ziele für meine Route?','Berücksichtige Entfernungen, verfügbare Zeit, Wetter und Zugangsbedingungen. Prüfe aktuelle Hinweise.']
 ],
 'transporte-terrestre':[
  ['¿Los horarios de buses son exactos?','Los horarios publicados son orientativos y pueden cambiar. Confirma con el transportista antes de viajar.','Are bus times guaranteed?','Published times are indicative and may change. Confirm them with the transport operator.','Sind Busfahrpläne garantiert?','Veröffentlichte Fahrzeiten sind Richtwerte und können sich ändern. Bitte beim Betreiber bestätigen.']
 ],
 'eventos-y-promociones':[
  ['¿Cómo sé si un evento sigue vigente?','Revisa la fecha mostrada en la ficha y confirma con el organizador antes de asistir.','How can I confirm an event is still on?','Check the date in its listing and confirm with the organizer before attending.','Wie prüfe ich, ob eine Veranstaltung stattfindet?','Sieh dir das Datum an und bestätige es vor dem Besuch beim Veranstalter.']
 ],
 blog:[
  ['¿Con qué frecuencia se actualizan los artículos?','Cada artículo puede tener una fecha de publicación o revisión distinta. Comprueba su vigencia antes de tomar decisiones de viaje.','How current are the travel articles?','Each article may have a different publication or review date. Check its relevance before relying on it.','Wie aktuell sind die Reiseartikel?','Jeder Artikel kann ein anderes Veröffentlichungs- oder Prüfdatum haben. Bitte Aktualität prüfen.']
 ],
 contacto:[
  ['¿Cómo contacto por una reserva o alianza?','Utiliza el formulario de contacto y especifica las fechas, el servicio o el tipo de colaboración.','How do I enquire about a booking or partnership?','Use the contact form and include your dates, requested service or partnership proposal.','Wie frage ich eine Buchung oder Partnerschaft an?','Nutze das Kontaktformular und nenne Termine, gewünschte Leistung oder Art der Zusammenarbeit.']
 ]
};
export function pageInfo(route,lang='es'){
 const row=pages[route];if(!row)return null;
 const [title,description,heading,intro]=row[LANGS.indexOf(lang)>=0?LANGS.indexOf(lang):0];
 return {title,description,heading,intro};
}
export function pageFaq(route,lang='es'){
 const i=LANGS.includes(lang)?LANGS.indexOf(lang):0;
 return (faq[route]||[]).map(row=>({question:row[i*2],answer:row[i*2+1]}));
}
export function faqTitle(lang){return ({es:'Preguntas frecuentes',en:'Frequently asked questions',de:'Häufige Fragen'})[lang]||'Preguntas frecuentes';}
