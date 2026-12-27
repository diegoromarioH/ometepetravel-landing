// These are the public, RLS-scoped browser credentials already documented in README.
// Preview deployments do not always inherit the production environment variables.
// An explicit, complete environment pair still takes precedence.
const published={url:'https://nnhhdxknriatpzzvuglq.supabase.co',key:'sb_publishable_orjkfEYKk_5edRPWbVPrpQ_XVL0nRUk'};
export function publicCatalogConfig(env={}){
 const url=env.VITE_SUPABASE_URL,key=env.VITE_SUPABASE_ANON_KEY;
 return url&&key&&!(url===published.url&&key==='sb_publishable_orjkfEYKk_5edRPWbVPrpQ_XV')?{url,key}:published;
}
