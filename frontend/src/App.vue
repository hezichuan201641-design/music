<script setup>
import { computed, ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import {
  Plus, UsersRound, UserRoundPlus, BookOpen, Headphones, Bookmark, ChevronDown, LogOut,
  CircleHelp, X, RefreshCw, CheckCircle2, HousePlus, ListMusic, Menu
} from 'lucide-vue-next'
import Auth from './Auth.vue'
import Board from './Board.vue'
import TaskForm from './TaskForm.vue'
import Work from './Work.vue'
import { api, session, busy, run, error, notice } from './api'

const current = ref(null)
const data = ref(null)
const ready = ref(false)
const page = ref('tasks')
const menu = ref(false)
const modal = ref('')
const dialog = ref()
const input = ref('')
const taskId = ref()
const workId = ref()
const space = computed(() => session.value.spaces.find(s => s.id === current.value))
const task = computed(() => data.value?.tasks.find(t => t.id === taskId.value))
const work = computed(() => task.value?.works.find(w => w.id === workId.value))
const headings = {
  help: '使用帮助', create: '创建教学空间', join: '加入教学空间',
  publish: '发布合奏任务', submit: '提交作业', work: '作业详情'
}
const nav = computed(() => [
  ['tasks', '合奏任务', ListMusic], ['works', space.value?.teacher ? '学生作业' : '我的提交', Headphones],
  ...(space.value?.teacher ? [['favorites', '我的收藏', Bookmark], ['members', '空间成员', UsersRound]] : [])
])
function open(type, t, w) {
  notice.value = error.value = input.value = ''
  menu.value = false
  taskId.value = t?.id
  workId.value = w?.id
  modal.value = type
  nextTick(() => {
    dialog.value.showModal()
    dialog.value.scrollTop = 0
  })
}
function close() {
  dialog.value?.close()
  modal.value = error.value = ''
}
function navigate(target) {
  menu.value = false
  location.hash = '/' + current.value + '/' + target
}
async function refresh() {
  const id = current.value
  if (!id) return
  try {
    const updated = await api('spaces/' + id)
    if (id === current.value) data.value = updated
  } catch (e) {
    error.value = e.message || '加载失败，请重试。'
  }
}
function route() {
  if (!session.value.user) return
  const [, id, target] = location.hash.split('/')
  const spaces = session.value.spaces
  const selected = spaces.find(s => s.id === Number(id)) || spaces[0]
  if (!selected) {
    current.value = data.value = null
    return
  }
  if (modal.value) close()
  menu.value = false
  if (selected.id !== current.value) {
    data.value = null
    current.value = selected.id
  }
  page.value = nav.value.some(n => n[0] === target) || /^task-\d+$/.test(target) ? target : 'tasks'
  refresh()
  window.scrollTo(0, 0)
}
function selectSpace(id) {
  menu.value = false
  location.hash = '/' + id + '/tasks'
}
function enter() {
  history.replaceState(null, '', location.pathname)
  route()
}
function enterSpace() {
  const create = modal.value === 'create'
  run(async () => {
    const { id } = await api('spaces/' + modal.value, create ? { name: input.value } : { code: input.value })
    session.value = await api('session')
    close()
    selectSpace(id)
  }, create ? '教学空间已创建' : '已加入教学空间')
}
function logout() {
  run(async () => {
    session.value = await api('account/logout', {})
    enter()
  })
}
watch(() => session.value.user, user => {
  if (!user) {
    current.value = data.value = null
    if (modal.value) close()
  }
})
function init() {
  run(async () => {
    session.value = await api('session')
    ready.value = true
    route()
  })
}
function updateList() {
  if (!modal.value && !busy.value && session.value.user) refresh()
}
onMounted(() => {
  init()
  window.addEventListener('hashchange', route)
  window.addEventListener('focus', updateList)
})
onUnmounted(() => {
  window.removeEventListener('hashchange', route)
  window.removeEventListener('focus', updateList)
})
</script>

<template>
  <div v-if="!ready" class="loading">
    <p v-if="error">{{ error }}</p><button v-if="error" class="secondary" @click="init">重新连接</button>
    <span v-else>正在进入合鸣…</span>
  </div>
  <Auth v-else-if="!session.user" @enter="enter" @help="open('help')"/>
  <div v-else class="appShell">
    <header>
      <div class="actions">
        <button v-if="space" class="icon mobile" aria-label="展开菜单" @click="menu=!menu"><Menu/></button>
        <div class="brand"><img src="/mark.svg" alt="">合鸣<span>合奏教学空间</span></div>
      </div>
      <div class="actions">
        <button class="icon" aria-label="使用帮助" title="使用帮助" @click="open('help')"><CircleHelp/></button>
        <div class="identity"><b>{{ session.user.name.slice(0,1) }}</b><span>{{ session.user.name }}</span></div>
        <button class="icon" title="退出登录" aria-label="退出登录" @click="logout"><LogOut/></button>
      </div>
    </header>
    <div v-if="error && !modal" class="error banner" role="alert">{{ error }} <button class="link" @click="error='';refresh()">重试加载</button></div>
    <main v-if="!space" class="welcome">
      <div class="cover"></div>
      <section>
        <h1>你好，{{ session.user.name }}</h1>
        <p>选择一种方式，进入第一个教学空间。</p>
        <div class="choices">
          <button @click="open('join')"><UserRoundPlus/><strong>加入教学空间</strong><small>输入老师分享的学生码或教师码</small></button>
          <button @click="open('create')"><HousePlus/><strong>创建教学空间</strong><small>成为教师，发布任务并邀请成员</small></button>
        </div>
      </section>
    </main>
    <main v-else class="layout">
      <div v-if="menu" class="shade" @click="menu=false"></div>
      <aside :class="{ expanded: menu }">
        <div class="spacePick">
          <label for="space">教学空间 <span class="pill">{{ space.teacher ? '教师端' : '学生端' }}</span></label>
          <div class="selectWrap">
            <select id="space" :value="current" @change="selectSpace($event.target.value)">
              <option v-for="s in session.spaces" :key="s.id" :value="s.id">{{ s.name }}</option>
            </select><ChevronDown/>
          </div>
          <div class="actions"><button class="link" @click="open('join')"><UserRoundPlus/>加入</button>
            <button class="link" @click="open('create')"><Plus/>创建</button></div>
        </div>
        <nav>
          <button v-for="[key, label, icon] in nav" :key="key" :class="{active: page === key || key === 'tasks' && page.startsWith('task-')}" @click="navigate(key)">
            <component :is="icon"/>{{ label }}
          </button>
        </nav>
      </aside>
      <section class="content">
        <div class="row crumb"><span><BookOpen/>{{ space.name }}</span><button class="icon" aria-label="刷新列表" title="刷新列表" @click="refresh"><RefreshCw/></button></div>
        <Board v-if="data" :key="current + page" :space="space" :page="page" :data="data" @open="open" @refresh="refresh" @navigate="navigate"/>
        <p v-else-if="!error">正在加载任务…</p>
      </section>
    </main>
  </div>
  <dialog ref="dialog" aria-labelledby="modal-title" @cancel.prevent="!busy && close()">
    <template v-if="modal">
      <div class="row dialogTop">
        <h2 id="modal-title">{{ headings[modal] }}</h2>
        <button class="icon" :disabled="busy" aria-label="关闭" @click="close"><X/></button>
      </div>
      <section class="dialogBody">
        <div v-if="modal === 'help'" class="stack helpText">
          <div><h3>第一次使用</h3><p>点击「立即注册」，设置姓名、账号和密码。师生共用一个登录入口，身份由所在空间决定。</p></div>
          <div><h3>教师如何布置和批改作业？</h3><p>创建教学空间，在「空间成员」复制学生码发给学生，用教师码邀请其他老师。发布任务时上传谱例或示范音频。进入「学生作业」点开录音，即可试听、下载、收藏和发送反馈。</p></div>
          <div><h3>学生如何交作业？</h3><p>用学生码加入空间，选择合奏任务，点击「提交作业」。上传录音并填写问卷后提交。在「我的提交」打开记录，下载音频、问卷及教师反馈。</p></div>
          <div><h3>怎样批注音频？</h3><p>在进度条上拖出片段，点时间试听，点「批注」写文字或按住说话。松开后可试听，确认后发送。点击橙色标记可找到讨论，在下方点「回复」继续交流。示范音频的讨论全班可见，作业讨论仅提交者和本空间教师可见。</p></div>
          <div><h3>如何切换空间？</h3><p>在菜单顶部选择空间名称，也可以随时加入或创建其他空间。手机上请先点左上角的菜单按钮。</p></div>
        </div>
        <form v-else-if="['create','join'].includes(modal)" class="stack" @submit.prevent="enterSpace">
          <template v-if="modal === 'create'">
            <p>你将作为教师管理这个空间，可以邀请多位教师和学生。</p>
            <label>空间名称<input v-model.trim="input" required maxlength="60" placeholder="例如 民乐合奏一班"></label>
          </template>
          <template v-else>
            <p>请向空间教师获取邀请码，加入身份由邀请码决定。</p>
            <label>邀请码<input v-model.trim="input" required maxlength="16" placeholder="请输入学生码或教师码"></label>
          </template>
          <button class="primary" :disabled="busy || !input">{{ modal === 'create' ? '创建空间' : '加入空间' }}</button>
        </form>
        <TaskForm v-else-if="['publish','submit'].includes(modal)" :space="current" :task="task" @done="close();refresh()"/>
        <template v-else-if="modal === 'work' && work">
          <p class="workTitle">{{ task.title }}</p>
          <Work :task="task" :work="work" :teacher="space.teacher" @refresh="refresh"/>
        </template>
        <p v-if="error" role="alert" class="error">{{ error }}</p>
        <div v-if="notice" class="toast" role="status"><CheckCircle2/>{{ notice }}</div>
      </section>
    </template>
  </dialog>
  <div v-if="notice && !modal" class="toast" role="status"><CheckCircle2/>{{ notice }}</div>
</template>
