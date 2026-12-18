<template>
  <div class="player-bar">
    <audio
      ref="audioEl"
      :src="player.audioUrl"
      @timeupdate="onTimeUpdate"
      @loadedmetadata="onLoaded"
      @play="player.isPlaying = true"
      @pause="player.isPlaying = false"
      @ended="onEnded"
    ></audio>

    <!-- 左：当前歌曲信息（点封面进歌曲详情） -->
    <div class="song-info" :class="{ disabled: !player.currentSong }" title="查看歌曲详情" @click="openSongDetail">
      <img v-if="player.currentSong" :src="player.currentSong.pic" :alt="player.currentSong.name">
      <div v-else class="cover-placeholder">♪</div>
      <div class="song-text">
        <p class="song-title">{{ player.currentSong?.name || '未播放歌曲' }}</p>
        <p class="song-singer">{{ player.currentSong?.artist || '点击列表中的歌曲开始播放' }}</p>
      </div>
    </div>

    <!-- 中：播放控制 + 进度条 -->
    <div class="center">
      <div class="buttons">
        <button class="icon-btn" title="上一首" @click="player.prev()">
          <svg viewBox="0 0 24 24" width="18" height="18">
            <path d="M18 5v14l-11-7z" fill="currentColor" />
            <rect x="5" y="5" width="2" height="14" fill="currentColor" />
          </svg>
        </button>
        <button class="play-btn" :title="player.isPlaying ? '暂停' : '播放'" @click="player.toggle()">
          <svg v-if="player.isPlaying" viewBox="0 0 24 24" width="18" height="18">
            <rect x="7" y="5" width="3.6" height="14" rx="1" fill="currentColor" />
            <rect x="13.4" y="5" width="3.6" height="14" rx="1" fill="currentColor" />
          </svg>
          <svg v-else viewBox="0 0 24 24" width="18" height="18">
            <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
          </svg>
        </button>
        <button class="icon-btn" title="下一首" @click="player.next()">
          <svg viewBox="0 0 24 24" width="18" height="18">
            <path d="M6 5v14l11-7z" fill="currentColor" />
            <rect x="17" y="5" width="2" height="14" fill="currentColor" />
          </svg>
        </button>
      </div>
      <div class="progress">
        <span class="time">{{ formatTime(currentTime) }}</span>
        <input
          class="slider"
          type="range"
          min="0"
          :max="duration || 0"
          step="0.1"
          :value="currentTime"
          @input="onSeek"
        >
        <span class="time">{{ formatTime(duration) }}</span>
      </div>
    </div>

    <!-- 右：播放列表 + 播放模式 + 音量 -->
    <div class="tools">
      <!-- 播放列表按钮（放最左） -->
      <button class="icon-btn list-btn" :class="{ active: showList }" title="播放列表" @click="showList = !showList">
        <svg viewBox="0 0 24 24" width="18" height="18">
          <path d="M3 6h13M3 12h13M3 18h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
          <path d="M17 14l6 4-6 4z" fill="currentColor"/>
        </svg>
        <span class="list-count" v-if="player.queue.length">{{ player.queue.length }}</span>
      </button>
      <button class="icon-btn mode-btn" :title="player.mode === 'list' ? '列表循环' : '单曲循环'" @click="player.toggleMode()">
        <svg viewBox="0 0 24 24" width="17" height="17">
          <path
            d="M17 3l3 3-3 3M4 12V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 12v3a3 3 0 0 1-3 3H4"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span v-if="player.mode === 'single'" class="mode-one">1</span>
      </button>
      <button class="icon-btn" :title="muted ? '取消静音' : '静音'" @click="toggleMute">
        <svg viewBox="0 0 24 24" width="18" height="18">
          <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
          <path
            v-if="!muted && player.volume > 0"
            d="M16.5 8.5a5 5 0 0 1 0 7"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
          />
          <path
            v-if="muted || player.volume === 0"
            d="M16 9l4 6M20 9l-4 6"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
          />
        </svg>
      </button>
      <input
        class="slider volume-slider"
        type="range"
        min="0"
        max="100"
        :value="Math.round(player.volume * 100)"
        @input="onVolume"
      >
    </div>

    <!-- 播放列表面板（右侧抽屉） -->
    <div class="list-mask" v-if="showList" @click.self="showList = false"></div>
    <div class="list-panel" v-if="showList">
      <div class="list-header">
        <span class="list-title">播放列表（{{ player.queue.length }}）</span>
        <button class="clear-btn" :disabled="!player.queue.length" @click="onClear">
          <svg viewBox="0 0 24 24" width="14" height="14">
            <path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m3 0v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6h14z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <span>清空</span>
        </button>
      </div>
      <div class="list-body" ref="listBody">
        <div class="list-empty" v-if="!player.queue.length">
          <div class="empty-icon">♪</div>
          <p>播放列表是空的</p>
          <span>去发现音乐里点一首歌吧</span>
        </div>
        <div
          class="list-item"
          v-for="(song, index) in player.queue"
          :key="song.id"
          :class="{ playing: index === player.currentIndex }"
          @click="player.playAt(index)"
        >
          <div class="item-index" v-if="index !== player.currentIndex">{{ String(index + 1).padStart(2, '0') }}</div>
          <div class="item-playing" v-else>
            <span></span><span></span><span></span>
          </div>
          <div class="item-info">
            <p class="item-name" :title="song.name">{{ song.name }}</p>
            <p class="item-artist" :title="song.artist">{{ song.artist }}</p>
          </div>
          <div class="item-actions">
            <span class="action del" title="删除" @click.stop="player.removeSong(index)">✕</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { usePlayerStore } from '@/stores/player'

