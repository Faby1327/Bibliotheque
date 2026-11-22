import { ref } from 'vue';
import { ecrire, lire } from '@/services/stockage';

const favoris = ref<number[]>([]);

function estFavoris(x: unknown): x is number[] {
  return Array.isArray(x) && x.every((id) => typeof id === 'number');
}

export async function restaurerFavoris(): Promise<void> {
  favoris.value = await lire<number[]>('favoris', [], estFavoris);
}

export function useFavoris() {
  function estFavori(platId: number): boolean {
    return favoris.value.includes(platId);
  }

  async function basculer(platId: number): Promise<void> {
    if (estFavori(platId)) {
      favoris.value = favoris.value.filter((id) => id !== platId);
    } else {
      favoris.value.push(platId);
    }

    await ecrire('favoris', favoris.value);
  }

  return { favoris, estFavori, basculer };
}
