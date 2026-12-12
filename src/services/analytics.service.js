import { supabase, hasSupabase } from './supabaseClient';

const PUBLIC_SITE_URL = import.meta.env.VITE_PUBLIC_SITE_URL || 'https://ometepetravel.com';
const SESSION_KEY = 'ro_session_id';
export const ANALYTICS_CONSENT_KEY = 'ro_analytics_consent';

export function getAnalyticsConsent() {
  try { return localStorage.getItem(ANALYTICS_CONSENT_KEY); } catch { return null; }
}

export function setAnalyticsConsent(value) {
  const prior=getAnalyticsConsent();
  try { localStorage.setItem(ANALYTICS_CONSENT_KEY, value); } catch { /* storage unavailable */ }
  window.dispatchEvent(new CustomEvent('ro:analytics-consent', { detail: value }));
  initExternalAnalytics();
  // A first visit that just opted in should count as a page view.
  if ((value==='accepted'||value==='all') && prior!=='accepted' && prior!=='all') {
    void recordInternalEvent('page_view');
  }
}

function getSessionId() {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return 'session-unavailable';
  }
}

function getDeviceType() {
  const ua = navigator.userAgent || '';
  if (/tablet|ipad|playbook|silk/i.test(ua)) return 'tablet';
  if (/mobile|android|iphone|ipod|blackberry|iemobile|opera mini/i.test(ua)) return 'mobile';
  return 'desktop';
}

function safeParams(params = {}) {
  const allowed = ['service_type','type','step','source','result','kind','section','slug','service_slug','path','page_title','canonical','page_path','funnel','campaign','medium','hostname'];
  return Object.fromEntries(allowed.filter(key => typeof params[key] === 'string')
    .map(key => [key, params[key].slice(0, 64)]));
}

export function initExternalAnalytics() {
  const value = getAnalyticsConsent();
  const analytics = value === 'accepted' || value === 'all';
  const marketing = value === 'all';
  window.gtag?.('consent', 'update', {
    analytics_storage: analytics ? 'granted' : 'denied',
    ad_storage: marketing ? 'granted' : 'denied',
    ad_user_data: marketing ? 'granted' : 'denied',
    ad_personalization: marketing ? 'granted' : 'denied',
  });
  if (analytics) window.loadOmetepeGtm?.();
}

export function sendToExternalAnalytics(name, params = {}) {
  const value = getAnalyticsConsent();
  if (value !== 'accepted' && value !== 'all') return;
  window.gtag?.('event', name, params);
}

// La tabla real "analytics_events" usa: page, device, service, reference_id
// (no page_path/page_url/referrer/device_type/service_type/service_slug como
// tenía este archivo antes). page_url y referrer no tienen columna propia,
// así que van dentro de metadata para no perderlos.
export async function recordInternalEvent(name, params = {}) {
  if (!hasSupabase || !['accepted','all'].includes(getAnalyticsConsent())) return;
  const search = new URLSearchParams(window.location.search);
  // First-party campaign attribution; referrers can include personal data,
  // so only record a small allowlisted set of UTM fields.
  const source = search.get('utm_source')?.slice(0,100) || null;
  const medium = search.get('utm_medium')?.slice(0,100) || null;
  const campaign = search.get('utm_campaign')?.slice(0,100) || null;
  const payload = {
    event_name: name,
    source,
    medium,
    campaign,
    page: window.location.pathname,
    session_id: getSessionId(),
    device: getDeviceType(),
    language: document.documentElement.lang || navigator.language || 'es',
    service: params.type || params.service_type || null,
    reference_id: params.slug || params.service_slug || params.hotel || params.moto || params.experience || null,
    metadata: safeParams({
      ...params,
      path: window.location.pathname,
      hostname: window.location.hostname.toLowerCase(),
    }),
  };
  try {
    const {error}=await supabase.from('analytics_events').insert(payload);
    if(error)console.warn('[Ometepe Travel] analytics_events insert failed:',error.message);
  } catch (error) {
    console.warn('[Ometepe Travel] analytics_events insert skipped:', error?.message || error);
  }
}

export function trackEvent(name, params = {}) {
  sendToExternalAnalytics(name, safeParams(params));
  recordInternalEvent(name, params);
}

export function trackPageView(path = window.location.pathname) {
  const page_title = document.title;
  // GA4 enhanced measurement handles page views via GTM.
  recordInternalEvent('page_view', { path, page_title, canonical: `${PUBLIC_SITE_URL}${path}` });
}

// La tabla real "conversion_funnel_events" usa step_name (no step) y
// target_type/target_slug (no service_type/service_slug). page_path tampoco
// tiene columna propia aquí, va dentro de metadata.
export async function recordFunnelStep(step, params = {}) {
  if (!hasSupabase || !['accepted','all'].includes(getAnalyticsConsent())) return;
  try {
    const {error}=await supabase.from('conversion_funnel_events').insert({
      funnel_name: params.funnel || 'traveler_request',
      step_name: step,
      session_id: getSessionId(),
      target_type: params.type || params.service_type || null,
      target_slug: params.slug || params.service_slug || null,
      metadata: safeParams({
        ...params,
        page_path: window.location.pathname,
        hostname: window.location.hostname.toLowerCase(),
      }),
    });
    if(error)console.warn('[Ometepe Travel] funnel insert failed:',error.message);
  } catch (error) {
    console.warn('[Ometepe Travel] funnel insert skipped:', error?.message || error);
  }
}
