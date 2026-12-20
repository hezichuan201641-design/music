<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { Download, FileMusic, MessageSquarePlus, MessagesSquare, Pause, Play, RefreshCw, Reply, Volume2, X } from 'lucide-vue-next'
import { api, time } from './api'
import AudioTimeline from './AudioTimeline.vue'
import NoteComposer from './NoteComposer.vue'

const props = defineProps({ file: Object })
const emit = defineEmits(['changed'])
const endpoint = props.file.url.slice('/api/'.length) + '/annotations'
const threads = ref([])
const timeline = ref()
const range = ref(null)
const active = ref(null)
const editor = ref(null)
const sending = ref(false)
const problem = ref('')
const voice = ref()
const listening = ref(null)
let revision = 0

function stamp(ms) {
  const pad = n => String(n).padStart(2, '0')
  return Math.floor(ms / 60000) + ':' + pad(Math.floor(ms / 1000) % 60) + '.' + pad(Math.floor(ms / 10) % 100)
}
function label(span) {
  return stamp(span.start) + ' – ' + stamp(span.end)
}
function locate(id) {
  const thread = document.getElementById('note-' + id)
  thread?.focus({ preventScroll: true })
  thread?.scrollIntoView({ block: 'nearest' })
}
function quiet(event) {
  for (const player of document.querySelectorAll('audio')) {
    if (player !== event?.target && !player.paused) player.pause()
  }
}
async function listen(message) {
  if (listening.value === message.id) return voice.value.pause()
  voice.value.src = message.voice.url
  try {
    await voice.value.play()
    listening.value = message.id
  } catch (e) {
    if (e.name !== 'AbortError') problem.value = '语音播放失败，请刷新批注后重试。'
  }
}
async function refresh() {
  if (sending.value) return
  const id = ++revision
  try {
    const data = await api(endpoint)
    if (revision === id) {
      threads.value = data.threads
      problem.value = ''
    }
  } catch (e) {
    if (revision === id) problem.value = e.message
  }
}
function close() {
  editor.value = range.value = null
  problem.value = ''
}
async function send(message) {
  if (sending.value) return
  sending.value = true
  revision++
  problem.value = ''
  const target = editor.value ? { parent: editor.value } : range.value
  try {
    threads.value = (await api(endpoint, { ...target, ...message })).threads
    if (!editor.value) emit('changed')
    close()
  } catch (e) {
    problem.value = e.message
  } finally {
    sending.value = false
  }
}
onMounted(() => {
  refresh()
  window.addEventListener('focus', refresh)
})
onBeforeUnmount(() => {
  window.removeEventListener('focus', refresh)
  voice.value.pause()
})
</script>

<template>
  <div class="recording" @play.capture="quiet">
    <div class="row">
      <span class="filename"><FileMusic/>{{ file.name }}</span>
      <a class="link" :href="file.url + '?download'" download><Download/>下载音频</a>
    </div>
    <AudioTimeline ref="timeline" v-model="range" v-model:active="active" :file="file" :threads="threads"
      :locked="editor !== null" @locate="locate"/>
    <div v-if="range" class="selection row wrap">
      <button class="clip" @click="timeline.play(range)" aria-label="试听选段"><Play/>{{ label(range) }}</button>
      <div v-if="editor === null" class="actions">
        <button class="primary" @click="editor=0"><MessageSquarePlus/>批注</button>
        <button class="icon" aria-label="取消选段" @click="close"><X/></button>
      </div>
    </div>
    <NoteComposer v-if="editor === 0" :sending="sending" @quiet="quiet" @cancel="close" @send="send"/>
    <div class="row notes">
      <strong><MessagesSquare/> 片段批注 · {{ threads.length }}</strong>
      <small>{{ file.url.includes('/work/') ? '仅提交者和教师可见' : '全班可见' }}</small>
      <button class="icon" aria-label="刷新批注" :disabled="sending" @click="refresh"><RefreshCw/></button>
    </div>
    <p class="error" role="alert" v-if="problem">{{ problem }}</p>
    <audio ref="voice" hidden @pause="listening=null" @ended="listening=null"></audio>
    <article v-for="note in threads" :key="note.id" :id="'note-' + note.id" tabindex="-1"
      class="thread" :class="{ highlighted: active === note.id }">
      <div class="row">
        <button class="clip" @click="timeline.play(note)" :aria-label="'回听片段 ' + label(note)"><Play/>{{ label(note) }}</button>
        <button class="link" v-if="editor === null" @click="range=null;editor=note.id"><Reply/>回复</button>
      </div>
      <div v-for="message in [note, ...note.replies]" :key="message.id" class="message" :class="{ reply:message.id !== note.id }">
        <div class="byline"><strong :title="message.author.username">{{ message.author.name }}</strong>
          <span v-if="message.teacher">教师</span><time :datetime="message.created">{{ time(message.created) }}</time>
        </div>
        <p v-if="message.content" class="text">{{ message.content }}</p>
        <div v-else class="actions">
          <button class="bubble" :aria-label="listening === message.id ? '暂停语音' : '播放语音'" @click="listen(message)">
            <Pause v-if="listening === message.id"/><Volume2 v-else/>{{ Math.ceil(message.voiceMs / 1000) }}″
          </button>
          <a class="icon" :href="message.voice.url + '?download'" download aria-label="下载语音"><Download/></a>
        </div>
      </div>
      <NoteComposer v-if="editor === note.id" reply :sending="sending" @quiet="quiet" @cancel="close" @send="send"/>
    </article>
  </div>
</template>

<style scoped>
audio[hidden]{display:none}
.selection,.notes{gap:6px}
.selection{margin-bottom:12px}
.selection .actions{gap:2px}
.selection .primary{min-height:34px;font-size:.9rem;padding:6px 12px}
.notes{border-top:1px solid #dce6ef;padding-top:10px;margin-top:12px}
.notes strong{font-size:.9rem}
.notes small{font-size:.78rem}
.notes .icon{width:28px;height:28px}
.notes svg,.thread svg,.selection svg{width:16px;height:16px}
.thread{background:white;padding:14px;border-radius:10px;margin-top:10px;border:1px solid #e0e8f0;scroll-margin:85px 0 12px}
.thread.highlighted{border-color:#ce8948;box-shadow:inset 3px 0 #ce8948;outline:none}
.thread .row{gap:6px;flex-wrap:wrap}
.clip,.bubble{font-size:.85rem;font-weight:600;border-radius:7px;padding:7px 10px;font-variant-numeric:tabular-nums}
.clip{background:#fff1df;color:#904411}
.clip:hover{background:#ffe2bf}
.clip svg{width:13px;fill:currentColor}
.message{margin-top:12px}
.byline{display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.byline strong{font-size:.91rem}
.byline time,.byline span{font-size:.78rem;color:var(--muted)}
.byline span{color:#30628d;background:#eef5fc;padding:1px 5px;border-radius:4px}
.reply{border-left:2px solid #dae5ef;padding-left:12px;margin-left:6px}
.message p{font-size:.95rem;margin-top:3px}
.message .actions,.thread .composer{margin-top:8px}
.bubble{color:#175b48;background:#daf2e7;min-width:92px;gap:18px;min-height:38px}
.bubble:hover{background:#c1ebda}
.message a{display:grid;place-items:center}
@media(max-width:460px){.recording{padding:12px}.notes{flex-wrap:wrap}.thread{padding:10px}.clip{padding:7px;font-size:.79rem;gap:4px}}
</style>
