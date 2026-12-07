import { createRouter, createWebHistory } from 'vue-router';
import { useAuthStore } from '../stores/auth';
import LoginView from '../views/LoginView.vue';
import LobbyView from '../views/LobbyView.vue';

const routes = [
  { path: '/', redirect: '/lobby' },
  { path: '/login', name: 'Login', component: LoginView },
  { path: '/lobby', name: 'Lobby', component: LobbyView, meta: { requiresAuth: true } },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  if (!auth.initialized) {
    await auth.fetchMe();
  }
  if (to.meta.requiresAuth && !auth.isLoggedIn) {
    return '/login';
  }
  if (to.path === '/login' && auth.isLoggedIn) {
    return '/lobby';
  }
});

export default router;