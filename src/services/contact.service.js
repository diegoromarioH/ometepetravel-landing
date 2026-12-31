import { supabase, hasSupabase } from './supabaseClient';

// Tabla real "contact_messages": solo permite INSERT público (sin SELECT),
// así que igual que en requests.service.js, NO se encadena .select() tras
// el insert o Postgres exige permiso de lectura y cancela todo el insert.
export async function sendContactMessage({ type, name, email, phone, businessType, message, latitude, longitude }) {
  if (!hasSupabase) throw new Error('Servicio temporalmente no disponible');
  const id = crypto.randomUUID();
  const payload = {
    id,
    type,
    name,
    email,
    phone: phone || null,
    business_type: businessType || null,
    message,
    ...(type==='alianza' && latitude!==null && latitude!==undefined && longitude!==null && longitude!==undefined ? {latitude:Number(latitude),longitude:Number(longitude)} : {}),
  };
  const { error } = await supabase.from('contact_messages').insert(payload);
  if (error) {
    console.error('[Ometepe Travel] contact_messages insert failed:', error.message || error);
    throw error;
  }
  if (type === 'alianza') {
    try {
      const { error: notifyError } = await supabase.functions.invoke('notify-alliance', { body: { alliance_id: id } });
      if (notifyError) console.warn('[Ometepe Travel] Alliance notification failed', notifyError.message);
    } catch (err) { console.warn('[Ometepe Travel] Alliance notification failed', err); }
  }
  return { demo: false };
}
// The first step of the host journey intentionally reuses the existing,
// protected alliance intake. This keeps one notification and review queue
// while the admin portal completes the onboarding.
export async function registerAccommodation(form) {
  const details = [
    'Solicitud de registro de alojamiento',
    `Persona de contacto: ${form.contactName}`,
    `Municipio: ${form.municipality || 'No indicado'}`,
    `Comunidad o zona: ${form.zone || 'No indicada'}`,
    `Dirección o referencia: ${form.address || 'No indicada'}`,
    `Habitaciones aproximadas: ${form.roomCount || 'No indicado'}`,
    `Precio desde: ${form.priceFrom || 'No indicado'}`,
    `Sitio web: ${form.website || 'No indicado'}`,
    `Red social: ${form.socialUrl || 'No indicada'}`,
    '',
    'Descripción:',
    form.description,
  ].join('\\n');
  return sendContactMessage({
    type: 'alianza',
    name: form.businessName,
    email: form.email,
    phone: form.phone,
    businessType: 'Alojamiento',
    message: details,
    latitude: form.latitude,
    longitude: form.longitude,
  });
}
