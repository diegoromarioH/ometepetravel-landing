import { supabase } from './supabaseClient';

// Este servicio no reemplaza los datos de respaldo del código (DATA.hotels /
// DATA.motos en main.jsx) — los complementa. Si Supabase responde con datos,
// App() los usa; si falla o está vacío, la landing sigue mostrando el
// respaldo como hasta ahora. Así nunca se rompe la página por falta de
// contenido en la base de datos.

function buildDepositText(row, fallback = {}) {
  if (!row && !fallback) return 'Anticipo configurable según el alojamiento.';
  const required = row?.deposit_required ?? fallback.deposit_required;
  if (!required) return 'No requiere anticipo obligatorio.';
  const type = row?.deposit_type || fallback.deposit_type;
  const amount = row?.deposit_amount ?? fallback.deposit_amount;
  const pct = row?.deposit_percentage ?? fallback.deposit_percent;
  if (type === 'first_night') return 'Requiere el pago de la primera noche para confirmar.';
  if (type === 'full') return 'Requiere pago completo para confirmar.';
  if (type === 'fixed' && amount) return `Requiere un depósito de ${amount}.`;
  if (type === 'percentage' && (pct || amount)) return `Requiere un depósito de ${pct || amount}%.`;
  return 'Requiere anticipo. El monto se confirma en la propuesta.';
}

function mapAccommodation(row, roomsByAcc, policyByAcc, primaryHostByAcc) {
  const rooms = roomsByAcc.get(row.id) || [];
  const policy = policyByAcc.get(row.id);
  const hostName = primaryHostByAcc.get(row.id);

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    zone: row.zone || row.municipality || '',
    latitude: row.latitude == null ? null : Number(row.latitude),
    longitude: row.longitude == null ? null : Number(row.longitude),
    type: row.accommodation_type || 'Alojamiento',
    price: row.price_from ?? null,
    currency: row.currency || null,
    rating: row.rating ?? 0,
    reviewSource: row.review_source,
    reviews: row.review_count ?? 0,
    img: row.main_image_url || '',
    images: row.main_image_url ? [row.main_image_url] : [],
    tags: (row.ideal_for && row.ideal_for.length ? row.ideal_for : row.amenities || []).slice(0, 4),
    amenities: row.amenities || [],
    views: row.views || [],
    host: hostName ? `Anfitrión: ${hostName}` : 'Por confirmar',
    desc: row.description || row.short_description || '',
    rooms: rooms.map((r) => ({
      name: r.name,
      type: r.room_type || 'Habitación',
      capacity: r.capacity ?? 2,
      beds: r.beds || '',
      price: r.price ?? row.price_from ?? null,
      amenities: r.amenities || [],
      img: r.main_image_url || '',
    })),
    policies: {
      reservation: policy?.reservation_policy || row.reservation_policy || 'Solicitud sujeta a confirmación del alojamiento.',
      deposit: buildDepositText(policy, row),
      payment: policy?.payment_policy || row.payment_policy || 'El pago se coordina directamente con el alojamiento según la propuesta.',
      paymentMethods: policy?.payment_methods || row.payment_methods || [],
      paymentDueHours: policy?.payment_due_hours ?? row.payment_due_hours ?? 24,
      paymentInstructions: policy?.payment_instructions || row.payment_instructions || '',
      cancellation: policy?.cancellation_policy || row.cancellation_policy || 'Consultar condiciones en la propuesta.',
      refund: policy?.refund_policy || row.refund_policy || 'Sujeto a la política confirmada en la propuesta.',
      checkin: policy?.check_in_time || row.check_in_time || 'Por confirmar',
      checkout: policy?.check_out_time || row.check_out_time || 'Por confirmar',
      pets: policy?.pets_policy || row.pet_policy || 'Consultar antes de reservar',
      children: policy?.children_policy || row.children_policy || 'Consultar antes de reservar',
    },
  };
}

