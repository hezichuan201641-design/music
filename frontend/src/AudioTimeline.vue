<script setup>
import { onBeforeUnmount, ref } from 'vue'
import { Pause, Play, Volume2, VolumeX } from 'lucide-vue-next'

const props = defineProps({ file: Object, threads: Array, locked: Boolean })
const emit = defineEmits(['locate'])
const range = defineModel()
const audio = ref()
const duration = ref(0)
const position = ref(0)
const playing = ref(false)
const muted = ref(false)
const rate = ref(1)
const problem = ref('')
const active = defineModel('active')
let drag, frame, until, anchor

function clock(ms) {
  return Math.floor(ms / 60000) + ':' + String(Math.floor(ms / 1000) % 60).padStart(2, '0')
}
function percent(ms) {
  return (duration.value ? Math.min(100, 100 * ms / duration.value) : 0) + '%'
}
function span(note) {
  return { left: percent(note.start), width: percent(note.end - note.start) }
}
function metadata() {
  if (Number.isFinite(audio.value.duration)) duration.value = Math.round(audio.value.duration * 1000)
}
function sync() {
  position.value = Math.round(audio.value.currentTime * 1000)
  if (until != null && position.value >= until) {
    audio.value.pause()
    audio.value.currentTime = until / 1000
    until = null
  }
}
function tick() {
  sync()
  if (!audio.value.paused) frame = requestAnimationFrame(tick)
}
function pause() {
  playing.value = false
  cancelAnimationFrame(frame)
}
function seek(ms) {
  until = active.value = null
  audio.value.currentTime = ms / 1000
  position.value = ms
}
async function play(note) {
  problem.value = ''
  if (note) {
    if (!props.locked && note.id) range.value = null
    seek(note.start)
    until = note.end
    active.value = note.id
  } else {
    until = active.value = null
    if (!audio.value.paused) return audio.value.pause()
  }
  try {
    await audio.value.play()
  } catch (e) {
    if (e.name !== 'AbortError') problem.value = '无法播放这段音频，请下载后试听。'
  }
}
function point(event) {
  const { left, width } = event.currentTarget.getBoundingClientRect()
  return Math.round(Math.min(1, Math.max(0, (event.clientX - left) / width)) * duration.value)
}
function down(event) {
  if (!duration.value || event.button !== 0 || drag) return
  event.currentTarget.setPointerCapture(event.pointerId)
  anchor = null
  drag = { id: event.pointerId, x: event.clientX, start: point(event), previous: range.value,
    note: Number(event.target.dataset.note) }
}
function move(event) {
  if (event.pointerId !== drag?.id || props.locked) return
  if (Math.abs(event.clientX - drag.x) < 4 && !drag.moved) return
  drag.moved = true
  audio.value.pause()
  active.value = null
  const end = point(event)
  range.value = end === drag.start ? null : { start: Math.min(drag.start, end), end: Math.max(drag.start, end) }
}
function up(event) {
  if (event.pointerId !== drag?.id) return
  move(event)
  if (drag.moved && range.value) seek(range.value.start)
  else if (drag.note && !props.locked && !drag.moved) {
    range.value = null
    active.value = drag.note
    emit('locate', drag.note)
  } else {
    if (!props.locked) range.value = null
    seek(point(event))
  }
  drag = null
}
function cancelDrag() {
  if (drag) range.value = drag.previous
  drag = null
}
function keys(event) {
  if (!duration.value || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
  event.preventDefault()
  const step = event.altKey ? 100 : 1000
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? duration.value :
    Math.max(0, Math.min(duration.value, position.value + (event.key === 'ArrowLeft' ? -step : step)))
  if (event.shiftKey && !props.locked) {
    audio.value.pause()
    if (!range.value || anchor == null) anchor = position.value
    range.value = next === anchor ? null : { start: Math.min(anchor, next), end: Math.max(anchor, next) }
  } else {
    anchor = null
    if (!props.locked) range.value = null
  }
  seek(next)
}
function speed() {
  rate.value = ({ 0.5: 0.75, 0.75: 1, 1: 1.25, 1.25: 1.5, 1.5: 2, 2: 0.5 })[rate.value]
  audio.value.playbackRate = rate.value
}
onBeforeUnmount(() => {
  audio.value.pause()
  pause()
})
defineExpose({ play })
</script>

<template>
  <audio ref="audio" :src="file.url" preload="metadata" :aria-label="file.name" :muted="muted"
    @durationchange="metadata" @timeupdate="sync" @play="playing=true;tick()" @pause="pause"
    @error="problem='浏览器无法播放此音频，请下载后试听。'"></audio>
  <div class="transport">
    <button class="toggle" :aria-label="playing ? '暂停' : '播放'" @click="play()"><Pause v-if="playing"/><Play v-else/></button>
    <div class="timeline" tabindex="0" role="slider" aria-label="音频进度，拖动或按住 Shift 配合方向键选段"
      aria-valuemin="0" :aria-valuemax="duration" :aria-valuenow="position" :aria-valuetext="clock(position)"
      @pointerdown="down" @pointermove="move" @pointerup="up" @pointercancel="cancelDrag" @lostpointercapture="cancelDrag"
      @keydown="keys" @keydown.space.prevent="play()">
      <div class="rail"><div class="elapsed" :style="{width:percent(position)}"></div></div>
      <span v-for="note in threads" :key="note.id" class="mark" :data-note="note.id" :title="'查看 ' + note.author.name + ' 的批注'"
        :class="{ active: active===note.id }" :style="span(note)"></span>
      <span v-if="range" class="range" :style="span(range)"></span>
      <span class="head" :style="{left:percent(position)}"></span>
    </div>
    <button class="speed" aria-label="切换播放速度" @click="speed">{{ rate }}×</button>
    <button :aria-label="muted ? '取消静音' : '静音'" @click="muted=!muted"><VolumeX v-if="muted"/><Volume2 v-else/></button>
  </div>
  <div class="row wrap hint">
    <small>{{ clock(position) }} / {{ clock(duration) }}</small>
    <small>{{ locked ? '正在编辑批注' : '单击定位 · 拖动选段批注' }}</small>
  </div>
  <p v-if="problem" class="error" role="alert">{{ problem }}</p>
</template>

<style scoped>
audio{display:none}
.transport{display:flex;align-items:center;gap:12px;color:var(--blue);margin-top:10px}
.toggle{width:36px;height:36px;background:var(--blue);color:white;border-radius:50%}
.toggle svg{fill:currentColor;width:16px}
.speed{min-width:40px;font-size:.9rem;font-variant-numeric:tabular-nums}
.timeline{flex:1;position:relative;height:46px;touch-action:pan-y;cursor:crosshair;user-select:none;margin:0 5px}
.timeline>*{position:absolute;pointer-events:none}
.timeline:focus-visible{outline:2px solid #467ba7;border-radius:6px}
.rail,.elapsed{height:6px;border-radius:5px;background:#cddae7}
.rail{top:20px;width:100%}
.elapsed{background:#356795}
.timeline .mark{top:27px;height:17px;min-width:4px;cursor:pointer;pointer-events:auto}
.mark::before{content:"";display:block;margin-top:5px;border-radius:4px;height:4px;background:#d48b42}
.mark.active::before,.mark:hover::before{background:#a3500d;height:6px}
.mark.active::after{content:"";position:absolute;inset:-16px 0 6px;background:#e5954738;pointer-events:none}
.range{top:10px;height:26px;background:#5aa5dc52;border-inline:2px solid #286399}
.head{top:16px;width:14px;height:14px;border-radius:50%;background:#1c507f;border:2px solid white;box-shadow:0 1px 4px #243b5670;transform:translateX(-50%)}
.hint{gap:4px;margin:2px 0 12px}
.hint small{font-size:.8rem;font-variant-numeric:tabular-nums}
@media(max-width:460px){.transport{gap:7px}.toggle{width:32px;height:32px}}
</style>
