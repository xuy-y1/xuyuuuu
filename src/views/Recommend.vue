<template>
  <div class="recommend-page">
    <!-- 顶部精品歌单（取当前页第一个歌单） -->
    <div class="banner" v-if="banner">
      <img class="banner-cover" :src="banner.cover" alt="精品歌单">
      <div class="banner-info">
        <span class="banner-tag">精品歌单</span>
        <h3 class="banner-title">{{ banner.name }}</h3>
        <p class="banner-desc">
          当前分类「{{ activeTab }}」一共 {{ total }} 张歌单，每页 {{ pageSize }} 张，现在是第 {{ page }} / {{ pageCount }} 页。
          下面的封面、歌单名和播放量都来自网易云接口，点任意一张进入歌单详情。
        </p>
      </div>
    </div>

    <!-- 分类标签 -->
    <div class="tabs">
      <span
        v-for="tab in tabs"
        :key="tab"
        class="tab"
        :class="{ active: activeTab === tab }"
        @click="switchTab(tab)"
      >{{ tab }}</span>
    </div>

    <p class="tip" v-if="loading">加载中…</p>
    <p class="tip" v-else-if="failed">
      接口没响应，请先在本地启动 NeteaseCloudMusicApi（http://localhost:3000）
    </p>

    <!-- 歌单卡片 -->
    <div class="card-list" v-if="list.length">
      <div class="card-item" v-for="item in list" :key="item.id" @click="openPlaylist(item)">
        <div class="card-cover">
          <img :src="item.cover" :alt="item.name">
          <span class="play-count">▷ {{ item.playCount }}</span>
        </div>
        <p class="card-name">{{ item.name }}</p>
      </div>
    </div>

    <!-- 分页 -->
    <div class="pager" v-if="pageCount > 1">
      <span class="pager-btn" :class="{ disabled: page === 1 }" @click="goPage(page - 1)">上一页</span>
      <span
        v-for="p in visiblePages"
        :key="p"
        class="pager-num"
        :class="{ active: p === page }"
        @click="goPage(p)"
      >{{ p }}</span>
      <span class="pager-btn" :class="{ disabled: page === pageCount }" @click="goPage(page + 1)">下一页</span>
      <span class="pager-total">{{ page }} / {{ pageCount }}</span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { getTopPlaylists, cover, formatPlayCount } from '@/api/music'

const router = useRouter()

// 网易云歌单分类（接口支持的中文分类）
const tabs = ['全部', '华语', '欧美', '日语', '韩语', '摇滚', '电子', '民谣']

const activeTab = ref('全部')
const page = ref(1)
const pageSize = 50
const list = ref([])
const total = ref(0)
const loading = ref(false)
const failed = ref(false)

const pageCount = computed(() => Math.max(1, Math.ceil(total.value / pageSize)))
const banner = computed(() => list.value[0] || null)

// 分页器只显示当前页附近 5 个，避免几百页时拉太长
const visiblePages = computed(() => {
  const pages = []
  const start = Math.max(1, page.value - 2)
  const end = Math.min(pageCount.value, start + 4)
  for (let i = start; i <= Math.max(start, end); i += 1) pages.push(i)
  return pages
})

async function load() {
  loading.value = true
  failed.value = false
  try {
    const offset = (page.value - 1) * pageSize
    const res = await getTopPlaylists({ cat: activeTab.value, limit: pageSize, offset })
    list.value = res.list.map((item) => ({
      id: item.id,
      name: item.name,
      cover: cover(item.coverImgUrl, 400),
      playCount: formatPlayCount(item.playCount),
    }))
    total.value = res.total
  } catch (e) {
    failed.value = true
    list.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

function switchTab(tab) {
  if (activeTab.value === tab) return
  activeTab.value = tab
  page.value = 1
  load()
}

function goPage(target) {
  if (target < 1 || target > pageCount.value || target === page.value) return
  page.value = target
  load()
}

function openPlaylist(item) {
  router.push(`/playlist/${item.id}`)
}

onMounted(load)
</script>

<style scoped>
.recommend-page {
  max-width: 1000px;
  margin: 0 auto;
  padding-bottom: 40px;
}

/* 顶部精品歌单 */
.banner {
  display: flex;
  gap: 18px;
  margin-top: 24px;
  padding: 16px;
  border-radius: 10px;
  background: linear-gradient(120deg, #f7dede, #fdf1e6);
}
.banner-cover {
  width: 130px;
  height: 130px;
  border-radius: 8px;
  object-fit: cover;
  flex: none;
  display: block;
}
.banner-info {
  min-width: 0;
}
.banner-tag {
  display: inline-block;
  font-size: 12px;
  color: #d94440;
  border: 1px solid #d94440;
  border-radius: 10px;
  padding: 1px 8px;
}
.banner-title {
  margin: 8px 0 0;
  font-size: 17px;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.banner-desc {
  margin: 8px 0 0;
  font-size: 12px;
  line-height: 1.8;
  color: #666;
}

/* 分类标签 */
.tabs {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 22px;
  margin: 20px 0 18px;
  font-size: 14px;
  color: #333;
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

/* 歌单卡片 */
.card-list {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  column-gap: 16px;
  row-gap: 26px;
}
.card-item {
  cursor: pointer;
}
.card-cover {
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 8px;
  overflow: hidden;
}
.card-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  transition: transform .3s;
}
.card-item:hover .card-cover img {
  transform: scale(1.06);
}
.play-count {
  position: absolute;
  top: 4px;
  right: 6px;
  font-size: 11px;
  color: #fff;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
}
.card-name {
  margin: 8px 0 0;
  font-size: 13px;
  line-height: 1.5;
  color: #333;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.card-item:hover .card-name {
  color: #d94440;
}

/* 提示 */
.tip {
  margin: 40px 0;
  text-align: center;
  font-size: 13px;
  color: #999;
}

/* 分页 */
.pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin: 30px 0 10px;
  font-size: 13px;
  color: #666;
}
.pager-btn,
.pager-num {
  cursor: pointer;
  user-select: none;
}
.pager-num {
  min-width: 26px;
  height: 26px;
  line-height: 26px;
  text-align: center;
  border-radius: 50%;
}
.pager-num:hover,
.pager-btn:hover {
  color: #d94440;
}
.pager-num.active {
  background: #d94440;
  color: #fff;
}
.pager-btn.disabled {
  color: #ccc;
  cursor: default;
}
.pager-total {
  color: #999;
  font-size: 12px;
}
</style>
