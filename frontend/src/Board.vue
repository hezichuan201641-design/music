<script setup>
import { computed, ref } from 'vue'
import {
  Plus, Search, Music2, CalendarDays, FileText, AudioLines, ClipboardList, Bookmark,
  MessageCircle, UploadCloud, UsersRound, ChevronLeft, Download, Copy, RefreshCw, Check, ListMusic
} from 'lucide-vue-next'
import { time, api, busy, run } from './api'
import Recording from './Recording.vue'

const props = defineProps({ data: Object, page: String, space: Object })
const emit = defineEmits(['open', 'refresh', 'navigate'])
const search = ref('')
const filter = ref(0)
const teacher = computed(() => props.data.teacher)
const students = computed(() => props.data.members?.filter(m => !m.teacher) || [])
const task = computed(() => props.data.tasks.find(t => props.page === 'task-' + t.id))
const history = computed(() => ['works', 'favorites'].includes(props.page))
const title = computed(() => ({
  tasks: '合奏任务', favorites: '我的收藏', works: teacher.value ? '学生作业' : '我的提交', members: '空间成员'
}[props.page]))
const items = computed(() => {
  if (task.value) return task.value.works.map(work => ({ work, task: task.value }))
  if (history.value) return props.data.tasks.flatMap(task => task.works.map(work => ({ work, task })))
    .filter(row => props.page !== 'favorites' || row.work.favorite)
    .sort((a, b) => b.work.id - a.work.id)
  return props.data.tasks.map(task => ({ task }))
})
const labels = computed(() => {
  if (teacher.value && !history.value && !task.value) return ['全部任务', '待反馈', '暂无提交']
  if (!teacher.value && !history.value && !task.value) return ['全部任务', '待提交', '待反馈', '已反馈']
  return ['全部录音', '待反馈', '已反馈']
})
function status({ task, work }) {
  if (!work && teacher.value) {
    if (!task.works.length) return '暂无提交'
    return task.works.some(w => !w.feedback.length) ? '待反馈' : '已反馈'
  }
  const latest = work || task.works[0]
  return !latest ? '待提交' : latest.feedback.length ? '已反馈' : '待反馈'
}
const visible = computed(() => items.value.filter(row => {
  const student = row.work?.student
  return (!filter.value || status(row) === labels.value[filter.value]) &&
    [row.task.title, student?.name, student?.username].some(value => value?.toLowerCase().includes(search.value.trim().toLowerCase()))
}))
const copied = ref('')
async function copy(code) {
  try {
    await navigator.clipboard.writeText(code)
    copied.value = code
    setTimeout(() => { copied.value = '' }, 1600)
  } catch {
    window.prompt('请复制邀请码', code)
  }
}
function rotate(role) {
  if (confirm('更新后原邀请码将失效，已经加入的成员不受影响。确定更新？')) {
    run(async () => {
      await api('spaces/' + props.data.id + '/codes', { role })
      emit('refresh')
    }, '邀请码已更新')
  }
}
function count(task) {
  return new Set(task.works.map(w => w.student.id)).size
}
</script>

