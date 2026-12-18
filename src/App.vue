<template>
  <div class="app-page">
    <el-container class="container">
      <!-- 顶部header -->
      <el-header class="header">
        <div class="header-left">
          <svg class="icon" viewBox="0 0 1024 1024" width="32" height="32">
            <circle cx="200" cy="512" r="120" fill="#ff5f57"/>
            <circle cx="512" cy="512" r="120" fill="#ffbd2e"/>
            <circle cx="824" cy="512" r="120" fill="#28c840"/>
          </svg>
          <i class="iconfont icon-xiangzuojiantou" title="返回上一页" @click="goBack"></i>
          <i class="iconfont icon-youjiantou" title="前进" @click="goForward"></i>
        </div>
        <div class="header-space"></div>
        <!-- 搜索：回车或点放大镜跳搜索结果页 -->
        <div class="search-wrap">
          <div class="search-box" @click.stop>
            <svg class="search-icon" viewBox="0 0 24 24" width="14" height="14">
              <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/>
              <line x1="16.5" y1="16.5" x2="21" y2="21" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
            <input
              v-model="searchText"
              type="text"
              placeholder="搜索音乐"
              @focus="showSearchPanel = true"
              @keyup.enter="doSearch"
            >
            <span class="search-btn" @click="doSearch">搜索</span>
          </div>

          <!-- 搜索建议面板：热门搜索 + 搜索历史 -->
          <div class="search-panel" v-if="showSearchPanel" @click.stop>
            <div class="panel-block">
              <div class="panel-title">
                <span>热门搜索</span>
              </div>
              <div class="tag-list">
                <span
                  class="tag"
                  v-for="(item, idx) in hotList"
                  :key="item + idx"
                  @click="quickSearch(item)"
                >{{ item }}</span>
              </div>
            </div>
            <div class="panel-block" v-if="historyList.length">
              <div class="panel-title">
                <span>搜索历史</span>
                <span class="clear-btn" @click="clearHistory">清空</span>
              </div>
              <div class="tag-list">
                <span
                  class="tag"
                  v-for="(item, idx) in historyList"
                  :key="item + idx"
                  @click="quickSearch(item)"
                >{{ item }}</span>
              </div>
            </div>
          </div>
        </div>
        <!-- 换肤 -->
        <div class="theme-wrap">
          <i class="iconfont icon-huanfu header-theme" title="换肤" @click="toggleTheme"></i>
          <div class="theme-panel" v-if="showTheme">
            <div
              class="theme-opt"
              v-for="item in themes"
              :key="item.key"
              :class="{ active: theme === item.key }"
              @click="setTheme(item.key)"
            >
              <span class="dot" :style="{ background: item.color }"></span>
              <span>{{ item.label }}</span>
            </div>
          </div>
        </div>
      </el-header>

      <el-container class="body">
        <!-- 侧边菜单：点击切换到对应页面 -->
        <el-aside class="aside" width="180px">
          <!-- 未登录：点小人打开登录框 -->
          <div class="menu-item user-item" v-if="!user.profile" @click="showLogin = true">
            <i class="iconfont icon-yonghu"></i>
            <span>未登录</span>
          </div>
          <!-- 登录后：头像 + 昵称，点一下弹注销确认 -->
          <div class="user-card" v-else title="点击可注销登录" @click="showLogoutConfirm = true">
            <img class="user-avatar" :src="user.profile.avatarUrl" :alt="user.profile.nickname">
            <span class="user-name">{{ user.profile.nickname }}</span>
          </div>

          <router-link to="/" class="menu-item">
            <i class="iconfont icon-yinfu"></i>
            <span>发现音乐</span>
          </router-link>
          <router-link to="/recommend" class="menu-item">
            <i class="iconfont icon-gedan"></i>
            <span>推荐歌单</span>
          </router-link>
          <router-link to="/newmusic" class="menu-item">
            <i class="iconfont icon-yinfu"></i>
            <span>最新音乐</span>
          </router-link>
          <!-- 最新MV 先当装饰，点了不跳转 -->
          <div class="menu-item decorative">
            <i class="iconfont icon-shipin"></i>
            <span>最新MV</span>
          </div>

          <!-- 登录后显示该用户创建的歌单 -->
          <div class="my-playlists" v-if="user.playlists.length">
            <p class="list-title">创建的歌单</p>
            <div
              class="my-item"
              v-for="item in user.playlists"
              :key="item.id"
              :class="{ active: route.path === `/playlist/${item.id}` }"
              @click="openMyPlaylist(item.id)"
            >
              <i class="iconfont icon-gedan"></i>
              <span :title="item.name">{{ item.name }}</span>
            </div>
          </div>

          <!-- 登录后显示该用户收藏的歌单 -->
          <div class="my-playlists" v-if="user.subscribedPlaylists.length">
            <p class="list-title">收藏的歌单</p>
            <div
              class="my-item"
              v-for="item in user.subscribedPlaylists"
              :key="item.id"
              :class="{ active: route.path === `/playlist/${item.id}` }"
              @click="openMyPlaylist(item.id)"
            >
              <i class="iconfont icon-gedan"></i>
              <span :title="item.name">{{ item.name }}</span>
            </div>
          </div>
        </el-aside>

        <!-- 路由出口，页面在这里切换 -->
        <el-main class="main">
          <router-view></router-view>
        </el-main>
      </el-container>
    </el-container>

    <!-- 底部播放器 -->
    <PlayerBar />

    <!-- 登录弹窗 -->
    <LoginDialog :visible="showLogin" @close="showLogin = false" />

    <!-- 注销确认框 -->
    <div class="confirm-mask" v-if="showLogoutConfirm" @click.self="showLogoutConfirm = false">
      <div class="confirm-dialog">
        <div class="confirm-head">
          <span class="confirm-title">提示</span>
          <span class="confirm-close" @click="showLogoutConfirm = false">✕</span>
        </div>
        <p class="confirm-text">确定要注销吗？</p>
        <button class="confirm-btn" @click="confirmLogout">确认</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import PlayerBar from '@/components/PlayerBar.vue'
