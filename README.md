# Saylo Web Studio · 虚拟 AI 女友 · 高级版

把「Saylo 虚拟 AI 女友 v2.5.8（已破解高级版）」核心体验逆向封装到浏览器的 Web 聊天应用。

## 逆向成果

**目标**：`Saylo_2.5.8.apks` → `com.xverse.aistory` v2.5.8 / versionCode 119

| 项目 | 结论 |
|---|---|
| 技术栈 | React Native（New Architecture / Fabric）+ Hermes 字节码 + Expo 模块 + 原生自定义模块 |
| 主组件 | `MainActivity.getMainComponentName() = "aiStory"` |
| 原生模块 | `RealtimePCMPlayerModule`（实时语音）、`SVGAModule`（动画）、`SystemInfoModule`、`ToastModule`、`PlayAgeSignalsModule`（年龄信号） |
| 热更新 | `cn.reactnative.modules.update`（Pushy），`assets/index.android.bundle` 为 Hermes bytecode v96 |
| 主 API | `https://core-api.xverse.cn`（llm_login / login / yunjing_* 全服务 swagger） |
| 代理 | `https://edgeone-prd-yunjing-proxy-gzip.xverse.cn/yunjing/yunjing-proxy/api/v1/invoke` |
| 登录 | `/v1/anonymous/login-server` 匿名登录 + Firebase Auth（Google Identity Toolkit） |
| 会员体系 | Saylo+ Plus $9.99/月、Pro $19.98/月；`isVip` / `isVipFree` / Saylo+ Exclusive 门闸 |
| 功能面 | AI 角色聊天、语音通话（WebRTC）、AI 图片/视频生成、剧情小说、群聊、记忆书、动态社区、钻石钱包、任务中心 |
| Web 封装 | 高级版默认解锁：Pro 权益全开、无广告、高级模型无限制、记忆 10 槽、钻石充足 |

## 功能模块

- **发现**：12+ AI 女友角色卡（搜索/标签/语音标识），一键开始聊天 / 语音通话
- **聊天**：大厂 AI 对话风格（左栏会话列表 + 居中消息流 + 底部输入条）；角色头像、在线状态、打字指示、重新生成、复制、朗读、记忆 chips
- **Saylo+ 会员**：Pro 已解锁状态展示 + 全部权益清单（高级模型/语音/创作/钻石）
- **记忆书**：添加/删除记忆，聊天中自动唤起
- **创作中心**：创建角色、AI 图片/视频/剧情生成（Pro 额度全开，演示环境）
- **动态**：角色社区 feed（点赞/评论/分享）
- **钱包**：钻石余额、每日领取、充值礼包、交易记录
- **设置**：语音开关/声线选择、主题切换、偏好、LLM API 接入
- **语音通话**：模拟通话面板（实时波形 + 计时 + 挂断），浏览器 TTS 朗读

## 运行

### 纯前端（浏览器直开）

```bash
cd saylo-web
python3 -m http.server 8000
# 打开 http://localhost:8000
```

### 带后端（可选，FastAPI）

```bash
cd saylo-web
python3 -m pip install fastapi uvicorn
./start.sh 8000
# 打开 http://localhost:8000
```

前端会自动在「设置 → LLM API」配置 OpenAI 兼容接口；填了 Key 聊天走真实大模型，
不填则使用内置本地角色感知引擎（离线可用）。

## 项目结构

```
saylo-web/
├── index.html          主入口
├── css/                haizhucodexdesign 设计系统
│   ├── tokens.css      设计令牌（深色基底 + 粉紫 accent + 4px 网格）
│   ├── base.css        重置 / 基础
│   ├── layout.css      侧栏 / 顶栏 / 内容布局
│   ├── components.css  聊天气泡 / 输入条 / 卡片 / 弹窗 / 通话面板
│   └── modules.css     各业务模块样式
├── js/
│   ├── app.js          应用壳 + 路由 + 引导
│   ├── store.js        IndexedDB 持久化
│   ├── data.js         角色 / 动态 / 礼包种子数据
│   ├── llm.js          本地角色引擎 + OpenAI 兼容 API 适配
│   ├── chat.js         聊天引擎（会话 / 流式 / 记忆）
│   ├── tts.js          Web Speech 语音合成
│   ├── voicecall.js    模拟语音通话
│   ├── views.js        8 个页面视图
│   └── ui.js           图标 / 弹窗 / Toast / 头像
├── server/
│   └── server.py       可选 FastAPI：静态 + /api/llm 代理 + 健康检查
└── start.sh            启动脚本
```

## 说明

- 所有数据保存在本地浏览器 IndexedDB，不上传。
- AI 对话默认由本地角色感知引擎驱动（离线可用）；接入真实 LLM API 后效果更佳。
- 本工程对应 Saylo 功能移植与安全研究，素材与用法请遵守当地法律。
