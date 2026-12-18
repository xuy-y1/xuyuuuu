import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { getSongUrl } from '@/api/music'

export const usePlayerStore = defineStore('player', () => {
  // 当前播放队列：初始为空，点歌才往里加
  const queue = ref([])
  const currentIndex = ref(-1)
  const isPlaying = ref(false)
  // 当前播放进度（秒），歌词页跟这个时间走
  const currentTime = ref(0)
  const volume = ref(0.7)
  // list：列表循环，single：单曲循环
  const mode = ref('list')

  const currentSong = computed(() =>
    currentIndex.value >= 0 ? queue.value[currentIndex.value] : null
  )

  // 当前歌曲的真实播放地址（走 /song/url 接口），不再用本地示例音频
  const audioUrl = ref('')
  const loadingUrl = ref(false)
  const urlError = ref('')
  // 快速切歌时只认最后一次请求，避免旧请求覆盖新歌
  let urlRequestId = 0

  async function loadAudio() {
    const song = currentSong.value
    if (!song?.id) return
    const rid = ++urlRequestId
    audioUrl.value = ''
    urlError.value = ''
    loadingUrl.value = true
    try {
      const url = await getSongUrl(song.id)
      if (rid !== urlRequestId) return
      if (url) {
        audioUrl.value = url
      } else {
        urlError.value = `《${song.name}》暂无播放权限（VIP 或版权限制）`
        isPlaying.value = false
      }
    } catch (e) {
      if (rid !== urlRequestId) return
      urlError.value = '播放地址获取失败，请检查接口服务是否启动'
      isPlaying.value = false
    } finally {
      if (rid === urlRequestId) loadingUrl.value = false
    }
  }

  // 用某个列表替换播放队列并从 index 开始播
  function playQueue(list, index = 0) {
    queue.value = list.map((item) => ({ ...item }))
    currentIndex.value = index
    currentTime.value = 0
    isPlaying.value = true
    loadAudio()
  }

  // 添加一首到队列末尾，已存在则不重复加
  function addSong(song) {
    const exists = queue.value.findIndex((s) => s.id === song.id)
    if (exists >= 0) {
      // 已存在就切过去
      currentIndex.value = exists
      currentTime.value = 0
      isPlaying.value = true
      loadAudio()
      return false
    }
    queue.value.push({ ...song })
    currentIndex.value = queue.value.length - 1
    currentTime.value = 0
    isPlaying.value = true
    loadAudio()
    return true
  }

  // 批量添加，点歌单里的「播放全部」用
  function addSongs(list, playIndex = 0) {
    const newSongs = list.filter((item) => !queue.value.some((s) => s.id === item.id))
    queue.value = [...queue.value, ...newSongs.map((item) => ({ ...item }))]
    currentIndex.value = queue.value.length - newSongs.length + playIndex
    currentTime.value = 0
    isPlaying.value = true
    loadAudio()
  }

  // 从队列里删一首
  function removeSong(index) {
    if (index < 0 || index >= queue.value.length) return
    queue.value.splice(index, 1)
    if (queue.value.length === 0) {
      currentIndex.value = -1
      audioUrl.value = ''
      isPlaying.value = false
      return
    }
    // 删的是当前播放的：播下一首；删的是之前的：索引 -1
    if (index === currentIndex.value) {
      if (currentIndex.value >= queue.value.length) currentIndex.value = 0
      currentTime.value = 0
      loadAudio()
    } else if (index < currentIndex.value) {
      currentIndex.value--
    }
  }

  // 清空队列
  function clearQueue() {
    queue.value = []
    currentIndex.value = -1
    audioUrl.value = ''
    isPlaying.value = false
    currentTime.value = 0
  }

  function playAt(index) {
    currentIndex.value = index
    currentTime.value = 0
    isPlaying.value = true
    loadAudio()
  }

  function toggle() {
    if (!currentSong.value) return
    // 还没有播放地址时，点播放就去取
    if (!isPlaying.value && !audioUrl.value && !loadingUrl.value) {
      isPlaying.value = true
      loadAudio()
      return
    }
    isPlaying.value = !isPlaying.value
  }

  function next() {
    if (!queue.value.length) return
    currentIndex.value = (currentIndex.value + 1) % queue.value.length
    currentTime.value = 0
    isPlaying.value = true
    loadAudio()
  }

  function prev() {
    if (!queue.value.length) return
    currentIndex.value =
      (currentIndex.value - 1 + queue.value.length) % queue.value.length
    currentTime.value = 0
    isPlaying.value = true
    loadAudio()
  }

  function setVolume(v) {
    volume.value = Math.min(1, Math.max(0, v))
  }

  function toggleMode() {
    mode.value = mode.value === 'list' ? 'single' : 'list'
  }

  // 跳转到指定秒数（歌词点击用）
  function seek(seconds) {
    const el = document.querySelector('audio')
    if (el) {
      el.currentTime = seconds
      currentTime.value = seconds
    }
  }

  return {
    queue,
    currentIndex,
    isPlaying,
    currentTime,
    volume,
    mode,
    currentSong,
    audioUrl,
    loadingUrl,
    urlError,
    playQueue,
    playAt,
    addSong,
    addSongs,
    removeSong,
    clearQueue,
    toggle,
    next,
    prev,
    setVolume,
    toggleMode,
    seek,
  }
})
