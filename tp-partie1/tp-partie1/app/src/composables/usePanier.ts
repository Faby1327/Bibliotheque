import { ref, computed, watch } from 'vue';
import type { LignePanier, Plat } from '@/types/gargote';
import { ecrire, lire } from '@/services/stockage';

// L'état est déclaré EN DEHORS de la fonction :
// toutes les pages qui appellent usePanier() partagent le même panier.
const lignes = ref<LignePanier[]>([]);

export function estPanier(x: unknown): x is LignePanier[] {
  if (!Array.isArray(x)) return false;

  return x.every((ligne) => {
    if (typeof ligne !== 'object' || ligne === null) return false;
    if (!('quantite' in ligne) || typeof ligne.quantite !== 'number') return false;
    if (!('plat' in ligne) || typeof ligne.plat !== 'object' || ligne.plat === null) return false;
    if (!('id' in ligne.plat) || typeof ligne.plat.id !== 'number') return false;
    if (!('prix' in ligne.plat) || typeof ligne.plat.prix !== 'string') return false;
    return true;
  });
}

let surveillanceActive = false;

export async function restaurerPanier(): Promise<void> {
  lignes.value = await lire<LignePanier[]>('panier', [], estPanier);

  if (!surveillanceActive) {
    surveillanceActive = true;
    watch(
      lignes,
      (nouvellesLignes) => {
        void ecrire('panier', nouvellesLignes);
      },
      { deep: true },
    );
  }
}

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
