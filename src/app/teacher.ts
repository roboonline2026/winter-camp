import { createClient } from '@supabase/supabase-js'
import { CLOUD_KEY, CLOUD_URL } from './cloud'

/** Мұғалімнің байланысы: кіру деректері бүкіл сайтқа біреу */
export const sb = createClient(CLOUD_URL, CLOUD_KEY)
