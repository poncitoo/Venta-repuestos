
import { createClient } from '@supabase/supabase-js';

// Credenciales de tu proyecto Supabase
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Crear conexión
export const supabase = createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);
