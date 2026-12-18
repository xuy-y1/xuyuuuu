# 项目介绍
## 仿网易云音乐播放器项目.使用Vue3+Vite+ElementPlus实现。
vite是一个快速、轻量级的前端构建工具，用于开发、构建、部署、运行Vue3项目。
ElementPlus是一个基于Vue3的组件库，提供了丰富的组件，用于快速构建Web应用。
ElementPlus使用需要先安装ElementPlus组件库，安装完成后，在项目中引入ElementPlus组件库即可。
npm install element-plus //安装ElementPlus组件库
import elementPlus from 'element-plus' //引入ElementPlus组件库
import 'element-plus/dist/index.css' //引入ElementPlus组件库的样式文件


## 项目结构
```javascript
.vscode //项目文件目录 与开发无关
node_modules //项目依赖目录 与开发无关
dist //项目构建目录 与开发无关
public //项目静态资源目录 与开发无关
.gitignore //项目忽略文件 
package.json //项目依赖配置文件
README.md //项目介绍文件 与开发无关
package-lock.json //项目依赖锁文件 ,node_modules目录下的内容都是由该文件配置 安装的，项目删掉node_modules目录后，需要重新安装npm install即可 和开发无关
vite.config.js //vite配置文件 与开发无关 用于配置vite的构建选项
src //项目源代码目录 ，开发全在此处
    - assets //项目静态资源目录 与开发无关 用于存放图片、字体等静态资源
    - components //项目组件目录 与开发无关 用于存放自定义组件
    - router //项目路由目录 与开发无关 用于配置路由规则，路由就是在浏览器地址栏输入的路径，路径展示不同的组件文件
    - stores //项目状态管理目录 与开发无关 用于管理应用的状态
    - views //项目视图目录 与开发无关 用于存放应用的视图组件
    - App.vue //项目的根组件 与开发无关 用于初始化应用
    - main.js //项目入口文件 与开发无关 用于初始化应用

## 项目启动命令
```javascript
npm install //安装项目依赖
npm install xxxx//下载指定以来模块