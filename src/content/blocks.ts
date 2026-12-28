/** Scratch блоктарының қысқа жазылуы. Бір жазудан сурет, дайын бағдарлама және тексеру шығады */
export type Rep = { r: 'rand' | 'eq' | 'touch' | 'var'; a: (number | string | Rep)[] }
export type Val = number | string | Rep
export type Op = 'flag' | 'key' | 'onbg' | 'move' | 'dx' | 'dy' | 'goto' | 'glide' | 'say' | 'costume' | 'wear' | 'show' | 'hide' | 'nextbg' | 'bg' | 'wait' | 'repeat' | 'forever' | 'if' | 'stop' | 'set' | 'add'
export type Blk = [Op, ...(Val | Blk[])[]]
export const rand = (a: number, b: number): Rep => ({ r: 'rand', a: [a, b] }), eq = (a: Val, b: number): Rep => ({ r: 'eq', a: [a, b] }), touch = (s: string): Rep => ({ r: 'touch', a: [s] }), val = (s: string): Rep => ({ r: 'var', a: [s] })

/** n – сан, s – мәтін, c – шарт, f – өріс, v – айнымалы, b – фон не костюм мәзірі */
type Arg = [kind: 'n' | 's' | 'c' | 'f' | 'v' | 'b', name: string]
export const OPS: Record<Op, [string, ...Arg[]]> = {
  flag: ['event_whenflagclicked'], key: ['event_whenkeypressed', ['f', 'KEY_OPTION']], onbg: ['event_whenbackdropswitchesto', ['f', 'BACKDROP']],
  move: ['motion_movesteps', ['n', 'STEPS']], dx: ['motion_changexby', ['n', 'DX']], dy: ['motion_changeyby', ['n', 'DY']], goto: ['motion_gotoxy', ['n', 'X'], ['n', 'Y']], glide: ['motion_glidesecstoxy', ['n', 'SECS'], ['n', 'X'], ['n', 'Y']],
  say: ['looks_sayforsecs', ['s', 'MESSAGE'], ['n', 'SECS']], costume: ['looks_nextcostume'], wear: ['looks_switchcostumeto', ['b', 'COSTUME']], show: ['looks_show'], hide: ['looks_hide'], nextbg: ['looks_nextbackdrop'], bg: ['looks_switchbackdropto', ['b', 'BACKDROP']],
  wait: ['control_wait', ['n', 'DURATION']], repeat: ['control_repeat', ['n', 'TIMES']], forever: ['control_forever'], if: ['control_if', ['c', 'CONDITION']], stop: ['control_stop'],
  set: ['data_setvariableto', ['v', 'VARIABLE'], ['s', 'VALUE']], add: ['data_changevariableby', ['v', 'VARIABLE'], ['n', 'VALUE']],
}
export const REPS: Record<Exclude<Rep['r'], 'var'>, [string, ...string[]]> = { rand: ['operator_random', 'FROM', 'TO'], eq: ['operator_equals', 'OPERAND1', 'OPERAND2'], touch: ['sensing_touchingobject'] }
export const bodyOf = (b: Blk): Blk[] | null => { const l = b[b.length - 1]; return Array.isArray(l) ? l : null }

/** Scratch файлының (.sb3) блоктары */
export function toSb3(stacks: Blk[][]): { blocks: Record<string, unknown>; vars: string[] } {
  const blocks: Record<string, any> = {}, vars = new Set<string>(); let k = 0 // eslint-disable-line
  const add = (opcode: string, parent: string | null, top = false) => { const id = `g${k++}`; blocks[id] = { opcode, next: null, parent, inputs: {}, fields: {}, shadow: false, topLevel: top, ...(top ? { x: 30, y: 30 } : {}) }; return id }
  const input = (v: Val, owner: string, kind: number): unknown => {
    if (typeof v !== 'object') return [1, [kind, `${v}`]]
    if (v.r === 'var') { vars.add(`${v.a[0]}`); return [3, [12, v.a[0], `v-${v.a[0]}`], [kind, '0']] }
    const [op, ...names] = REPS[v.r], id = add(op, owner)
    if (v.r === 'touch') { const m = add('sensing_touchingobjectmenu', id); blocks[m].shadow = true; blocks[m].fields.TOUCHINGOBJECTMENU = [v.a[0], null]; blocks[id].inputs.TOUCHINGOBJECTMENU = [1, m] }
    else names.forEach((n, i) => { blocks[id].inputs[n] = input(v.a[i], id, v.r === 'rand' ? 4 : 10) })
    return v.r === 'eq' || v.r === 'touch' ? [2, id] : [3, id, [kind, '0']]
  }
  const chain = (list: Blk[], parent: string | null): string | null => {
    let first: string | null = null, prev: string | null = null
    for (const b of list) {
      const [op, ...args] = OPS[b[0]], id = add(op, prev ?? parent, !prev && !parent), x = blocks[id], body = bodyOf(b)
      if (prev) blocks[prev].next = id; else first = id
      args.forEach(([kind, name], i) => {
        const v = b[i + 1] as Val
        if (kind === 'f') x.fields[name] = [v, null]
        else if (kind === 'v') { vars.add(v as string); x.fields[name] = [v, `v-${v as string}`] }
        else if (kind === 'b') { const m = add(name === 'COSTUME' ? 'looks_costume' : 'looks_backdrops', id); blocks[m].shadow = true; blocks[m].fields[name] = [v, null]; x.inputs[name] = [1, m] }
        else x.inputs[name] = input(v, id, kind === 's' ? 10 : 4)
      })
      if (b[0] === 'stop') { x.fields.STOP_OPTION = ['all', null]; x.mutation = { tagName: 'mutation', children: [], hasnext: 'false' } }
      if (body?.length) x.inputs.SUBSTACK = [2, chain(body, id)]
      prev = id
    }
    return first
  }
  stacks.forEach((s, i) => { const id = chain(s, null); if (id) { blocks[id].x = 30 + (i % 2) * 330; blocks[id].y = 30 + Math.floor(i / 2) * 330 } })
  return { blocks, vars: [...vars] }
}
/** Бір тізімде бірнеше бағдарлама болса, әрқайсысы өз оқиғасынан басталады */
export const stacksOf = (l: Blk[]) => l.reduce<Blk[][]>((a, b) => { if (!a.length || HATS.has(b[0])) a.push([b]); else a[a.length - 1].push(b); return a }, [])
export const HATS: ReadonlySet<Op> = new Set<Op>(['flag', 'key', 'onbg'])
