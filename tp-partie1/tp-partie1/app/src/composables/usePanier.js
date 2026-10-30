import { ref, computed } from 'vue';

// Déclaré en dehors de la fonction pour partager le même panier
// entre toutes les pages qui utilisent usePanier().
const lignes = ref([]);

export function usePanier() {
  function ajouter(plat) {
    const ligneExistante = lignes.value.find((ligne) => ligne.plat.id === plat.id);

    if (ligneExistante) {
      ligneExistante.quantite += 1;
    } else {
      lignes.value.push({ plat, quantite: 1 });
    }
  }

  function changerQuantite(platId, delta) {
    const ligne = lignes.value.find((element) => element.plat.id === platId);
    if (!ligne) return;

    ligne.quantite += delta;

    if (ligne.quantite <= 0) {
      lignes.value = lignes.value.filter((element) => element.plat.id !== platId);
    }
  }

  function vider() {
    lignes.value = [];
  }

  const nombreArticles = computed(() =>
    lignes.value.reduce((total, ligne) => total + ligne.quantite, 0),
  );

  const total = computed(() =>
    lignes.value.reduce(
      (somme, ligne) => somme + Number(ligne.plat.prix) * ligne.quantite,
      0,
    ),
  );

  return { lignes, ajouter, changerQuantite, vider, nombreArticles, total };
}
