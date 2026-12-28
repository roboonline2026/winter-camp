/* Редактор мен сайттың арасындағы көпір. Сайт window.lab арқылы жобаны ашады әрі сақтайды (src/pages/Code.tsx). */
(() => {
  const app = document.getElementById('app'), GUI = window.GUI
  let vm, ready
  const booted = new Promise((ok) => { ready = ok })
  let onChange = () => {}, quiet = true
  GUI.setAppElement(app)
  const state = new GUI.EditorState({ locale: localStorage.getItem('genius-lab-lang') === 'ru' ? 'ru' : 'kk' })
  // Терезе тарылса (мысалы, Zoom үлкейгенде), сахна кішірейіп, блоктарға орын қалады
  let small = false
  const fit = () => { const s = innerWidth < 1200 || innerHeight < 620; if (s !== small) { small = s; state.dispatch(GUI.setStageSize(s ? 'small' : 'large')) } }
  fit(); addEventListener('resize', fit)
  GUI.createStandaloneRoot(state, app).render({
    basePath: '/scratch-editor/vendor/', menuBarHidden: true, canSave: false, canEditTitle: false, backpackVisible: false, projectId: '0',
    onVmInit: (v) => { vm = v }, onProjectLoaded: () => ready(),
  })
  const bytes = async (url) => new Uint8Array(await (await fetch(url)).arrayBuffer())
  const costume = async (c) => {
    const s = vm.runtime.storage, a = s.createAsset(s.AssetType.ImageBitmap, s.DataFormat.PNG, await bytes(c.url), null, true)
    s.builtinHelper._store(s.AssetType.ImageBitmap, s.DataFormat.PNG, a.data, a.assetId)
    return { name: c.name, assetId: a.assetId, md5ext: `${a.assetId}.png`, dataFormat: 'png', bitmapResolution: 2, rotationCenterX: c.w / 2, rotationCenterY: c.h / 2 }
  }
  /** Сайттың бастамасынан (фон мен кейіпкерлер) жаңа жоба құрастырады */
  const build = async (st) => {
    const base = { variables: {}, lists: {}, broadcasts: {}, blocks: {}, comments: {}, currentCostume: 0, sounds: [], volume: 100 }
    const targets = [{ ...base, isStage: true, name: 'Stage', layerOrder: 0, tempo: 60, videoTransparency: 50, videoState: 'on', textToSpeechLanguage: null, costumes: await Promise.all(st.backdrops.map(costume)) }]
    for (const [i, p] of st.sprites.entries()) targets.push({ ...base, isStage: false, name: p.name, layerOrder: i + 1, visible: true, x: p.x, y: p.y, size: p.size, direction: 90, draggable: false, rotationStyle: 'left-right', blocks: p.blocks ?? {}, costumes: await Promise.all(p.costumes.map(costume)) })
    return JSON.stringify({ targets, monitors: [], extensions: [], meta: { semver: '3.0.0', vm: '0.0.0', agent: '' } })
  }
  window.lab = {
    /** data – .sb3 файлы (Blob) немесе бастама. Файл осы терезенің ішінде оқылады: басқа терезенің ArrayBuffer-ін редактор танымайды */
    async open(data, changed) {
      await booted
      quiet = true
      vm.stopAll()
      await vm.loadProject(data.sprites ? await build(data) : await new Response(data).arrayBuffer())
      const first = vm.runtime.targets.find((t) => !t.isStage)
      if (first) vm.setEditingTarget(first.id)
      onChange = changed
      vm.on('PROJECT_CHANGED', () => { if (!quiet) onChange() })
      setTimeout(() => { quiet = false }, 600)
    },
    save: () => vm.saveProjectSb3(),
    /** Сахнадан шығып кеткен спрайтты ортаға қояды: таңдалған спрайтты, ал сахна таңдалса, шетте қалғандардың бәрін */
    home() {
      // Шетінен 4 px асып тұрса да, спрайт сахнадан шыққан болып саналады
      const out = (x) => { const r = x.getBounds(); return !x.visible || !r || r.left < -244 || r.right > 244 || r.bottom < -184 || r.top > 184 }
      const t = vm.editingTarget, list = t && !t.isStage ? [t] : vm.runtime.targets.filter((x) => x.isOriginal && !x.isStage && out(x))
      vm.stopAll()
      for (const x of list) { x.setXY(0, 0, true); x.setVisible(true) }
      vm.emitTargetsUpdate(); vm.runtime.emitProjectChanged(); vm.runtime.requestRedraw()
      return list.length
    },
    picture: () => new Promise((ok) => { vm.renderer.requestSnapshot(ok); vm.renderer.draw() }),
    /** Сабақ қадамы орындалды ма: бағдарламалардың құрылымы (src/content/script.ts) */
    facts() {
      if (quiet || !vm) return null
      const first = (x) => String(Object.values(x.fields)[0]?.value ?? '')
      const node = (b, x) => {
        const n = { op: x.opcode, a: Object.fromEntries(Object.entries(x.fields).map(([k, f]) => [k, String(f.value)])), c: {}, in: [] }
        for (const [k, i] of Object.entries(x.inputs)) {
          const y = i.block && b.getBlock(i.block)
          if (!y) continue
          if (k.startsWith('SUBSTACK')) n.in.push(...list(b, i.block))
          else if (y.shadow) n.a[k] = first(y)
          else n.c[k] = node(b, y)
        }
        return n
      }
      const list = (b, id) => { const out = []; for (let x = b.getBlock(id); x; x = b.getBlock(x.next)) out.push(node(b, x)); return out }
      const real = vm.runtime.targets.filter((t) => t.isOriginal), stage = real.find((t) => t.isStage)
      return { backdrop: stage?.currentCostume ?? 0, sprites: real.filter((t) => !t.isStage).map((t) => ({ x: t.x, costumes: t.getCostumes().length, stacks: t.blocks.getScripts().map((id) => list(t.blocks, id)) })) }
    },
    get vm() { return vm },
  }
})()
