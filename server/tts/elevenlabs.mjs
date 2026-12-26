/**
 * ElevenLabs провайдері. Тек серверде не скриптте орындалады, кілт браузерге ешқашан жетпейді.
 * Ескерту: кілтсіз жазылған, нақты API-мен әлі сыналмаған. Қолданар алдында модель мен
 * қазақ тілін қолдайтынын ElevenLabs құжатынан тексеріңіз.
 */
export function elevenlabs(env = process.env) {
  const { ELEVENLABS_API_KEY: key, ELEVENLABS_VOICE_ID: voice, ELEVENLABS_MODEL: model = 'eleven_v3' } = env
  if (!key || !voice) throw new Error('ELEVENLABS_API_KEY және ELEVENLABS_VOICE_ID .env файлында болуы керек')
  return {
    name: 'elevenlabs',
    /** @param {string} text @returns {Promise<Buffer>} mp3 */
    async speak(text) {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}`, {
        method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' }, body: JSON.stringify({ text, model_id: model }),
      })
      if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${(await r.text()).slice(0, 200)}`)
      return Buffer.from(await r.arrayBuffer())
    },
  }
}
