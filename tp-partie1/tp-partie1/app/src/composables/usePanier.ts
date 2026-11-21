import { ref, computed } from 'vue';
import type { LignePanier, Plat } from '@/types/gargote';

// L'état est déclaré EN DEHORS de la fonction :
// toutes les pages qui appellent usePanier() partagent le même panier.
const lignes = ref<LignePanier[]>([]);

export function usePanier() {
  function ajouter(plat: Plat): void {
    const ligne = lignes.value.find((l) => l.plat.id === plat.id);
    if (ligne) {
      ligne.quantite++;
    } else {
      lignes.value.push({ plat, quantite: 1 });
    }
  }

  function changerQuantite(platId: number, delta: number): void {
    const ligne = lignes.value.find((l) => l.plat.id === platId);
    if (!ligne) return;
    ligne.quantite += delta;
    if (ligne.quantite <= 0) {
      lignes.value = lignes.value.filter((l) => l.plat.id !== platId);
    }
  }

  function vider(): void {
    lignes.value = [];
  }

  const nombreArticles = computed(() => lignes.value.reduce((n, l) => n + l.quantite, 0));
  const total = computed(() =>
    lignes.value.reduce((t, l) => t + Number(l.plat.prix) * l.quantite, 0),
  );

  return { lignes, ajouter, changerQuantite, vider, nombreArticles, total };
}