import LoginDialog from '@/components/LoginDialog.vue'
import { useUserStore } from '@/stores/user'
import { getSearchHot } from '@/api/music'

const router = useRouter()
const route = useRoute()

// 点侧栏“创建的歌单”进歌单详情
function openMyPlaylist(id) {
  router.push(`/playlist/${id}`)
}

// 顶部左右箭头：浏览器式后退 / 前进
function goBack() {
  if (window.history.state?.back) router.back()
  else router.push('/')
}

// 搜索：跳到搜索结果页
function doSearch() {
  const kw = searchText.value.trim()
  if (!kw) return
  saveHistory(kw)
  showSearchPanel.value = false
  router.push({ path: '/search', query: { keywords: kw } })
}

// 点热门搜索 / 历史记录直接搜
function quickSearch(kw) {
  searchText.value = kw
  doSearch()
}

function goForward() {
  router.forward()
}

const searchText = ref('')
const showLogin = ref(false)
const showTheme = ref(false)
const showLogoutConfirm = ref(false)
const theme = ref('red')

// 搜索面板状态
const showSearchPanel = ref(false)
const hotList = ref([])
const historyList = ref([])

const HISTORY_KEY = 'wyy_search_history'
const MAX_HISTORY = 20

// 从 localStorage 读取搜索历史（不和 uid 关联）
function loadHistory() {
  try {
    const raw = localStorage.getItem(HISTORY_KEY)
    historyList.value = raw ? JSON.parse(raw) : []
  } catch (e) {
    historyList.value = []
  }
}

// 保存一条历史：去重 + 最新放最前
function saveHistory(kw) {
  const list = [kw, ...historyList.value.filter((item) => item !== kw)].slice(0, MAX_HISTORY)
  historyList.value = list
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list))
}

// 清空搜索历史
function clearHistory() {
  historyList.value = []
  localStorage.removeItem(HISTORY_KEY)
}

// 点击页面其它地方关闭搜索面板
function onDocClick() {
  showSearchPanel.value = false
}

const user = useUserStore()

// 确认注销
function confirmLogout() {
  user.logout()
  showLogoutConfirm.value = false
}

const themes = [
  { key: 'dark', label: '深色', color: '#333333' },
  { key: 'light', label: '浅色', color: '#efefef' },
  { key: 'red', label: '红色', color: '#d94440' },
]

function toggleTheme() {
  showTheme.value = !showTheme.value
}

function setTheme(key) {
  theme.value = key
  document.documentElement.dataset.theme = key
  localStorage.setItem('wyy_theme', key)
  showTheme.value = false
}

onMounted(() => {
  const savedTheme = localStorage.getItem('wyy_theme')
  if (savedTheme) setTheme(savedTheme)
  user.restore()

  // 搜索历史
  loadHistory()

  // 热搜词：接口失败就用一组备用热词
  getSearchHot().then((list) => {
    hotList.value = list.filter(Boolean)
  }).catch(() => {
    hotList.value = [
      '葡萄成熟时', '小熊', '我不难过', '白日梦醒', '慌啥子嘛',
      '一眼万年', '年度报告', '谢谢一辈子', '恋爱的条件', '认真的雪',
    ]
  })

  document.addEventListener('click', onDocClick)
})

onUnmounted(() => {
  document.removeEventListener('click', onDocClick)
})
</script>

