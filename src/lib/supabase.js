import { createClient } from '@supabase/supabase-js';

const projectUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const publicKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

export const isConfigured = Boolean(
  projectUrl &&
    publicKey &&
    /^https:\/\/[a-zA-Z0-9.-]+\/?$/.test(projectUrl) &&
    !projectUrl.includes('YOUR_PROJECT_ID') &&
    !publicKey.includes('YOUR_SUPABASE'),
);

export const supabase = isConfigured
  ? createClient(projectUrl, publicKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
