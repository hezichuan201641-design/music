<script setup>
defineProps({ questions: Array })
const answers = defineModel({ required: true })
</script>

<template>
  <section class="stack">
    <h3>演奏问卷</h3>
    <label v-for="q in questions" :key="q.key">
      {{ q.title }}<span v-if="q.required" class="required"> *</span><small v-else>（选填）</small>
      <textarea v-model="answers[q.key]" :required="q.required" maxlength="4000" rows="3" :placeholder="q.hint"></textarea>
    </label>
  </section>
</template>
