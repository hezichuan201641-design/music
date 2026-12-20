<script setup>
import { Download, FileMusic } from 'lucide-vue-next'
defineProps({ file: Object })
</script>

<template>
  <div class="recording">
    <div class="row">
      <span class="filename"><FileMusic/>{{ file.name }}</span>
      <a class="link" :href="file.url + '?download'" download><Download/>下载音频</a>
    </div>
    <audio controls preload="metadata" :src="file.url" :aria-label="file.name"></audio>
  </div>
</template>
