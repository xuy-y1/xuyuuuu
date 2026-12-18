<template>
  <!-- 内容整体居中，窗口再宽也不会贴着左边 -->
  <div class="discover-page" id="top">
    <!-- 👉 这是你原本写好的轮播，原封不动保留 -->
    <div class="swiper-box">
      <Swiper
        class="mySwiper"
        :modules="[Pagination, Navigation, Autoplay, EffectCoverflow]"
        effect="coverflow"
        :grabCursor="true"
        :centeredSlides="true"
        slidesPerView="auto"
        :loop="true"
        :coverflowEffect="{
          rotate: 32,
          stretch: 0,
          depth: 130,
          modifier: 1,
          slideShadows: true,
        }"
        :autoplay="{
          delay: 3000,
          disableOnInteraction: false
        }"
        :pagination="{
          el: '.swiper-pagination',
        }"
        navigation
      >
        <SwiperSlide v-for="(banner, index) in banners" :key="index">
          <img :src="banner.pic" :alt="banner.title || '推荐歌单'">
        </SwiperSlide>
        <div class="swiper-pagination"></div>
      </Swiper>
    </div>

    <!-- ========== 下面是老师要的那一块，加在轮播的下面 ========== -->
    <div class="recommend-box" id="recommend">
      <h4 class="recommend-title">推荐歌单</h4>
      <div class="card-list">
        <div class="card-item" v-for="item in playlist" :key="item.id" @click="openPlaylist(item)">
          <div class="card-cover">
            <img :src="item.pic" :alt="item.name">
            <span class="play-count">
              <i class="play-icon"></i>{{ item.playCount }}
            </span>
          </div>
          <p class="card-name">{{ item.name }}</p>
        </div>
      </div>
    </div>

    <!-- ========== 最新音乐 ========== -->
    <div class="newmusic-box" id="newmusic">
      <h4 class="recommend-title">最新音乐</h4>
      <div class="song-list">
        <div
          class="song-item"
          :class="{ playing: player.currentSong?.id === song.id }"
          v-for="(song, index) in latestSongs"
          :key="song.id"
          @click="player.addSong(song)"
        >
          <span class="song-index">{{ String(index + 1).padStart(2, '0') }}</span>
          <div class="song-cover">
            <img :src="song.pic" :alt="song.name">
          </div>
          <div class="song-info">
            <p class="song-name">{{ song.name }}</p>
            <p class="song-artist">{{ song.artist }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
// 这是你原来的导入，保留，不要新增别的
import { Swiper, SwiperSlide } from 'swiper/vue'
import { Pagination, Navigation, Autoplay, EffectCoverflow } from 'swiper/modules'
import 'swiper/css'
import 'swiper/css/effect-coverflow'
import 'swiper/css/navigation'
import { ref, onMounted } from 'vue'
import { usePlayerStore } from '@/stores/player'
import { useRouter } from 'vue-router'
import { getRecommendPlaylists, getNewSongs, getHomeBanners, cover, formatPlayCount } from '@/api/music'
import fallback1 from '@/assets/1.jpg'
import fallback2 from '@/assets/2.jpg'
import fallback3 from '@/assets/3.jpg'
import fallback4 from '@/assets/4.jpg'
import fallback5 from '@/assets/5.jpg'

// 最新音乐的歌曲数据放在 Pinia 里，底部播放器共用同一份
const player = usePlayerStore()
const router = useRouter()

// 首页展示接口返回的 10 个推荐歌单，完整列表在“推荐歌单”页
const playlist = ref([])
// 首页最新音乐：接口新歌速递前 10 首
const latestSongs = ref([])


async function loadPlaylists() {
  try {
    const list = await getRecommendPlaylists(10)
    playlist.value = list.map((item) => ({
      id: item.id,
      name: item.name,
      pic: cover(item.picUrl, 400),
      playCount: formatPlayCount(item.playCount),
    }))
  } catch (e) {
    playlist.value = []
  }
}

async function loadLatestSongs() {
  try {
    const list = await getNewSongs(0)
    latestSongs.value = list.slice(0, 10).map((item, index) => ({
      id: item.id,
      name: item.name,
      artist: (item.artists || []).map((a) => a.name).join('/'),
      pic: cover(item.album?.picUrl, 100),
      duration: Math.round((item.duration || 0) / 1000),
    }))
  } catch (e) {
    latestSongs.value = []
  }
}

// 首页轮播：默认本地图，接口返回后换成真实 banner
const banners = ref(
  [fallback1, fallback2, fallback3, fallback4, fallback5].map((pic) => ({ pic, title: '' })),
)

async function loadBanners() {
  try {
    const list = await getHomeBanners()
    if (list.length) banners.value = list
  } catch (e) {
    // 接口没启动就继续用本地图
  }
}

onMounted(() => {
  loadBanners()
  loadPlaylists()
  loadLatestSongs()
})

// 点歌单进详情页
function openPlaylist(item) {
  router.push(`/playlist/${item.id}`)
}

// 最新音乐：2026 年底刚发的歌（数据在 Pinia 里，点击能直接播放）
</script>

<style scoped>
/* 内容列居中，最宽 1000px，左右自动留白 */
.discover-page {
  max-width: 1000px;
  margin: 0 auto;
}

/* 轮播 */
.swiper-box {
  padding: 36px 0 30px;
}
:deep(.mySwiper .swiper-slide) {
  width: 380px;
  height: 220px;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 6px 16px rgba(0, 0, 0, .16);
  transition: box-shadow .3s;
}
:deep(.mySwiper .swiper-slide-active) {
  box-shadow: 0 12px 28px rgba(0, 0, 0, .24);
}
:deep(.mySwiper .swiper-slide img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
/* 左右切换按钮改成白色小圆点按钮 */
:deep(.mySwiper .swiper-button-prev),
:deep(.mySwiper .swiper-button-next) {
  width: 30px;
  height: 30px;
  margin-top: -15px;
  border-radius: 50%;
  background: rgba(255, 255, 255, .92);
  box-shadow: 0 2px 8px rgba(0, 0, 0, .18);
  color: #333;
}
:deep(.mySwiper .swiper-button-prev::after),
:deep(.mySwiper .swiper-button-next::after) {
  font-size: 12px;
  font-weight: 700;
}
/* 底部小圆点 */
:deep(.mySwiper .swiper-pagination) {
  bottom: 0;
}
:deep(.mySwiper .swiper-pagination-bullet) {
  width: 6px;
  height: 6px;
  margin: 0 4px;
  background: #cfcfcf;
  opacity: 1;
}
:deep(.mySwiper .swiper-pagination-bullet-active) {
  width: 16px;
  border-radius: 3px;
  background: #d94440;
}

/* 给老师的卡片加一点基础样式，你可以之后改，不加也能跑 */
.recommend-box {
  margin-top: 30px;
}
.recommend-title {
  font-size: 20px;
  font-weight: 600;
  color: #333;
  margin: 0;
}
.card-list {
  display: grid;
  /* 五列等宽，宽度被上面的 .discover-page 限制住，封面不会被放大 */
  grid-template-columns: repeat(5, minmax(0, 1fr));
  column-gap: 16px;
  row-gap: 26px;
  margin-top: 16px;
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
  top: 6px;
  right: 8px;
  display: flex;
  align-items: center;
  gap: 3px;
  font-size: 12px;
  color: #fff;
  text-shadow: 0 1px 2px rgba(0, 0, 0, .6);
}
/* 播放量前面的小三角 */
.play-icon {
  width: 0;
  height: 0;
  border-left: 6px solid #fff;
  border-top: 4px solid transparent;
  border-bottom: 4px solid transparent;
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

/* ========== 最新音乐 ========== */
.newmusic-box {
  margin-top: 40px;
  padding-bottom: 40px;
}
.song-list {
  display: grid;
  /* 两列，先竖着排满 5 个再换到右边一列 */
  grid-template-rows: repeat(5, auto);
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  column-gap: 40px;
  row-gap: 18px;
  margin-top: 16px;
}
.song-item {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
}
.song-index {
  width: 22px;
  flex: none;
  font-size: 13px;
  color: #999;
  text-align: right;
}
.song-cover {
  width: 52px;
  height: 52px;
  flex: none;
  border-radius: 4px;
  overflow: hidden;
}
.song-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.song-info {
  min-width: 0;
}
.song-name {
  margin: 0;
  font-size: 14px;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.song-artist {
  margin: 5px 0 0;
  font-size: 12px;
  color: #999;
}
.song-item:hover .song-name {
  color: #d94440;
}
/* 正在播放的这首歌高亮 */
.song-item.playing .song-name,
.song-item.playing .song-index {
  color: #d94440;
}
</style>
