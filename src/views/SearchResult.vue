<template>
  <div class="search-page">
    <div class="page-head">
      <h4 class="page-title">
        搜索「{{ keywords }}」
        <span class="count" v-if="!loading && !failed">{{ countText }}</span>
      </h4>
    </div>

    <!-- 搜索类型 -->
    <div class="type-tabs">
      <span
        v-for="item in types"
        :key="item.type"
        class="type-tab"
        :class="{ active: activeType === item.type }"
        @click="switchType(item.type)"
      >{{ item.label }}</span>
    </div>

    <p class="tip" v-if="loading">搜索中…</p>
    <p class="tip" v-else-if="failed">
      搜索失败，请先在本地启动 NeteaseCloudMusicApi（http://localhost:3000）
    </p>
    <p class="tip" v-else-if="isEmpty">没有找到相关内容，换个关键词试试</p>

    <!-- 单曲列表 -->
    <div class="song-table" v-else-if="activeType === 1">
      <div class="table-head">
        <span></span>
        <span>音乐标题</span>
        <span>歌手</span>
        <span>专辑</span>
        <span>时长</span>
      </div>
      <div
        class="table-row"
        :class="{ playing: player.currentSong?.id === song.id }"
        v-for="(song, index) in songs"
        :key="song.id"
        @click="playSong(index)"
      >
        <span class="col-index">{{ String(index + 1).padStart(2, '0') }}</span>
        <div class="col-title">
          <img v-if="song.pic" class="col-cover" :src="song.pic" :alt="song.name">
          <div v-else class="col-cover placeholder">♪</div>
          <span class="col-name">{{ song.name }}</span>
        </div>
        <span class="col-artist">{{ song.artist }}</span>
        <span class="col-album">{{ song.album }}</span>
        <span class="col-time">{{ formatTime(song.duration) }}</span>
      </div>
    </div>

    <!-- 歌单 / 歌手 / 专辑 -->
    <div class="card-grid" v-else>
      <div
        class="grid-item"
        v-for="item in cards"
        :key="item.id"
        :class="{ clickable: activeType === 1000 }"
        @click="openCard(item)"
      >
        <div class="grid-cover" :class="{ round: activeType === 100 }">
          <img v-if="item.pic" :src="item.pic" :alt="item.name">
          <div v-else class="cover-placeholder">♫</div>
        </div>
        <p class="grid-name">{{ item.name }}</p>
        <p class="grid-sub">{{ item.sub }}</p>
      </div>
    </div>

    <!-- 分页器 -->
    <div class="pager" v-if="totalPages > 1 && !loading && !failed">
      <span
        class="pager-btn"
        :class="{ disabled: page <= 1 }"
        @click="changePage(page - 1)"
      >‹</span>
      <template v-for="(p, idx) in pageNumbers" :key="idx">
        <span
          v-if="p === '...'"
          class="pager-ellipsis"
        >…</span>
        <span
          v-else
          class="pager-btn"
          :class="{ active: p === page }"
          @click="changePage(p)"
        >{{ p }}</span>
      </template>
      <span
        class="pager-btn"
        :class="{ disabled: page >= totalPages }"
        @click="changePage(page + 1)"
      >›</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePlayerStore } from '@/stores/player'
import { searchSongs, searchByType, getSongCovers, cover, formatPlayCount } from '@/api/music'

const route = useRoute()
const router = useRouter()
const player = usePlayerStore()

const types = [
  { label: '单曲', type: 1 },
  { label: '歌单', type: 1000 },
  { label: '歌手', type: 100 },
  { label: '专辑', type: 10 },
]

const keywords = ref('')
const activeType = ref(1)
const songs = ref([])
const cards = ref([])
const count = ref(0)
const loading = ref(false)
const failed = ref(false)

// 分页
const page = ref(1)
const pageSize = 30

const isEmpty = computed(() => songs.value.length === 0 && cards.value.length === 0)

const totalPages = computed(() => Math.max(1, Math.ceil(count.value / pageSize)))

// 生成要显示的页码：首末页 + 当前页前后各 2 页，中间用 ...
const pageNumbers = computed(() => {
  const total = totalPages.value
  const cur = page.value
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const arr = [1]
  const left = Math.max(2, cur - 2)
  const right = Math.min(total - 1, cur + 2)
  if (left > 2) arr.push('...')
  for (let i = left; i <= right; i++) arr.push(i)
  if (right < total - 1) arr.push('...')
  arr.push(total)
  return arr
})

const countText = computed(() => {
  if (activeType.value === 1) return `共 ${count.value} 首`
  if (activeType.value === 1000) return `共 ${count.value} 张歌单`
  if (activeType.value === 100) return `共 ${count.value} 位歌手`
  return `共 ${count.value} 张专辑`
})

