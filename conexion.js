
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js/+esm'

const supabaseUrl = 'https://bingdtuzelrzghoushgp.supabase.co'

const supabaseKey = 'sb_publishable_kRCkupHUOnFm1q-B2UwHDg_QBeYEchO'

export const supabase = createClient(supabaseUrl, supabaseKey)


export async function iniciarSesionGoogle() {
    try {
        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: window.location.origin
            }
        })

        if (error) {
            throw error
        }

    } catch (error) {
        console.error('Error al iniciar sesión:', error.message)
        alert('No se pudo iniciar sesión con Google: ' + error.message)
    }
}



export async function cerrarSesion() {
    const { error } = await supabase.auth.signOut()

    if (error) {
        console.error('Error al cerrar sesión:', error.message)
        alert('No se pudo cerrar la sesión')
    }
}


export async function obtenerUsuario() {
    const { data: { user }, error } = await supabase.auth.getUser()

    if (error) {
        console.error('Error al obtener usuario:', error.message)
        return null
    }

    return user
}


export function escucharSesion(callback) {
    return supabase.auth.onAuthStateChange((event, session) => {
        callback(event, session)
    })
}