export async function fetchLiveHotels({details=false}={}) {
  try {
    // Home/list views need room counts, but not policies or host detail records.
    // The latter are fetched only for hotel detail and room-specific enquiries.
    const calls=[
      supabase.from('accommodations').select('*').eq('active', true).is('archived_at', null).order('sort_order', { ascending: true }),
      supabase.from('rooms').select('*').eq('active', true),
    ];
    if(details){
      calls.push(supabase.from('accommodation_policies').select('*'));
      calls.push(supabase.from('accommodation_hosts')
        .select('accommodation_id, is_primary, hosts(display_name)').eq('is_primary', true));
    }
    const [{ data: accs, error: accErr }, { data: rooms }, policiesResult, hostsResult] = await Promise.all(calls);
    const policies=details ? policiesResult?.data : [];
    const accHosts=details ? hostsResult?.data : [];
    if (accErr || !accs) return null;

    const roomsByAcc = new Map();
    (rooms || []).forEach((r) => {
      if (!roomsByAcc.has(r.accommodation_id)) roomsByAcc.set(r.accommodation_id, []);
      roomsByAcc.get(r.accommodation_id).push(r);
    });

    const policyByAcc = new Map();
    (policies || []).forEach((p) => policyByAcc.set(p.accommodation_id, p));

    const primaryHostByAcc = new Map();
    (accHosts || []).forEach((h) => {
      if (h.hosts?.display_name) primaryHostByAcc.set(h.accommodation_id, h.hosts.display_name);
    });

    return accs.map((row) => mapAccommodation(row, roomsByAcc, policyByAcc, primaryHostByAcc));
  } catch {
    return null;
  }
}

export async function fetchLiveMotorcycles() {
  try {
    const { data, error } = await supabase
      .from('motorcycles')
      .select('*')
      .eq('active', true)
      .order('sort_order', { ascending: true });
    if (error || !data) return null;
    return data.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      price: row.price_from ?? null,
      deliveryArea: row.delivery_area, depositTerms: row.deposit_terms,
      currency: row.currency, requirements: row.requirements || [], capacity: row.capacity,
      type: row.motorcycle_type || 'Moto',
      img: row.main_image_url || '',
      desc: row.description || '',
    }));
  } catch {
    return null;
  }
}

export async function fetchLiveExperiences() {
  try {
    const { data, error } = await supabase
      .from('experiences')
      .select('*')
      .eq('active', true)
      .order('sort_order', { ascending: true });
    if (error || !data) return null;
    return data.map((row) => ({
      id: row.id,
      slug: row.slug,
      iconName: row.icon_name || 'Compass', // App.jsx resuelve esto al componente real de ícono
      img: row.main_image_url || null,
      type: row.category || 'Experiencia',
      name: row.name,
      desc: row.description || row.short_description || '',
      operator: row.operator_name, unit: row.price_unit, meetingPoint: row.meeting_point,
      includes: row.includes || [], zone: row.zone || row.municipality,
      price: row.price_public ? row.price_from : null, currency: row.currency,
      duration: row.duration_text || '',
      ideal: row.ideal_for && row.ideal_for.length ? row.ideal_for.join(', ') : row.short_description || '',
    }));
  } catch {
    return null;
  }
}

function formatEventDate(iso) {
  if (!iso) return 'Próximamente';
  try {
    return new Date(iso).toLocaleDateString('es-NI', { day: 'numeric', month: 'long', year: 'numeric', timeZone:'America/Managua' });
  } catch {
    return 'Próximamente';
  }
}

export async function fetchLiveEvents() {
  try {
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('active', true)
      .order('starts_at', { ascending: true });
    if (error || !data) return null;
    const today = new Date().toLocaleDateString('en-CA', {timeZone:'America/Managua'});
    return data.filter(row => {
      const end = row.ends_at || row.starts_at;
      return !end || new Date(end).toLocaleDateString('en-CA',{timeZone:'America/Managua'}) >= today;
    }).map((row) => ({
      id: row.id,
      slug: row.slug,
      date: row.starts_at ? formatEventDate(row.starts_at) : 'Próximamente',
      endsAt: row.ends_at ? formatEventDate(row.ends_at) : '',
      type: row.event_type || 'Evento',
      title: row.title,
      desc: row.description || '',
      img: row.main_image_url || null,
      location: row.location || '',
    }));
  } catch {
    return null;
  }
}

