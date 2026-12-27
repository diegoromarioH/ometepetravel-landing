import { createClient } from '@supabase/supabase-js';

import {publicCatalogConfig} from '../content/publicCatalogConfig.js';

const {url:supabaseUrl,key:supabaseAnonKey}=publicCatalogConfig(import.meta.env);

export const hasSupabase = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase = hasSupabase
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true },
      global: { headers: { 'x-application-name': 'ometepe-travel-landing' } },
    })
  : null;
