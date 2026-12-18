<template>
  <div class="song-page">
    <!-- 未选歌提示 -->
    <div class="empty-page" v-if="!player.currentSong">
      <div class="empty-icon">♪</div>
      <p>还没有播放的歌曲</p>
      <span>去发现音乐或搜索一首歌，点一下就能在这里看歌词和评论</span>
    </div>

    <template v-else>
      <!-- 上半部分：封面 + 歌词 -->
      <div class="song-main">
        <div class="cover-wrap">
          <img :src="player.currentSong.pic" :alt="player.currentSong.name">
        </div>

        <div class="right">
          <h2 class="title">{{ player.currentSong.name }}</h2>
          <p class="meta">
            <span>歌手：{{ player.currentSong.artist }}</span>
            <span class="dot">·</span>
            <span>专辑：{{ player.currentSong.album }}</span>
          </p>

          <div class="lyric-box" ref="lyricBox">
            <p v-if="loadingLrc" class="lyric-empty">歌词加载中…</p>
            <template v-else-if="lrc.length">
              <p
                v-for="(line, index) in lrc"
                :key="index"
                class="lyric-line"
                :class="{ active: index === activeLine }"
                @click="seekTo(line.time)"
              >
                {{ line.text }}
              </p>
            </template>
            <p v-else class="lyric-empty">暂无歌词</p>
          </div>
        </div>
      </div>

      <!-- 评论区 -->
      <div class="comment-box">
        <h3 class="comment-title">
          评论
          <span class="comment-total" v-if="commentTotal">({{ commentTotal }})</span>
        </h3>

        <div class="comment-input">
          <input v-model="draft" type="text" placeholder="说点什么吧…" @keyup.enter="sendComment">
          <button @click="sendComment">发送</button>
        </div>

        <!-- 精彩评论 -->
        <div v-if="hotComments.length" class="hot-section">
          <p class="section-label">精彩评论</p>
          <div class="comment-item" v-for="item in hotComments" :key="item.commentId">
            <img class="avatar" :src="item.avatar" :alt="item.nick">
            <div class="comment-body">
              <p class="nick">{{ item.nick }}</p>
              <p class="text">{{ item.content }}</p>
              <p class="foot">
                <span>{{ item.time }}</span>
                <span class="like" @click="toggleLike(item)">♡ {{ item.likedCount }}</span>
              </p>
            </div>
          </div>
        </div>

        <!-- 最新评论 -->
        <div class="latest-section">
          <p class="section-label" v-if="hotComments.length">最新评论</p>
          <div class="comment-item" v-for="item in comments" :key="item.commentId">
            <img class="avatar" :src="item.avatar" :alt="item.nick">
            <div class="comment-body">
              <p class="nick">{{ item.nick }}</p>
              <p class="text">{{ item.content }}</p>
              <p class="foot">
                <span>{{ item.time }}</span>
                <span class="like" @click="toggleLike(item)">♡ {{ item.likedCount }}</span>
              </p>
            </div>
          </div>
          <div v-if="!comments.length && !loadingComments" class="no-comment">
            还没有评论，快来抢沙发吧
          </div>
          <div v-if="loadingComments" class="no-comment">评论加载中…</div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { usePlayerStore } from '@/stores/player'
import { getLyric, getSongComments } from '@/api/music'

const player = usePlayerStore()
const lyricBox = ref(null)
const draft = ref('')

// ---------- 歌词 ----------
const lrc = ref([])
const loadingLrc = ref(false)

