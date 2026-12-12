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