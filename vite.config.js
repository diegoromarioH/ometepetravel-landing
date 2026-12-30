import { defineConfig } from 'vite';
import tailwindcss from "@tailwindcss/vite";

// The legacy inline stylesheet is also imported through src/styles.css. Strip
// that duplicate only from the production HTML so the browser parses one CSS
// copy instead of downloading and evaluating the same rules twice.
function stripLegacyInlineStyles(){
  return {
    name:'strip-legacy-inline-styles',
    transformIndexHtml(html){
      return html
        .replace(/<style>\s*:root\{--brand:[\s\S]*?<\/style>/,'')
        .replace('imagesizes="100vw"','imagesizes="(max-width: 640px) 360px, 100vw"');
    }
  };
}

// Vite 8 uses Rolldown's codeSplitting.groups rather than Rollup manualChunks.
// Stable third-party modules are cached independently of the rapidly changing catalog UI.
export default defineConfig({
  plugins: [tailwindcss(), stripLegacyInlineStyles()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /[/\\]node_modules[/\\](?:react|react-dom|scheduler)[/\\]/,
            },
            {
              name: 'supabase-vendor',
              test: /[/\\]node_modules[/\\](?:@supabase|@realtime|@gotrue|@postgrest|@storage)[/\\]/,
            },
          ],
        },
      },
    },
  },
});
