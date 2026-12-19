import { defineStore } from 'pinia'
import { brandName } from '@/brand.js'

export const useSettingStore = defineStore('setting', {
    state: () => ({
        domainList: [],
        settings: {
            r2Domain: '',
            loginOpacity: 1.00,
        },
        lang: '',
    }),
    getters: {
        siteTitle: ({ settings }) => {
            const title = settings.title?.trim()
            return title && !['Cloud Mail', 'navai Mail', '栖信邮', '栖信邮箱', 'Qixin Mail'].includes(title) ? title : brandName
        },
    },
    persist: {
        pick: ['lang'],
    },
})
