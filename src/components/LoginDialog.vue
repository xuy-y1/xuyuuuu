<template>
  <div class="login-mask" v-if="visible" @click.self="$emit('close')">
    <div class="login-dialog">
      <div class="dialog-head">
        <span class="dialog-title">登录</span>
        <span class="dialog-close" @click="$emit('close')">✕</span>
      </div>

      <div class="dialog-body">
        <input
          v-model="inputUid"
          class="uid-input"
          type="text"
          placeholder="请输入您的网易云uid"
          @keyup.enter="submit"
        >

        <div class="tips">
          <p>1、请点<a href="http://music.163.com" target="_blank" rel="noopener">我(http://music.163.com)</a>打开网易云音乐官网</p>
          <p>2、点击页面右上角的“登录”</p>
          <p>3、点击您的头像，进入我的主页</p>
          <p>4、复制浏览器地址栏 /user/home?id= 后面的数字（网易云UID）</p>
        </div>

        <p class="error" v-if="user.error">{{ user.error }}</p>

        <button class="login-btn" :disabled="user.loading" @click="submit">
          {{ user.loading ? '登录中…' : '登录' }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

defineProps({ visible: { type: Boolean, default: false } })
const emit = defineEmits(['close'])

const user = useUserStore()
const inputUid = ref('')

async function submit() {
  const ok = await user.login(inputUid.value)
  if (ok) {
    ElMessage.success(`欢迎回来，${user.profile.nickname}`)
    inputUid.value = ''
    emit('close')
  }
}
</script>

<style scoped>
.login-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 2000;
}
.login-dialog {
  width: 380px;
  background: #fff;
  border-radius: 6px;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.2);
  overflow: hidden;
}
.dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 18px;
  border-bottom: 1px solid #f0f0f0;
}
.dialog-title {
  font-size: 15px;
  color: #333;
}
.dialog-close {
  color: #999;
  font-size: 14px;
  cursor: pointer;
}
.dialog-close:hover {
  color: #666;
}
.dialog-body {
  padding: 18px;
}
.uid-input {
  width: 100%;
  height: 34px;
  padding: 0 12px;
  font-size: 13px;
  color: #333;
  background: #f5f5f5;
  border: 1px solid #e5e5e5;
  border-radius: 4px;
  outline: none;
  box-sizing: border-box;
}
.uid-input:focus {
  border-color: #d94440;
  background: #fff;
}
.tips {
  margin: 14px 0 0;
  font-size: 12px;
  line-height: 1.9;
  color: #666;
}
.tips p {
  margin: 0;
}
.tips a {
  color: #0c73c2;
  text-decoration: none;
}
.error {
  margin: 10px 0 0;
  font-size: 12px;
  color: #d94440;
}
.login-btn {
  width: 100%;
  height: 36px;
  margin-top: 16px;
  border: none;
  border-radius: 4px;
  background: #d94440;
  color: #fff;
  font-size: 14px;
  cursor: pointer;
}
.login-btn:hover {
  background: #c53a36;
}
.login-btn:disabled {
  background: #e8a3a1;
  cursor: default;
}
</style>
