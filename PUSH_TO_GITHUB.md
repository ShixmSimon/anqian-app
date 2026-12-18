# 推送到 GitHub 指南

本地代码已整理并提交到 `main` 分支（见 `git log`）。

由于当前开发沙箱无桌面、无 GitHub 凭据，无法在此环境完成认证推送。请在**你自己电脑的桌面终端**（PowerShell 或 Git Bash，已登录 GitHub）执行以下步骤。

## 方式一：GitHub 网页新建 + 命令行推送（推荐）

1. 打开 <https://github.com/new>
2. 仓库名建议：`anqian-app`
3. **不要**勾选 "Add a README file"（本地已有代码）
4. 其他默认，点击 "Create repository"
5. 复制仓库地址（HTTPS 或 SSH 均可）

然后在本工作区目录执行：

```powershell
cd D:\WorkBuddy\2026-06-23-11-57-40

# 若本机访问 github.com 需要代理（如 Clash / V2Ray 监听 7890）
git config http.proxy http://127.0.0.1:7890

# 添加远程（把下面换成你的仓库地址）
git remote add origin https://github.com/ShixmSimon/anqian-app.git

# 推送（首次会要求 GitHub 登录 / 凭据）
git push -u origin main
```

> 认证说明：桌面终端会调用 Git Credential Manager 或 SSH key 完成认证。  
> 若用 HTTPS 且提示输入密码，请使用 GitHub **Personal Access Token**（不是账号登录密码）。

## 方式二：gh CLI 一键创建并推送

需先在桌面终端执行 `gh auth login` 完成登录：

```powershell
cd D:\WorkBuddy\2026-06-23-11-57-40

# 若走代理
git config http.proxy http://127.0.0.1:7890

gh repo create anqian-app --private --source=. --remote=origin --push
```

（如需公开仓库，把 `--private` 改为 `--public`）

## 克隆后构建说明

其他人 clone 本仓库后，需重新生成 Capacitor 原生资源再构建：

```bash
npm install
npx cap sync android
cd android && ./gradlew assembleRelease
```

## 已排除的敏感 / 大文件

以下文件通过 `.gitignore` 排除，**不会**进入仓库：

- `node_modules/`（依赖）
- `*.apk` / `*.aab`（构建产物）
- `*.keystore` / `*.jks`（签名密钥，含 `android/anqian-release.keystore`）
- `android/keystore.properties`、`android/local.properties`（含签名密码 / SDK 路径）
- `gradle-8.2.1-all.zip`（193MB 压缩包）
- `anqian-save/sdk_4.5.9_beacon_web.min.js.js`（第三方 minified SDK，含追踪 token）
- `.workbuddy/`（WorkBuddy 内部记忆 / 技能 / 配置）

> 构建 release 需要本地自备 `android/anqian-release.keystore` 与 `android/keystore.properties`，这两个文件请通过其他安全渠道分发，不要入库。
