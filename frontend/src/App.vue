<template>
  <SiteIntro v-if="showIntro" @complete="showIntro = false" />
  <router-view v-else-if="ready" />
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import SiteIntro from './components/SiteIntro.vue';

const INTRO_KEY = 'cash-no:intro-seen';
const router = useRouter();
const ready = ref(false);
const showIntro = ref(false);

onMounted(async () => {
  try {
    await router.isReady();
    if (router.currentRoute.value.name === 'Login') {
      showIntro.value = true;
      try {
        showIntro.value = sessionStorage.getItem(INTRO_KEY) !== '1';
        if (showIntro.value) sessionStorage.setItem(INTRO_KEY, '1');
      } catch {
        // Keep the once-per-app behavior if browser storage is disabled.
      }
    }
  } finally {
    ready.value = true;
  }
});
</script>