<template>
  <div v-if="page === 'members' && teacher" class="stack">
    <h1>空间成员</h1>
    <section class="panel stack">
      <h3>邀请加入</h3>
      <p>将对应的邀请码发给成员。持教师码加入的人可以查看全班作业，请单独发送。</p>
      <div v-for="role in ['student', 'teacher']" :key="role" class="row invite wrap">
        <strong>{{ role === 'teacher' ? '教师' : '学生' }}邀请码</strong>
        <code>{{ data[role + 'Code'] }}</code>
        <div class="actions">
          <button class="link" @click="copy(data[role + 'Code'])">
            <Check v-if="copied === data[role + 'Code']"/><Copy v-else/>{{ copied === data[role + 'Code'] ? '已复制' : '复制' }}
          </button>
          <button class="link" :disabled="busy" @click="rotate(role)"><RefreshCw/>更新</button>
        </div>
      </div>
    </section>
    <section class="panel stack">
      <h3><UsersRound/>{{ data.members.length - students.length }} 位教师 · {{ students.length }} 位学生</h3>
      <div v-for="m in data.members" :key="m.id" class="row member">
        <span>{{ m.name }} <small>{{ m.username }}</small></span><span class="pill">{{ m.teacher ? '教师' : '学生' }}</span>
      </div>
    </section>
  </div>
  <div v-else class="stack">
    <template v-if="task">
      <button class="link" @click="emit('navigate','tasks')"><ChevronLeft/>返回合奏任务</button>
      <section class="panel stack">
        <div class="row wrap">
          <h1>{{ task.title }}</h1>
          <button v-if="!teacher" class="primary" @click="emit('open','submit',task)"><UploadCloud/>{{ task.works.length ? '再次提交' : '提交作业' }}</button>
        </div>
        <small>{{ task.teacher.name }} 发布于 {{ time(task.created) }}　·　{{ task.due ? task.due + ' 截止' : '不限日期' }}</small>
        <p v-if="task.description" class="text">{{ task.description }}</p>
        <div v-if="task.score">
          <a :href="task.score.url + '?download'" class="link" download><Download/>下载谱例 · {{ task.score.name }}</a>
          <a v-if="!task.score.name.toLowerCase().endsWith('.pdf')" :href="task.score.url" target="_blank" rel="noopener"><img class="score" :src="task.score.url" alt="谱例"></a>
        </div>
        <div v-if="task.audio"><h3>示范音频</h3><Recording :file="task.audio" @changed="emit('refresh')"/></div>
      </section>
      <h2>{{ teacher ? '学生作业' : '我的提交' }} <small v-if="teacher">{{ count(task) }} / {{ students.length }} 人已提交</small></h2>
    </template>
    <div v-else class="row wrap">
      <h1>{{ title }}</h1>
      <button v-if="teacher && page === 'tasks'" class="primary" @click="emit('open','publish')"><Plus/>发布任务</button>
    </div>
    <div v-if="items.length" class="toolbar row wrap">
      <div class="filters">
        <button v-for="(label, i) in labels" :key="label" :class="{ selected: filter === i }" @click="filter=i">{{ label }}<span v-if="!i">{{ items.length }}</span></button>
      </div>
      <span class="control search"><Search/><input v-model="search" type="search" :placeholder="teacher && (task || history) ? '搜索任务或学生' : '搜索任务'" aria-label="搜索"></span>
    </div>
    <div v-if="!visible.length" class="empty">
      <div class="disc"><Bookmark v-if="page === 'favorites'"/><ListMusic v-else/></div>
      <h3>{{ items.length ? '没有匹配的记录' : page === 'favorites' ? '还没有收藏录音' : task || history ? '还没有提交记录' : '还没有合奏任务' }}</h3>
      <button v-if="items.length" class="link" @click="filter=0;search=''">清除筛选</button>
      <p v-else-if="page === 'favorites'">打开学生作业，点击「收藏录音」就能在这里找到它。</p>
      <p v-else-if="task">{{ teacher ? '学生提交后，可在这里试听并反馈。' : '听完示范或看完谱例后，上传你的演奏。' }}</p>
      <button v-else-if="history" class="link" @click="emit('navigate','tasks')">查看合奏任务</button>
      <p v-else-if="teacher">发布第一份任务，再到「空间成员」邀请学生加入。</p>
      <p v-else>老师发布的谱例和示范音频会显示在这里。</p>
    </div>
    <div v-else class="rows">
      <button v-for="row in visible" :key="row.work?.id || row.task.id" class="entry"
        @click="row.work ? emit('open','work',row.task,row.work) : emit('navigate','task-' + row.task.id)">
        <span class="tile"><AudioLines v-if="row.work"/><Music2 v-else-if="row.task.audio"/><FileText v-else/></span>
        <span class="entryBody">
          <strong>{{ row.work && teacher ? row.work.student.name + ' · ' : '' }}{{ row.task.title }}</strong>
          <small v-if="row.work">
            {{ time(row.work.submitted) }} <span v-if="teacher">{{ row.work.student.username }}</span>
            <MessageCircle/> {{ row.work.feedback.length }} 条反馈 <Bookmark v-if="row.work.favorite" fill="currentColor"/>
          </small>
          <small v-else>
            <CalendarDays/>{{ row.task.due ? row.task.due + ' 截止' : '不限日期' }}
            <span v-if="row.task.score"><FileText/>谱例</span><span v-if="row.task.audio"><AudioLines/>示范音频</span>
          </small>
          <small v-if="(row.work || row.task).annotations"><MessageCircle/>{{ (row.work || row.task).annotations }} 处片段批注</small>
        </span>
        <small v-if="teacher && !row.work" class="count"><ClipboardList/>{{ count(row.task) }}/{{ students.length }} 人提交</small>
        <span class="pill" :class="{ done: status(row) === '已反馈', pending: ['待提交','待反馈'].includes(status(row)) }">{{ status(row) }}</span>
      </button>
    </div>
  </div>
</template>
