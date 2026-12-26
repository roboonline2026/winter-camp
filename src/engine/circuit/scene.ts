import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { part, woodMat, type Kit, type ModelId } from './models'
import { pinName, unoPins } from './pins'
import type { LabId, Out, PartId, WireSpec } from './types'

const M = (color: string, o: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ color, roughness: 0.65, ...o })
const box = (w: number, h: number, d: number, m: T.Material, x = 0, y = 0, z = 0) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; return b }
const cyl = (r: number, h: number, m: T.Material, x = 0, y = 0, z = 0, r2 = r) => { const b = new T.Mesh(new T.CylinderGeometry(r2, r, h, 28), m); b.position.set(x, y, z); b.castShadow = true; return b }
/** Бетіне жазуы бар жазық тақтайша */
function print(w: number, d: number, px: number, draw: (g: CanvasRenderingContext2D, k: number) => void) {
  const c = document.createElement('canvas'); c.width = w * px; c.height = d * px
  const g = c.getContext('2d')!; g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, px)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8
  const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: t, roughness: 0.7, transparent: true })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true
  return m
}
const gold = M('#D9B45A', { metalness: 0.7, roughness: 0.35 }), steel = M('#C8D0DC', { metalness: 0.75, roughness: 0.3 }), dark = M('#1C2130'), white = M('#F2F5FA')

