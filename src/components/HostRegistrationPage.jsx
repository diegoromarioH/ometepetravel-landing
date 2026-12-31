import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, House, MapPin } from 'lucide-react';
import { LocationPinPicker } from './OmetepeMap';
import { registerAccommodation } from '../services/contact.service';

const copy = {
  es: {
    eyebrow: 'Alianzas locales', title: 'Registra tu alojamiento en Ometepe Travel',
    intro: 'Cuéntanos sobre tu propiedad. Revisaremos la información y te enviaremos los siguientes pasos para completar tu ficha.',
    steps: [['1', 'Envíanos tus datos'], ['2', 'Revisamos la propuesta'], ['3', 'Completas y publicas tu ficha']],
    contact: 'Datos de contacto', business: 'Información del alojamiento', name: 'Nombre del alojamiento', contactName: 'Persona de contacto', email: 'Correo electrónico', phone: 'WhatsApp o teléfono', type: 'Tipo de alojamiento', municipality: 'Municipio', zone: 'Comunidad o zona', address: 'Dirección o referencia', rooms: 'Número aproximado de habitaciones', price: 'Precio desde por noche', website: 'Sitio web (opcional)', social: 'Instagram o Facebook (opcional)', description: 'Cuéntanos sobre tu alojamiento', descriptionHint: 'Ambiente, servicios, qué lo hace especial y cómo te gustaría aparecer en la plataforma.', location: 'Ubicación en el mapa', locationHint: 'Marca el punto exacto de tu alojamiento para que los viajeros puedan encontrarlo.', submit: 'Enviar solicitud', sending: 'Enviando…', successTitle: 'Recibimos tu solicitud', success: 'Gracias por querer formar parte de Ometepe Travel. Revisaremos tus datos y te contactaremos por correo o WhatsApp para continuar.', back: 'Volver al inicio', required: 'Completa los campos obligatorios y marca la ubicación en el mapa.', error: 'No pudimos enviar la solicitud. Intenta de nuevo en unos minutos.', types: ['Hotel', 'Hostel', 'Cabañas', 'Eco Lodge', 'Casa de huéspedes', 'Otro']
  },
  en: {
    eyebrow: 'Local partnerships', title: 'Register your accommodation on Ometepe Travel',
    intro: 'Tell us about your property. We will review the information and send you the next steps to complete your listing.',
    steps: [['1', 'Send your details'], ['2', 'We review your proposal'], ['3', 'Complete and publish your listing']],
    contact: 'Contact details', business: 'Accommodation details', name: 'Accommodation name', contactName: 'Contact person', email: 'Email address', phone: 'WhatsApp or phone', type: 'Accommodation type', municipality: 'Municipality', zone: 'Community or area', address: 'Address or reference', rooms: 'Approximate number of rooms', price: 'Starting price per night', website: 'Website (optional)', social: 'Instagram or Facebook (optional)', description: 'Tell us about your accommodation', descriptionHint: 'Atmosphere, services, what makes it special and how you would like to appear on the platform.', location: 'Location on the map', locationHint: 'Pin the exact location so travellers can find your property.', submit: 'Send application', sending: 'Sending…', successTitle: 'Application received', success: 'Thanks for wanting to join Ometepe Travel. We will review your details and contact you by email or WhatsApp with the next steps.', back: 'Back to home', required: 'Complete the required fields and pin your location on the map.', error: 'We could not send the application. Please try again in a few minutes.', types: ['Hotel', 'Hostel', 'Cabins', 'Eco Lodge', 'Guest house', 'Other']
  },
  de: {
    eyebrow: 'Lokale Partnerschaften', title: 'Unterkunft bei Ometepe Travel registrieren',
    intro: 'Erzähle uns von deiner Unterkunft. Wir prüfen die Angaben und senden dir die nächsten Schritte.',
    steps: [['1', 'Daten senden'], ['2', 'Wir prüfen den Vorschlag'], ['3', 'Profil vervollständigen und veröffentlichen']],
    contact: 'Kontaktdaten', business: 'Angaben zur Unterkunft', name: 'Name der Unterkunft', contactName: 'Ansprechpartner', email: 'E-Mail-Adresse', phone: 'WhatsApp oder Telefon', type: 'Unterkunftsart', municipality: 'Gemeinde', zone: 'Ort oder Gebiet', address: 'Adresse oder Referenz', rooms: 'Ungefähre Zimmeranzahl', price: 'Preis ab pro Nacht', website: 'Website (optional)', social: 'Instagram oder Facebook (optional)', description: 'Erzähle uns von deiner Unterkunft', descriptionHint: 'Atmosphäre, Leistungen, Besonderheiten und wie du auf der Plattform erscheinen möchtest.', location: 'Standort auf der Karte', locationHint: 'Setze den genauen Standort, damit Reisende dich finden.', submit: 'Anfrage senden', sending: 'Wird gesendet…', successTitle: 'Anfrage erhalten', success: 'Danke für dein Interesse an Ometepe Travel. Wir prüfen deine Angaben und melden uns per E-Mail oder WhatsApp.', back: 'Zur Startseite', required: 'Fülle die Pflichtfelder aus und markiere den Standort auf der Karte.', error: 'Die Anfrage konnte nicht gesendet werden. Bitte versuche es später erneut.', types: ['Hotel', 'Hostel', 'Hütten', 'Eco Lodge', 'Gästehaus', 'Andere']
  }
};