async function load() {
  keywords.value = String(route.query.keywords || '').trim()
  if (!keywords.value) {
    songs.value = []
    cards.value = []
    count.value = 0
    return
  }
  loading.value = true
  failed.value = false
  songs.value = []
  cards.value = []
  count.value = 0
  const offset = (page.value - 1) * pageSize
  try {
    if (activeType.value === 1) {
      const res = await searchSongs(keywords.value, pageSize, offset)
      count.value = res.count
      // 搜索接口不带封面，按 id 再批量查一次
      const covers = await getSongCovers(res.songs.map((item) => item.id))
      songs.value = res.songs.map((item, index) => ({
        id: item.id,
        name: item.name,
        artist: (item.artists || []).map((a) => a.name).join('/'),
        album: item.album?.name || '',
        pic: cover(covers[item.id], 100),
        duration: Math.round((item.duration || 0) / 1000),
      }))
    } else {
      const res = await searchByType(keywords.value, activeType.value, pageSize, offset)
      if (activeType.value === 1000) {
        count.value = res.playlistCount || 0
        cards.value = (res.playlists || []).map((item) => ({
          id: item.id,
          name: item.name,
          pic: cover(item.coverImgUrl, 300),
          sub: `${formatPlayCount(item.playCount)} 播放 · ${item.trackCount} 首`,
        }))
      } else if (activeType.value === 100) {
        count.value = res.artistCount || 0
        cards.value = (res.artists || []).map((item) => ({
          id: item.id,
          name: item.name,
          pic: cover(item.picUrl, 200),
          sub: `${item.musicSize} 首单曲 · ${item.albumSize} 张专辑`,
        }))
      } else {
        count.value = res.albumCount || 0
        cards.value = (res.albums || []).map((item) => ({
          id: item.id,
          name: item.name,
          pic: cover(item.picUrl, 300),
          sub: (item.artists || []).map((a) => a.name).join('/'),
        }))
      }
    }
  } catch (e) {
    failed.value = true
  } finally {
    loading.value = false
  }
}

function switchType(type) {
  if (activeType.value === type) return
  activeType.value = type
  page.value = 1
  load()
}

function changePage(p) {
  if (p < 1 || p > totalPages.value || p === page.value) return
  page.value = p
  load()
  // 回到列表顶部
  document.querySelector('.main')?.scrollTo({ top: 0, behavior: 'smooth' })
}

function playSong(index) {
  player.addSong(songs.value[index])
}

function openCard(item) {
  if (activeType.value === 1000) router.push(`/playlist/${item.id}`)
}

function formatTime(sec) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

onMounted(load)
watch(() => route.query.keywords, () => {
  page.value = 1
  load()
})
</script>

<style scoped>
.search-page {
  max-width: 1000px;
  margin: 0 auto;
  padding-bottom: 40px;
}
.page-head {
  margin: 24px 0 12px;
}
.page-title {
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin: 0;
}
.count {
  margin-left: 8px;
  font-size: 13px;
  font-weight: 400;
  color: #999;
}

/* 类型标签 */
.type-tabs {
  display: flex;
  gap: 26px;
  margin-bottom: 16px;
  border-bottom: 1px solid #eee;
}
.type-tab {
  padding-bottom: 10px;
  font-size: 14px;
  color: #666;
  cursor: pointer;
  border-bottom: 2px solid transparent;
}
.type-tab:hover {
  color: #d94440;
}
.type-tab.active {
  color: #333;
  font-weight: 600;
  border-bottom-color: #d94440;
}

/* 单曲表格 */
.table-head,
.table-row {
  display: grid;
  grid-template-columns: 46px 2fr 1fr 1.5fr 60px;
  align-items: center;
  gap: 16px;
  font-size: 13px;
}
.table-head {
  padding: 0 12px 10px;
  color: #999;
  font-size: 12px;
}
.table-row {
  padding: 10px 12px;
  border-radius: 6px;
  cursor: pointer;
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
.col-title {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.col-cover {
  width: 44px;
  height: 44px;
  border-radius: 4px;
  object-fit: cover;
  display: block;
  flex: none;
}
.col-cover.placeholder {
  background: #f0f0f0;
  color: #bbb;
  font-size: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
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
.table-row.playing .col-name,
.table-row.playing .col-index {
  color: #d94440;
}

/* 歌单 / 歌手 / 专辑卡片 */
.card-grid {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 22px 16px;
}
.grid-item {
  cursor: default;
}
.grid-item.clickable {
  cursor: pointer;
}
.grid-cover {
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 8px;
  overflow: hidden;
  background: #f5f5f5;
}
.grid-cover.round,
.grid-cover.round img {
  border-radius: 50%;
}
.grid-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.3s;
}
.grid-item:hover .grid-cover img {
  transform: scale(1.05);
}
.cover-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ccc;
  font-size: 26px;
}
.grid-name {
  margin: 8px 0 0;
  font-size: 13px;
  color: #333;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.grid-item:hover .grid-name {
  color: #d94440;
}
.grid-sub {
  margin: 4px 0 0;
  font-size: 12px;
  color: #999;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.tip {
  margin: 60px 0;
  text-align: center;
  font-size: 13px;
  color: #999;
}

/* 分页器 */
.pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 30px;
}
.pager-btn {
  min-width: 32px;
  height: 32px;
  padding: 0 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  background: #fff;
  font-size: 13px;
  color: #666;
  cursor: pointer;
  user-select: none;
  transition: all 0.15s;
}
.pager-btn:hover:not(.disabled):not(.active) {
  border-color: #d94440;
  color: #d94440;
}
.pager-btn.active {
  background: #d94440;
  border-color: #d94440;
  color: #fff;
}
.pager-btn.disabled {
  color: #ccc;
  cursor: not-allowed;
}
.pager-ellipsis {
  padding: 0 4px;
  color: #999;
  font-size: 13px;
}
</style>
