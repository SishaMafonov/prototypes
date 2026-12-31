import piazza from './assets/audio/piazza.mp3'
import breakbeat from './assets/audio/breakbeat.mp3'
import trattoria from './assets/audio/trattoria.mp3'
import bell from './assets/audio/bell.mp3'
import chomp from './assets/audio/chomp.mp3'
import cry from './assets/audio/cry.mp3'
import whimper from './assets/audio/whimper.mp3'
import drum from './assets/audio/drum.mp3'
import fanfare from './assets/audio/fanfare.mp3'
import pop from './assets/audio/pop.mp3'
import pour from './assets/audio/pour.mp3'
import splat from './assets/audio/splat.mp3'

const effects = { bell, chomp, cry, whimper, drum, fanfare, pop, pour, splat }
type Effect = keyof typeof effects
type Music = 'bakery' | 'creamy' | 'codeBrown' | 'bonus'
type Channel = { source: AudioBufferSourceNode, gain: GainNode }
const clips = new Map<Effect, AudioBuffer>()
const active = new Set<Channel>()
const preference = 'twerkshop.sound'
let context: AudioContext | undefined
let output: DynamicsCompressorNode
let enabled = true
let scene: Music = 'bakery'
let celebrating = false
let guitar: Channel | undefined
let drums: Channel | undefined
let dining: Channel | undefined
let bonusTrack: Promise<AudioBuffer | undefined> | undefined

function channel(ctx: AudioContext, buffer: AudioBuffer, volume: number, rate: number) {
  const source = ctx.createBufferSource()
  source.buffer = buffer
  source.playbackRate.value = rate
  const gain = ctx.createGain()
  gain.gain.value = volume
  source.connect(gain).connect(output)
  return { source, gain }
}

export function play(effect: Effect, volume: number, rate = 1, offset = 0) {
  const clip = clips.get(effect)
  if (!enabled || document.hidden || !clip || context?.state !== 'running') return
  const voice = channel(context, clip, volume, rate)
  active.add(voice)
  voice.source.onended = () => active.delete(voice)
  voice.source.start(0, offset)
}

function silenceEffects(fade = false) {
  for (const { source, gain } of active) {
    const now = source.context.currentTime
    if (fade) gain.gain.setTargetAtTime(0, now, .004)
    source.stop(fade ? now + .025 : now)
  }
  active.clear()
}

// The two 96 BPM parts start at the same sample and change speed together.
// Bring the backbeat up wherever the current guitar bar happens to be.
function mix() {
  if (!context) return
  const now = context.currentTime
  const bakery = !dining || scene !== 'bonus'
  const speed = scene === 'creamy' ? 1.09 : 1
  const duck = celebrating ? .12 : 1
  for (const part of [guitar, drums]) part?.source.playbackRate.setTargetAtTime(speed, now, .22)
  guitar?.gain.gain.setTargetAtTime(bakery ? (scene === 'creamy' ? .52 : .34) * duck : 0, now, .09)
  drums?.gain.gain.setTargetAtTime(scene === 'codeBrown' ? .44 : 0, now, .07)
  dining?.gain.gain.setTargetAtTime(bakery ? 0 : .29 * duck, now, .1)
}

export function music(next: Music) {
  scene = next
  if (next === 'bonus') void prepareBonusMusic()
  mix()
  if (dining && next !== 'bonus') {
    dining.source.stop(dining.source.context.currentTime + .6)
    dining = undefined
  }
}

export function bigWinMix(on: boolean) {
  celebrating = on
  if (!on) silenceEffects(true)
  mix()
}

async function load(ctx: AudioContext, url: string) {
  try {
    const response = await fetch(url)
    if (!response.ok) return
    return await ctx.decodeAudioData(await response.arrayBuffer())
  } catch {
    // Missing audio must never interrupt a round or hold up the first spin.
    return undefined
  }
}

function loop(ctx: AudioContext, buffer: AudioBuffer, at: number) {
  const part = channel(ctx, buffer, 0, 1)
  part.source.loop = true
  part.source.start(at)
  return part
}

// Fetch the second score only on a trigger. The entry dialog gives it a
// head start, but the bonus always starts on the first beat after Continue.
export async function prepareBonusMusic() {
  if (!context || !enabled) return
  const bonus = await (bonusTrack ??= load(context, trattoria))
  if (!bonus || scene !== 'bonus' || dining) return
  dining = loop(context, bonus, context.currentTime)
  mix()
}

async function loadMusic(ctx: AudioContext) {
  const [base, beat] = await Promise.all([load(ctx, piazza), load(ctx, breakbeat)])
  const start = ctx.currentTime + .025
  if (base) guitar = loop(ctx, base, start)
  if (beat) drums = loop(ctx, beat, start)
  mix()
}

function updateControls() {
  for (const button of document.querySelectorAll<HTMLButtonElement>('.sound-toggle')) {
    button.setAttribute('aria-pressed', String(enabled))
  }
}

function syncPlayback() {
  if (!context) return
  if (document.hidden || !enabled) {
    silenceEffects()
    void context.suspend().catch(() => {})
  } else {
    void context.resume().catch(() => {})
    if (scene === 'bonus' && !dining) void prepareBonusMusic()
  }
}

export function setupAudio() {
  try { enabled = localStorage.getItem(preference) !== 'off' } catch { /* Storage is optional. */ }
  updateControls()
  const controls = document.querySelectorAll<HTMLButtonElement>('.sound-toggle')
  const unavailable = () => {
    enabled = false
    for (const button of controls) button.hidden = true
  }
  if (typeof AudioContext === 'undefined') return unavailable()

  // Native button clicks cover mouse, touch and keyboard activation. A click
  // on the mute button itself must never start a moment of audible playback.
  document.addEventListener('click', event => {
    if (event.target instanceof Element && event.target.closest('.sound-toggle')) {
      enabled = !enabled
      try { localStorage.setItem(preference, enabled ? 'on' : 'off') } catch { /* Session only. */ }
      updateControls()
    }
    if (enabled && !context) {
      try {
        context = new AudioContext()
        output = context.createDynamicsCompressor()
        output.threshold.value = -6
        output.knee.value = 6
        output.ratio.value = 8
        output.connect(context.destination)
        for (const key of Object.keys(effects) as Effect[]) {
          void load(context, effects[key]).then(buffer => {
            if (buffer) clips.set(key, buffer)
          })
        }
        void loadMusic(context)
      } catch {
        unavailable()
        return
      }
    }
    syncPlayback()
  }, true)
  document.addEventListener('visibilitychange', syncPlayback)
}
