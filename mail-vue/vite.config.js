import {defineConfig, loadEnv} from 'vite'
import vue from '@vitejs/plugin-vue'
import path from 'path'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import {ElementPlusResolver} from 'unplugin-vue-components/resolvers'
import {VitePWA} from 'vite-plugin-pwa';
import {siteSeo} from './build/site-seo.js';

export default defineConfig(({mode}) => {
    const env = loadEnv(mode, process.cwd(), 'VITE')
    return {
        server: {
            host: true,
            port: 3001,
            hmr: true,
        },
        base: env.VITE_STATIC_URL || '/',
        plugins: [vue(), siteSeo(env.VITE_SITE_URL, env),
            VitePWA({
                injectRegister: 'script-defer',
                manifest: {
                    name: env.VITE_PWA_NAME || 'AiresX 邮箱',
                    short_name: env.VITE_PWA_NAME || 'AiresX 邮箱',
                    background_color: '#FFFFFF',
                    theme_color: '#FFFFFF',
                    icons: [
                        {
                            src: 'qixin-icon-192.png',
                            sizes: '192x192',
                            type: 'image/png',
                        },
                        {
                            src: 'qixin-icon-512.png',
                            sizes: '512x512',
                            type: 'image/png',
                        }
                    ],
                },
                workbox: {
                    disableDevLogs: true,
                    globPatterns: [],
                    runtimeCaching: [],
                    navigateFallback: null,
                    cleanupOutdatedCaches: true,
                }
            }),
            AutoImport({
                resolvers: [ElementPlusResolver()],
            }),
            Components({
                resolvers: [ElementPlusResolver()],
            })
        ],
        resolve: {
            alias: {
                '@': path.resolve(__dirname, 'src')
            }
        },
        build: {
            rollupOptions: {
                input: {
                    app: path.resolve(__dirname, 'index.html'),
                    help: path.resolve(__dirname, 'help/index.html'),
                    contact: path.resolve(__dirname, 'contact/index.html'),
                    terms: path.resolve(__dirname, 'terms/index.html'),
                    privacy: path.resolve(__dirname, 'privacy/index.html'),
                },
            },
            target: 'es2022',
            outDir: env.VITE_OUT_DIR || 'dist',
            emptyOutDir: true,
            assetsInclude: ['**/*.json']
        }
    }
})
