// 学院归属参考 SXDX-O-V1/zc_fcgl.html。其余业务数据、人员及未测绘点位为演示配置。
export const THEME_VIEW = {
  location: [111.30821835076617, 30.7259, 1389],
  rotation: { pitch: -89, yaw: 0 }
}

export const THEME_VIEWS = {
  // 热力图展示整个校区，其他专题保留近景标牌视角。
  attendance: { ...THEME_VIEW, location: [111.3113, 30.72462, 2800] },
  // 给最上方的学生公寓、青年教师公寓标牌留出页头空间。
  func: { ...THEME_VIEW, location: [111.30855, 30.7259, 1389] },
  turnover: { ...THEME_VIEW, location: [111.3096, 30.7259, 1389] }
}

// 按 campus-geo 的楼栋 id 合并共用学院。资产单位：台件、万元。
export const BUILDING_THEMES = {
  scl: { colleges: ['材料与化工学院', '生物与制药学院'], usage: '实验实习用房', count: 6250, value: 51200 },
  wk: { colleges: ['法学与公共管理学院', '马克思主义学院', '外国语学院', '文学与传媒学院', '田家炳教育学院'], usage: '教室', count: 3180, value: 17200 },
  lk: { colleges: ['数理学院'], usage: '专职科研用房', count: 4620, value: 36700 },
  skx: { colleges: ['水利与环境学院'], usage: '专职科研用房', count: 4960, value: 39000 },
  dx: { colleges: ['土木与建筑学院'], usage: '教室', count: 2360, value: 16800 },
  tm: { colleges: ['土木与建筑学院'], usage: '实验实习用房', count: 5040, value: 35300 },
  dq: { colleges: ['电气与新能源学院'], usage: '实验实习用房', count: 4380, value: 43200 },
  xx: { colleges: ['计算机与信息学院'], usage: '教室', count: 3160, value: 24400 },
  ty: { colleges: ['体育学院（体育部）'], usage: '室内体育用房', count: 1290, value: 7400 },
  jg: { colleges: ['经济与管理学院', '民族学院'], usage: '继续教育用房', count: 2670, value: 15000 },
  jx: { colleges: ['机械与动力学院'], usage: '实验实习用房', count: 3810, value: 31500 },
  by: { colleges: ['基础医学院', '健康医学院'], usage: '实验实习用房', count: 4050, value: 38400 },
  yf: { colleges: ['艺术学院'], usage: '教室', count: 2880, value: 11900 }
}

export const PUBLIC_ROOMS = { scl: 128, wk: 98, lk: 76, ty: 35, jg: 105, yf: 82, skx: 64, xx: 53 }

// 仅空间资产鸟瞰使用：相邻楼栋的标牌在各自屋顶内错开，其余沿用轮廓质心。
export const PUBLIC_ROOM_ANCHORS = {
  scl: [111.3119, 30.72326],
  wk: [111.31116, 30.72702],
  lk: [111.30724, 30.72408],
  yf: [111.30606, 30.72225],
  xx: [111.30748, 30.72982]
}

// 资产总量同时展示 13 栋楼，数量和价值占用更宽，单独错开屋顶落点。
export const ASSET_LABEL_ANCHORS = {
  scl: [111.3122, 30.7232],
  wk: [111.3117, 30.7271],
  lk: [111.3072, 30.7240],
  skx: [111.3054, 30.7308],
  dx: [111.3041, 30.7300],
  tm: [111.3033, 30.7289],
  dq: [111.3077, 30.7302],
  xx: [111.30665, 30.7297],
  ty: [111.3088, 30.7278],
  jg: [111.3128, 30.7278],
  jx: [111.3107, 30.7246],
  by: [111.3097, 30.7234],
  yf: [111.3061, 30.7222]
}

export const PROPERTY_LABEL_ANCHORS = {
  ...ASSET_LABEL_ANCHORS,
  scl: [111.3124, 30.72355],
  wk: [111.31117, 30.72708],
  jx: [111.31044, 30.72464],
  ty: [111.30895, 30.72787]
}

export const FUNCTION_COLORS = {
  实验实习用房: '3fe0ff', 师生生活用房: '6fe0a9', 教室: 'a99bff', 继续教育用房: 'f4c95d',
  专职科研用房: 'ff9bb3', 图书馆: '5b93ff', 室内体育用房: 'ff9f6b', 食堂: 'a8e063'
}

// 未测绘区域可直接配置 polygon 替代中心点估算的矩形。
export const FUNCTION_SITES = [
  { id: 'library', name: '图书馆', usage: '图书馆', center: [111.3087, 30.7256] },
  { id: 'canteen', name: '学生食堂', usage: '食堂', center: [111.3103, 30.7293] },
  { id: 'dorm', name: '学生公寓', usage: '师生生活用房', center: [111.3136, 30.7251] }
]

export const TURNOVER_SITES = [
  { id: 'talent-a', name: '人才房', status: '空置', count: 86, center: [111.3051, 30.7278], labelOffsetX: -60 },
  { id: 'talent-b', name: '人才房', status: '维修', count: 34, center: [111.3051, 30.7269], labelOffsetX: 60 },
  { id: 'general-a', name: '一般周转房', status: '空置', count: 148, center: [111.3094, 30.7298] },
  { id: 'general-b', name: '一般周转房', status: '维修', count: 70, center: [111.3107, 30.7298] },
  { id: 'youth-a', name: '青年教师公寓', status: '空置', count: 62, center: [111.3127, 30.7227] },
  { id: 'youth-b', name: '青年教师公寓', status: '维修', count: 26, center: [111.314, 30.7227] }
]

