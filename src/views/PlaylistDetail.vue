<template>
  <div class="detail-page">
    <p class="tip" v-if="loading">加载中…</p>
    <p class="tip" v-else-if="failed">
      歌单加载失败，确认本地 NeteaseCloudMusicApi（http://localhost:3000）已启动
    </p>

    <template v-else-if="playlist">
      <!-- 歌单信息 -->
      <div class="head">
        <img class="cover" :src="playlist.cover" :alt="playlist.name">
        <div class="info">
          <h2 class="title">{{ playlist.name }}</h2>

          <div class="creator">
            <img class="avatar" :src="playlist.creatorAvatar" alt="">
            <span class="nick">{{ playlist.creator }}</span>
            <span class="date" v-if="playlist.createDate">{{ playlist.createDate }} 创建</span>
          </div>

          <button class="play-all" @click="playAll">
            <span class="play-icon">▶</span>
            播放全部
          </button>

          <p class="meta">
            <span class="label">播放量：</span>
            <span>{{ playlist.playCount }}</span>
            <span class="label gap">歌曲数：</span>
            <span>{{ playlist.trackCount }}</span>
          </p>
          <p class="meta">
            <span class="label">标签：</span>
            <span>{{ playlist.tags.length ? playlist.tags.join(' / ') : '暂无标签' }}</span>
          </p>
          <p class="meta">
            <span class="label">简介：</span>
            <span>{{ playlist.desc || '这个歌单还没有简介' }}</span>
          </p>
        </div>
      </div>

      <!-- 歌曲列表 -->
      <div class="list-bar">
        <div class="bar-tabs">
          <span class="bar-tab active">歌曲列表</span>
          <span class="bar-tab">评论({{ playlist.commentCount }})</span>
        </div>
        <input class="search" v-model="keyword" type="text" placeholder="搜索歌单音乐">
      </div>

      <div class="song-head">
        <span></span>
        <span>音乐标题</span>
        <span>歌手</span>
        <span>专辑</span>
        <span>时长</span>
      </div>

      <div
        class="song-row"
        :class="{ playing: player.currentSong?.id === song.id }"
        v-for="(song, index) in tracks"
        :key="song.id"
        @click="playSong(index)"
      >
        <span class="col-index">{{ String(index + 1).padStart(2, '0') }}</span>
        <div class="col-title">
          <img class="col-cover" :src="song.pic" :alt="song.name">
          <span class="song-name">{{ song.name }}</span>
        </div>
        <span class="col-artist">{{ song.artist }}</span>
        <span class="col-album">{{ song.album }}</span>
        <span class="col-time">{{ formatTime(song.duration) }}</span>
      </div>

      <p class="empty" v-if="tracks.length === 0">没有找到相关歌曲</p>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { getPlaylistDetail, getPlaylistTracks, cover, formatPlayCount } from '@/api/music'
import { usePlayerStore } from '@/stores/player'

const route = useRoute()
const player = usePlayerStore()
const keyword = ref('')

const playlist = ref(null)
const songs = ref([])
const loading = ref(false)
const failed = ref(false)

// 歌曲没有版权音频，先用本地示例音频轮着播

function formatDate(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

async function load() {
  loading.value = true
  failed.value = false
  playlist.value = null
  songs.value = []
  try {
    const id = route.params.id
    const [info, tracks] = await Promise.all([getPlaylistDetail(id), getPlaylistTracks(id)])
    playlist.value = {
      name: info.name,
      cover: cover(info.coverImgUrl, 400),
      creator: info.creator?.nickname || '',
      creatorAvatar: cover(info.creator?.avatarUrl, 60),
      createDate: formatDate(info.createTime),
      tags: info.tags || [],
      desc: info.description || '',
      trackCount: info.trackCount || 0,
      playCount: formatPlayCount(info.playCount),
      commentCount: info.commentCount || 0,
    }
    songs.value = tracks.map((song, index) => ({
      id: song.id,
      name: song.name,
      artist: (song.ar || []).map((a) => a.name).join('/'),
      album: song.al?.name || '',
      pic: cover(song.al?.picUrl, 100),
      duration: Math.round((song.dt || 0) / 1000),
    }))
  } catch (e) {
    failed.value = true
  } finally {
    loading.value = false
  }
}

// 搜索框过滤
const tracks = computed(() => {
  const kw = keyword.value.trim()
  if (!kw) return songs.value
  return songs.value.filter(
    (song) => song.name.includes(kw) || song.artist.includes(kw) || song.album.includes(kw),
  )
})

function playSong(index) {
  player.addSong(tracks.value[index])
}

function playAll() {
  if (tracks.value.length) player.playQueue(tracks.value, 0)
}

function formatTime(sec) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

onMounted(load)
watch(() => route.params.id, load)
</script>

<style scoped>
.detail-page {
  max-width: 1000px;
  margin: 0 auto;
  padding-bottom: 40px;
}

/* 顶部信息 */
.head {
  display: flex;
  gap: 26px;
  padding: 24px 0 20px;
}
.cover {
  width: 180px;
  height: 180px;
  border-radius: 8px;
  object-fit: cover;
  flex: none;
  display: block;
}
.info {
  min-width: 0;
}
.title {
  margin: 4px 0 0;
  font-size: 22px;
  font-weight: 500;
  color: #333;
}
.creator {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 14px;
  font-size: 12px;
  color: #666;
}
.avatar {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  object-fit: cover;
}
.nick {
  color: #333;
}
.date {
  color: #999;
}
.play-all {
  margin-top: 16px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 16px;
  border: none;
  border-radius: 4px;
  background: #d94440;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
}
.play-all:hover {
  background: #c53a36;
}
.play-icon {
  font-size: 11px;
}
.meta {
  margin: 12px 0 0;
  font-size: 12px;
  line-height: 1.9;
  color: #666;
}
.label {
  color: #999;
}
.gap {
  margin-left: 14px;
}

/* 列表标题栏 */
.list-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #eee;
  padding-bottom: 10px;
}
.bar-tabs {
  display: flex;
  gap: 26px;
  font-size: 14px;
}
.bar-tab {
  color: #666;
  cursor: default;
}
.bar-tab.active {
  color: #333;
  font-weight: 600;
  padding-bottom: 9px;
  border-bottom: 2px solid #d94440;
}
.search {
  width: 160px;
  height: 26px;
  padding: 0 10px;
  font-size: 12px;
  border: 1px solid #e5e5e5;
  border-radius: 13px;
  outline: none;
  color: #333;
}
.search:focus {
  border-color: #d94440;
}

/* 歌曲表格 */
.song-head,
.song-row {
  display: grid;
  grid-template-columns: 46px 2fr 1fr 1.4fr 60px;
  align-items: center;
  gap: 16px;
  font-size: 13px;
}
.song-head {
  padding: 12px 12px;
  color: #999;
  font-size: 12px;
}
.song-row {
  padding: 8px 12px;
  border-radius: 6px;
  cursor: pointer;
}
.song-row:nth-child(even) {
  background: #fafafa;
}
.song-row:hover {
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
  width: 40px;
  height: 40px;
  border-radius: 4px;
  object-fit: cover;
  flex: none;
  display: block;
}
.song-name {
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
.song-row.playing .song-name,
.song-row.playing .col-index {
  color: #d94440;
}
.empty {
  text-align: center;
  color: #999;
  font-size: 13px;
  padding: 30px 0;
}
.tip {
  margin: 60px 0;
  text-align: center;
  font-size: 13px;
  color: #999;
}
</style>
