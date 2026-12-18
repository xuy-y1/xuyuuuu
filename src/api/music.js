import axios from 'axios'

// 生产环境（GitHub Pages）直连 Railway 后端，本地 dev 走 vite 代理
const API_BASE =
  import.meta.env.PROD
    ? 'https://netease-api-production-f3c031e9.up.railway.app'
    : '/api/music'

const api = axios.create({
  baseURL: API_BASE,
  timeout: 15000,
})

export { api }

// 网易云图片地址压缩成指定尺寸，避免加载大图
export function cover(url, size = 300) {
  if (!url) return ''
  return `${url.split('?')[0]}?param=${size}y${size}`
}

// 播放量格式化：25696164 → 2569.6万
export function formatPlayCount(count) {
  const n = Number(count) || 0
  if (n >= 100000000) return `${(n / 100000000).toFixed(1)}亿`
  if (n >= 10000) return `${(n / 10000).toFixed(1)}万`
  return String(n)
}

// 歌单排行榜（按分类分页）
export async function getTopPlaylists({ cat = '全部', limit = 50, offset = 0 }) {
  const { data } = await api.get('/top/playlist', {
    params: { cat, limit, offset, order: 'hot' },
  })
  return { list: data.playlists || [], total: data.total || 0 }
}

// 歌单信息（名称、封面、创建者、标签、简介等）
export async function getPlaylistDetail(id) {
  const { data } = await api.get('/playlist/detail', { params: { id } })
  if (!data.playlist) throw new Error('歌单不存在')
  return data.playlist
}

// 歌单内全部歌曲
export async function getPlaylistTracks(id, limit = 500) {
  const { data } = await api.get('/playlist/track/all', { params: { id, limit } })
  return data.songs || []
}

// 发现页推荐歌单
export async function getRecommendPlaylists(limit = 10) {
  const { data } = await api.get('/personalized', { params: { limit } })
  return data.result || []
}

// 新歌速递：type 0 全部 / 7 华语 / 96 欧美 / 8 日本 / 16 韩国
export async function getNewSongs(type = 0) {
  const { data } = await api.get('/top/song', { params: { type } })
  return data.data || []
}

// 搜索歌曲
export async function searchSongs(keywords, limit = 30, offset = 0) {
  const { data } = await api.get('/search', {
    params: { keywords, type: 1, limit, offset },
  })
  const result = data.result || {}
  return { songs: result.songs || [], count: result.songCount || 0 }
}

// 批量补歌曲封面（搜索接口不返回封面，得再查一次详情）
export async function getSongCovers(ids) {
  if (!ids.length) return {}
  const { data } = await api.get('/song/detail', {
    params: { ids: ids.join(',') },
  })
  const map = {}
  ;(data.songs || []).forEach((song) => {
    map[song.id] = song.al?.picUrl || ''
  })
  return map
}

// 按类型搜索：1 单曲 / 1000 歌单 / 100 歌手 / 10 专辑
export async function searchByType(keywords, type, limit = 30, offset = 0) {
  const { data } = await api.get('/search', {
    params: { keywords, type, limit, offset },
  })
  return data.result || {}
}

// 获取歌曲真实播放地址（VIP / 无版权的歌会返回空）
export async function getSongUrl(id) {
  const { data } = await api.get('/song/url', { params: { id } })
  return data.data?.[0]?.url || ''
}

// 歌词（LRC 原文）
export async function getLyric(id) {
  const { data } = await api.get('/lyric', { params: { id } })
  return data.lrc?.lyric || ''
}

// 歌曲评论（limit 条）
export async function getSongComments(id, limit = 20, offset = 0) {
  const { data } = await api.get('/comment/music', { params: { id, limit, offset } })
  return {
    total: data.total || 0,
    hot: data.hotComments || [],
    comments: data.comments || [],
  }
}

// 热搜词（网易云官方热门搜索）
export async function getSearchHot() {
  const { data } = await api.get('/search/hot')
  return (data.result?.hots || []).map((item) => item.first || '')
}

// 发现音乐首页轮播图（/homepage/block/page 里的 HOMEPAGE_BANNER 区块）
export async function getHomeBanners() {
  const { data } = await api.get('/homepage/block/page')
  const blocks = data.data?.blocks || []
  const block = blocks.find((item) => item.blockCode === 'HOMEPAGE_BANNER')
  const banners = block?.extInfo?.banners || []
  return banners.map((item) => ({
    // 不同版本接口字段名不一样，两种都兼容
    pic: item.pic || item.imageUrl || '',
    title: item.typeTitle || '',
    url: item.url || '',
  }))
}

// ---------- MV ----------

// 最新 MV（支持按地区筛选）
export async function getNewMvs({ area = '', limit = 30 } = {}) {
  const { data } = await api.get('/mv/first', { params: { area, limit, total: true } })
  return data.data || []
}

// 全部 MV（支持分类筛选 + 分页）
// 注意：mv/all 是 POST 接口，参数放 body 里
export async function getAllMvs({
  area = '全部',
  type = '全部',
  order = '上升最快',
  limit = 30,
  offset = 0,
} = {}) {
  const { data } = await api.post('/mv/all', null, {
    params: { area, type, order, limit, offset },
  })
  return { list: data.data || [], total: data.count || 0 }
}

// MV 播放地址
export async function getMvUrl(id, r = 1080) {
  const { data } = await api.get('/mv/url', { params: { id, r } })
  return data.data?.url || ''
}