/** Нағыз 10 мм жарық диоды: жанған кезде ішінен жарқырайды */
class Bulb {
  mat: T.MeshPhysicalMaterial; light: T.PointLight; group: T.Group
  constructor(kit: Kit, private color: string, k: number, id: 'led' | 'rgb' = 'led') {
    this.group = kit[id]!(); this.group.scale.setScalar(k); this.mat = part(this.group, 'lens')!.material as T.MeshPhysicalMaterial
    this.mat.color.set(color); this.mat.emissive.set(color); this.mat.emissiveIntensity = 0; part(this.group, 'lens')!.castShadow = false
    this.light = new T.PointLight(color, 0, 9, 1.6); this.light.position.y = 2.2; this.group.add(this.light); this.set(0)
  }
  /** level: 0 – сөніп тұр, 1 – толық жарық */
  set(level: number, color = this.color) { this.mat.color.set(color).multiplyScalar(0.42 + 0.58 * level); this.mat.emissive.set(color); this.light.color.set(color); this.mat.emissiveIntensity = 0.75 * level; this.mat.opacity = 0.8 + 0.2 * level; this.light.intensity = 9 * level }
}
/** Әр жобаға керек дайын модельдер */
export const needs = (lab: LabId, parts: PartId[]): ModelId[] => ['pin', 'dupont', ...(['traffic', 'crossing', 'parking'].includes(lab) ? ['car' as const] : []), ...parts.flatMap((p): ModelId[] => ({ led: ['led'], traffic: ['led'], button: ['button'], servo: ['sg90', 'horn', 'door'], sonar: ['sr04'], rail: ['bread'], buzzer: ['buzzer'], pot: ['pot'], ldr: ['ldr'], rgb: ['rgb'], pir: ['pir'], dht: ['dht'], display: ['display'] } as Record<PartId, ModelId[]>)[p])]
/** Бөлшектің үстелдегі орны: әдеттегісі және бір жобада бірнеше бөлшек болғандағысы */
const spot: Partial<Record<PartId, [number, number]>> = { led: [0, -6], traffic: [-1, -6], button: [4.6, -5], sonar: [4.4, -8.6], buzzer: [4.6, -5.2], pot: [3.4, -5.4], ldr: [3.6, -5.4], rgb: [0, -6], pir: [-1.4, -6], dht: [3.6, -5.6], display: [-0.8, -6.4] }
const moved: Partial<Record<LabId, Partial<Record<PartId, [number, number]>>>> = {
  bell: { button: [-2, -5.6], buzzer: [2.4, -5.6] }, melody: { buzzer: [0, -5.6] }, dimmer: { led: [-1.8, -6] }, street: { led: [-1.8, -6] }, reaction: { led: [-1.4, -6] },
  parking: { sonar: [-1.8, -5.8], buzzer: [5.2, -4.6] }, thermo: { traffic: [-1.8, -6] }, crossing: { traffic: [-2.6, -6], buzzer: [1.1, -5.2] },
}
const roads: LabId[] = ['traffic', 'crossing'], heroes: LabId[] = ['door', 'auto', 'alarm', 'crossing']
function uno() {
  const g = new T.Group(), teal = M('#0B7A85')
  g.add(box(6.86, 0.16, 5.33, teal, 0, 0.3, 0))
  const face = print(6.86, 5.33, 220, (c, k) => {
    const X = (x: number) => (x + 3.43) * k, Z = (z: number) => (z + 2.665) * k
    c.fillStyle = '#fff'; c.font = `800 ${0.62 * k}px sans-serif`; c.fillText('UNO', X(1.35), Z(-0.85)); c.font = `700 ${0.24 * k}px sans-serif`; c.fillText('R3', X(2.45), Z(-0.8))
    c.font = `800 ${0.2 * k}px sans-serif`
    for (const p of unoPins) { if (p.id === 'NC') continue; c.save(); c.translate(X(p.x), Z(p.z + (p.z < 0 ? 0.44 : -0.72))); c.rotate(-Math.PI / 2); c.fillText(pinName(p.id), 0, 0); c.restore() }
    c.font = `700 ${0.17 * k}px sans-serif`; c.fillText('DIGITAL', X(1.6), Z(-1.45)); c.fillText('POWER', X(-1.35), Z(1.35));  c.fillText('ON', X(2.85), Z(-0.3))
  }); face.position.y = 0.385; g.add(face)
  for (const [a, b] of [['SCL', '8'], ['7', '0'], ['NC', 'VIN'], ['A0', 'A5']]) { const p = unoPins.find((q) => q.id === a)!, q = unoPins.find((r) => r.id === b)!; g.add(box(q.x - p.x + 0.25, 0.75, 0.25, dark, (p.x + q.x) / 2, 0.75, p.z)) }
  for (const p of unoPins) g.add(box(0.1, 0.02, 0.1, M('#5C6478'), p.x, 1.13, p.z))
  g.add(box(1.6, 1.05, 1.2, steel, -3.2, 0.9, -1.35), box(1.4, 1.05, 0.9, dark, -2.9, 0.9, 1.75), box(3.5, 0.32, 0.7, dark, 1.2, 0.56, 0.55), box(1.1, 0.25, 0.42, steel, -0.95, 0.5, 0.15), box(0.55, 0.3, 0.55, steel, -2.9, 0.52, -2.35), cyl(0.16, 0.25, M('#E8483F'), -2.9, 0.7, -2.35))
  for (let i = 0; i < 14; i++) for (const s of [-1, 1]) g.add(box(0.08, 0.2, 0.12, steel, -0.4 + i * 0.246, 0.48, 0.55 + s * 0.39))
  const on = M('#1D5C3E', { emissive: '#37FF8B', emissiveIntensity: 0 }); g.add(box(0.22, 0.12, 0.14, on, 2.45, 0.44, -0.3))
  const cable = new T.Group(); cable.add(box(1.3, 0.7, 0.85, dark, -4.6, 0.9, -1.35))
  cable.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-5.2, 0.9, -1.35], [-6.6, 0.7, -1.3], [-8, 0.15, -0.4], [-11, 0.15, 1.5]].map(([x, y, z]) => new T.Vector3(x, y, z))), 40, 0.16, 10), dark)); g.add(cable)
  return { g, on, cable }
}
/** Модульдің түйіспе аяқтары мен жазуы */
function header(kit: Kit, g: T.Group, names: [string, string][], x: number, z: number, owner: PartId, pins: Map<string, T.Vector3>, at: T.Vector3, gap = 0.5) {
  names.forEach(([id], i) => { const px = x + (i - (names.length - 1) / 2) * gap; const pin = kit.pin!(); pin.position.set(px, 0.2, z); g.add(pin); pins.set(`${owner}.${id}`, new T.Vector3(px, 0.47, z).add(at)) })
  const l = print(names.length * gap + 0.2, 0.42, 160, (c, k) => { c.fillStyle = '#fff'; c.font = `800 ${0.22 * k}px sans-serif`; names.forEach(([, n], i) => c.fillText(n, (0.1 + (i + 0.5) * gap) * k, 0.21 * k)) }); l.position.set(x, 0.23, z + 0.4); g.add(l)
}
export type View = 'all' | 'uno'
export interface SceneApi { setWires: (w: WireSpec[], last?: string) => void; setPower: (on: boolean) => void; setOut: (o: Out) => void; setHero: (at: [number, number]) => void; /** бала өзгерткен сыртқы шама */ setX: (x: number) => void; setPressed: (v: boolean) => void; view: (v: View) => void; /** камераны нақты нүктеге қою: қайда қарайды, қай жақтан */ aim: (t: [number, number, number], from: [number, number, number], now?: boolean) => void; screen: (id: string) => [number, number] | null; near: (x: number, y: number, ids: string[], max: number) => string | null; onFrame: (f: () => void) => void; dispose: () => void }

