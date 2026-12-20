<script setup>
import { ref } from 'vue'
import { Bookmark, Download, MessageSquareText, Send } from 'lucide-vue-next'
import { api, run, busy, time } from './api'
import Recording from './Recording.vue'

const props = defineProps({ task: Object, work: Object, teacher: Boolean })
const emit = defineEmits(['refresh'])
const content = ref('')
function favorite() {
  run(async () => {
    await api('works/' + props.work.id + '/favorite', { value: !props.work.favorite })
    emit('refresh')
  }, props.work.favorite ? '已取消收藏' : '录音已收藏')
}
function feedback() {
  run(async () => {
    await api('works/' + props.work.id + '/feedback', { content: content.value })
    content.value = ''
    emit('refresh')
  }, '反馈已发送')
}
function download() {
  const { task, work } = props
  const report = [
    task.title, work.student.name + ' · ' + time(work.submitted), work.audio.name, '',
    ...task.questions.map(q => q.title + '\n' + (work.answers[q.key] || '未填写') + '\n'),
    '教师反馈', ...work.feedback.map(f => f.teacher.name + ' · ' + time(f.created) + '\n' + f.content + '\n')
  ]
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob(['\ufeff' + report.join('\n')], { type: 'text/plain;charset=utf-8' }))
  link.download = task.title + '-' + work.student.name + '-问卷与反馈-' + work.id + '.txt'
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
</script>

<template>
  <section class="stack">
    <div class="row wrap">
      <div><h2>{{ work.student.name }}的演奏</h2><small>{{ work.student.username }} · {{ time(work.submitted) }}</small></div>
      <button v-if="teacher" class="secondary" :class="{ saved: work.favorite }" :disabled="busy" @click="favorite">
        <Bookmark :fill="work.favorite ? 'currentColor' : 'none'"/>{{ work.favorite ? '已收藏' : '收藏录音' }}
      </button>
    </div>
    <Recording :file="work.audio" @changed="emit('refresh')"/>
    <div v-for="q in task.questions" :key="q.key"><strong>{{ q.title }}</strong><p class="text">{{ work.answers[q.key] || '未填写' }}</p></div>
    <button class="link" @click="download"><Download/>下载问卷与反馈</button>
    <hr>
    <h3><MessageSquareText/>教师反馈</h3>
    <p v-if="!work.feedback.length">{{ teacher ? '还没有教师反馈' : '已提交，等待教师反馈。' }}</p>
    <div v-for="(f, index) in work.feedback" :key="index" class="comment">
      <strong>{{ f.teacher.name }}</strong> <small>{{ time(f.created) }}</small>
      <p class="text">{{ f.content }}</p>
    </div>
    <form v-if="teacher" class="stack" @submit.prevent="feedback">
      <textarea v-model="content" aria-label="反馈内容" placeholder="写下对这次演奏的建议…" required rows="4" maxlength="4000"></textarea>
      <button class="primary end" :disabled="busy || !content.trim()"><Send/>发送反馈</button>
    </form>
  </section>
</template>