export default function HostRegistrationPage({ lang = 'es', go }) {
  const t = copy[lang] || copy.es;
  const [form, setForm] = useState({ businessName: '', contactName: '', email: '', phone: '', businessType: t.types[0], municipality: '', zone: '', address: '', roomCount: '', priceFrom: '', website: '', socialUrl: '', description: '', latitude: '', longitude: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const up = (key, value) => setForm(prev => ({ ...prev, [key]: value }));

  async function submit(event) {
    event.preventDefault();
    if (!form.latitude || !form.longitude) { setError(t.required); return; }
    setSending(true); setError('');
    try {
      await registerAccommodation(form);
      setSent(true);
    } catch (err) {
      console.error('[Ometepe Travel] host application failed', err);
      setError(t.error);
    } finally { setSending(false); }
  }

  if (sent) return <section className="page white ot-host-registration"><div className="ot-host-success"><CheckCircle2 size={52}/><p className="eyebrow">{t.eyebrow}</p><h1>{t.successTitle}</h1><p>{t.success}</p><button className="btn" onClick={() => go?.('/')}>{t.back}<ArrowRight size={17}/></button></div></section>;

  return <section className="page white ot-host-registration">
    <div className="head"><p className="eyebrow">{t.eyebrow}</p><h1>{t.title}</h1><p>{t.intro}</p></div>
    <div className="ot-host-steps">{t.steps.map(([number, label]) => <div key={number}><b>{number}</b><span>{label}</span></div>)}</div>
    <form className="ot-host-form" onSubmit={submit}>
      <div className="ot-host-form-section"><h2>{t.contact}</h2><div className="ot-host-form-grid"><label>{t.name}<input required value={form.businessName} onChange={e => up('businessName', e.target.value)} /></label><label>{t.contactName}<input required value={form.contactName} onChange={e => up('contactName', e.target.value)} /></label><label>{t.email}<input required type="email" value={form.email} onChange={e => up('email', e.target.value)} /></label><label>{t.phone}<input required value={form.phone} onChange={e => up('phone', e.target.value)} /></label></div></div>
      <div className="ot-host-form-section"><h2>{t.business}</h2><div className="ot-host-form-grid"><label>{t.type}<select value={form.businessType} onChange={e => up('businessType', e.target.value)}>{t.types.map(type => <option key={type}>{type}</option>)}</select></label><label>{t.municipality}<input value={form.municipality} onChange={e => up('municipality', e.target.value)} /></label><label>{t.zone}<input value={form.zone} onChange={e => up('zone', e.target.value)} /></label><label>{t.address}<input value={form.address} onChange={e => up('address', e.target.value)} /></label><label>{t.rooms}<input type="number" min="0" value={form.roomCount} onChange={e => up('roomCount', e.target.value)} /></label><label>{t.price}<input type="number" min="0" step="any" value={form.priceFrom} onChange={e => up('priceFrom', e.target.value)} /></label><label>{t.website}<input type="url" value={form.website} onChange={e => up('website', e.target.value)} /></label><label>{t.social}<input value={form.socialUrl} onChange={e => up('socialUrl', e.target.value)} /></label></div><label>{t.description}<textarea required placeholder={t.descriptionHint} value={form.description} onChange={e => up('description', e.target.value)} /></label></div>
      <div className="ot-host-form-section"><h2><MapPin size={20}/> {t.location}</h2><p>{t.locationHint}</p><LocationPinPicker latitude={form.latitude} longitude={form.longitude} onChange={(latitude, longitude) => setForm(prev => ({ ...prev, latitude, longitude }))}/></div>
      {error && <p className="ro-contact-error" role="alert">{error}</p>}<button className="btn" disabled={sending} type="submit">{sending ? t.sending : t.submit}<ArrowRight size={17}/></button>
    </form>
  </section>;
}
