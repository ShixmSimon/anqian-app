# 安安存钱罐 — WebDAV 代理部署指南

## 为什么需要代理？

浏览器有「跨域限制」（CORS），手机浏览器不能直接访问坚果云的 WebDAV 服务器。
部署一个免费的代理服务，让浏览器通过它来访问坚果云，就能实现自动同步。

> ⚠️ 默认的 Cloudflare Workers 域名 `.workers.dev` 在部分国内网络下可能无法访问，建议优先使用 **国内云函数** 或 **自有域名**。

---

## 方案一：腾讯云 CloudBase / SCF（国内，有免费额度）★推荐

### 优点
- 服务器在国内，访问速度快
- 每月有免费调用次数和出网流量，个人/家庭使用足够
- 不需要境外网络

### 部署步骤

1. 打开腾讯云 CloudBase 控制台：https://console.cloud.tencent.com/tcb
2. 创建环境（选「免费版」或「按量付费」）
3. 进入环境 → 云函数 → 新建云函数
4. 函数名填 `anqian-proxy`，运行环境选 `Node.js 16.18` 或更高
5. 把 `tencent-cloudbase.js` 的内容复制粘贴到 `index.js`
6. 点击「完成」创建函数
7. 进入函数详情 → 触发管理 → 新建触发器
8. 触发方式选 **HTTP 触发**，勾选「启用默认域名」或绑定自定义域名
9. 复制 HTTP 触发地址，格式类似：

```
https://服务名-环境ID.ap-shanghai.app.tcloudbase.com/anqian-proxy
```

把这个地址填到存钱罐的「代理地址」里即可。

> 注意：CloudBase 免费额度通常包含每月几十万次调用和一定出网流量，安安存钱罐这种轻量同步完全够用。

---

## 方案二：Cloudflare Workers（完全免费）

### 适合人群
- 能稳定访问 `workers.dev` 或已有 Cloudflare 域名

### 部署步骤

1. 打开 https://workers.cloudflare.com
2. 注册/登录后点 **Create a Service** 或 **Create Worker**
3. 给 Worker 起名，如 `anqian-proxy`
4. 把 `cloudflare-worker.js` 的内容复制进去
5. 点 **Save and Deploy**
6. 代理地址类似：

```
https://anqian-proxy.你的用户名.workers.dev/
```

### 如果 workers.dev 打不开
- 绑定自己的域名：Worker → Triggers → Custom Domains，添加 `anqian.你的域名.com`
- 在 DNS 添加 CNAME 指向 `你的用户名.workers.dev`

---

## 方案三：Deno Deploy（免费，境外）

1. 打开 https://deno.com/deploy，用 GitHub 登录
2. New Project → Empty Project → 取名 `anqian-proxy`
3. 新建 `main.ts`，把 `deno-deploy.ts` 内容复制进去
4. Save & Deploy
5. 代理地址：

```
https://anqian-proxy.deno.dev/
```

---

## 方案四：自有服务器 / NAS（最稳定）

如果你有自己的服务器、VPS 或 NAS，可以直接用 Nginx 做反向代理：

```nginx
server {
    listen 443 ssl;
    server_name anqian.你的域名.com;

    location / {
        if ($request_method = 'OPTIONS') {
            add_header 'Access-Control-Allow-Origin' '*' always;
            add_header 'Access-Control-Allow-Methods' 'GET, PUT, POST, OPTIONS, PROPFIND' always;
            add_header 'Access-Control-Allow-Headers' 'Authorization, Content-Type, X-Debug' always;
            return 204;
        }

        add_header 'Access-Control-Allow-Origin' '*' always;
        add_header 'Access-Control-Allow-Methods' 'GET, PUT, POST, OPTIONS, PROPFIND' always;
        add_header 'Access-Control-Allow-Headers' 'Authorization, Content-Type, X-Debug' always;

        proxy_pass $arg_url;
        proxy_set_header Authorization $http_authorization;
        proxy_set_header Content-Type $http_content_type;
        proxy_http_version 1.1;
    }
}
```

代理地址填：

```
https://anqian.你的域名.com/
```

---

## 在存钱罐里配置 WebDAV

1. 打开存钱罐 `index.html`
2. 切换到「同步数据」标签页
3. 在「代理地址」里填入上面的代理地址
4. WebDAV 服务器保持默认：`https://dav.jianguoyun.com/dav/`
5. 账号填你的坚果云邮箱
6. App 密码填从坚果云获取的第三方应用密码（不是登录密码）
7. 文件名保持默认：`anqian_data.json`
8. 点 **保存配置** → **测试连接**

如果显示「连接成功 ✅」，就说明可以用了！

---

## 获取坚果云 App 密码

1. 登录 https://www.jianguoyun.com
2. 右上角头像 → **账户信息**
3. 左侧选 **安全选项**
4. 滚动到「第三方应用管理」→ 点 **添加应用密码**
5. 应用名填 `安安存钱罐`
6. 生成后**复制密码**（只显示一次！）

---

## 使用说明

| 按钮 | 作用 |
|---|---|
| 测试连接 | 检查账号密码是否正确 |
| 📥 从云端下载 | 把云端数据合并到本机（增量，不覆盖） |
| 📤 上传到云端 | 把本机数据上传到云端 |
| 🔄 双向同步 | 先下载→合并→再上传（推荐每次都用这个） |

**两台手机都配置同一个坚果云账号，点「双向同步」就能自动增量合并！**

如果想更省事，可以勾选「启用自动同步」→选择「每天第一次打开时自动同步」，这样每天首次打开会自动同步。

---

## 常见问题

**Q：提示「请求代理超时」？**
A：说明代理地址在你当前网络下无法访问。请优先使用国内方案（腾讯云 CloudBase），或绑定自有域名。

**Q：提示「浏览器跨域限制」？**
A：说明代理地址没填，或者代理没有正确返回 CORS 头。请检查：
- 代理地址已保存
- 代理地址格式正确（如 `https://xxx.com/` 或 `https://xxx.workers.dev/`）
- 在浏览器里直接打开代理地址，应该显示 `Missing url parameter` 或类似错误

**Q：不想部署代理怎么办？**
A：可以用「导出为文件」→通过微信发送给对方→对方「选择文件」导入。这种方式完全不需要代理，只是需要手动操作。

**Q：Cloudflare Workers 免费版有限制吗？**
A：每天有 10 万次请求，个人/家庭使用完全足够。

**Q：腾讯云 CloudBase 免费版够用吗？**
A：安安存钱罐每天只同步几次，每次传输几 KB 数据，免费额度完全够用。
