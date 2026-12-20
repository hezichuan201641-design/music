import { ref } from 'vue'

export const session = ref({ spaces: [] })
export const busy = ref(false)
export const error = ref('')
export const notice = ref('')
let timer

export async function api(path, fields) {
  const options = {}
  if (fields) {
    const body = new FormData()
    for (const [key, value] of Object.entries(fields)) {
      if (value !== null && value !== undefined) body.append(key, value)
    }
    Object.assign(options, {
      method: 'POST', headers: { 'X-CSRFToken': session.value.csrf }, body
    })
  }
  const response = await fetch('/api/' + path, options)
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    if (response.status === 401 || response.status === 403) {
      session.value = await api('session')
      throw new Error('登录状态已变化，请刷新页面后重试。')
    }
    throw new Error(data.error || (response.status === 413 ? '上传文件太大。' : '请求失败，请稍后重试。'))
  }
  return data
}

export async function run(action, message = '') {
  if (busy.value) return
  busy.value = true
  error.value = ''
  notice.value = ''
  try {
    await action()
    if (message) {
      notice.value = message
      clearTimeout(timer)
      timer = setTimeout(() => { notice.value = '' }, 2800)
    }
  } catch (e) {
    error.value = e instanceof TypeError ? '网络连接失败，请稍后重试。' : e.message
    console.error(e)
  } finally {
    busy.value = false
  }
}

export const time = value => new Date(value).toLocaleString('zh-CN', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false
})
