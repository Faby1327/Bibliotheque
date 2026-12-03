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
      {
        path: 'catalogue',
        component: () => import('@/views/CataloguePage.vue'),
        meta: { requiresMembre: true },
      },
      {
        path: 'livres/:id',
        component: () => import('@/views/DetailLivrePage.vue'),
      },
      {
        path: 'emprunts',
        component: () => import('@/views/MesEmpruntsPage.vue'),
        meta: { requiresMembre: true },
      },
      {
        path: 'gestion',
        component: () => import('@/views/GestionBibliothecairePage.vue'),
        meta: { requiresBibliothecaire: true },
      },
      {
        path: 'gestion-catalogue',
        component: () => import('@/views/GestionCatalogueBibliothecairePage.vue'),
        meta: { requiresBibliothecaire: true },
      },
      {
        path: 'gestion-catalogue/creer',
        component: () => import('@/views/CreationCatalogueBibliothecairePage.vue'),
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
  const uid = utilisateurConnecte.value?.uid;

  if (to.path === '/connexion' && uid) {
    const role = await lireRoleUtilisateur(uid);
    return role === 'bibliothecaire' ? '/tabs/gestion' : '/tabs/catalogue';
  }

  const requiresBibliothecaire = to.matched.some(
    (route) => route.meta.requiresBibliothecaire === true,
  );
  const requiresMembre = to.matched.some((route) => route.meta.requiresMembre === true);
  if (requiresBibliothecaire || requiresMembre) {
    const role = uid ? await lireRoleUtilisateur(uid) : null;
    if (requiresBibliothecaire && role !== 'bibliothecaire') return '/tabs/catalogue';
    if (requiresMembre && role === 'bibliothecaire') return '/tabs/gestion';
  }
});

export default router;