export async function fetchLiveBlogPosts() {
  try {
    const { data, error } = await supabase
      .from('blog_posts')
      .select('*, blog_categories(name)')
      .eq('status', 'published')
      .order('published_at', { ascending: false });
    if (error || !data) return null;
    return data.map((row) => ({
      id: row.id,
      reviewed:row.updated_at || row.published_at,
      slug: row.slug,
      cat: row.blog_categories?.name || 'Blog',
      title: row.title,
      desc: row.excerpt || '',
      body: row.content_html || '',
      blocks: Array.isArray(row.content) ? row.content : [],
      featured: Boolean(row.featured),
      img: row.cover_image_url || '/optimized/ometepe-hero-960.webp',
      author: row.author_name || '',
      readingMinutes: row.reading_minutes || null,
      seoTitle: row.metadata?.seo_title || null,
      seoDescription: row.metadata?.seo_description || null,
      localTip: typeof row.metadata?.local_tip === 'string' ? row.metadata.local_tip : '',
      recommendation: row.metadata?.recommendation && typeof row.metadata.recommendation === 'object' ? row.metadata.recommendation : null,
    }));
  } catch {
    return null;
  }
}

function timeToHHMM(t) {
  if (!t) return '';
  return String(t).slice(0, 5);
}

export async function fetchLiveFerrySchedules() {
  try {
    const [{ data: routes, error: routesErr }, { data: schedules }, {data:vessels,error:vesselErr}, {data:operators}] = await Promise.all([
      supabase.from('boat_routes').select('*').eq('active', true),
      supabase.from('boat_schedules').select('*').eq('active', true).order('departure_time', { ascending: true }),
      supabase.from('boat_vessels').select('id,name,operator_id').eq('active',true),
      supabase.from('boat_operators').select('id,phone').eq('active',true),
    ]);
    if (routesErr || vesselErr || !routes || !schedules) return null;
    const vesselMap=new Map((vessels||[]).map(v=>[v.id,v]));
    const operatorMap=new Map((operators||[]).map(o=>[o.id,o]));
    const routeById = new Map(routes.map((r) => [r.id, r]));
    return schedules
      .map((s) => {
        const route = routeById.get(s.route_id);
        const vessel=vesselMap.get(s.vessel_id);
        if (!route || (s.vessel_id && !vessel)) return null;
        return {
          route: route.name,
          time: timeToHHMM(s.departure_time),
          boat: vessel?.name || s.vessel_name || '',
          contact: operatorMap.get(vessel?.operator_id)?.phone || route.phone || '',
          note: s.notes || route.notes || '',
          weatherStatus: route.weather_confirmed_at && route.weather_source && Date.now()-Date.parse(route.weather_confirmed_at)<24*60*60*1000 ? route.weather_status : 'unknown',
          days:s.days || [], source:route.weather_source,
          updatedAt: route.weather_confirmed_at || null,
          weatherNote: route.weather_note || '',
        };
      })
      .filter(Boolean);
  } catch {
    return null;
  }
}

export async function fetchLiveLandTransport() {
  try {
    const [{ data: routes, error: routesErr }, { data: schedules }] = await Promise.all([
      supabase.from('land_transport_routes').select('*').eq('active', true).order('sort_order', { ascending: true }),
      supabase.from('land_transport_schedules').select('*').eq('active', true).order('departure_time', { ascending: true }),
    ]);
    if (routesErr || !routes || !schedules) return null;

    const schedulesByRoute = new Map();
    (schedules || []).forEach((s) => {
      if (!schedulesByRoute.has(s.route_id)) schedulesByRoute.set(s.route_id, []);
      schedulesByRoute.get(s.route_id).push({
        time: timeToHHMM(s.departure_time),
        days: s.days || [],
        note: s.notes || '',
      });
    });

    return routes.map((r) => {
      const times = schedulesByRoute.get(r.id) || [];
      const notes = [r.notes || '', ...times.map((item) => item.note || '')].join(' ').toLowerCase();
      const referenceOnly = !r.reviewed_on || /pendiente|referencia|aproximad|confirmar|pueden variar|sujeto a cambios/.test(notes);
      return {
        type: r.transport_type || 'Transporte',
        route: r.name,
        fare: r.fare_text || 'Consultar tarifa',
        origin: r.origin,
        destination: r.destination,
        reviewed: r.reviewed_on,
        verification: referenceOnly ? 'reference' : 'reviewed',
        times,
        note: r.notes || '',
      };
    });
  } catch {
    return null;
  }
}