// 解析 LRC：[mm:ss.xx]歌词 → { time, text }
function parseLrc(raw) {
  if (!raw) return []
  const lines = raw.split(/\r?\n/)
  const result = []
  const reg = /\[(\d{1,2}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g
  lines.forEach((line) => {
    const text = line.replace(reg, '').trim()
    if (!text) return
    let match
    reg.lastIndex = 0
    while ((match = reg.exec(line)) !== null) {
      const m = Number(match[1])
      const s = Number(match[2])
      const ms = match[3] ? Number(match[3].padEnd(3, '0').slice(0, 3)) : 0
      result.push({ time: m * 60 + s + ms / 1000, text })
    }
  })
  return result.sort((a, b) => a.time - b.time)
}

async function loadLyric() {
  const song = player.currentSong
  if (!song?.id) {
    lrc.value = []
    return
  }
  loadingLrc.value = true
  try {
    const raw = await getLyric(song.id)
    lrc.value = parseLrc(raw)
  } catch (e) {
    lrc.value = []
  } finally {
    loadingLrc.value = false
  }
}

// 当前唱到哪一句
const activeLine = computed(() => {
  if (!lrc.value.length) return -1
  const t = player.currentTime
  let index = -1
  for (let i = 0; i < lrc.value.length; i += 1) {
    if (lrc.value[i].time <= t) index = i
    else break
  }
  return index
})

// 高亮那句滚到中间
watch(activeLine, async (index) => {
  await nextTick()
  const box = lyricBox.value
  if (!box || index < 0) return
  const el = box.children[index]
  if (!el) return
  box.scrollTo({
    top: el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2,
    behavior: 'smooth',
  })
})

// 点击歌词跳转到对应时间
function seekTo(time) {
  player.seek(time)
  if (!player.isPlaying) player.toggle()
}

// ---------- 评论 ----------
const hotComments = ref([])
const comments = ref([])
const commentTotal = ref(0)
const loadingComments = ref(false)

// 把接口返回的评论标准化
function normalizeComment(c) {
  return {
    commentId: c.commentId,
    nick: c.user?.nickname || '匿名用户',
    avatar: c.user?.avatarUrl || '',
    content: c.content || '',
    time: formatCommentTime(c.time),
    likedCount: c.likedCount || 0,
  }
}

function formatCommentTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const now = Date.now()
  const diff = now - d.getTime()
  const min = 60 * 1000
  const hour = 60 * min
  const day = 24 * hour
  if (diff < min) return '刚刚'
  if (diff < hour) return `${Math.floor(diff / min)} 分钟前`
  if (diff < day) return `${Math.floor(diff / hour)} 小时前`
  if (diff < 7 * day) return `${Math.floor(diff / day)} 天前`
  return `${d.getMonth() + 1}月${d.getDate()}日`
}

async function loadComments() {
  const song = player.currentSong
  if (!song?.id) {
    hotComments.value = []
    comments.value = []
    commentTotal.value = 0
    return
  }
  loadingComments.value = true
  try {
    const res = await getSongComments(song.id, 20)
    commentTotal.value = res.total
    hotComments.value = res.hot.map(normalizeComment)
    comments.value = res.comments.map(normalizeComment)
  } catch (e) {
    hotComments.value = []
    comments.value = []
  } finally {
    loadingComments.value = false
  }
}

function toggleLike(item) {
  item.likedCount += 1
}

function sendComment() {
  const text = draft.value.trim()
  if (!text) return
  comments.value.unshift({
    commentId: Date.now(),
    nick: '我',
    avatar: '',
    content: text,
    time: '刚刚',
    likedCount: 0,
  })
  commentTotal.value += 1
  draft.value = ''
}

// 切歌时重新加载歌词和评论
watch(
  () => player.currentSong?.id,
  () => {
    loadLyric()
    loadComments()
  },
  { immediate: true },
)
</script>

<style scoped>
.song-page {
  max-width: 1000px;
  margin: 0 auto;
  padding: 30px 0 40px;
}

/* 未选歌提示 */
.empty-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 120px 20px;
  text-align: center;
}
.empty-icon {
  font-size: 64px;
  color: #ddd;
  margin-bottom: 16px;
}
.empty-page p {
  margin: 0 0 6px;
  font-size: 16px;
  color: #666;
}
.empty-page span {
  font-size: 13px;
  color: #999;
}

/* 封面 + 歌词 */
.song-main {
  display: flex;
  gap: 40px;
}
.cover-wrap {
  width: 260px;
  height: 260px;
  flex: none;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.18);
}
.cover-wrap img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.right {
  flex: 1;
  min-width: 0;
}
.title {
  margin: 6px 0 0;
  font-size: 24px;
  font-weight: 500;
  color: #333;
}
.meta {
  margin: 10px 0 0;
  font-size: 13px;
  color: #999;
}
.dot {
  margin: 0 6px;
}

/* 歌词滚动区 */
.lyric-box {
  margin-top: 18px;
  height: 260px;
  overflow-y: auto;
  scrollbar-width: thin;
  padding: 20px 0;
}
.lyric-line {
  min-height: 34px;
  line-height: 1.9;
  padding: 4px 0;
  margin: 0;
  font-size: 14px;
  color: #9b9b9b;
  cursor: pointer;
  transition: color 0.2s;
}
.lyric-line:hover {
  color: #666;
}
.lyric-line.active:hover {
  color: #d94440;
}
.lyric-line.active {
  color: #d94440;
  font-weight: 600;
  font-size: 15px;
}
.lyric-empty {
  color: #b0b0b0;
  font-size: 13px;
  text-align: center;
  padding-top: 90px;
}

/* 评论区 */
.comment-box {
  margin-top: 34px;
}
.comment-title {
  font-size: 15px;
  font-weight: 600;
  color: #333;
  margin: 0 0 14px;
  padding-bottom: 10px;
  border-bottom: 1px solid #eee;
}
.comment-total {
  font-size: 13px;
  font-weight: 400;
  color: #999;
  margin-left: 6px;
}
.comment-input {
  display: flex;
  gap: 10px;
  margin-bottom: 18px;
}
.comment-input input {
  flex: 1;
  height: 34px;
  padding: 0 12px;
  font-size: 13px;
  color: #333;
  border: 1px solid #e5e5e5;
  border-radius: 17px;
  outline: none;
}
.comment-input input:focus {
  border-color: #d94440;
}
.comment-input button {
  padding: 0 20px;
  height: 34px;
  border: none;
  border-radius: 17px;
  background: #d94440;
  color: #fff;
  font-size: 13px;
  cursor: pointer;
}
.comment-input button:hover {
  background: #c53a36;
}

.section-label {
  margin: 16px 0 8px;
  font-size: 13px;
  color: #666;
  font-weight: 600;
}
.hot-section {
  margin-bottom: 8px;
}

.comment-item {
  display: flex;
  gap: 12px;
  padding: 14px 0;
  border-bottom: 1px solid #f4f4f4;
}
.avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: #f0f0f0;
  object-fit: cover;
  flex: none;
}
.comment-body {
  flex: 1;
  min-width: 0;
}
.nick {
  margin: 0;
  font-size: 13px;
  color: #3d7bb8;
}
.text {
  margin: 6px 0 0;
  font-size: 13px;
  line-height: 1.7;
  color: #333;
  word-break: break-all;
}
.foot {
  margin: 8px 0 0;
  font-size: 12px;
  color: #b0b0b0;
  display: flex;
  gap: 18px;
}
.like {
  cursor: pointer;
  user-select: none;
}
.like:hover {
  color: #d94440;
}
.no-comment {
  padding: 40px 0;
  text-align: center;
  font-size: 13px;
  color: #bbb;
}
</style>