// videoUrl 填写浏览器可播放的监控流地址。
export const CONSTRUCTION_SITES = [
  { id: 'c01', name: '综合实验楼', center: [111.3048, 30.7287], contractor: '示例建设一部', completion: '2027-06', progress: 72, videoUrl: '' },
  { id: 'c02', name: '科研楼', center: [111.3055, 30.7264], contractor: '示例建设二部', completion: '2027-09', progress: 56, videoUrl: '' },
  { id: 'c03', name: '文体中心', center: [111.3063, 30.7247], contractor: '示例建设三部', completion: '2028-01', progress: 40, videoUrl: '' },
  { id: 'c04', name: '实训基地', center: [111.307, 30.7286], contractor: '示例建设一部', completion: '2027-08', progress: 68, videoUrl: '' },
  { id: 'c05', name: '创新中心', center: [111.3087, 30.7256], contractor: '示例建设二部', completion: '2027-12', progress: 44, videoUrl: '' },
  { id: 'c06', name: '学术交流中心', center: [111.3089, 30.7231], contractor: '示例建设三部', completion: '2027-05', progress: 85, videoUrl: '' },
  { id: 'c07', name: '人才公寓一期', center: [111.3094, 30.7298], contractor: '示例建设一部', completion: '2027-04', progress: 89, videoUrl: '' },
  { id: 'c08', name: '人才公寓二期', center: [111.3107, 30.7298], contractor: '示例建设一部', completion: '2027-11', progress: 51, videoUrl: '' },
  { id: 'c09', name: '学生服务中心', center: [111.3101, 30.7263], contractor: '示例建设二部', completion: '2027-07', progress: 63, videoUrl: '' },
  { id: 'c10', name: '工程训练楼', center: [111.3123, 30.7251], contractor: '示例建设二部', completion: '2027-10', progress: 54, videoUrl: '' },
  { id: 'c11', name: '教学楼扩建', center: [111.3139, 30.7274], contractor: '示例建设三部', completion: '2027-05', progress: 80, videoUrl: '' },
  { id: 'c12', name: '研究生公寓', center: [111.3139, 30.7231], contractor: '示例建设三部', completion: '2028-03', progress: 22, videoUrl: '' }
]

// 校区外围的零散模拟聚集点与主要人流走向，只参与热力分布，不绘制路线或新增人员。
export const ATTENDANCE_SPOTS = [
  [111.3069, 30.7318], [111.3055, 30.7253], [111.3063, 30.7181],
  [111.3111, 30.7207], [111.3154, 30.7235], [111.3179, 30.7252],
  [111.3166, 30.7271], [111.3178, 30.7294], [111.3154, 30.7319]
]

export const ATTENDANCE_ROUTES = [
  [[111.3037, 30.7296], [111.3057, 30.7303], [111.3072, 30.7299], [111.3082, 30.7286], [111.3103, 30.7293], [111.3122, 30.7297]],
  [[111.3051, 30.7278], [111.3076, 30.7271], [111.3091, 30.7275], [111.3115, 30.7265], [111.3132, 30.7276], [111.3166, 30.7271]],
  [[111.3072, 30.7299], [111.3076, 30.7271], [111.3087, 30.7256], [111.3067, 30.7238], [111.3068, 30.7227], [111.3085, 30.7217], [111.3092, 30.7198]],
  [[111.3103, 30.7293], [111.3091, 30.7275], [111.3087, 30.7256], [111.3112, 30.725], [111.312, 30.7236], [111.3104, 30.7239], [111.3085, 30.7217]],
  [[111.3115, 30.7265], [111.3112, 30.725], [111.3136, 30.7251], [111.3166, 30.7271], [111.3178, 30.7294], [111.3162, 30.7316]],
  [[111.3132, 30.7276], [111.3144, 30.7293], [111.3178, 30.7294], [111.3194, 30.7307]]
]

// 室外点使用经纬度、海拔；室内点按楼栋、楼层和房号关联实测位置。weights 为循环热力采样。
export const ATTENDANCE = [
  { name: '林同学', role: '学生', place: '大学路', coordinate: [111.30765, 30.72711, 53], weights: [55, 72, 63, 48] },
  { name: '陈老师', role: '教师', place: '体育馆广场', coordinate: [111.30872, 30.72755, 47], weights: [88, 78, 70, 84] },
  { name: '李师傅', role: '职工', place: '云海路', coordinate: [111.30824, 30.72862, 55], weights: [35, 48, 56, 45] },
  { name: '张同学', role: '学生', place: '云深路', coordinate: [111.30848, 30.72168, 52], weights: [49, 66, 81, 62] },
  { name: '王女士', role: '访客', place: '大成路', coordinate: [111.3132, 30.72756, 60], weights: [25, 47, 40, 36] },
  { name: '杨同学', role: '学生', place: '云林路', coordinate: [111.30569, 30.73031, 55], weights: [64, 51, 46, 70] },
  { name: '周老师', role: '教师', building: 'scl', floor: 1, room: '102', weights: [51, 63, 74, 68] },
  { name: '吴同学', role: '学生', building: 'scl', floor: 1, room: '105', weights: [36, 41, 30, 27] }
]
