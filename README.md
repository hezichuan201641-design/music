# 合鸣 · 合奏教学空间

面向合奏课的中文师生网站。Vue 3 前端与 Django API 分别构建，Nginx 在同一域名下提供静态网页并转发 `/api/`，后端使用 SQLite 和私有附件目录。开源基础及修改范围见 [OPEN_SOURCE.md](backend/OPEN_SOURCE.md)。

## 启动

### Docker Compose

安装 Docker Engine 和 Compose v2，在仓库根目录执行以下命令。

```sh
docker compose up -d --build
docker compose ps
```

打开 [http://127.0.0.1:8090](http://127.0.0.1:8090)。首次启动自动生成密钥并迁移数据库，没有默认账号。遇到问题用 `docker compose logs --tail=100 api web` 查看日志。用 `docker compose down` 停止并保留数据。**不要加 `-v`，这会删除数据卷。**

### 本机试用

在 Linux 上使用 Python 3.12、Node.js 24、npm 和 Bash。脚本优先使用 uv，缺少 uv 时使用 Python venv 和 pip。首次安装依赖需要联网。

```sh
./start-local.sh
```

打开 [http://127.0.0.1:5173](http://127.0.0.1:5173)，按 Ctrl+C 停止。脚本运行 Vite 开发服务器和 8100 端口的本地 API。数据写入 `backend/data/`，与 Docker 数据卷相互独立。更新依赖后可执行 `uv pip sync backend/requirements.txt` 和 `npm --prefix frontend ci`。

## 第一次上课

1. 教师注册账号，点「创建教学空间」。在「空间成员」中复制学生邀请码给学生，单独把教师邀请码发给共同授课的老师。邀请码可分别更新，更新不会移除已加入的成员。
2. 教师打开「合奏任务」发布任务。谱例支持 PDF、PNG 和 JPEG 系列图片（JPG、JPEG、JFIF、JPE、MPO），也可以单独或同时上传示范录音。图片上限为 4000 万像素，相机生成的多图 JPG 可直接上传。图片可在线查看，下载保留原文件，PDF 以下载方式提供。截止日期仅作提醒。
3. 学生注册账号，通过学生邀请码「加入教学空间」。打开任务查看示范，点击「提交作业」，上传一份录音并填写问卷。处理方案、设计思路必填，困惑选填。再次提交会生成一条新记录。
4. 教师在「学生作业」中按任务名、学生姓名或账号查找作业，可筛选待反馈的提交，试听录音、下载原件、查看问卷和发送反馈。「我的收藏」只显示自己收藏的录音。
5. 学生在「我的提交」查看历次录音和老师的反馈。音频保留原文件，问卷和全部教师反馈可一并下载为 UTF-8 文本。刷新按钮可获取最新进度。

每个账号可加入多个空间，每个空间可以有多名教师和学生。在同一空间内，一个账号只有一个身份。空间内的教师权限相同，学生只能读取自己的作业。切换空间使用左侧菜单顶部的选择框，手机上先点左上角菜单。试用时可用普通窗口和隐私窗口分别登录师生账号。

支持 MP3、WAV、M4A、OGG、FLAC，单个附件上限 100 MB。后端检查音轨并拒绝视频。浏览器对音频编码的支持有差异，建议优先使用 MP3 或 PCM WAV。所有附件都经 API 检查权限，支持音频拖动播放。

## 片段批注和语音回复

在任务的「示范音频」或「作业详情」中，单击进度条定位播放，左右拖动选中片段。也可以聚焦进度条后用方向键定位，按住 Shift 配合方向键选段，按住 Alt 把步长从 1 秒改为 0.1 秒。

1. 点选段时间试听，播放到片段末尾自动停止。点「批注」输入文字，或切到「语音」。
2. 按住说话，松开后试听，上滑松开可取消。首次使用请允许麦克风权限，授权时若已松开，请重新按住。确认后点「发送批注」或「发送回复」。发送前可以丢弃重录。
3. 点进度条下的橙色标记定位讨论，点批注上的时间回听片段。每条留言标明作者和时间，点「回复」继续讨论。重新聚焦窗口或点「刷新批注」可查看新回复。
4. 示范音频的批注对本空间全体师生开放。作业批注只对提交者和本空间教师开放。所有能访问该音频的成员均可批注和回复。列表中的批注数按片段讨论计数，回复不单独计数。整份作业的「教师反馈」和「待反馈」状态仍独立管理。

直接录音需使用 HTTPS 或本机 localhost、127.0.0.1 地址。使用局域网 HTTP 地址或无法授权时，可以点「选择语音文件」。每条留言可填写最多 4000 字，或发送一条 0.2 至 60 秒、最大 10 MB 的纯音频。语音统一转为单声道 WAV 保存，点语音旁的下载图标可单独下载。

## 调整问卷

只改 [backend/classroom/questionnaire.py](backend/classroom/questionnaire.py) 中的 `QUESTIONS` 即可增删、调整和重排文本题。每题使用唯一的 `key`、标题 `title`、提示 `hint` 和必填标记 `required`，每题最多 4000 字。重启本机服务或执行 `docker compose up -d --build` 后，新任务采用新版，已发布任务继续使用原来的题目。前端表单见 [Questionnaire.vue](frontend/src/Questionnaire.vue)。

## 给师生开放访问

默认仅监听本机，先复制 `.env.example` 为 `.env`。用 `docker compose up -d --build` 应用配置。

- 可信局域网试用可将 `BIND_ADDRESS` 改为服务器的局域网 IP，将该 IP 追加到 `ALLOWED_HOSTS`。例如学校服务器为 `192.168.1.20`，师生打开 `http://192.168.1.20:8090`。用 `PORT` 修改端口。
- 正式使用请配置 HTTPS。保持本机绑定，在同机 TLS 反向代理中转发到 `127.0.0.1:8090`，保留原始 Host，覆盖 `X-Forwarded-Proto` 为 `https`，允许至少 205 MB 的请求体。在 `ALLOWED_HOSTS` 追加域名（不含协议或端口），并设置 `HTTPS=1`。仅允许受信任的代理访问内层端口。
- 注册和创建新空间默认开放。已有空间需要对应邀请码。教师码可读取该空间内所有学生的作业，请妥善保管。面向校内使用时建议用学校网络或统一网关限制访问范围。忘记密码可由服务器管理员执行 `docker compose exec api python manage.py changepassword 账号`。
- 适合单机教学部署。SQLite 与附件放在同一台机器，避免多个副本共享数据库文件。请定期备份，并根据录音数量监控剩余磁盘。

## 备份、迁移与恢复

数据卷 `classroom` 挂载到 `/data`，包括 `classroom.sqlite3`、`uploads/` 和 `secret`。备份含个人信息和密钥，务必限制访问。先停止写入，再打包。以下命令在源机器的仓库根目录执行。

```sh
umask 077
docker compose stop web api
docker compose run --rm --no-deps -T api tar -C /data -czf - . > heming-backup.tar.gz
tar -tzf heming-backup.tar.gz >/dev/null
docker compose up -d
```

若源机器使用本机试用脚本，先停止脚本，再执行 `tar -C backend/data -czf heming-backup.tar.gz .`。把备份、代码和按目标环境调整的 `.env` 安全地转移到新机器。在**全新空数据卷**中恢复，避免覆盖现有数据。

```sh
docker compose build
docker compose run --rm --no-deps -T api tar -C /data -xzf - < heming-backup.tar.gz
docker compose up -d
docker compose ps
```

登录确认空间成员、历史问卷、录音播放和反馈无误后，再切换访问地址。

## 验证

```sh
.venv/bin/python backend/manage.py test classroom
.venv/bin/python backend/manage.py makemigrations --check --dry-run
npm --prefix frontend run build
docker compose config --quiet
```

[浏览器测试](tests/flow.cjs) 会创建测试账号、空间和录音，使用独立数据库或独立的测试部署。在仓库根目录启动服务后，另开终端执行以下命令。若已有 Chrome，可设置环境变量 `CHROME` 指向可执行文件并跳过 Chromium 安装。测试 Docker 时将 `BASE_URL` 改为 `http://127.0.0.1:8090`。

```sh
npm install --prefix .qa --no-save playwright
.qa/node_modules/.bin/playwright install chromium
NODE_PATH="$PWD/.qa/node_modules" BASE_URL=http://127.0.0.1:5173 node tests/flow.cjs
```
