<script setup>
import { ref } from 'vue'
import { UserRound, LockKeyhole, Eye, EyeOff, CircleHelp, ContactRound } from 'lucide-vue-next'
import { api, run, session, busy, error } from './api'

const emit = defineEmits(['enter', 'help'])
const register = ref(false)
const visible = ref(false)
const username = ref('')
const password = ref('')
const name = ref('')

function switchMode() {
  register.value = !register.value
  error.value = password.value = ''
  visible.value = false
}

function signIn() {
  run(async () => {
    session.value = await api('account/' + (register.value ? 'register' : 'login'), {
      username: username.value, password: password.value, name: name.value
    })
    emit('enter')
  })
}
</script>

<template>
  <main class="auth">
    <div class="art" role="img" aria-label="山水间的琵琶、竹笛与二胡合奏"></div>
    <section class="access">
      <button class="link help" @click="emit('help')"><CircleHelp/> 使用帮助</button>
      <form @submit.prevent="signIn">
        <div class="brand"><img src="/mark.svg" alt="">合鸣<span>合奏教学空间</span></div>
        <h1>{{ register ? '创建账号' : '欢迎回来' }}</h1>
        <p>{{ register ? '注册后，教师可以创建空间，学生可凭邀请码加入。' : '登录账号，进入你的教学空间' }}</p>
        <label v-if="register">姓名
          <span class="control"><ContactRound/><input v-model.trim="name" required maxlength="30" autocomplete="name" placeholder="请输入真实姓名"></span>
        </label>
        <label>账号
          <span class="control"><UserRound/><input v-model.trim="username" required maxlength="40" autocomplete="username" :placeholder="register ? '设置登录账号，支持中文和字母数字' : '请输入账号'"></span>
        </label>
        <label>密码
          <span class="control"><LockKeyhole/><input v-model="password" :type="visible ? 'text' : 'password'" required minlength="8" maxlength="128" :autocomplete="register ? 'new-password' : 'current-password'" :placeholder="register ? '请设置至少 8 位密码' : '请输入密码'">
            <button type="button" class="icon" :aria-label="visible ? '隐藏密码' : '显示密码'" @click="visible = !visible"><EyeOff v-if="visible"/><Eye v-else/></button>
          </span>
        </label>
        <p v-if="error" class="error" role="alert">{{ error }}</p>
        <button class="primary wide" :disabled="busy">{{ busy ? '请稍候…' : register ? '注册并进入' : '登录' }}</button>
        <div class="alternate">{{ register ? '已有账号？' : '还没有账号？' }}
          <button type="button" class="link" @click="switchMode">{{ register ? '返回登录' : '立即注册' }}</button>
        </div>
      </form>
    </section>
  </main>
</template>