export function createScene(kit: Kit, el: HTMLElement, lab: LabId, parts: PartId[], heroUrl: string, calm: boolean): SceneApi {
  const r = new T.WebGLRenderer({ antialias: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NeutralToneMapping
  r.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none'; el.append(r.domElement)
  const s = new T.Scene(); s.background = new T.Color('#E6EBF3'); s.fog = new T.Fog('#E6EBF3', 34, 70)
  const pm = new T.PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(), 0.04).texture; s.environment = env; s.environmentIntensity = 0.75; pm.dispose()
  const cam = new T.PerspectiveCamera(38, 1, 0.1, 200), ctl = new OrbitControls(cam, r.domElement)
  ctl.enableDamping = !calm; ctl.maxPolarAngle = 1.45; ctl.minDistance = 5; ctl.maxDistance = 40; ctl.enablePan = false
  const sky = new T.HemisphereLight('#ffffff', '#C9B08A', 0.55); s.add(sky); const sun = new T.DirectionalLight('#fff4dd', 2.4); sun.position.set(-7, 16, 8); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14 }); s.add(sun)
  const table = new T.Mesh(new T.PlaneGeometry(200, 200), woodMat([1.15, 1.28, 1.5], 7, 0.6)); table.rotation.x = -Math.PI / 2; table.receiveShadow = true; s.add(table)
  const board = uno(); s.add(board.g)
  const pins = new Map<string, T.Vector3>(unoPins.filter((p) => p.id !== 'NC').map((p) => [p.id, new T.Vector3(p.x, 1.15, p.z)]))
  const green = new T.MeshPhysicalMaterial({ color: '#0F3F93', roughness: 0.38, clearcoat: 0.5 })
  const at = (p: PartId) => put(...(moved[lab]?.[p] ?? spot[p]!))
  const put = (x: number, z: number) => { const g = new T.Group(); g.position.set(x, 0, z); s.add(g); return g }
  const bulbs: Partial<Record<'led' | 'r' | 'y' | 'g' | 'rgb', Bulb>> = {}, heroAt0: [number, number] = lab === 'alarm' ? [-5, -10.5] : lab === 'crossing' ? [3, -7.4] : [0, -5.2]
  let dial: T.Object3D | null = null, rings: T.Mesh[] = [], digits: ((v: string) => void) | null = null, day = 1, dayTo = 1, turnTo = 0, carTo = 11
  let capY = 0, car: T.Group | null = null, leaf: T.Group | null = null, horn: T.Object3D | null = null, cap: T.Mesh | null = null, hero: T.Mesh | null = null, sound: T.Mesh[] = []

  if (parts.includes('led')) { const g = at('led'); g.add(box(2, 0.2, 2.6, green, 0, 0.1, 0.15)); bulbs.led = new Bulb(kit, '#FFD447', 1.25); bulbs.led.group.position.set(0, 0.2, -0.35); g.add(bulbs.led.group); header(kit, g, [['GND', 'GND'], ['S', 'S']], 0, 0.75, 'led', pins, g.position, 0.65) }
  if (parts.includes('traffic')) {
    const g = at('traffic'); g.add(box(3, 0.2, 2, green, 0, 0.1, 0.5), box(1.9, 5.2, 0.18, green, 0, 2.7, -0.2))
    ;(['r', 'y', 'g'] as const).forEach((k, i) => { const b = new Bulb(kit, ['#FF2A1F', '#FFB400', '#12C45A'][i], 1.3); b.group.rotation.x = Math.PI / 2; b.group.position.set(0, 4.4 - i * 1.5, 0); bulbs[k] = b; g.add(b.group) })
    header(kit, g, [['GND', 'GND'], ['R', 'R'], ['Y', 'Y'], ['G', 'G']], 0, 0.8, 'traffic', pins, g.position, 0.62)
  }
  if (roads.includes(lab)) {
    const road = box(60, 0.04, 3, M('#4A4E57', { roughness: 0.95 }), 0, 0.02, -10); s.add(road); for (let i = -10; i < 11; i++) s.add(box(1.1, 0.05, 0.14, white, i * 2.4, 0.03, -10))
    s.add(box(0.2, 0.06, 2.8, white, 0.6, 0.03, -10)); if (lab === 'crossing') for (let i = 0; i < 6; i++) s.add(box(2.2, 0.055, 0.28, white, 3, 0.03, -11.25 + i * 0.5))
  }
  if (roads.includes(lab) || lab === 'parking') {
    car = new T.Group(); const body = kit.car!(), bb = new T.Box3().setFromObject(body), sz = bb.getSize(new T.Vector3()), k = 4 / Math.max(sz.x, sz.z), mid = bb.getCenter(new T.Vector3()); body.position.set(-mid.x, -bb.min.y, -mid.z); const turn = new T.Group(); turn.add(body); turn.scale.setScalar(k); turn.rotation.y = lab === 'parking' ? -Math.PI / 2 : Math.PI / 2; car.add(turn); if (lab === 'parking') car.position.set(11, 0, -9); else car.position.set(-4.5, 0, -10); s.add(car)
  }
  if (parts.includes('servo')) {
    const z = -9.5, door = kit.door!(); door.scale.set(1.12, 0.87, 1); door.position.set(-1.8, 0, z); s.add(door)
    leaf = new T.Group(); leaf.position.set(-1.8, 0, z); s.add(leaf); door.updateMatrixWorld(true); for (const n of ['leaf', 'glass']) leaf.attach(part(door, n)!)
    leaf.add(cyl(0.13, 0.3, gold, 3.25, 2.6, 0.27).rotateX(Math.PI / 2), box(0.62, 0.13, 0.13, gold, 3.03, 2.6, 0.42))
    // Мотордың білігі төмен қарап, есіктің топсасымен бір сызықта тұрады
    const sv = kit.sg90!(); sv.rotation.x = Math.PI; sv.position.set(-1.8, 8.5, z); s.add(sv, box(2.7, 2.9, 0.07, steel, -2.4, 6.55, z - 0.64), box(2.7, 0.07, 0.75, steel, -2.4, 7.15, z - 0.3))
    horn = new T.Group(); horn.position.set(-1.8, 5.62, z); const arm = kit.horn!(), hb = new T.Box3().setFromObject(arm); arm.position.set(-hb.min.x - 0.4, -hb.min.y, -(hb.min.z + hb.max.z) / 2); horn.add(arm); s.add(horn)
    const g = put(-3.6, -5.6); g.add(box(2.2, 0.2, 1.3, green, 0, 0.1, 0.35)); header(kit, g, [['GND', 'GND'], ['5V', '5V'], ['S', 'S']], 0, 0.3, 'servo', pins, g.position, 0.62)
    ;['#6B4128', '#E8483F', '#FF8A1F'].forEach((c, i) => s.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[-4.1 + i * 0.4, 0.2, -6], [-4.4 + i * 0.12, 0.6, -8], [-3.9 + i * 0.1, 4.5, -9.6], [-3.4, 7.4, z]].map(([x, y, q]) => new T.Vector3(x, y, q))), 40, 0.06, 8), M(c))))
  }
  if (heroes.includes(lab)) {
    const tx = new T.TextureLoader().load(heroUrl, (t) => { const i = t.image as HTMLImageElement, k = i.width / i.height; hero!.scale.set(Math.min(1, k), Math.min(1, k) / k, 1); hero!.position.y = (hero!.scale.y * 3.2) / 2 }); tx.colorSpace = T.SRGBColorSpace
    hero = new T.Mesh(new T.PlaneGeometry(3.2, 3.2), new T.MeshBasicMaterial({ map: tx, transparent: true, alphaTest: 0.05, side: T.DoubleSide, toneMapped: false })); hero.position.set(heroAt0[0], 1.6, heroAt0[1]); s.add(hero)
  }
  if (parts.includes('button')) { const g = at('button'); const b = kit.button!(); b.scale.setScalar(1.25); b.position.set(0, 0.2, -0.3); cap = part(b, 'cap'); capY = cap!.position.y; g.add(box(2, 0.2, 2.6, green, 0, 0.1, 0.15), b); header(kit, g, [['1', '1'], ['2', '2']], 0, 0.8, 'button', pins, g.position, 0.65) }
  if (parts.includes('sonar')) {
    const g = at('sonar'), m = kit.sr04!(), side = lab === 'parking'; m.position.set(side ? 0.2 : 0, 1.62, side ? -3.2 : 0); if (side) { m.rotation.y = Math.PI / 2; g.add(box(1.4, 0.2, 5, green, 0, 0.1, -2.4)) } g.add(m)
    g.add(box(2.8, 0.2, 2.1, green, 0, 0.1, 0.8)); header(kit, g, [['VCC', 'VCC'], ['TRIG', 'TRIG'], ['ECHO', 'ECHO'], ['GND', 'GND']], 0, 1.15, 'sonar', pins, g.position, 0.66)
    sound = [0, 1, 2].map(() => { const m = new T.Mesh(new T.RingGeometry(0.9, 1.02, 40), new T.MeshBasicMaterial({ color: '#1F41BC', transparent: true, side: T.DoubleSide })); m.visible = false; s.add(m); return m })
  }
  if (parts.includes('buzzer')) { const g = at('buzzer'), b = kit.buzzer!(); b.scale.setScalar(1.4); b.position.set(0, 0.2, -0.35); g.add(box(2, 0.2, 2.8, green, 0, 0.1, 0.1), b); header(kit, g, [['GND', 'GND'], ['S', 'S']], 0, 0.9, 'buzzer', pins, g.position, 0.65); rings = [0, 1, 2].map(() => { const m = new T.Mesh(new T.RingGeometry(0.62, 0.7, 40), new T.MeshBasicMaterial({ color: '#7A3FD0', transparent: true, side: T.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; m.position.set(g.position.x, 1.8, g.position.z - 0.35); s.add(m); return m }) }
  if (parts.includes('pot')) { const g = at('pot'), b = kit.pot!(); b.scale.setScalar(1.35); b.position.set(0, 0.45, -0.4); dial = part(b, 'knob'); dial!.add(box(0.07, 0.03, 0.28, white, 0, 2.3, 0.12)); g.add(box(2.4, 0.2, 2.9, green, 0, 0.1, 0.1), b); header(kit, g, [['GND', 'GND'], ['5V', '5V'], ['S', 'S']], 0, 0.95, 'pot', pins, g.position, 0.62) }
  if (parts.includes('ldr')) { const g = at('ldr'), b = kit.ldr!(); b.scale.setScalar(2.4); b.position.set(0, 1, -0.4); g.add(box(2.4, 0.2, 2.8, green, 0, 0.1, 0.1), b); header(kit, g, [['GND', 'GND'], ['VCC', 'VCC'], ['S', 'S']], 0, 0.9, 'ldr', pins, g.position, 0.62) }
  if (parts.includes('rgb')) { const g = at('rgb'); bulbs.rgb = new Bulb(kit, '#F4F4F4', 2.1, 'rgb'); bulbs.rgb.group.position.set(0, 0.5, -0.4); g.add(box(3, 0.2, 2.8, green, 0, 0.1, 0.1), bulbs.rgb.group); header(kit, g, [['GND', 'GND'], ['R', 'R'], ['G', 'G'], ['B', 'B']], 0, 0.9, 'rgb', pins, g.position, 0.62) }
  if (parts.includes('pir')) { const g = at('pir'), b = kit.pir!(); b.rotation.x = -Math.PI / 5; b.position.set(0, 0.9, -0.5); g.add(box(2.6, 0.2, 3.2, green, 0, 0.1, 0.1), b); header(kit, g, [['VCC', 'VCC'], ['OUT', 'OUT'], ['GND', 'GND']], 0, 1.15, 'pir', pins, g.position, 0.66) }
  if (parts.includes('dht')) { const g = at('dht'), b = kit.dht!(); b.rotation.y = Math.PI / 2; b.scale.setScalar(1.25); b.position.set(0, 0.55, -0.4); g.add(box(2.4, 0.2, 2.6, green, 0, 0.1, 0.15), b); header(kit, g, [['VCC', 'VCC'], ['S', 'S'], ['GND', 'GND']], 0, 0.85, 'dht', pins, g.position, 0.62) }
  if (parts.includes('display')) {
    const g = at('display'), d = new T.Group(), c = document.createElement('canvas'); c.width = 640; c.height = 230; const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace
    const f = new T.Mesh(new T.PlaneGeometry(4.85, 1.75), new T.MeshBasicMaterial({ map: tx, toneMapped: false })); f.rotation.x = -Math.PI / 2; f.position.y = 0.835; d.add(kit.display!(), f); d.rotation.x = 0.95; d.position.set(0, 2.9, -1); g.add(box(5.4, 0.2, 3.4, green, 0, 0.1, 0.1), box(4.4, 2.4, 0.4, dark, 0, 1.4, -1.25), d)
    header(kit, g, [['CLK', 'CLK'], ['DIO', 'DIO'], ['VCC', 'VCC'], ['GND', 'GND']], 0, 1.3, 'display', pins, g.position, 0.66)
    // Жеті сызықты цифрлар: a b c d e f g
    const seg: Record<string, string> = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' }
    digits = (v) => {
      const q = c.getContext('2d')!; q.fillStyle = '#0D0E12'; q.fillRect(0, 0, 640, 230); const w = v.slice(-4).padStart(4)
      for (let i = 0; i < 4; i++) { const x = 42 + i * 150, y = 28; for (const [n, a, b, h] of [['a', 12, 0, 1], ['g', 12, 80, 1], ['d', 12, 160, 1], ['f', 0, 12, 0], ['b', 92, 12, 0], ['e', 0, 92, 0], ['c', 92, 92, 0]] as const) { q.fillStyle = seg[w[i]]?.includes(n) ? '#FF3524' : '#2A1210'; q.fillRect(x + a, y + b, h ? 78 : 14, h ? 14 : 66) } }
      tx.needsUpdate = true
    }; digits('')
  }
  if (parts.includes('rail')) {
    const g = put(7, -0.2); g.rotation.y = Math.PI / 2; g.add(kit.bread!())
    const step = 0.254, col = (i: number) => (i - 14.5) * step
    // Тесіктер мен сызықтар: сынақ тақтасының өлшемі бойынша
    const l = print(8.5, 5.5, 150, (c, k) => {
      const X = (x: number) => (x + 4.25) * k, Z = (z: number) => (z + 2.75) * k, hole = (x: number, z: number) => { c.fillStyle = '#B9B8B2'; c.fillRect(X(x) - 0.07 * k, Z(z) - 0.07 * k, 0.14 * k, 0.14 * k); c.fillStyle = '#2B2C30'; c.fillRect(X(x) - 0.05 * k, Z(z) - 0.05 * k, 0.1 * k, 0.1 * k) }
      for (let i = 0; i < 30; i++) for (let j = 0; j < 5; j++) for (const q of [-1, 1]) hole(col(i), q * (0.38 + j * step))
      for (const q of [-1, 1]) { for (let i = 0; i < 30; i++) if (i % 6 !== 5) { hole(col(i), q * 2.12); hole(col(i), q * 2.12 + step) } }
      for (const [z, f] of [[-2.32, '#DE2F26'], [-1.68, '#1F41BC'], [1.94, '#DE2F26'], [2.56, '#1F41BC']] as const) { c.fillStyle = f; c.fillRect(X(-3.9), Z(z) - 0.02 * k, 7.8 * k, 0.045 * k) }
      c.fillStyle = '#DE2F26'; c.font = `900 ${0.42 * k}px sans-serif`; c.fillText('+', X(4.05), Z(-2.12)); c.fillStyle = '#8A8A84'; c.font = `700 ${0.17 * k}px sans-serif`; 'abcdefghij'.split('').forEach((n, j) => c.fillText(n, X(4.05), Z(j < 5 ? -0.38 - (4 - j) * step : 0.38 + (j - 5) * step)))
    }); l.position.y = 0.985; g.add(l); g.updateMatrixWorld(true)
    ;[21, 16, 10, 4].forEach((i, n) => pins.set(`rail.${n + 1}`, g.localToWorld(new T.Vector3(col(i), 0.99, -2.12))))
  }

  const wires = new T.Group(); s.add(wires); const sockets = new Set(unoPins.map((p) => p.id)); let grow: { m: T.Mesh; n: number } | null = null
  let want: Out | null = null, heroTo = heroAt0, frame = () => {}, W = 1, H = 1
  const size = () => { W = el.clientWidth || 1; H = el.clientHeight || 1; r.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix() }
  const ro = new ResizeObserver(() => { size(); if (!free && !fixed) view(mode, true) }); let fixed = false; let free = false, mode: View = 'all', goal: { p: T.Vector3; t: T.Vector3 } | null = null
  ctl.addEventListener('start', () => { free = true; goal = null })
  const view = (v: View, now = false) => {
    mode = v; free = false; fixed = false
    const tall = lab === 'door' || lab === 'auto', k = Math.max(1, (v === 'all' ? 1.35 : 1.5) / cam.aspect), t = v === 'all' ? new T.Vector3(parts.includes('rail') ? 2.3 : lab === 'parking' ? 1.6 : 0.3, tall ? 2.9 : roads.includes(lab) || lab === 'alarm' ? 1.5 : 0.6, tall ? -4 : -3.6) : new T.Vector3(parts.includes('rail') ? 1 : 0, 0.4, 0), d = (v === 'all' ? new T.Vector3(tall ? 2.5 : 1, tall ? 10.5 : 10, tall ? (parts.includes('rail') ? 20 : 17.5) : roads.includes(lab) || lab === 'alarm' ? 15.5 : lab === 'parking' ? 14.5 : 13.5) : new T.Vector3(0, 9.4, 3.2)).multiplyScalar(k)
    goal = { p: t.clone().add(d), t }; if (now || calm) { cam.position.copy(goal.p); ctl.target.copy(t); goal = null }
  }
  const aim: SceneApi['aim'] = (t, from, now) => { fixed = true; const q = new T.Vector3(...t); goal = { p: q.clone().add(new T.Vector3(...from)), t: q }; if (now || calm) { cam.position.copy(goal.p); ctl.target.copy(q); goal = null } }
  size(); view('all', true); ro.observe(el)
  const v = new T.Vector3(), screen = (id: string): [number, number] | null => { const p = pins.get(id); if (!p) return null; v.copy(p).project(cam); return v.z > 1 ? null : [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H] }
  let last = performance.now(), raf = 0
  const loop = (n: number) => {
    const dt = Math.min(0.1, (n - last) / 1000), e = calm ? 1 : 1 - Math.exp(-dt * 6); last = n
    if (goal) { cam.position.lerp(goal.p, e); ctl.target.lerp(goal.t, e); if (cam.position.distanceTo(goal.p) < 0.03) goal = null }
    if (grow) { grow.n = Math.min(1, grow.n + dt * 2.4); const g = grow.m.geometry; g.setDrawRange(0, Math.floor((g.index!.count * (calm ? 1 : grow.n)) / 60) * 60); if (grow.n >= 1) { g.setDrawRange(0, Infinity); grow = null } }
    if (leaf) { const a = T.MathUtils.degToRad(want?.angle ?? 0); leaf.rotation.y += (-a - leaf.rotation.y) * e; horn!.rotation.y = leaf.rotation.y }
    if (hero) { const q = calm ? 1 : 1 - Math.exp(-dt * (lab === 'door' || lab === 'auto' ? 3.5 : 9)); hero.position.x += (heroTo[0] - hero.position.x) * q; hero.position.z += (heroTo[1] - hero.position.z) * q }
    if (dial) dial.rotation.y += (turnTo - dial.rotation.y) * e
    if (Math.abs(dayTo - day) > 0.004) { day += (dayTo - day) * e; if (Math.abs(dayTo - day) <= 0.004) day = dayTo; const k = 0.1 + 0.9 * day; sun.intensity = 2.4 * k * k; sky.intensity = 0.55 * k; s.environmentIntensity = 0.75 * k; (s.background as T.Color).set('#1B2445').lerp(new T.Color('#E6EBF3'), day); s.fog!.color.copy(s.background as T.Color) }
    rings.forEach((m, i) => { const k = (n / 700 + i / 3) % 1; m.visible = !!want?.tone; m.scale.setScalar(1 + k * 1.6); m.position.y = 1.8 + k * 0.8; (m.material as T.MeshBasicMaterial).opacity = 0.8 * (1 - k) })
    if (car && lab === 'parking') car.position.x += (carTo - car.position.x) * e
    else if (car) { if (want?.g || car.position.x > -2) car.position.x += dt * 5.5; if (car.position.x > 17) car.position.x = -17; else if (!want?.g && car.position.x < -4.5) car.position.x = Math.min(-4.5, car.position.x + dt * 5.5) }
    sound.forEach((m, i) => { m.visible = !!want && !calm; const k = ((n / 1100 + i / 3) % 1); if (lab === 'parking') { m.rotation.y = Math.PI / 2; m.position.set(-0.2 + k * (carTo - 1.8), 1.6, -9) } else m.position.set(3.2 - k * 3, 1.6, -7.8 + k * (heroTo[1] + 7.8)); m.scale.setScalar(0.5 + k * 0.7); (m.material as T.MeshBasicMaterial).opacity = 0.55 * (1 - k) })
    ctl.update(); r.render(s, cam); frame(); raf = requestAnimationFrame(loop)
  }
  raf = requestAnimationFrame(loop)
  return {
    setWires: (list, lastId) => {
      wires.traverse((c) => { const m = c as T.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as T.Material).dispose() } }); wires.clear(); grow = null
      list.forEach((w, i) => {
        const tip = (id: string) => { const p = pins.get(id)!, d = kit.dupont!(); d.position.copy(p); wires.add(d); const q = part(d, 'pin'); if (q && (sockets.has(id) || id.startsWith('rail'))) q.position.y -= 0.12; return p.clone().setY(p.y + 1.15) }, a = tip(w.from), b = tip(w.to[0]), h = 1.6 + a.distanceTo(b) * 0.16 + (i % 4) * 0.22, mid = (k: number, y: number) => a.clone().lerp(b, k).setY(y)
        const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([a, a.clone().setY(a.y + 0.7), mid(0.3, h + 0.5), mid(0.72, h + 0.7), b.clone().setY(b.y + 0.8), b]), 60, 0.07, 10), new T.MeshPhysicalMaterial({ color: w.color, roughness: 0.42, clearcoat: 0.4 })); m.castShadow = true; wires.add(m)
        if (w.id === lastId) { grow = { m, n: 0 }; m.geometry.setDrawRange(0, 0) }
      })
    },
    setPower: (on) => { board.on.emissiveIntensity = on ? 2.5 : 0; board.cable.position.x = on ? 0 : -2.2; if (!on) want = null },
    setOut: (o) => { want = o; bulbs.led?.set(o.led); bulbs.r?.set(+o.r); bulbs.y?.set(+o.y); bulbs.g?.set(+o.g); digits?.(o.text)
      if (bulbs.rgb) { const m = Math.max(...o.rgb); bulbs.rgb.set(m / 255, m ? `rgb(${o.rgb.map((v) => Math.round((v / m) * 255)).join(',')})` : '#F4F4F4') }
    },
    setHero: (p) => { heroTo = p }, setX: (x) => { if (lab === 'street') dayTo = x / 100; if (lab === 'dimmer') turnTo = 2.3 - (x / 100) * 4.6; if (lab === 'parking') carTo = 2.6 + ((x - 10) / 140) * 6.4 }, setPressed: (on) => { if (cap) cap.position.y = capY - (on ? 0.12 : 0) }, view, aim, screen,
    near: (x, y, ids, max) => { let best: string | null = null, m = max; for (const id of ids) { const p = screen(id); if (!p) continue; const d = Math.hypot(p[0] - x, p[1] - y); if (d < m) { m = d; best = id } } return best },
    onFrame: (f) => { frame = f },
    dispose: () => { cancelAnimationFrame(raf); ro.disconnect(); ctl.dispose(); s.traverse((o) => { const m = o as T.Mesh; if (!m.isMesh) return; m.geometry.dispose(); for (const q of [m.material].flat()) { (q as T.MeshStandardMaterial).map?.dispose(); q.dispose() } }); env.dispose(); r.dispose(); r.forceContextLoss(); r.domElement.remove() },
  }
}
