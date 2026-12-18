<template>
  <div class="mv-page">
    <!-- 标题 -->
    <h2 class="page-title">最新MV</h2>

    <!-- 筛选栏 -->
    <div class="filter-bar">
      <div class="filter-row">
        <span class="filter-label">地区</span>
        <span
          v-for="opt in areaOptions"
          :key="opt"
          class="filter-tag"
          :class="{ active: area === opt }"
          @click="onFilter({ area: opt })"
        >{{ opt }}</span>
      </div>
      <div class="filter-row">
        <span class="filter-label">类型</span>
        <span
          v-for="opt in typeOptions"
          :key="opt"
          class="filter-tag"
          :class="{ active: type === opt }"
          @click="onFilter({ type: opt })"
        >{{ opt }}</span>
      </div>
      <div class="filter-row">
        <span class="filter-label">排序</span>
        <span
          v-for="opt in orderOptions"
          :key="opt"
          class="filter-tag"
          :class="{ active: order === opt }"
          @click="onFilter({ order: opt })"
        >{{ opt }}</span>
      </div>
    </div>

    <!-- 列表 -->
    <div v-if="loading && !list.length" class="loading">加载中…</div>
    <div v-else-if="!list.length" class="empty">暂无 MV</div>
    <div v-else class="mv-grid">
      <div class="mv-card" v-for="item in list" :key="item.id" @click="playMv(item)">
        <div class="cover-wrap">
          <img :src="coverHD(item.cover || item.imgurl)" :alt="item.name" loading="lazy">
          <div class="play-mask">
            <svg viewBox="0 0 24 24" width="40" height="40">
              <path d="M8 5v14l11-7z" fill="#fff" />
            </svg>
          </div>
          <span class="duration" v-if="item.duration">{{ formatDuration(item.duration) }}</span>
        </div>
        <p class="mv-name" :title="item.name">{{ item.name }}</p>
        <p class="mv-artist" :title="item.artistName">{{ item.artistName }}</p>
      </div>
    </div>

    <!-- 分页 -->
    <div class="pagination" v-if="totalPages > 1">
      <button :disabled="page === 1" @click="goPage(page - 1)">上一页</button>
      <span class="pager" v-for="p in pageNums" :key="p" :class="{ cur: p === page }" @click="goPage(p)">{{ p }}</span>
      <button :disabled="page === totalPages" @click="goPage(page + 1)">下一页</button>
    </div>

    <!-- MV 播放弹窗 -->
    <div class="mv-mask" v-if="playing" @click.self="closePlayer">
      <div class="mv-player">
        <div class="player-head">
          <span class="player-title">{{ currentMv.name }} - {{ currentMv.artistName }}</span>
          <span class="player-close" @click="closePlayer">✕</span>
        </div>
        <video
          v-if="videoUrl"
          ref="videoRef"
          :src="videoUrl"
          controls
          autoplay
          class="video-tag"
        ></video>
        <div v-else class="video-loading">视频加载中…</div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { getAllMvs, getMvUrl } from '@/api/music'

// 高清封面：网易云图片 URL 加 ?param=宽x高
function coverHD(url, size = 400) {
  if (!url) return ''
  return `${url.split('?')[0]}?param=${size}y${size}`
}

// 筛选选项
const areaOptions = ['全部', '内地', '港台', '欧美', '日本', '韩国']
const typeOptions = ['全部', '官方版', '原生', '现场版', '网易云出品']
const orderOptions = ['上升最快', '最热', '最新']

// 筛选状态
const area = ref('全部')
const type = ref('全部')
const order = ref('上升最快')
const page = ref(1)
const pageSize = 30
const total = ref(0)
const list = ref([])
const loading = ref(false)

// 播放器
const playing = ref(false)
const currentMv = ref({})
const videoUrl = ref('')
const videoRef = ref(null)

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))

const pageNums = computed(() => {
  const pages = []
  const tp = totalPages.value
  const cur = page.value
  if (tp <= 7) {
    for (let i = 1; i <= tp; i += 1) pages.push(i)
  } else {
    pages.push(1)
    const start = Math.max(2, cur - 2)
    const end = Math.min(tp - 1, cur + 2)
    if (start > 2) pages.push('...')
    for (let i = start; i <= end; i += 1) pages.push(i)
    if (end < tp - 1) pages.push('...')
    pages.push(tp)
  }
  return pages
})

function onFilter(patch) {
  if (patch.area !== undefined) area.value = patch.area
  if (patch.type !== undefined) type.value = patch.type
  if (patch.order !== undefined) order.value = patch.order
  page.value = 1
  loadList()
}

