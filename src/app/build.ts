declare const __BUILD__: string | undefined
/** Әр жариялаудың белгісі. Ішкі терезелердің мекенжайына қосылады: браузер ескі көшірмесін ашпайды */
export const fresh = (path: string) => `${import.meta.env.BASE_URL}${path}?v=${typeof __BUILD__ === 'string' ? __BUILD__ : 'dev'}`
