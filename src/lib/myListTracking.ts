import { useMyListStore, type DownloadRecord } from '@/store/myListStore'
import { queryClient } from './queryClient'
import { queryKeys } from '@/hooks/queries/keys'

export const trackAnimeBrowse = (animeId: string | number) => {
  useMyListStore.getState().recordBrowse(animeId)
}

export const trackEpisodeDownload = (
  entry: Omit<DownloadRecord, 'id' | 'downloadedAt' | 'status'>
) => {
  useMyListStore.getState().recordDownload(entry)
  // Both the profile and the catalog share this prefix. Delivery is verified server-side.
  void queryClient.invalidateQueries({ queryKey: queryKeys.socialProfileMe })
}
