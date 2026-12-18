import './assets/iconfont.css'//全局引入iconfont
import './assets/theme.css'//主题色（红 / 浅 / 深）
import { createApp } from 'vue'
import { createPinia } from 'pinia'

import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'

//引入axios网络请求库 用于发送http请求

import App from './App.vue'
import router from './router'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(ElementPlus) //

app.mount('#app')