export async function fetchLiveGallery() {
  try {
    const { data, error } = await supabase
      .from('media_assets')
      .select('*')
      .eq('active', true)
      .eq('media_type', 'image')
      .eq('section', 'gallery')
      .order('sort_order', { ascending: true });
    if (error || !data) return null;
    return data.map((row) => ({
      img: row.public_url,
      credit: row.credit || '',
      place: row.title || row.caption || '',
      description: row.caption || row.alt_text || '',
      alt: row.alt_text || row.caption || row.title || '',
      category: row.metadata?.gallery_category || row.metadata?.category || row.target_type || '',
    }));
  } catch {
    return null;
  }
}

export async function fetchSiteSettings() {
  try {
    const { data, error } = await supabase.from('site_settings').select('*').eq('id', 'main').single();
    if (error || !data) return null;
    return {
      social: Object.entries({Facebook:data.facebook_url,Instagram:data.instagram_url,TikTok:data.tiktok_url,YouTube:data.youtube_url}).filter(([,url])=>/^https?:\/\//i.test(url)),
      brand: data.site_name, logo: data.logo_url, whiteLogo: data.logo_white_url,
      support: data.support_email, alliances: data.alliances_email,
      whatsapp: data.whatsapp, favicon: data.favicon_url, og: data.og_image,
      seoTitle: data.seo_title, seoDescription: data.seo_description,
      heroImageUrl: data.hero_image_url || null,
      heroVideoUrl: data.hero_video_desktop_url || null,
      ferryScheduleExceptions: Array.isArray(data.metadata?.ferry_schedule_exceptions) ? data.metadata.ferry_schedule_exceptions : [],
    };
  } catch {
    return null;
  }
}
export async function fetchLiveTourGuides() {
  try {
    const { data, error } = await supabase
      .from('tour_guides')
      .select('*')
      .eq('active', true)
      .order('sort_order', { ascending: true });
    if (error || !data) return null;
    return data.map((row) => ({
      id: row.id,
      name: row.name,
      photo: row.photo_url || null,
      specialty: row.specialty || '',
      languageList: Array.isArray(row.languages) ? row.languages.map(x=>String(x).trim()).filter(Boolean) : [],
      languages: Array.isArray(row.languages) ? row.languages.join(', ') : '',
      bio: row.bio || '',
      whatsapp: row.whatsapp || '',
      years: row.years_experience || null,
    }));
  } catch {
    return null;
  }
}

export async function fetchLiveBoatOperators() {
  try {
    const { data, error } = await supabase
      .from('boat_operators')
      .select('*')
      .eq('active', true)
      .order('sort_order', { ascending: true });
    if (error || !data) return [];
    return data.map((row) => ({
      name: row.name,
      phone: row.phone || '',
      notes: row.notes || '',
    }));
  } catch {
    return [];
  }
}

export async function fetchLiveDestinations() {
  try {
    const { data, error } = await supabase
      .from('destinations')
      .select('*')
      .eq('active', true)
      .order('sort_order', { ascending: true });
    if (error || !data) return null;
    return data.map((row) => ({
      id: row.id,
      slug: row.slug,
      name: row.name,
      reviewed:row.updated_at, type: row.type || '',
      desc: row.short_description || row.description || '',
      body: row.description || '',
      img: row.main_image_url || null,
      zone: row.zone || '',
    }));
  } catch {
    return null;
  }
}

export async function fetchLiveTravelGuides() {
  try {
    const { data, error } = await supabase
      .from('travel_guides')
      .select('*')
      .eq('active', true)
      .order('sort_order', { ascending: true });
    if (error || !data) return null;
    return data.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      reviewed:row.updated_at, type: row.type || '',
      desc: row.description || '',
      body: row.body || '',
      img: row.main_image_url || null,
    }));
  } catch {
    return null;
  }
}
export async function fetchContentTranslations(){
  try {
    const {data,error}=await supabase.from('content_translations')
      .select('entity_type,entity_id,lang,title,description,body,active')
      .eq('active',true).limit(2000);
    if(error)throw error;
    return data||[];
  }catch{
    return [];
  }
}


export async function fetchPublishedPageSlugs(){
  const [{data:pages,error:pagesError},{data:posts,error:postsError}]=await Promise.all([
    supabase.from('pages').select('slug').eq('status','published'),
    supabase.from('blog_posts').select('id').eq('status','published').limit(1)
  ]);
  if(pagesError)throw pagesError;
  if(postsError)throw postsError;
  const slugs=(pages||[]).map(row=>String(row.slug||'').trim().toLowerCase());
  if((posts||[]).length&&!slugs.includes('blog'))slugs.push('blog');
  return slugs;
}
