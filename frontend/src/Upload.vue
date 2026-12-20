<script setup>
import { computed, ref, watch } from 'vue'
import { FileMusic, FileImage, X } from 'lucide-vue-next'

const props = defineProps({ score: Boolean, required: Boolean, title: String })
const file = defineModel()
const input = ref()
const problem = ref('')
const preview = ref('')
const formats = computed(() => props.score ? '.pdf,.png,.jpg,.jpeg,.jfif,.jpe,.mpo' : '.mp3,.wav,.m4a,.ogg,.flac')
watch(file, (value, old, onCleanup) => {
  preview.value = value ? URL.createObjectURL(value) : ''
  const url = preview.value
  onCleanup(() => URL.revokeObjectURL(url))
})
function choose(value) {
  problem.value = ''
  if (value && (!value.size || value.size > 100 * 1024 ** 2 ||
      !formats.value.split(',').some(ext => value.name.toLowerCase().endsWith(ext)))) {
    problem.value = '文件类型不匹配、为空或超过 100 MB，请重新选择。'
    value = null
  }
  file.value = value
  if (!value) input.value.value = ''
}
</script>

<template>
  <div>
    <strong>{{ title }}<span v-if="required" class="required"> *</span></strong>
    <div class="uploader" @dragover.prevent @drop.prevent="choose($event.dataTransfer.files[0])">
      <label>
        <input ref="input" type="file" :aria-label="title" :accept="formats" @change="choose($event.target.files[0])">
        <FileImage v-if="score"/><FileMusic v-else/>
        <span>{{ file?.name || '点击选择或拖入文件' }}<small>{{ file ? '点击更换文件' : (score ? 'PDF、PNG、JPG/JPEG（含 JFIF、JPE、MPO） · 图片最多 4000 万像素' : 'MP3、WAV、M4A、OGG、FLAC') + ' · 最大 100 MB' }}</small></span>
      </label>
      <button v-if="file" class="icon" type="button" aria-label="清除文件" @click="choose(null)"><X/></button>
    </div>
    <p v-if="problem" class="error" role="alert">{{ problem }}</p>
    <audio v-if="preview && !score" :src="preview" controls preload="metadata"></audio>
  </div>
</template>
