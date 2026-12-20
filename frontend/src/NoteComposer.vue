<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Keyboard, Mic, Paperclip, Send, Trash2 } from 'lucide-vue-next'

defineProps({ reply: Boolean, sending: Boolean })
const emit = defineEmits(['send', 'cancel', 'quiet'])
const speech = ref(false)
const text = ref('')
const voice = ref(null)
const preview = ref('')
const warning = ref('')
const state = ref('')
const seconds = ref(0)
const discard = ref(false)
const supported = !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder)
let recorder, timer, originY, pointer
let attempt = 0

watch(voice, (file, _, cleanup) => {
  const url = file ? URL.createObjectURL(file) : ''
  preview.value = url
  cleanup(() => URL.revokeObjectURL(url))
})
function choose(file) {
  warning.value = ''
  if (!file?.size || file.size > 10 * 1024 ** 2) {
    warning.value = '请选择非空且不超过 10 MB 的语音文件。'
    return
  }
  voice.value = file
}
function stop(cancel = false) {
  if (cancel || state.value === 'pending') attempt++
  if (!cancel && state.value === 'pending') warning.value = '授权后请再次按住说话。'
  clearInterval(timer)
  if (recorder?.state === 'recording') recorder.stop()
  recorder?.stream.getTracks().forEach(track => track.stop())
  state.value = ''
  discard.value = false
  pointer = null
}
async function start() {
  const id = ++attempt
  emit('quiet')
  warning.value = ''
  state.value = 'pending'
  let stream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    if (attempt !== id) {
      stream.getTracks().forEach(track => track.stop())
      return
    }
    recorder = new MediaRecorder(stream)
    const chunks = []
    const started = performance.now()
    recorder.ondataavailable = event => chunks.push(event.data)
    recorder.onstop = event => {
      if (attempt !== id) return
      const type = event.target.mimeType
      const ext = type.includes('mp4') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm'
      choose(new File(chunks, '语音.' + ext, { type }))
    }
    recorder.onerror = () => {
      if (attempt === id) {
        stop(true)
        warning.value = '录音中断，请重试。'
      }
    }
    recorder.start()
    seconds.value = 0
    state.value = 'recording'
    timer = setInterval(() => {
      const elapsed = performance.now() - started
      seconds.value = Math.floor(elapsed / 1000)
      // Leave headroom for the last encoded packet before the server's 60 s limit.
      if (elapsed >= 59700) stop(discard.value)
    }, 100)
  } catch {
    stream?.getTracks().forEach(track => track.stop())
    if (attempt === id) {
      stop(true)
      warning.value = '无法使用麦克风，请检查浏览器权限或选择语音文件。'
    }
  }
}
function hold(event) {
  if (event.button !== 0 || state.value) return
  event.currentTarget.setPointerCapture(event.pointerId)
  pointer = event.pointerId
  originY = event.clientY
  start()
}
function send() {
  emit('send', speech.value ? { voice: voice.value } : { content: text.value.trim() })
}
function hidden() {
  if (document.hidden && state.value) stop(true)
}
onMounted(() => document.addEventListener('visibilitychange', hidden))
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', hidden)
  stop(true)
})
</script>

<template>
  <form class="composer" @submit.prevent="send">
    <div class="row">
      <div class="actions">
        <button type="button" :aria-pressed="!speech" :disabled="!!state || sending" @click="speech=false"><Keyboard/>文字</button>
        <button type="button" :aria-pressed="speech" :disabled="!!state || sending" @click="speech=true"><Mic/>语音</button>
      </div>
      <button type="button" class="link" :disabled="sending" @click="emit('cancel')">取消</button>
    </div>
    <textarea v-if="!speech" v-model="text" :aria-label="reply ? '回复内容' : '批注内容'" rows="2" maxlength="4000"
      :placeholder="reply ? '写下你的回复…' : '写下对这段演奏的想法…'" :disabled="sending" required></textarea>
    <div v-else-if="voice" class="row">
      <audio controls :src="preview" aria-label="试听语音"></audio>
      <button class="icon" aria-label="丢弃语音" type="button" :disabled="sending" @click="voice=null"><Trash2/></button>
    </div>
    <template v-else>
      <button v-if="supported" class="hold" type="button" :class="{ live: state, discard }"
        @contextmenu.prevent @pointerdown="hold" @pointermove="pointer === $event.pointerId && (discard=originY-$event.clientY>40)"
        @pointerup="pointer === $event.pointerId && stop(discard)" @pointercancel="pointer === $event.pointerId && stop(true)"
        @lostpointercapture="pointer === $event.pointerId && stop(true)"
        @click="$event.detail===0 && (state ? stop() : start())">
        <Mic/>{{ state === 'pending' ? '等待麦克风授权…' : state ? (discard ? '松开取消' : '录音中 · ' + seconds + ' 秒，松开试听') : '按住说话' }}
      </button>
      <small v-else>录音需要支持麦克风的浏览器和 HTTPS 或本机地址，也可以选择语音文件。</small>
      <div class="row wrap">
        <small>{{ supported ? '上滑取消 · ' : '' }}最长 60 秒 · 10 MB</small>
        <label class="link" v-if="!state"><Paperclip/>选择语音文件<input type="file" accept="audio/*" @change="choose($event.target.files[0])"></label>
      </div>
      <p class="error" role="alert" v-if="warning">{{ warning }}</p>
    </template>
    <button class="primary end" :disabled="sending || (speech ? !voice : !text.trim())"><Send/>{{ reply ? '发送回复' : '发送批注' }}</button>
  </form>
</template>

<style scoped>
.composer{display:flex;flex-direction:column;gap:12px;padding:14px;border-radius:10px;background:white;border:1px solid #bbd1e6}
.actions{gap:6px}
.actions button,.hold{color:var(--muted);font-size:.91rem;gap:6px;padding:7px 10px;border-radius:7px}
.actions [aria-pressed=true]{background:#e7f0fa;color:var(--blue);font-weight:600}
textarea,audio,.error{margin:0;min-width:0}
.hold{background:#e6f4f0;color:#186553;min-height:56px;touch-action:none;user-select:none;-webkit-touch-callout:none;font-size:1rem;font-weight:600}
.live{background:#206f60;color:white}
.discard{background:#b74736}
label{position:relative;cursor:pointer}
label:focus-within{outline:2px solid var(--blue)}
input{position:absolute;inset:0;opacity:0;min-height:0;margin:0;padding:0;cursor:pointer}
.primary{min-height:38px;padding:8px 14px;font-size:.91rem}
</style>