<style scoped>
.app-page {
  height: 100vh;
  /* 上下排：上面是页面内容，下面是播放器，互相不遮挡 */
  display: flex;
  flex-direction: column;
}
.container {
  flex: 1;
  min-height: 0;
}
/* 头部 + 内容区这一层也要能被压缩，内容才会在 el-main 里滚动 */
.body {
  flex: 1;
  min-height: 0;
}
.header {
  height: 60px;
  background-color: #d94440;
  display: flex;
  align-items: center;
  gap: 16px;
  color: #fff;
  padding: 0 20px;
}
.header-left {
  display: flex;
  align-items: center;
  gap: 18px;
  font-size: 22px;
}
.header-left i {
  cursor: pointer;
}
.header-left i:hover {
  opacity: 0.75;
}
.header-space {
  flex: 1;
}
.header-theme {
  font-size: 26px;
  margin-left: 10px;
  cursor: pointer;
}
/* 顶部搜索框 */
.search-wrap {
  position: relative;
}
.search-box {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 190px;
  height: 30px;
  padding: 0 6px 0 12px;
  border-radius: 15px;
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.35);
  color: #fff;
  transition: width 0.2s, background 0.2s;
}
.search-box:focus-within {
  width: 240px;
  background: #fff;
  border-color: #fff;
  color: #d94440;
}
.search-icon {
  flex: none;
}
.search-box input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  font-size: 13px;
  color: #fff;
}
.search-box:focus-within input {
  color: #333;
}
.search-box input::placeholder {
  color: rgba(255, 255, 255, 0.8);
}
.search-box:focus-within input::placeholder {
  color: #bbb;
}
.search-btn {
  flex: none;
  padding: 3px 10px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.25);
  font-size: 12px;
  cursor: pointer;
}
.search-box:focus-within .search-btn {
  background: #d94440;
  color: #fff;
}
.search-btn:hover {
  opacity: 0.9;
}

/* 搜索建议面板 */
.search-panel {
  position: absolute;
  top: 38px;
  left: 0;
  right: 0;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.18);
  padding: 12px 14px;
  z-index: 500;
  color: #333;
}
.panel-block {
  padding: 4px 0;
}
.panel-block + .panel-block {
  margin-top: 6px;
  border-top: 1px solid #f0f0f0;
  padding-top: 10px;
}
.panel-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 13px;
  color: #999;
}
.clear-btn {
  font-size: 12px;
  color: #d94440;
  cursor: pointer;
}
.clear-btn:hover {
  text-decoration: underline;
}
.tag-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.tag {
  padding: 4px 12px;
  background: #f5f5f5;
  border-radius: 14px;
  font-size: 13px;
  color: #555;
  cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.tag:hover {
  background: #d94440;
  color: #fff;
}
/* 换肤面板 */
.theme-wrap {
  position: relative;
}
.theme-panel {
  position: absolute;
  right: 0;
  top: 40px;
  width: 108px;
  padding: 6px 0;
  background: #fff;
  border-radius: 6px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.16);
  z-index: 100;
}
.theme-opt {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 14px;
  font-size: 13px;
  color: #333;
  cursor: pointer;
}
.theme-opt:hover {
  background: #f5f5f5;
}
.theme-opt.active {
  color: #d94440;
}
.theme-opt .dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 1px solid #e0e0e0;
}
.aside {
  background-color: #f5f5f5;
  padding-top: 12px;
  overflow-y: auto;
}
.menu-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 20px;
  font-size: 14px;
  color: #333;
  text-decoration: none;
  cursor: pointer;
}
/* 当前页面自动高亮 */
.menu-item.router-link-active {
  color: #d94440;
}
/* 未登录不是菜单项，永远不参与高亮 */
.user-item {
  color: #333;
}
/* 最新MV 只是装饰，不显示手型光标 */
.menu-item.decorative {
  cursor: default;
}
/* 登录后的用户信息 */
.user-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 20px 10px;
  cursor: pointer;
}
.user-card:hover .user-name {
  color: #d94440;
}
.user-avatar {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  object-fit: cover;
  flex: none;
}
.user-name {
  font-size: 13px;
  color: #333;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* 创建的歌单 */
.my-playlists {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid #e8e8e8;
}
.list-title {
  margin: 0 0 6px;
  padding: 0 20px;
  font-size: 12px;
  color: #999;
}
.my-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 20px;
  font-size: 13px;
  color: #333;
  cursor: pointer;
}
.my-item:hover,
.my-item.active {
  color: #d94440;
}
.my-item span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.main {
  background-color: #fff;
  overflow: auto;
  min-height: 0;
}

/* 注销确认框 */
.confirm-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}
.confirm-dialog {
  width: 460px;
  background: #fff;
  border-radius: 6px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.2);
  padding: 16px 20px 22px;
}
.confirm-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.confirm-title {
  font-size: 15px;
  color: #333;
}
.confirm-close {
  color: #999;
  font-size: 14px;
  cursor: pointer;
}
.confirm-close:hover {
  color: #666;
}
.confirm-text {
  margin: 18px 0 22px;
  font-size: 14px;
  color: #333;
}
.confirm-btn {
  width: 100%;
  height: 40px;
  border: none;
  border-radius: 4px;
  background: #d94440;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}
.confirm-btn:hover {
  background: #c53a36;
}
</style>
