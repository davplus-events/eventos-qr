import { createClient } from '@supabase/supabase-js';
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
// Ninguna operación remota se ejecuta al importar este módulo.
export const supabase = url && key ? createClient(url, key) : null;
