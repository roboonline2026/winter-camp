/** 4-күннің екі лабиринті: [x, y, ені, биіктігі], сахна координатасы. Дәліздің ені – 90 қадамға жуық */
export type Wall = [number, number, number, number]
const line = (x1: number, y1: number, x2: number, y2: number): Wall => [(x1 + x2) / 2, (y1 + y2) / 2, Math.abs(x2 - x1) + 10, Math.abs(y2 - y1) + 10]
export const mazes: Wall[][] = [
  [line(-144, -185, -144, 0), line(-144, 0, -48, 0), line(48, -78, 48, 185), line(144, 0, 245, 0)],
  [line(-245, 0, -144, 0), line(-48, -185, -48, 90), line(48, -78, 48, 185), line(144, 90, 245, 90), line(144, -90, 144, 90)],
]
export const START: [number, number] = [-195, -135], DOOR: [number, number] = [195, 130], KEY_AT: [number, number] = [-96, -130]
export const WALL = '#FFC93C'
