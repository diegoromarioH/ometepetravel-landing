import { defineConfig } from 'vite';
import tailwindcss from "@tailwindcss/vite";

// Vite 8 uses Rolldown's codeSplitting.groups rather than Rollup manualChunks.
// Stable third-party modules are cached independently of the rapidly changing catalog UI.
export default defineConfig({
  plugins: [tailwindcss()],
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
            {
              name: 'icons-vendor',
              test: /[/\\]node_modules[/\\]lucide-react[/\\]/,
            },
          ],
        },
      },
    },
  },
});
