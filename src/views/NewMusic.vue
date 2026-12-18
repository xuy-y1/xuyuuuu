<template>
  <div class="newmusic-page">
    <div class="page-head">
      <h4 class="page-title">最新音乐</h4>
      <div class="tabs">
        <span
          v-for="tab in tabs"
          :key="tab.label"
          class="tab"
          :class="{ active: activeTab === tab.label }"
          @click="activeTab = tab.label"
        >{{ tab.label }}</span>
      </div>
    </div>

    <p class="tip" v-if="loading">加载中…</p>
    <p class="tip" v-else-if="failed">
      接口没响应，请先在本地启动 NeteaseCloudMusicApi（http://localhost:3000）
    </p>

    <div class="song-table" v-else>
      <div
        class="table-row"
        :class="{ playing: player.currentSong?.id === song.id }"
        v-for="(song, index) in songs"
        :key="song.id"
        @click="playSong(song, index)"
      >
        <span class="col-index">{{ String(index + 1).padStart(2, '0') }}</span>
        <img class="col-cover" :src="song.pic" :alt="song.name">
        <span class="col-name">{{ song.name }}</span>
        <span class="col-artist">{{ song.artist }}</span>
        <span class="col-album">{{ song.album }}</span>
        <span class="col-time">{{ formatTime(song.duration) }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import { usePlayerStore } from '@/stores/player'
import { getNewSongs, cover } from '@/api/music'

const player = usePlayerStore()

// 接口的地区参数：0 全部 / 7 华语 / 96 欧美 / 8 日本 / 16 韩国
const tabs = [
  { label: '全部', type: 0 },
  { label: '华语', type: 7 },
  { label: '欧美', type: 96 },
  { label: '日本', type: 8 },
  { label: '韩国', type: 16 },
]
const activeTab = ref('全部')

const songs = ref([])
const loading = ref(false)
const failed = ref(false)

// 没有版权音频，先用本地示例音频轮着播

async function load() {
  loading.value = true
  failed.value = false
  try {
    const type = tabs.find((t) => t.label === activeTab.value)?.type ?? 0
    const list = await getNewSongs(type)
    songs.value = list.map((item, index) => ({
      id: item.id,
      name: item.name,
      artist: (item.artists || []).map((a) => a.name).join('/'),
      album: item.album?.name || '',
      pic: cover(item.album?.picUrl, 100),
      duration: Math.round((item.duration || 0) / 1000),
    }))
  } catch (e) {
    failed.value = true
    songs.value = []
  } finally {
    loading.value = false
  }
}

function playSong(song, index) {
  player.addSong(song)
}

function formatTime(sec) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

onMounted(load)
watch(activeTab, load)

</script>

<style scoped>
.newmusic-page {
  max-width: 1000px;
  margin: 0 auto;
}
.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 24px 0 8px;
}
.page-title {
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin: 0;
}
.tabs {
  display: flex;
  gap: 18px;
  font-size: 13px;
  color: #666;
}
.tab {
  cursor: pointer;
}
.tab:hover {
  color: #d94440;
}
.tab.active {
  color: #d94440;
  font-weight: 600;
}
.song-table {
  margin-bottom: 40px;
}
.table-row {
  display: grid;
  grid-template-columns: 46px 44px 1.5fr 1fr 1.5fr 60px;
  align-items: center;
  gap: 16px;
  padding: 10px 12px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
}
.table-row:nth-child(odd) {
  background: #fafafa;
}
.table-row:hover {
  background: #f2f2f2;
}
.col-index {
  color: #999;
  text-align: right;
}
.col-cover {
  width: 44px;
  height: 44px;
  border-radius: 4px;
  object-fit: cover;
  display: block;
}
.col-name {
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.col-artist,
.col-album {
  color: #666;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.col-time {
  color: #999;
  text-align: right;
}
/* 正在播放的那首 */
.table-row.playing .col-name,
.table-row.playing .col-index {
  color: #d94440;
}
.tip {
  margin: 40px 0;
  text-align: center;
  font-size: 13px;
  color: #999;
}
</style>
