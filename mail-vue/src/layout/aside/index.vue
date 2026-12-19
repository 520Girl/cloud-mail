<template>
  <el-scrollbar class="scroll">
    <div>
      <div class="title">
        <div class="brand-icon"><img :src="brandMark" alt="" width="36" height="36"></div>
        <div>{{ settingStore.siteTitle }}</div>
      </div>
      <button v-perm="'email:send'" class="compose-bar" type="button" @click="openCompose">
        <Icon icon="hugeicons:quill-write-01" width="22" height="22" />
        <span>{{ $t('compose') }}</span>
      </button>
      <el-menu :collapse="false">
        <el-menu-item @click="router.push({name: 'email'})" index="email"
                      :class="route.meta.name === 'email' ? 'choose-item' : ''">
          <Icon icon="hugeicons:mailbox-01" width="20" height="20" />
          <span class="menu-name">{{$t('inbox')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'send'})" index="send" v-perm="'email:send'"
                      :class="route.meta.name === 'send' ? 'choose-item' : ''">
          <Icon icon="cil:send" width="20" height="20" />
          <span class="menu-name">{{$t('sent')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'draft'})" index="draft" v-perm="'email:send'"
                      :class="route.meta.name === 'draft' ? 'choose-item' : ''">
          <Icon icon="ep:document" width="19" height="19" />
          <span class="menu-name">{{$t('drafts')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'star'})" index="star"
                      :class="route.meta.name === 'star' ? 'choose-item' : ''">
          <Icon icon="solar:star-line-duotone" width="20" height="20" />
          <span class="menu-name">{{$t('starred')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'setting'})" index="setting"
                      :class="route.meta.name === 'setting' ? 'choose-item' : ''">
          <Icon icon="fluent:settings-48-regular" width="20" height="20" />
          <span class="menu-name">{{$t('settings')}}</span>
        </el-menu-item>
        <div class="manage-title" v-perm="['all-email:query','user:query','role:query','setting:query','analysis:query','reg-key:query']">
          <div>{{$t('manage')}}</div>
        </div>
        <el-menu-item @click="router.push({name: 'analysis'})" index="analysis" v-perm="'analysis:query'"
                      :class="route.meta.name === 'analysis' ? 'choose-item' : ''">
          <Icon icon="fluent:data-pie-20-regular" width="24" height="24" />
          <span class="menu-name">{{$t('analytics')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'user'})" index="setting" v-perm="'user:query'"
                      :class="route.meta.name === 'user' ? 'choose-item' : ''">
          <Icon icon="si:user-alt-2-line" width="20" height="20" />
          <span class="menu-name">{{$t('allUsers')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'all-email'})" index="all-email" v-perm="'all-email:query'"
                      :class="route.meta.name === 'all-email' ? 'choose-item' : ''">
          <Icon icon="fluent:mail-list-28-regular" width="22" height="22" />
          <span class="menu-name">{{$t('allMail')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'role'})" index="setting" v-perm="'role:query'"
                      :class="route.meta.name === 'role' ? 'choose-item' : ''">
          <Icon icon="fluent:lock-closed-16-regular" width="22" height="22" />
          <span class="menu-name">{{$t('permissions')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'reg-key'})" index="reg-key" v-perm="'reg-key:query'"
                      :class="route.meta.name === 'reg-key' ? 'choose-item' : ''">
          <Icon icon="fluent:fingerprint-20-filled" width="22" height="22" />
          <span class="menu-name">{{$t('inviteCode')}}</span>
        </el-menu-item>
        <el-menu-item @click="router.push({name: 'sys-setting'})" index="sys-setting" v-perm="'setting:query'"
                      :class="route.meta.name === 'sys-setting' ? 'choose-item' : ''">
          <Icon icon="eos-icons:system-ok-outlined" width="18" height="18" />
          <span class="menu-name">{{$t('SystemSettings')}}</span>
        </el-menu-item>
      </el-menu>
      <a class="help-link" :href="helpPath" target="_blank" rel="noopener">
        <Icon icon="mingcute:question-line" width="20" height="20" />
        <span>{{ $t('helpCenter') }}</span>
      </a>
    </div>
  </el-scrollbar>
</template>

<script setup>
import router from "@/router/index.js";
import { useRoute } from "vue-router";
import {Icon} from "@iconify/vue";
import {useSettingStore} from "@/store/setting.js";
import {useUiStore} from "@/store/ui.js";
import {brandMark, helpPath} from "@/brand.js";

const settingStore = useSettingStore();
const uiStore = useUiStore();
const route = useRoute();

function openCompose() {
  uiStore.writerRef.open()
}

</script>

<style lang="scss" scoped>
.scroll {
  width: 232px;
  background: var(--mail-sidebar);
}

.title {
  display: flex;
  align-items: center;
  gap: 11px;
  margin: 18px 14px 20px;
  padding-inline: 4px;
  color: #fff;
  font-size: 17px;
  font-weight: 650;

  > div:last-child {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.brand-icon {
  display: grid;
  place-items: center;
  width: 37px;
  height: 37px;
  flex: 0 0 auto;
  border-radius: 11px;
}

.help-link {
  display: flex;
  align-items: center;
  gap: 11px;
  margin: 0 14px 16px;
  padding: 10px 12px;
  border-top: 1px solid #ffffff26;
  color: var(--mail-sidebar-text);
  text-decoration: none;

  &:hover {
    color: #fff;
  }
}

.compose-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 9px;
  width: calc(100% - 28px);
  min-height: 42px;
  margin: 0 14px 18px;
  padding: 6px 12px;
  border-radius: 10px;
  background: var(--mail-compose);
  color: #fff;
  font-weight: 650;
  cursor: pointer;

  &:hover {
    background: var(--mail-compose-hover);
  }

  @media (max-width: 767px) {
    display: none;
  }
}

.el-menu {
  --el-menu-bg-color: transparent;
  --el-menu-text-color: var(--mail-sidebar-text);
  --el-menu-active-color: #fff;
  --el-menu-hover-bg-color: var(--mail-sidebar-active);
  border: 0;
  padding-bottom: 14px;
}

.el-menu-item {
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr);
  align-items: center;
  gap: 11px;
  height: 40px;
  margin: 3px 10px;
  padding: 0 12px;
  border-radius: 9px;

  > :first-child {
    justify-self: center;
  }
}

.choose-item {
  background: var(--mail-sidebar-active);
  color: #fff;
  box-shadow: inset 3px 0 var(--mail-sidebar-indicator);
  font-weight: 650;
}

.manage-title {
  margin: 18px 20px 8px;
  padding-top: 12px;
  border-top: 1px solid #ffffff20;
  color: var(--mail-sidebar-muted);
  font-size: 12px;
  font-weight: 600;
}

.menu-name {
  overflow: hidden;
  text-overflow: ellipsis;
  user-select: none;
}
</style>
