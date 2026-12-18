import { ref } from 'vue'
import { defineStore } from 'pinia'
import axios from 'axios'

// 登录状态：输入网易云 UID，通过 /api/netease 代理拉用户歌单
export const useUserStore = defineStore('user', () => {
  const uid = ref('')
  const profile = ref(null)
  const playlists = ref([])
  const subscribedPlaylists = ref([])
  const loading = ref(false)
  const error = ref('')

  async function login(inputUid) {
    const id = String(inputUid).trim()
    if (!/^\d+$/.test(id)) {
      error.value = 'UID 只能是数字，检查一下'
      return false
    }
    loading.value = true
    error.value = ''
    try {
      // 用 axios 请求代理接口：uid 作为参数传给接口（GET 请求用 params 传参）
      const { data } = await axios.get('/api/netease/user/playlist', {
        params: { uid: id, limit: 100, offset: 0 },
        timeout: 10000,
      })
      const list = data?.playlist || []
      if (!list.length) throw new Error('没查到该用户，确认一下 UID')
      // 接口返回的是「创建 + 收藏」的混合列表，按创建者拆成两组
      const created = list.filter((item) => String(item.creator?.userId) === id)
      const subscribed = list.filter((item) => String(item.creator?.userId) !== id)
      const creator = (created[0] || list[0]).creator || {}
      uid.value = id
      profile.value = {
        nickname: creator.nickname || `用户${id}`,
        avatarUrl: creator.avatarUrl || '',
      }
      playlists.value = created.map((item) => ({
        id: item.id,
        name: item.name,
        pic: item.coverImgUrl,
        count: item.trackCount,
      }))
      subscribedPlaylists.value = subscribed.map((item) => ({
        id: item.id,
        name: item.name,
        pic: item.coverImgUrl,
        count: item.trackCount,
      }))
      localStorage.setItem('wyy_uid', id)
      return true
    } catch (e) {
      // axios 的错误会放在 e.response 里，没响应说明网络本身有问题
      error.value =
        e.response?.data?.message || e.message || '登录失败，稍后再试'
      return false
    } finally {
      loading.value = false
    }
  }

  function logout() {
    uid.value = ''
    profile.value = null
    playlists.value = []
    subscribedPlaylists.value = []
    error.value = ''
    localStorage.removeItem('wyy_uid')
  }

  // 刷新页面后恢复登录态
  function restore() {
    const saved = localStorage.getItem('wyy_uid')
    if (saved) login(saved)
  }

  return {
    uid,
    profile,
    playlists,
    subscribedPlaylists,
    loading,
    error,
    login,
    logout,
    restore,
  }
})
