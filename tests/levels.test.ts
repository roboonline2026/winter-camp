import { describe, expect, it } from 'vitest'
import { levelFor, levels } from '@/content/levels'
import { buildWorld } from '@/engine/program/world'
import { solve } from '@/engine/program/solve'
import { run } from '@/engine/program/run'
import { diagnose } from '@/engine/program/diagnose'
import { countBlocks, hasType, parse } from '@/engine/program/blocks'
import type { Block } from '@/engine/program/types'

const toProgram = (cmds: string[]): Block[] => cmds.map((c, i) => ({ id: `s${i}`, type: c as 'forward' }))

describe('40 деңгей', () => {
  it('саны мен нөмірлері дұрыс, карталары бірегей', () => {
    expect(levels.map((l) => l.id)).toEqual(Array.from({ length: 40 }, (_, i) => i + 1))
    expect(new Set(levels.map((l) => l.map.join('/') + l.dir)).size).toBe(40)
    expect(new Set(levels.map((l) => l.goal)).size).toBe(40)
  })
  for (const age of ['7-9', '10-11', '12-13'] as const)
    for (const base of levels)
      it(`${age}: №${base.id} ${base.title}`, () => {
        const l = levelFor(base, age)
        expect(new Set(l.map.map((r) => r.length)).size).toBe(1)
        const w = buildWorld(l)
        expect(w.start.x).toBeGreaterThanOrEqual(0)
        const path = solve(w)
        expect(path, 'шешімі бар').not.toBeNull()
        const program = l.solution ? parse(l.solution) : toProgram(path!)
        expect(run(w, program).outcome).toBe('win')
        if (l.maxBlocks) expect(countBlocks(program)).toBeLessThanOrEqual(l.maxBlocks)
        if (l.needLoop) {
          expect(hasType(program, 'repeat')).toBe(true)
          expect(path!.length, 'циклсыз шекке сыймайды').toBeGreaterThan(l.maxBlocks!)
        }
        if (l.starter) {
          const p = parse(l.starter), r = run(w, p)
          expect(r.outcome).not.toBe('win')
          expect(diagnose(w, p, r).text.length).toBeGreaterThan(10)
        }
        for (const b of program.filter((b) => b.type !== 'repeat')) expect(l.blocks).toContain(b.type)
      })
})