async function loadList() {
  loading.value = true
  try {
    const res = await getAllMvs({
      area: area.value,
      type: type.value,
      order: order.value,
      limit: pageSize,
      offset: (page.value - 1) * pageSize,
    })
    list.value = res.list
    total.value = res.total
  } catch (e) {
    list.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

function goPage(p) {
  if (p < 1 || p > totalPages.value || p === page.value) return
  page.value = p
  loadList()
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

function formatDuration(ms) {
  const s = Math.floor(ms / 1000)
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m}:${sec.toString().padStart(2, '0')}`
}

async function playMv(item) {
  currentMv.value = item
  videoUrl.value = ''
  playing.value = true
  try {
    const url = await getMvUrl(item.id, 720)
    videoUrl.value = url
  } catch (e) {
    videoUrl.value = ''
  }
}

function closePlayer() {
  playing.value = false
  videoUrl.value = ''
  currentMv.value = {}
  // 停掉正在播放的视频
  if (videoRef.value) {
    videoRef.value.pause()
    videoRef.value.src = ''
  }
}

// ESC 关闭
function onKey(e) {
  if (e.key === 'Escape') closePlayer()
}

watch(playing, (v) => {
  if (v) document.addEventListener('keydown', onKey)
  else document.removeEventListener('keydown', onKey)
})

onMounted(loadList)
</script>

<style scoped>
.mv-page {
  max-width: 1100px;
  margin: 0 auto;
  padding: 24px 0 40px;
}
.page-title {
  margin: 0 0 18px;
  font-size: 20px;
  font-weight: 600;
  color: #333;
}

/* 筛选栏 */
.filter-bar {
  background: #fafafa;
  border-radius: 8px;
  padding: 14px 18px;
  margin-bottom: 22px;
}
.filter-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 4px 0;
  flex-wrap: wrap;
}
.filter-row + .filter-row {
  margin-top: 4px;
}
.filter-label {
  font-size: 13px;
  color: #999;
  width: 36px;
  flex: none;
}
.filter-tag {
  font-size: 13px;
  color: #555;
  padding: 3px 12px;
  border-radius: 13px;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.filter-tag:hover {
  background: #f0f0f0;
}
.filter-tag.active {
  background: #d94440;
  color: #fff;
}

/* 网格 */
.mv-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 18px;
}
.mv-card {
  cursor: pointer;
}
.cover-wrap {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 6px;
  overflow: hidden;
  background: #eee;
}
.cover-wrap img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform 0.3s;
}
.mv-card:hover .cover-wrap img {
  transform: scale(1.04);
}
.play-mask {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0);
  transition: background 0.2s;
}
.mv-card:hover .play-mask {
  background: rgba(0, 0, 0, 0.25);
}
.duration {
  position: absolute;
  bottom: 6px;
  right: 8px;
  font-size: 11px;
  color: #fff;
  background: rgba(0, 0, 0, 0.6);
  padding: 1px 6px;
  border-radius: 3px;
}
.mv-name {
  margin: 8px 0 2px;
  font-size: 13px;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mv-artist {
  margin: 0;
  font-size: 12px;
  color: #999;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.loading, .empty {
  padding: 60px 0;
  text-align: center;
  font-size: 13px;
  color: #bbb;
}

/* 分页 */
.pagination {
  margin-top: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.pagination button {
  padding: 5px 14px;
  border: 1px solid #ddd;
  border-radius: 4px;
  background: #fff;
  font-size: 12px;
  color: #555;
  cursor: pointer;
}
.pagination button:disabled {
  color: #ccc;
  cursor: not-allowed;
}
.pager {
  min-width: 28px;
  height: 28px;
  padding: 0 6px;
  line-height: 26px;
  text-align: center;
  font-size: 12px;
  color: #555;
  border-radius: 4px;
  cursor: pointer;
}
.pager:hover {
  background: #f0f0f0;
}
.pager.cur {
  background: #d94440;
  color: #fff;
}

/* 播放弹窗 */
.mv-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.75);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 3000;
}
.mv-player {
  width: 80%;
  max-width: 900px;
  background: #1a1a1a;
  border-radius: 8px;
  overflow: hidden;
}
.player-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px;
  background: #222;
  color: #eee;
}
.player-title {
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.player-close {
  cursor: pointer;
  font-size: 16px;
  color: #aaa;
}
.player-close:hover {
  color: #fff;
}
.video-tag {
  width: 100%;
  display: block;
  background: #000;
}
.video-loading {
  height: 400px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #888;
  font-size: 13px;
}
</style>
