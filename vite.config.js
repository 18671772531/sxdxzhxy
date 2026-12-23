import { defineConfig, loadEnv } from 'vite'
import path from 'path'
import https from 'https'
import createVitePlugins from './vite/plugins'

const baseUrl = 'http://localhost:8080' // 后端接口
const baseUrl1 = 'https://sxzymh.tgc.edu.cn' // 平安校园接口域名

// 孪生场景云渲染配置（51WORLD WDP-API），通过 define 注入前端代码 __DTP_RENDER_CONFIG__
const dtpRenderConfig = {
  id: 'dtp-render-player',                  // 渲染容器 DOM id
  url: 'https://dtp-api.51aes.com',         // 云渲染地址
  order: 'e52f4225bbc2251ac064aac2df65d26e', // 渲染口令
  // url: 'http://192.168.7.70:8890/service',  // 云渲染地址
  // order: 'e090e1178290be2d4da86ac564ea8f3f' // 渲染口令
}

// 自定义 HTTPS Agent：放宽 TLS 验证，支持 keep-alive，解决服务器 ECONNRESET
const httpsAgent = new https.Agent({
  rejectUnauthorized: false,
  keepAlive: true,
  timeout: 60000,
  // 允许更宽松的 TLS 版本和密码套件，适配服务器
  minVersion: 'TLSv1',
  maxVersion: 'TLSv1.3'
})

function amapProxy(target, securityCode) {
  return {
    target,
    changeOrigin: true,
    rewrite: p => p.replace(/^\/_AMapService/, ''),
    configure(proxy) {
      proxy.on('proxyReq', outgoing => {
        outgoing.removeHeader('cookie')
        outgoing.removeHeader('authorization')
        // 只改发往高德的请求，避免 Vite 在代理失败时记录安全密钥。
        const url = new URL(outgoing.path, target)
        url.searchParams.set('jscode', securityCode)
        outgoing.path = url.pathname + url.search
      })
    }
  }
}

// https://vitejs.dev/config/
export default defineConfig(({ mode, command }) => {
  const env = loadEnv(mode, process.cwd())
  const { VITE_APP_ENV } = env
  const { AMAP_SECURITY_CODE } = loadEnv(mode, process.cwd(), 'AMAP_SECURITY_CODE')
  const useAmapProxy = command === 'serve' && env.VITE_AMAP_SERVICE_HOST === '/_AMapService'
  if (useAmapProxy && !AMAP_SECURITY_CODE?.trim()) {
    throw new Error('使用本地高德地图代理时，请在 .env.local 中配置 AMAP_SECURITY_CODE')
  }
  return {
    // 部署生产环境和开发环境下的URL。
    // 默认情况下，vite 会假设你的应用是被部署在一个域名的根路径上
    // 例如 https://www.ruoyi.vip/。如果应用被部署在一个子路径上，你就需要用这个选项指定这个子路径。例如，如果你的应用被部署在 https://www.ruoyi.vip/admin/，则设置 baseUrl 为 /admin/。
    base: VITE_APP_ENV === 'production' ? '/' : '/',
    // 注入全局常量（前端代码可直接使用 __DTP_RENDER_CONFIG__）
    define: {
      __DTP_RENDER_CONFIG__: JSON.stringify(dtpRenderConfig)
    },
    plugins: createVitePlugins(env, command === 'build'),
    resolve: {
      // https://cn.vitejs.dev/config/#resolve-alias
      alias: {
        // 设置路径
        '~': path.resolve(__dirname, './'),
        // 设置别名
        '@': path.resolve(__dirname, './src')
      },
      // https://cn.vitejs.dev/config/#resolve-extensions
      extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue']
    },
    // 打包配置
    build: {
      // https://vite.dev/config/build-options.html
      sourcemap: command === 'build' ? false : 'inline',
      outDir: 'dist',
      assetsDir: 'assets',
      chunkSizeWarningLimit: 2000,
      rollupOptions: {
        output: {
          chunkFileNames: 'static/js/[name]-[hash].js',
          entryFileNames: 'static/js/[name]-[hash].js',
          assetFileNames: 'static/[ext]/[name]-[hash].[ext]'
        }
      }
    },
    // vite 相关配置
    server: {
      port: 80,
      host: true,
      open: true,
      proxy: {
        ...(useAmapProxy && {
          '/_AMapService/v4/map/styles': amapProxy('https://webapi.amap.com', AMAP_SECURITY_CODE),
          '/_AMapService/': amapProxy('https://restapi.amap.com', AMAP_SECURITY_CODE)
        }),
        // https://cn.vitejs.dev/config/#server-proxy
        '/dev-api': {
          target: baseUrl,
          changeOrigin: true,
          rewrite: (p) => p.replace(/^\/dev-api/, '')
        },
         // springdoc proxy
         '^/v3/api-docs/(.*)': {
          target: baseUrl,
          changeOrigin: true,
        },
         // 平安校园 OAuth2 token 接口代理（避免浏览器跨域 CORS）
         // /tgc-oauth/token → https://sxzymh.tgc.edu.cn/api/bd-api/oauth/token
         '/tgc-oauth': {
          target: baseUrl1,
          changeOrigin: true,
          secure: false,
          agent: httpsAgent,
          rewrite: (p) => p.replace(/^\/tgc-oauth/, '/api/bd-api/oauth')
        },
        // 平安校园业务数据接口代理（避免浏览器跨域 CORS）
        // /tgc-api/jsc_xfwl → https://sxzymh.tgc.edu.cn/bddev/api/bd-api/get/jsc_xfwl
        '/tgc-api': {
          target: baseUrl1,
          changeOrigin: true,
          secure: false,
          agent: httpsAgent,
          rewrite: (p) => p.replace(/^\/tgc-api/, '/bddev/api/bd-api/get')
        }
      }
    },
    css: {
      postcss: {
        plugins: [
          {
            postcssPlugin: 'internal:charset-removal',
            AtRule: {
              charset: (atRule) => {
                if (atRule.name === 'charset') {
                  atRule.remove()
                }
              }
            }
          }
        ]
      }
    }
  }
})
