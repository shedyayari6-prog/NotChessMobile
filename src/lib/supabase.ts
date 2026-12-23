import AsyncStorage from '@react-native-async-storage/async-storage'
import { createClient } from '@supabase/supabase-js'
const url = process.env.EXPO_PUBLIC_SUPABASE_URL, key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
export const supabase = url && key ? createClient(url, key, { auth: { storage: AsyncStorage, persistSession: true, detectSessionInUrl: false } }) : null
export const getSupabase = () => { if (!supabase) throw new Error('Add your Supabase values to .env'); return supabase }
