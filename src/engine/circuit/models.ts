/** Дайын 3D модельдер (public/models). Авторлары мен лицензиясы: public/models/CREDITS.md */
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export type ModelId = 'sr04' | 'sg90' | 'horn' | 'led' | 'button' | 'pin' | 'dupont' | 'bread' | 'door' | 'car' | 'ldr' | 'pot' | 'buzzer' | 'rgb' | 'dht' | 'pir' | 'display'
const base = `${import.meta.env.BASE_URL}models/`
const P = (color: string, roughness: number, metalness = 0, o: T.MeshPhysicalMaterialParameters = {}) => () => new T.MeshPhysicalMaterial({ color, roughness, metalness, ...o })
const glossy = { clearcoat: 0.5, clearcoatRoughness: 0.25 }
const common: Record<string, () => T.MeshPhysicalMaterial> = {
  pin: P('#D9B25A', 0.28, 1), steel: P('#C9CED6', 0.27, 1), black: P('#17191E', 0.5, 0, glossy), white: P('#F3F2EC', 0.45, 0, glossy),
  mesh: P('#5A606B', 0.6, 0.8), pcb: P('#0F3F93', 0.38, 0, glossy), blue: P('#1B62D8', 0.22, 0, { clearcoat: 0.9, clearcoatRoughness: 0.12, transparent: true, opacity: 0.93 }),
  trace: P('#B4431F', 0.5), knob: P('#2A2D34', 0.4, 0, glossy), sky: P('#1E86D6', 0.45, 0, glossy), green: P('#0B6B3A', 0.4, 0, glossy), dome: P('#F2F1EA', 0.35, 0, { transparent: true, opacity: 0.94 }), amber: P('#E88A1A', 0.45), seg: P('#3A0A08', 0.5),
  leaf: P('#2A5BC4', 0.42, 0, glossy), cap: P('#DE2F26', 0.35, 0, glossy), abs: P('#F4F3EE', 0.5), glass: P('#CFE4F2', 0.06, 0, { transparent: true, opacity: 0.38 }), lens: P('#FFD447', 0.12, 0, { clearcoat: 1, transparent: true, opacity: 0.82 }),
}
let wood: T.Texture | null = null
const grain = () => { if (!wood) { wood = new T.TextureLoader().load(`${base}wood.webp`); wood.colorSpace = T.SRGBColorSpace; wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.anisotropy = 8 } return wood }
/** Ағаштың нақты суреті: үстел мен есікке ортақ */
export const woodMat = (tint: [number, number, number], repeat = 1, roughness = 0.6) => { const map = grain().clone(); map.repeat.set(repeat, repeat); return new T.MeshPhysicalMaterial({ map, color: new T.Color(...tint), roughness }) }

const files = new Map<ModelId, Promise<T.Group>>()
const file = (id: ModelId) => {
  let f = files.get(id)
  if (!f) { f = new GLTFLoader().loadAsync(`${base}${id}.glb`).then((g) => g.scene); f.catch(() => files.delete(id)); files.set(id, f) }
  return f
}
export type Kit = Partial<Record<ModelId, () => T.Group>>
/** Керек модельдерді жүктейді. Әр шақыру жаңа материалы бар көшірме береді. */
export async function loadKit(ids: ModelId[]): Promise<Kit> {
  const kit: Kit = {}
  await Promise.all([...new Set(ids)].map(async (id) => {
    const src = await file(id)
    kit[id] = () => {
      const g = src.clone(true), made = new Map<string, T.Material>()
      g.traverse((o) => {
        const m = o as T.Mesh; if (!m.isMesh) return
        m.castShadow = m.receiveShadow = true; m.geometry = m.geometry.clone()
        const old = m.material as T.MeshStandardMaterial, n = old.name
        if (!made.has(n)) made.set(n, id === 'car' ? old.clone() : n === 'frame' || n === 'trim' ? woodMat([0.8, 0.72, 0.62]) : (common[n] ?? common.white)())
        m.material = made.get(n)!; m.material.name = n
      })
      return g
    }
  }))
  return kit
}
/** Модельдің аты берілген бөлігі */
export const part = (g: T.Object3D, name: string) => { let r: T.Mesh | null = null; g.traverse((o) => { const m = o as T.Mesh; if (m.isMesh && (m.material as T.Material).name === name) r ??= m }); return r as T.Mesh | null }
