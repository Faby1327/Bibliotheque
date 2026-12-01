import { createRouter, createWebHistory } from '@ionic/vue-router';
import TabsPage from '@/views/TabsPage.vue';
import { authInitialisee, utilisateurConnecte } from '@/services/auth';
import { lireRoleUtilisateur } from '@/services/profil';

const routes = [
  { path: '/', redirect: '/tabs/catalogue' },
  { path: '/connexion', component: () => import('@/views/AuthPage.vue') },
  {
    path: '/tabs/',
    component: TabsPage,
    meta: { requiresAuth: true },
    children: [
      { path: '', redirect: '/tabs/catalogue' },
      { path: 'catalogue', component: () => import('@/views/CataloguePage.vue') },
      { path: 'emprunts', component: () => import('@/views/MesEmpruntsPage.vue') },
      {
        path: 'gestion',
        component: () => import('@/views/GestionBibliothecairePage.vue'),
        meta: { requiresBibliothecaire: true },
      },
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
  if (to.matched.some((route) => route.meta.requiresBibliothecaire === true)) {
    const uid = utilisateurConnecte.value?.uid;
    if (!uid || await lireRoleUtilisateur(uid) !== 'bibliothecaire') {
      return '/tabs/catalogue';
    }
  }
  if (to.path === '/connexion' && connecte) return '/tabs/catalogue';
});

export default router;
