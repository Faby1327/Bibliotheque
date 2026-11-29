import { createRouter, createWebHistory } from '@ionic/vue-router';
import TabsPage from '@/views/TabsPage.vue';
import { authInitialisee, utilisateurConnecte } from '@/services/auth';

const routes = [
  { path: '/', redirect: '/tabs/menu' },
  { path: '/connexion', component: () => import('@/views/AuthPage.vue') },
  {
    path: '/tabs/',
    component: TabsPage,
    meta: { requiresAuth: true },
    children: [
      { path: '', redirect: '/tabs/menu' },
      { path: 'menu', component: () => import('@/views/MenuPage.vue') },
      { path: 'menu/:id', component: () => import('@/views/PlatDetailPage.vue') },
      { path: 'panier', component: () => import('@/views/PanierPage.vue') },
      { path: 'commandes', component: () => import('@/views/CommandesPage.vue') },
      { path: 'compte', component: () => import('@/views/ComptePage.vue') },
    ],
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

router.beforeEach(async (to) => {
  await authInitialisee;
  const connecte = utilisateurConnecte.value !== null;

  if (to.meta.requiresAuth && !connecte) return '/connexion';
  if (to.path === '/connexion' && connecte) return '/tabs/menu';
});

export default router;
