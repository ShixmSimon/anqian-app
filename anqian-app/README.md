# 安安存钱罐 Android App 构建说明

## 项目说明

这是一个基于 Capacitor 的 Android 包装项目，把「安安存钱罐」网页打包成 APK 安装到手机。

**核心优势：Android 原生请求不受浏览器 CORS 限制**，可以直接访问坚果云 WebDAV，**不需要任何代理服务器**。

## 项目结构

```
anqian-app/
├── www/                  # 网页资源（来自 anqian-save/index.html）
├── android/              # Android 原生项目
├── capacitor.config.json   # Capacitor 配置
├── package.json          # Node 依赖
└── README.md             # 本文件
```

## 环境要求

1. **Node.js 18+**（当前项目已配置）
2. **Android Studio**（用于构建 APK）
3. **JDK 17**（Android Studio 一般会自带）

## 第一步：安装 Android Studio

1. 下载：https://developer.android.com/studio
2. 安装时勾选：
   - Android SDK
   - Android SDK Platform
   - Android Virtual Device（可选，模拟器用）
3. 打开 Android Studio，首次启动会下载一些组件，等它完成。

## 第二步：用 Android Studio 打开项目

1. 打开 Android Studio
2. 选择 **Open an Existing Project**
3. 找到本目录下的 `android` 文件夹，选中打开
4. 等待 Gradle 同步完成（第一次会下载依赖，需要几分钟）

## 第三步：构建 APK

### 方式 A：通过 Android Studio 图形界面（推荐新手）

1. 同步完成后，点击顶部菜单 **Build → Build Bundle(s) / APK(s) → Build APK(s)**
2. 等待构建完成
3. 右下角会弹出提示：**Build Analyzer detected...** 或显示 APK 路径
4. 点击提示中的 **locate**，找到生成的 APK：

```
anqian-app/android/app/build/outputs/apk/debug/app-debug.apk
```

### 方式 B：命令行构建（需要配置 Gradle 环境）

```bash
cd anqian-app/android
./gradlew assembleDebug
```

生成的 APK 位置：

```
anqian-app/android/app/build/outputs/apk/debug/app-debug.apk
```

## 第四步：安装到手机

1. 把 `app-debug.apk` 传到手机上（微信文件传输、USB、QQ 都可以）
2. 在手机上点击安装
3. 如果提示「未知来源应用」，允许即可

## 第五步：配置 WebDAV 同步

1. 打开安装好的「安安存钱罐」App
2. 进入「同步数据」标签页
3. **代理地址可以留空**（原生 App 不需要代理）
4. WebDAV 服务器保持默认：`https://dav.jianguoyun.com/dav/`
5. 填入坚果云账号和 App 密码
6. 文件名保持默认：`anqian_data.json`
7. 点「保存配置」→「测试连接」或「🔍 诊断同步」

两台手机都安装这个 App，登录同一个坚果云账号，点「🔄 双向同步」即可自动增量合并。

## 如何修改网页内容后重新打包

如果后续修改了 `anqian-save/index.html`，需要同步到 App：

```bash
# 复制最新网页到 www
cp ../anqian-save/index.html www/index.html

# 同步到 Android 项目
npx cap sync android

# 然后重新用 Android Studio 构建 APK
```

## 注意事项

1. **首次安装 App 后没有数据**：这是正常的，第一次使用可以导入旧数据，或从头开始记录。
2. **卸载 App 会丢失本地数据**：如需保留，请先用「导出为文件」备份，或先同步到坚果云。
3. **Android 版本要求**：最低 Android 5.0（API 21），推荐 Android 8.0 以上。
4. **不需要代理**：原生 App 直接访问 `dav.jianguoyun.com`，无需 Cloudflare/Deno/腾讯云代理。

## 常见问题

**Q：构建失败，提示 Gradle 版本不对？**
A：让 Android Studio 自动修复。通常点击提示里的「Upgrade Gradle wrapper」或「Sync now」即可。

**Q：找不到 APK 文件？**
A：构建成功后，在 Android Studio 右下角会有提示，点击「locate」即可。或者手动到 `android/app/build/outputs/apk/debug/` 目录找。

**Q：安装时提示「解析包时出现问题」？**
A：可能是 APK 没传完整，重新传一次。或者手机 Android 版本太低（需要 5.0 以上）。

**Q：App 里测试连接还是失败？**
A：检查账号和 App 密码是否正确。App 密码不是坚果云登录密码，需要在坚果云「账户信息 → 安全选项 → 第三方应用管理」里生成。

**Q：可以发布到应用商店吗？**
A：可以，但需要配置签名、隐私政策、应用图标等。本说明只提供本地安装/debug 版本。
