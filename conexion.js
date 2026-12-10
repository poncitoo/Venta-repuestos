import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

const supabaseUrl = 'https://bingdtuzelrzghoushgp.supabase.co'
const supabaseKey = 'sb_publishable_kRCkupHUOnFm1q-B2UwHDg_QBeYEchO'

export const supabase = createClient(supabaseUrl, supabaseKey)
