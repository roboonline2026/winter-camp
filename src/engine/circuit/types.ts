export type PartId = 'led' | 'traffic' | 'button' | 'servo' | 'sonar' | 'rail' | 'buzzer' | 'pot' | 'ldr' | 'rgb' | 'pir' | 'dht' | 'display'
export type LabId = 'lamp' | 'traffic' | 'door' | 'auto' | 'bell' | 'dimmer' | 'street' | 'rgb' | 'melody' | 'reaction' | 'alarm' | 'counter' | 'parking' | 'thermo' | 'crossing'
/** Модуль аяғы «бөлшек.аяқ» түрінде жазылады, UNO аяғы – тақтадағы жазуымен */
export interface WireSpec { id: string; from: string; to: string[]; color: string; name: string; why: string }
/** Бөлшектердің күйі: led 0–1, rgb 0–255, tone – үннің жиілігі (0 – үнсіз) */
export interface Out { led: number; r: boolean; y: boolean; g: boolean; angle: number; rgb: [number, number, number]; tone: number; text: string }
export interface Cfg { period: number; red: number; yellow: number; green: number; angle: number; limit: number; tone: number; cr: number; cg: number; cb: number; n1: number; n2: number; n3: number; n4: number; hold: number; add: number; dark: number; stop: number; hot: number; walk: number }
/** Сыртқы жағдай: уақыт, соңғы басу, басу саны, датчик сезген шама, шам жанғанша күтетін уақыт */
export interface Env { t: number; press: number | null; count: number; x: number; wait: number }
/** Баптауға болатын сан. names – санның орнына көрсетілетін атаулар */
export interface Knob { key: keyof Cfg; label: string; unit: string; min: number; max: number; step?: number; dot?: string; names?: string[] }
/** Бала өзгертетін сыртқы шама */
export interface Input { label: string; unit: string; min: number; max: number; step: number; start: number; low: string; high: string }
