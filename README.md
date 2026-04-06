# Discipline Helper (自律助手) v1.1.0

一款基于 React + TailwindCSS + Zustand 构建的极简自律管理工具，旨在通过积分奖励机制帮助用户养成良好习惯。

## ✨ 核心功能

### 1. 📅 智能计划日历 (Apple Calendar Style)
- **纵向时间轴视图**：24 小时排版，任务根据开始时间和时长自动占据相应区块。
- **灵活编辑**：点击任务块即可修改名称、分值、失败扣分、开始时间及持续时长。
- **全天候规划**：支持在日历页自由添加未来日期的日程。

### 2. 🤖 AI 智能助手 (Gemini 2.5 Flash Lite)
- **自然语言排程**：输入“明天早上九点阅读一小时，奖励30分”，AI 自动解析并生成预览卡片。
- **一键存入**：智能识别任务标题、日期、时间、时长及奖惩分值。
- **本地 API Key 存储**：隐私安全，直接通过浏览器 LocalStorage 访问。

### 3. ⏱️ 沉浸式专注计时
- **倒计时模式**：开启任务后进入全屏专注状态。
- **严格奖惩**：
  - **完成奖励**：按时结束任务，获得丰厚积分。
  - **失败扣分**：手动放弃或未按时完成，将根据设置扣除积分。

### 4. 🛍️ 积分商店与习惯管理
- **每日习惯**：可自定义每日必做项及奖励分。
- **奖品商店**：用积累的积分兑换自定义奖励（如：玩一小时游戏、吃顿大餐）。
- **统一管理模式**：美观的底部弹窗，支持在同一页面修改所有属性。

### 5. 📊 成就统计与小组件
- **积分对账单**：详细记录每一笔积分的来源与去向。
- **手动校准**：支持设置初始积分或手动调整误差。
- **桌面迷你小组件**：支持开启独立半透明弹窗，在桌面角落实时监控积分。

## 🚀 快速开始

### 安装依赖
```bash
npm install
```

### 运行开发服务器
```bash
npm run dev
```

### 开启 AI 功能
前往“记录”页面，填入您的 [Gemini API Key](https://aistudio.google.com/) 即可开启智能排程。

## 🛠️ 技术栈
- **Frontend**: React 18, TypeScript, TailwindCSS
- **State Management**: Zustand (with Persist middleware)
- **Animations**: Framer Motion
- **Date Handling**: date-fns
- **AI Engine**: Google Generative AI (Gemini 2.5 Flash Lite)

---
**Version**: v1.1.0  
**Last Updated**: 2026-04-06
