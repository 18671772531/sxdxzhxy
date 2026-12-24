<p align="center">
	<img alt="logo" src="https://oscimg.oschina.net/oscnet/up-d3d0a9303e11d522a06cd263f3079027715.png">
</p>
<h1 align="center" style="margin: 30px 0 30px; font-weight: bold;">RuoYi v3.9.2</h1>
<h4 align="center">基于SpringBoot+Vue3前后端分离的Java快速开发框架</h4>
<p align="center">
	<a href="https://gitee.com/y_project/RuoYi-Vue/stargazers"><img src="https://gitee.com/y_project/RuoYi-Vue/badge/star.svg?theme=dark"></a>
	<a href="https://gitee.com/y_project/RuoYi-Vue"><img src="https://img.shields.io/badge/RuoYi-v3.9.2-brightgreen.svg"></a>
	<a href="https://gitee.com/y_project/RuoYi-Vue/blob/master/LICENSE"><img src="https://img.shields.io/github/license/mashape/apistatus.svg"></a>
</p>

## 平台简介

* 本仓库为前端技术栈 [Vue3](https://v3.cn.vuejs.org) + [Element Plus](https://element-plus.org/zh-CN) + [Vite](https://cn.vitejs.dev) 版本。
* 配套后端代码仓库地址[RuoYi-Vue](https://gitee.com/y_project/RuoYi-Vue) 或 [RuoYi-Vue-fast](https://gitcode.com/yangzongzhuan/RuoYi-Vue-fast) 版本。
* 阿里云折扣场：[点我进入](http://aly.ruoyi.vip)，腾讯云秒杀场：[点我进入](http://txy.ruoyi.vip)&nbsp;&nbsp;

# 版本对比

RuoYi-Vue 前端项目的三个主要演进版本，方便你直观对比其技术栈差异（并行开发维护）。

| 项目名称      | **RuoYi-Vue** | **RuoYi-Vue3** | **RuoYi-Vue3-TypeScript**   |
| :---          | :---          | :---           | :---                        |
| **前端框架**  | Vue 2        | Vue 3          | Vue 3                       |
| **脚本语言**  | JavaScript   | JavaScript     | TypeScript                  |
| **构建工具**  | Vue CLI      | Vite           | Vite                        |
| **UI 组件库** | Element UI   | Element Plus   | Element Plus                |
| **状态管理**  | Vuex         | Pinia          | Pinia                       |
| **路由管理**  | Vue Router 3 | Vue Router 4   | Vue Router 4                |
| **核心特点**  | 1. 技术栈经典稳定<br>2. 社区资料丰富<br>3. 当前维护重心已转移 | 1. 现代前端技术栈<br>2. 开发体验与性能更优<br>3. 官方主推的活跃版本 | 1. 类型加持，减少沟通成本<br>2. 开发时有提示，效率更高<br>3. 多人协作企业级开发项目 |
| **仓库地址**  | [RuoYi-Vue](https://gitee.com/y_project/RuoYi-Vue) | [RuoYi-Vue3](https://gitcode.com/yangzongzhuan/RuoYi-Vue3) | [RuoYi-Vue3-TypeScript](https://gitcode.com/yangzongzhuan/RuoYi-Vue3/tree/typescript) |

## 前端运行

```bash
# 克隆项目
git clone https://github.com/yangzongzhuan/RuoYi-Vue3.git

# 进入项目目录
cd RuoYi-Vue3

# 安装依赖
yarn --registry=https://registry.npmmirror.com

# 启动服务
yarn dev

# 构建测试环境 yarn build:stage
# 构建生产环境 yarn build:prod
# 前端访问地址 http://localhost:80
```

### 校园三维场景

校领导端和科室资产端共用一个云场景。页面在 `setup` 中调用 `useDtpScene(slotRef)`（`src/composables/useDtpScene.js`）挂载视频，使用 `CampusSceneNav` 显示层级导航。将 `SceneTrafficButton` 放在工具栏首位即可使用全局路况；首次就绪时隐藏“道路路径”，切页保留开关状态。

场景初始化、漫游、图层、拾取和拆楼位于 `src/services/scene`，坐标及模型配置位于 `src/config/scene`，几何计算位于 `src/utils/scene`。页面需要主动定位时，通过 `useCampusScene()` 调用 `enterBuilding('scl')`、`explodeFloor(1)`、`enterRoom('102')`、`back()` 或 `reset()`，按 `state.value.stage` 和 `busy` 控制操作。

校界使用 WDP `Range` 的 `box_solid` 绘制静态纯青色立体围栏。沿闭合轮廓按不超过 25 米的间距采样地面海拔，围栏底部取最低值，顶部高于最高采样点 15 米。概览楼栋外框默认隐藏，悬停建筑或楼名时仅显示当前楼栋的金色边框，移出即隐藏；专题区域仍保留分类填色。

楼名使用 WDP 原生 `CustomPoi`，锚定楼栋轮廓质心和屋顶海拔，超过 1500 米隐藏；图标按 52 像素高显示，定位圆点距顶部 48 像素。WDP 标签偏移向上为正，屏幕拾取向下为正。进入或返回楼栋时默认隐藏所有楼层轮廓，仅鼠标悬停的楼层以纯色渐显，移出即隐藏。拆楼后房号和估算面积像道路名称一样使用 `Text3D` 在房间中心平铺，无标牌底图，超过 500 米隐藏。点击文字或房间区域均可进入。

入室镜头在 [campus-detail.js](./src/config/scene/campus-detail.js) 的 `rooms[楼层]` 中按房号配置。`eye.position` 填经纬度，`eye.rotation` 填俯仰角和偏航角，镜头海拔为 `ground + EYE_HEIGHT`（默认离地 1.7 米）。

室内设备使用 WDP 场景 `Window`。`devices[].position` 优先填写实测的 `[经度, 纬度, 设备顶部海拔]`，直接作为窗口底部箭头的三维落点。窗口以左上角定位，偏移为 `[-宽度 / 2, 高度]`。仅有经纬度时按 `eid`（字符串）查询模型顶部中心；取不到有效模型时记录警告并在配置点贴附场景表面。窗口通过 [window-style.js](./src/services/scene/window-style.js) 生成的自包含 `data:` 页面显示设备信息，不依赖网页投影或 COS。返回楼层、全局或切换专题时移除窗口。在建楼栋专题不显示设备窗口。

`useDtpScene(slotRef, themeRef)` 可按页面切换场景专题。再次点击指标退出，返回全局保留当前专题，离开页面时复原拆楼并清理专题。

- 概览：“今日在校人数”在校界内按约 45 米间距模拟热力分布。楼栋、图书馆、食堂和公寓形成热点，`ATTENDANCE_ROUTES` 和 `ATTENDANCE_SPOTS` 补充通行带和零散聚集点。蓝紫色表示低密度，绿色、橙黄色和红色依次表示更高密度。叠加人员采样，每 3 秒刷新强度，不增加人员图标。拉近至 700 米内显示 WDP 原生 `CustomPoi`。学生、教师、职工、访客使用不同图标，点击通过场景 `Window` 显示姓名、身份徽标和位置，再次点击收起。室内人员旁的“拆楼”按钮按窗口范围拾取，定位到对应楼层。点击房间 3D 文字或区域入室后，复用概览页的设备定位和窗口，同时保留该房间人员图标。“空间资产”使用双行专题底图，原生显示楼名和公用房数量。相邻楼栋可在 `PUBLIC_ROOM_ANCHORS` 中单独指定屋顶锚点，未配置时使用轮廓质心。
- 校领导资产和科室资产首页：“资产总量”拉近至 1000 米内显示原生楼栋标牌，楼名下方显示资产台件数与总价值（万元）。`ASSET_LABEL_ANCHORS` 单独设置该专题的屋顶落点，未配置时使用轮廓质心。拆楼后在房号和面积下方额外显示该房间设备台件数。
- 房产管理：“学院分布”“功能分类”“周转房”使用原生标牌。单行学院和用途复用楼栋底图，共用楼栋的多行学院及周转房复用房间底图。`PROPERTY_LABEL_ANCHORS` 调整相邻楼栋落点。周转房按黄色空置、红色维修显示套数，`labelOffsetX` 同步平移图标、文字及拾取区，不改变地块定位。“在建楼栋”可点击定位，360 米内展示最靠近画面中心的工程详情。

演示数据集中在 [campus-themes.js](./src/config/scene/campus-themes.js)。楼栋关联 `campus-geo.js` 的 `id`；室内人员的 `building`、`floor`、`room` 须匹配 `campus-detail.js`。独立地块用 `center`（经纬度）、可选 `polygon`、`ground` 和 `roof`（海拔米）。`CONSTRUCTION_SITES` 的 `videoUrl` 需填写浏览器可直接播放的监控地址，空值显示“未接入”。

项目的 COS 图片统一使用 `.env` 中的公共目录 `VITE_COS_BASE_URL`，不含文件名。调用 `src/utils/cos.js` 的 `cosImageUrl('building-label.png')` 即可得到完整地址，其他图片只需传入对应文件名。

楼栋和多行专题底图共用图源设置，默认使用 COS。将 [room-label.png](./public/scene/room-label.png) 和 [room-label-hover.png](./public/scene/room-label-hover.png) 原名上传至楼栋底图所在目录。这两张图仅用于专题标牌，不用于拆楼后的房间文字。要切换为本站图片，只需在 `.env.local` 中覆盖一个参数，重启 Vite，生产环境需重新构建：

```dotenv
VITE_BUILDING_LABEL_SOURCE=local
```

- `cos`（默认）：读取公共目录下的楼栋和专题常态、悬停底图，不需要配置密钥。
- `local`：使用 `public/scene` 下的同名图片，无需上传。请通过渲染机能访问的域名或局域网 IP 打开站点。云端无法读取开发机的本地路径或 `localhost`。

缺少有效地址、使用回环地址或配置了非 HTTP(S) 地址时，控制台会提示并使用纯色标签。图片由渲染机下载，需另行确认网络及读取权限。

当前仅生物制药与材料化工教学实验中心楼配置了分层模型。点击外立面可选 1～8 层，1 层的 102、105 可进入室内。面积按轮廓估算，设备信息来自参考工程演示数据。新增分层模型需补充模型标识、立面、镜头、房间及实测海拔；云端拆楼无回执时，按配置的采样点和楼层海拔确认结果。

在 PowerShell 中运行场景测试：`node --test (Get-ChildItem tests\scene\*.test.js).FullName`。

### 取镜头调试

底部“取镜头”按钮已隐藏。开发环境默认启用调试快捷键，部署后可通过 `?cameraDebug=1` 临时开启（例如 `/jsc/zc?cameraDebug=1`）。三维场景就绪后，按 `Alt+C` 采集当前机位。工具打开期间暂停自动漫游，可继续手动调整视角，再按 `Alt+C` 更新快照。

点击“复制配置”得到可直接粘贴的 JSON 对象，包含 `location`（经度、纬度、海拔）和 `rotation`（`pitch`、`yaw`，以及引擎返回时的 `roll`），可用作 `sideView`、`topView` 或 `THEME_VIEW`。按 `Esc` 或点击关闭退出，不会解除楼栋或专题自身的漫游暂停。

入室后按 `Alt+C` → “取设备点”，保持镜头不动，按提示逐台点击设备顶部，窗口会临时移到实测点。最后点击第一张卡片的底部箭头尖端，复制结果。`tipDelta` 是箭头与取点的渲染像素差，应接近 `[0, 0]`。按设备编号和模型 ID 核对 `point` 后写入 `devices[].position`；预览不会改写配置，重新入室恢复配置点。

### 校领导端小地图

点击左下角“开启地图”显示北向校园全图。小地图直接加载本地影像，按 `CAMPUS_POLYGON` 裁切，不加载高德 SDK 或在线瓦片。箭头跟随三维相机位置、朝向，远距离漫游时在圆盘边缘提示方向。展开后可滚轮或按钮缩放、拖动查看细节，点击“全校”复位。校外点击不触发定位。

临时底图 [campus-overview.webp](public/scene/campus-overview.webp) 来自参考工程 SXDX-O-V1 的 `campus-bg.png` 和 `ry`、`ry1`、`zc`、`zc1` 局部影像，经道路与场馆对照配准后裁切。输出 2466 × 2862，部分区域保留原图文字，清晰度不均，仅供预览，不作测绘依据。

替换正式图：使用上北下南、无倾斜的正射图，完整覆盖校区。若覆盖范围相同，直接替换 WebP 即可，分辨率不限。若范围或留白改变，在 [campus-boundary.js](src/config/scene/campus-boundary.js) 的 `CAMPUS_MAP` 更新 `url` 和**整张图**左上角 `west/north`、右下角 `east/south`（WGS84 十进制度，包含留白），并更新小地图测试的影像控制点。无需改动校园边界或手工抠图。只有截图而没有四至坐标时，需先用可辨认的校内地物重新配准。

点击右下角小地图即可放大。放大后点击地图，三维相机以点击处的地表为画面中心，保持当前水平朝向，以 45° 俯角飞至距目标 300 米处，飞行时间为 1.5 秒。定位成功后小地图自动收起，也可点击“收起”或按 `Esc` 返回小地图。按 `M` 可切换大小；相机联动需要云场景已就绪。

## 内置功能

1.  用户管理：用户是系统操作者，该功能主要完成系统用户配置。
2.  部门管理：配置系统组织机构（公司、部门、小组），树结构展现支持数据权限。
3.  岗位管理：配置系统用户所属担任职务。
4.  菜单管理：配置系统菜单，操作权限，按钮权限标识等。
5.  角色管理：角色菜单权限分配、设置角色按机构进行数据范围权限划分。
6.  字典管理：对系统中经常使用的一些较为固定的数据进行维护。
7.  参数管理：对系统动态配置常用参数。
8.  通知公告：系统通知公告信息发布维护。
9.  操作日志：系统正常操作日志记录和查询；系统异常信息日志记录和查询。
10. 登录日志：系统登录日志记录查询包含登录异常。
11. 在线用户：当前系统中活跃用户状态监控。
12. 定时任务：在线（添加、修改、删除)任务调度包含执行结果日志。
13. 代码生成：前后端代码的生成（java、html、xml、sql）支持CRUD下载 。
14. 系统接口：根据业务代码自动生成相关的api接口文档。
15. 服务监控：监视当前系统CPU、内存、磁盘、堆栈等相关信息。
16. 缓存监控：对系统的缓存信息查询，命令统计等。
17. 在线构建器：拖动表单元素生成相应的HTML代码。
18. 连接池监视：监视当前系统数据库连接池状态，可进行分析SQL找出系统性能瓶颈。

## 在线体验

- admin/admin123  
- 陆陆续续收到一些打赏，为了更好的体验已用于演示服务器升级。谢谢各位小伙伴。

演示地址：http://vue.ruoyi.vip  
文档地址：http://doc.ruoyi.vip

## 演示图

<table>
    <tr>
        <td><img src="https://oscimg.oschina.net/oscnet/cd1f90be5f2684f4560c9519c0f2a232ee8.jpg"/></td>
        <td><img src="https://oscimg.oschina.net/oscnet/1cbcf0e6f257c7d3a063c0e3f2ff989e4b3.jpg"/></td>
    </tr>
    <tr>
        <td><img src="https://oscimg.oschina.net/oscnet/up-8074972883b5ba0622e13246738ebba237a.png"/></td>
        <td><img src="https://oscimg.oschina.net/oscnet/up-9f88719cdfca9af2e58b352a20e23d43b12.png"/></td>
    </tr>
    <tr>
        <td><img src="https://oscimg.oschina.net/oscnet/up-39bf2584ec3a529b0d5a3b70d15c9b37646.png"/></td>
        <td><img src="https://oscimg.oschina.net/oscnet/up-936ec82d1f4872e1bc980927654b6007307.png"/></td>
    </tr>
	<tr>
        <td><img src="https://oscimg.oschina.net/oscnet/up-b2d62ceb95d2dd9b3fbe157bb70d26001e9.png"/></td>
        <td><img src="https://oscimg.oschina.net/oscnet/up-d67451d308b7a79ad6819723396f7c3d77a.png"/></td>
    </tr>	 
    <tr>
        <td><img src="https://oscimg.oschina.net/oscnet/5e8c387724954459291aafd5eb52b456f53.jpg"/></td>
        <td><img src="https://oscimg.oschina.net/oscnet/644e78da53c2e92a95dfda4f76e6d117c4b.jpg"/></td>
    </tr>
	<tr>
        <td><img src="https://oscimg.oschina.net/oscnet/up-8370a0d02977eebf6dbf854c8450293c937.png"/></td>
        <td><img src="https://oscimg.oschina.net/oscnet/up-49003ed83f60f633e7153609a53a2b644f7.png"/></td>
    </tr>
	<tr>
        <td><img src="https://oscimg.oschina.net/oscnet/up-d4fe726319ece268d4746602c39cffc0621.png"/></td>
        <td><img src="https://oscimg.oschina.net/oscnet/up-c195234bbcd30be6927f037a6755e6ab69c.png"/></td>
    </tr>
    <tr>
        <td><img src="https://oscimg.oschina.net/oscnet/b6115bc8c31de52951982e509930b20684a.jpg"/></td>
        <td><img src="https://oscimg.oschina.net/oscnet/up-5e4daac0bb59612c5038448acbcef235e3a.png"/></td>
    </tr>
</table>


## 若依前后端分离交流群

QQ群： [![加入QQ群](https://img.shields.io/badge/已满-937441-blue.svg)](https://jq.qq.com/?_wv=1027&k=5bVB1og) [![加入QQ群](https://img.shields.io/badge/已满-887144332-blue.svg)](https://jq.qq.com/?_wv=1027&k=5eiA4DH) [![加入QQ群](https://img.shields.io/badge/已满-180251782-blue.svg)](https://jq.qq.com/?_wv=1027&k=5AxMKlC) [![加入QQ群](https://img.shields.io/badge/已满-104180207-blue.svg)](https://jq.qq.com/?_wv=1027&k=51G72yr) [![加入QQ群](https://img.shields.io/badge/已满-186866453-blue.svg)](https://jq.qq.com/?_wv=1027&k=VvjN2nvu) [![加入QQ群](https://img.shields.io/badge/已满-201396349-blue.svg)](https://jq.qq.com/?_wv=1027&k=5vYAqA05) [![加入QQ群](https://img.shields.io/badge/已满-101456076-blue.svg)](https://jq.qq.com/?_wv=1027&k=kOIINEb5) [![加入QQ群](https://img.shields.io/badge/已满-101539465-blue.svg)](https://jq.qq.com/?_wv=1027&k=UKtX5jhs) [![加入QQ群](https://img.shields.io/badge/已满-264312783-blue.svg)](https://jq.qq.com/?_wv=1027&k=EI9an8lJ) [![加入QQ群](https://img.shields.io/badge/已满-167385320-blue.svg)](https://jq.qq.com/?_wv=1027&k=SWCtLnMz) [![加入QQ群](https://img.shields.io/badge/已满-104748341-blue.svg)](https://jq.qq.com/?_wv=1027&k=96Dkdq0k) [![加入QQ群](https://img.shields.io/badge/已满-160110482-blue.svg)](https://jq.qq.com/?_wv=1027&k=0fsNiYZt) [![加入QQ群](https://img.shields.io/badge/已满-170801498-blue.svg)](https://jq.qq.com/?_wv=1027&k=7xw4xUG1) [![加入QQ群](https://img.shields.io/badge/已满-108482800-blue.svg)](https://jq.qq.com/?_wv=1027&k=eCx8eyoJ) [![加入QQ群](https://img.shields.io/badge/已满-101046199-blue.svg)](https://jq.qq.com/?_wv=1027&k=SpyH2875) [![加入QQ群](https://img.shields.io/badge/已满-136919097-blue.svg)](https://jq.qq.com/?_wv=1027&k=tKEt51dz) [![加入QQ群](https://img.shields.io/badge/已满-143961921-blue.svg)](http://qm.qq.com/cgi-bin/qm/qr?_wv=1027&k=0vBbSb0ztbBgVtn3kJS-Q4HUNYwip89G&authKey=8irq5PhutrZmWIvsUsklBxhj57l%2F1nOZqjzigkXZVoZE451GG4JHPOqW7AW6cf0T&noverify=0&group_code=143961921) [![加入QQ群](https://img.shields.io/badge/已满-174951577-blue.svg)](http://qm.qq.com/cgi-bin/qm/qr?_wv=1027&k=ZFAPAbp09S2ltvwrJzp7wGlbopsc0rwi&authKey=HB2cxpxP2yspk%2Bo3WKTBfktRCccVkU26cgi5B16u0KcAYrVu7sBaE7XSEqmMdFQp&noverify=0&group_code=174951577) [![加入QQ群](https://img.shields.io/badge/已满-161281055-blue.svg)](http://qm.qq.com/cgi-bin/qm/qr?_wv=1027&k=Fn2aF5IHpwsy8j6VlalNJK6qbwFLFHat&authKey=uyIT%2B97x2AXj3odyXpsSpVaPMC%2Bidw0LxG5MAtEqlrcBcWJUA%2FeS43rsF1Tg7IRJ&noverify=0&group_code=161281055) [![加入QQ群](https://img.shields.io/badge/已满-138988063-blue.svg)](http://qm.qq.com/cgi-bin/qm/qr?_wv=1027&k=XIzkm_mV2xTsUtFxo63bmicYoDBA6Ifm&authKey=dDW%2F4qsmw3x9govoZY9w%2FoWAoC4wbHqGal%2BbqLzoS6VBarU8EBptIgPKN%2FviyC8j&noverify=0&group_code=138988063) [![加入QQ群](https://img.shields.io/badge/已满-151450850-blue.svg)](http://qm.qq.com/cgi-bin/qm/qr?_wv=1027&k=DkugnCg68PevlycJSKSwjhFqfIgrWWwR&authKey=pR1Pa5lPIeGF%2FFtIk6d%2FGB5qFi0EdvyErtpQXULzo03zbhopBHLWcuqdpwY241R%2F&noverify=0&group_code=151450850) [![加入QQ群](https://img.shields.io/badge/已满-224622315-blue.svg)](http://qm.qq.com/cgi-bin/qm/qr?_wv=1027&k=F58bgRa-Dp-rsQJThiJqIYv8t4-lWfXh&authKey=UmUs4CVG5OPA1whvsa4uSespOvyd8%2FAr9olEGaWAfdLmfKQk%2FVBp2YU3u2xXXt76&noverify=0&group_code=224622315) [![加入QQ群](https://img.shields.io/badge/已满-287842588-blue.svg)](http://qm.qq.com/cgi-bin/qm/qr?_wv=1027&k=Nxb2EQ5qozWa218Wbs7zgBnjLSNk_tVT&authKey=obBKXj6SBKgrFTJZx0AqQnIYbNOvBB2kmgwWvGhzxR67RoRr84%2Bus5OadzMcdJl5&noverify=0&group_code=287842588) [![加入QQ群](https://img.shields.io/badge/已满-187944233-blue.svg)](http://qm.qq.com/cgi-bin/qm/qr?_wv=1027&k=numtK1M_I4eVd2Gvg8qtbuL8JgX42qNh&authKey=giV9XWMaFZTY%2FqPlmWbkB9g3fi0Ev5CwEtT9Tgei0oUlFFCQLDp4ozWRiVIzubIm&noverify=0&group_code=187944233) [![加入QQ群](https://img.shields.io/badge/已满-228578329-blue.svg)](http://qm.qq.com/cgi-bin/qm/qr?_wv=1027&k=G6r5KGCaa3pqdbUSXNIgYloyb8e0_L0D&authKey=4w8tF1eGW7%2FedWn%2FHAypQksdrML%2BDHolQSx7094Agm7Luakj9EbfPnSTxSi2T1LQ&noverify=0&group_code=228578329) [![加入QQ群](https://img.shields.io/badge/已满-191164766-blue.svg)](http://qm.qq.com/cgi-bin/qm/qr?_wv=1027&k=GsOo-OLz53J8y_9TPoO6XXSGNRTgbFxA&authKey=R7Uy%2Feq%2BZsoKNqHvRKhiXpypW7DAogoWapOawUGHokJSBIBIre2%2FoiAZeZBSLuBc&noverify=0&group_code=191164766) [![加入QQ群](https://img.shields.io/badge/已满-174569686-blue.svg)](http://qm.qq.com/cgi-bin/qm/qr?_wv=1027&k=PmYavuzsOthVqfdAPbo4uAeIbu7Ttjgc&authKey=p52l8%2FXa4PS1JcEmS3VccKSwOPJUZ1ZfQ69MEKzbrooNUljRtlKjvsXf04bxNp3G&noverify=0&group_code=174569686) [![加入QQ群](https://img.shields.io/badge/127358632-blue.svg)](http://qm.qq.com/cgi-bin/qm/qr?_wv=1027&k=M9y5NjAl44lAL_Vh2crmEehZU_PMU6KS&authKey=ZSDz8hEREWSaPuxQV3gEwqGIaGjfRNnkB4rJjf0IvXhrSUGSGwQFmBA%2Boe8HFxyl&noverify=0&group_code=127358632) 点击按钮入群。