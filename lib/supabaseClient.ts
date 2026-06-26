import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  // En dev, on préfère un message clair à une erreur Supabase opaque.
  console.warn(
    "[supabase] NEXT_PUBLIC_SUPABASE_URL ou NEXT_PUBLIC_SUPABASE_ANON_KEY manquant(e). " +
      "Copiez .env.local.example vers .env.local et renseignez vos clés."
  );
}

export const supabase = createClient(url ?? "", anonKey ?? "", {
  realtime: {
    params: { eventsPerSecond: 10 },
  },
});
