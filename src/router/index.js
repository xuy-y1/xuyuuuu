import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'discover',
      component: () => import('@/views/Discover.vue')
    },
    {
      path: '/recommend',
      name: 'recommend',
      component: () => import('@/views/Recommend.vue')
    },
    {
      path: '/newmusic',
      name: 'newmusic',
      component: () => import('@/views/NewMusic.vue')
    },
    {
      path: '/playlist/:id',
      name: 'playlist',
      component: () => import('@/views/PlaylistDetail.vue')
    },
    {
      path: '/song',
      name: 'song',
      component: () => import('@/views/SongDetail.vue')
    },
    {
      path: '/search',
      name: 'search',
      component: () => import('@/views/SearchResult.vue')
    },
    {
      path: '/mv',
      name: 'mv',
      component: () => import('@/views/Mv.vue')
    }
  ]
})

export default router