const player = usePlayerStore()
const router = useRouter()
const showList = ref(false)

function openSongDetail() {
  if (!player.currentSong) return
  router.push('/song')
}

async function onClear() {
  try {
    await ElMessageBox.confirm('确定要清空播放列表吗？', '提示', {
      confirmButtonText: '清空',
      cancelButtonText: '取消',
      type: 'warning',
    })
    player.clearQueue()
    ElMessage.success('已清空')
  } catch (e) {
    // 取消
  }
}

const audioEl = ref(null)
const currentTime = ref(0)
const duration = ref(0)
const muted = ref(false)
const lastVolume = ref(player.volume)

// 拿到真实播放地址后重新加载音频，播放状态就继续播
watch(
  () => player.audioUrl,
  async (url) => {
    await nextTick()
    const el = audioEl.value
    if (!el) return
    currentTime.value = 0
    duration.value = 0
    el.load()
    if (url && player.isPlaying) el.play().catch(() => {})
  },
)

// 没版权 / 接口失败时给个提示
watch(
  () => player.urlError,
  (msg) => {
    if (msg) ElMessage({ message: msg, type: 'warning', duration: 3000 })
  },
)

// 播放 / 暂停
watch(
  () => player.isPlaying,
  (playing) => {
    const el = audioEl.value
    if (!el) return
    if (playing) {
      if (!player.audioUrl) return
      el.play().catch(() => {})
    } else el.pause()
  },
)

// 音量
watch(
  () => player.volume,
  (v) => {
    const el = audioEl.value
    if (el) el.volume = v
  },
  { immediate: true },
)

function onTimeUpdate() {
  const el = audioEl.value
  if (el) {
    currentTime.value = el.currentTime
    player.currentTime = el.currentTime
  }
}

function onLoaded() {
  const el = audioEl.value
  if (!el) return
  duration.value = el.duration || 0
  el.volume = player.volume
}

function onEnded() {
  const el = audioEl.value
  if (player.mode === 'single' && el) {
    el.currentTime = 0
    el.play().catch(() => {})
    return
  }
  player.next()
}

function onSeek(e) {
  const el = audioEl.value
  if (!el) return
  el.currentTime = Number(e.target.value)
  currentTime.value = Number(e.target.value)
  player.currentTime = Number(e.target.value)
}

function onVolume(e) {
  const v = Number(e.target.value) / 100
  player.setVolume(v)
  muted.value = v === 0
  if (v > 0) lastVolume.value = v
}

function toggleMute() {
  if (muted.value || player.volume === 0) {
    muted.value = false
    player.setVolume(lastVolume.value || 0.7)
  } else {
    lastVolume.value = player.volume
    muted.value = true
    player.setVolume(0)
  }
}

