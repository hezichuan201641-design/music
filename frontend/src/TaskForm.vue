<script setup>
import { ref } from 'vue'
import { api, busy, run } from './api'
import Upload from './Upload.vue'
import Questionnaire from './Questionnaire.vue'

const props = defineProps({ space: Number, task: Object })
const emit = defineEmits(['done'])
const title = ref('')
const description = ref('')
const due = ref('')
const score = ref(null)
const audio = ref(null)
const answers = ref({})

function save() {
  run(async () => {
    if (props.task) {
      if (!audio.value) throw new Error('请先选择一份演奏音频。')
      await api('tasks/' + props.task.id + '/submit', {
        audio: audio.value, answers: JSON.stringify(answers.value)
      })
    } else {
      if (!score.value && !audio.value) throw new Error('请至少上传一份谱例或示范音频。')
      await api('spaces/' + props.space + '/tasks', {
        title: title.value, description: description.value, due: due.value,
        score: score.value, audio: audio.value
      })
    }
    emit('done')
  }, props.task ? '作业已提交' : '任务已发布')
}
</script>

<template>
  <form class="stack" @submit.prevent="save">
    <template v-if="!task">
      <label>任务名称<span class="required"> *</span><input v-model.trim="title" required maxlength="100" placeholder="例如《春江花月夜》第 9–16 小节"></label>
      <label>练习要求<textarea v-model="description" maxlength="4000" rows="3" placeholder="说明合奏段落、速度和声部配合等要求"></textarea></label>
      <label>建议截止日期 <small>（可选，截止后仍可提交）</small><input v-model="due" type="date"></label>
      <p>谱例和示范音频至少上传一项。</p>
      <Upload v-model="score" score title="谱例"/>
      <Upload v-model="audio" title="示范音频"/>
    </template>
    <template v-else>
      <p>{{ task.title }}</p>
      <Upload v-model="audio" title="演奏音频" required/>
      <Questionnaire v-model="answers" :questions="task.questions"/>
      <small v-if="task.works.length">本次提交会保留之前的录音、问卷和教师反馈。</small>
    </template>
    <button class="primary" :disabled="busy">{{ busy ? '正在上传…' : task ? '提交作业' : '发布任务' }}</button>
  </form>
</template>