function formatTime(sec) {
  if (!sec || Number.isNaN(sec)) return '00:00'
  const m = Math.floor(sec / 60)
  const s = Math.floor(sec % 60)
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
</script>

<style scoped>
.player-bar {
  position: relative;
  flex: none;
  width: 100%;
  height: 72px;
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 0 24px;
  background: #fff;
  border-top: 1px solid #e6e6e6;
  box-shadow: 0 -2px 10px rgba(0, 0, 0, .05);
  z-index: 100;
  box-sizing: border-box;
}
/* 左侧歌曲信息 */
.song-info {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 220px;
  flex: none;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 6px;
  transition: background 0.2s;
}
.song-info:hover {
  background: rgba(0, 0, 0, 0.08);
}
.song-info:hover .song-title {
  color: #d94440;
}
.song-info img {
  width: 48px;
  height: 48px;
  border-radius: 6px;
  object-fit: cover;
  display: block;
}
.song-info .cover-placeholder {
  width: 48px;
  height: 48px;
  border-radius: 6px;
  background: #f0f0f0;
  color: #bbb;
  font-size: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.song-info.disabled {
  cursor: default;
}
.song-text {
  min-width: 0;
}
.song-title {
  margin: 0;
  font-size: 13px;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.song-singer {
  margin: 4px 0 0;
  font-size: 12px;
  color: #999;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
/* 中间控制区 */
.center {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.buttons {
  display: flex;
  align-items: center;
  gap: 22px;
}
.icon-btn {
  border: none;
  background: none;
  padding: 0;
  color: #555;
  cursor: pointer;
  display: flex;
  align-items: center;
  position: relative;
}
.icon-btn:hover {
  color: #d94440;
}
.play-btn {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: none;
  background: #d94440;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}
.play-btn:hover {
  background: #c23a36;
}
.mode-one {
  position: absolute;
  right: -6px;
  bottom: -2px;
  font-size: 9px;
  color: #d94440;
}
/* 进度条 */
.progress {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
}
.time {
  font-size: 11px;
  color: #999;
  width: 34px;
  text-align: center;
  flex: none;
}
.slider {
  flex: 1;
  -webkit-appearance: none;
  appearance: none;
  height: 3px;
  border-radius: 2px;
  background: #e5e5e5;
  outline: none;
  cursor: pointer;
}
.slider::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #d94440;
}
/* 右侧工具 */
.tools {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 200px;
  flex: none;
  justify-content: flex-end;
}
.volume-slider {
  flex: none;
  width: 90px;
}

/* 播放列表按钮 */
.list-btn {
  position: relative;
}
.list-btn.active {
  color: #d94440;
}
.list-count {
  position: absolute;
  top: -6px;
  right: -8px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  background: #d94440;
  border-radius: 8px;
  font-size: 10px;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  line-height: 1;
}

/* 播放列表抽屉遮罩 */
.list-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.3);
  z-index: 1000;
}

/* 播放列表面板 */
.list-panel {
  position: fixed;
  right: 0;
  bottom: 72px;
  width: 360px;
  max-height: calc(100vh - 72px);
  background: #fff;
  border-radius: 12px 12px 0 0;
  box-shadow: -4px -2px 20px rgba(0, 0, 0, 0.15);
  z-index: 1001;
  display: flex;
  flex-direction: column;
  animation: slideUp 0.2s ease-out;
}
@keyframes slideUp {
  from { transform: translateY(20px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

.list-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid #f0f0f0;
  flex: none;
}
.list-title {
  font-size: 15px;
  font-weight: 600;
  color: #333;
}
.clear-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  border: none;
  background: none;
  font-size: 12px;
  color: #999;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 4px;
}
.clear-btn:hover:not([disabled]) {
  color: #d94440;
  background: #fff0ef;
}
.clear-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.list-body {
  flex: 1;
  overflow-y: auto;
  padding: 6px 0;
}
.list-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60px 20px;
  color: #bbb;
  text-align: center;
}
.empty-icon {
  font-size: 48px;
  margin-bottom: 12px;
  color: #ddd;
}
.list-empty p {
  margin: 0 0 6px;
  font-size: 14px;
  color: #999;
}
.list-empty span {
  font-size: 12px;
}

/* 列表里的每首歌 */
.list-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 20px;
  cursor: pointer;
  transition: background 0.15s;
}
.list-item:hover {
  background: #f7f7f7;
}
.list-item.playing {
  background: #fff0ef;
}
.list-item.playing .item-name {
  color: #d94440;
}
.item-index {
  width: 22px;
  font-size: 13px;
  color: #bbb;
  text-align: center;
  flex: none;
}
/* 正在播放时的跳动音波动画 */
.item-playing {
  width: 22px;
  height: 18px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 2px;
  flex: none;
}
.item-playing span {
  width: 3px;
  height: 4px;
  background: #d94440;
  border-radius: 2px;
  animation: wave 1s ease-in-out infinite;
}
.item-playing span:nth-child(1) { animation-delay: 0s; }
.item-playing span:nth-child(2) { animation-delay: 0.2s; }
.item-playing span:nth-child(3) { animation-delay: 0.4s; }
@keyframes wave {
  0%, 100% { height: 4px; }
  50% { height: 16px; }
}
.item-info {
  flex: 1;
  min-width: 0;
}
.item-name {
  margin: 0;
  font-size: 13px;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.item-artist {
  margin: 3px 0 0;
  font-size: 12px;
  color: #999;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.item-actions {
  flex: none;
  opacity: 0;
  transition: opacity 0.15s;
}
.list-item:hover .item-actions {
  opacity: 1;
}
.action {
  font-size: 13px;
  color: #ccc;
  cursor: pointer;
  padding: 4px 8px;
  border-radius: 50%;
}
.action:hover {
  color: #d94440;
  background: #fff0ef;
}
</style>
