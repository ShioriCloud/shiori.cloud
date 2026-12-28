import { useEffect, useMemo } from 'react'
import FavoriteAnimeEditor from '../components/FavoriteAnimeEditor'
import { ExploreEmptyState, ExploreTabBar } from '@/components/explore/ExploreUi'
import { formatUserListSaveError } from '../services/userListErrors'
import { animeDetailPath } from '../lib/animePaths'
import { normalizeEpisodeTotal } from '@/lib/myListUtils'
import { DetailSkeleton } from '@/components/anime-detail/AnimeDetailSkeletons'
import {
  NextAiringCard,
  ReminderStatCard,
} from '@/components/anime-detail/AnimeDetailStatCards'
import { AnimeDetailDownloadTab } from '@/components/anime-detail/AnimeDetailDownloadTab'
import { AnimeDetailHero } from '@/components/anime-detail/AnimeDetailHero'
import { AnimeDetailInfoTab } from '@/components/anime-detail/AnimeDetailInfoTab'
import { AnimeDetailSimilarTab } from '@/components/anime-detail/AnimeDetailSimilarTab'
import { AnimeDetailCommentsTab } from '@/components/anime-detail/AnimeDetailCommentsTab'
import { AnimeDetailSynopsis } from '@/components/anime-detail/AnimeDetailSynopsis'
import { AnimeDetailTranslatorsTab } from '@/components/anime-detail/AnimeDetailTranslatorsTab'
import { SeriesSeasonSwitcher } from '@/components/anime-detail/SeriesSeasonSwitcher'
import { useAnimeDetailPage } from '@/components/anime-detail/useAnimeDetailPage'
import { MAIN_TABS } from '@/components/anime-detail/types'
import { useAppAuth } from '@/hooks/useAppAuth'
import { useAnimeCommentsAccess } from '@/hooks/useAnimeComments'

const AnimeDetail = () => {
  const page = useAnimeDetailPage()
  const { user, isReady, inTelegram } = useAppAuth()
  const canCheckCommentsAccess = isReady && (inTelegram || Boolean(user))
  const { data: commentsAccess } = useAnimeCommentsAccess(canCheckCommentsAccess)
  const showCommentsTab = commentsAccess?.enabled === true
  const mainTabs = useMemo(
    () => MAIN_TABS.filter((tab) => tab.id !== 'comments' || showCommentsTab),
    [showCommentsTab]
  )
  const {
    navigate,
    anime,
    error,
    refetch,
    detailReady,
    catalogReady,
    activeTab,
    handleMainTabChange,
    showFullDescription,
    setShowFullDescription,
    trackingEditorOpen,
    setTrackingEditorOpen,
    translatorLinks,
    translatorLinksPending,
    similarAnime,
    similarLoading,
    nextAiring,
    canHaveNextAiring,
    isDonghua,
    isMovie,
    scores,
    mediaTags,
    statusKey,
    favoriteActive,
    reminderActive,
    reminderBusy,
    reminderToggling,
    updatingPreferences,
    isSavingProgress,
    handleShare,
    handleFavorite,
    handleOpenTracking,
    handleSaveTracking,
    trackingActive,
    handleAiringReminder,
    clearListTracking,
    getProgress,
    showAlert,
    openLink,
    openTelegramLink,
    downloads,
  } = page

  useEffect(() => {
    if (activeTab === 'comments' && !showCommentsTab) {
      handleMainTabChange('info')
    }
  }, [activeTab, showCommentsTab, handleMainTabChange])

  if (!detailReady) {
    if (error && !catalogReady) {
      return (
        <div className="pb-24">
          <ExploreEmptyState
            title="خطا در بارگذاری"
            subtitle={error}
            actionLabel="تلاش مجدد"
            onAction={() => refetch()}
          />
        </div>
      )
    }
    return <DetailSkeleton />
  }

  if (error || !anime || !scores) {
    return (
      <div className="pb-24">
        <ExploreEmptyState
          title="انیمه پیدا نشد"
          subtitle={error || 'انیمه مورد نظر یافت نشد'}
          actionLabel="تلاش مجدد"
          onAction={() => refetch()}
        />
      </div>
    )
  }

  const description = anime.description?.trim() || 'توضیحاتی ثبت نشده.'

  return (
    <div className="pb-24 bg-background text-foreground">
      <AnimeDetailHero
        anime={anime}
        scores={scores}
        hardsubLanguage={mediaTags.hardsubLanguage}
        statusKey={statusKey}
        favoriteActive={favoriteActive}
        trackingActive={trackingActive}
        onFavorite={() => {
          void handleFavorite()
        }}
        onTracking={handleOpenTracking}
        onShare={handleShare}
        openLink={openLink}
        navigate={navigate}
      />

      {nextAiring ? (
        <NextAiringCard
          episode={nextAiring.episode}
          airingAt={nextAiring.airing_at}
        />
      ) : null}

      {/* Reminder for airing / upcoming titles. */}
      {canHaveNextAiring ? (
        <div className="mx-4 mt-2 flex items-stretch gap-2">
          <ReminderStatCard
            active={reminderActive}
            busy={reminderBusy || reminderToggling || updatingPreferences}
            onClick={() => {
              void handleAiringReminder()
            }}
          />
        </div>
      ) : null}

      {(anime.series?.members?.length ?? 0) > 1 ? (
        <SeriesSeasonSwitcher
          series={anime.series!}
          currentAnimeId={anime.id}
          onSelect={(member) => navigate(animeDetailPath(member))}
        />
      ) : null}

      <FavoriteAnimeEditor
        open={trackingEditorOpen}
        onOpenChange={setTrackingEditorOpen}
        title={anime.title}
        titleRomaji={anime.title_romaji}
        image={anime.image}
        episodesCount={normalizeEpisodeTotal(anime.episodes_count)}
        progress={getProgress(anime.id)}
        saving={isSavingProgress}
        onSave={handleSaveTracking}
        onRemove={
          trackingActive
            ? () => {
                void (async () => {
                  try {
                    await clearListTracking(anime.id)
                    setTrackingEditorOpen(false)
                  } catch (e) {
                    showAlert(formatUserListSaveError(e))
                  }
                })()
              }
            : undefined
        }
      />

      <AnimeDetailSynopsis
        description={description}
        showFull={showFullDescription}
        onToggle={() => setShowFullDescription(!showFullDescription)}
      />

      <div className="sticky top-[var(--app-header-offset)] z-30 px-4 pt-5 pb-2 bg-background/90 backdrop-blur-md border-b border-border/50">
        <ExploreTabBar tabs={mainTabs} active={activeTab} onChange={handleMainTabChange} />
      </div>

      <div className="px-4 pt-4">
        {activeTab === 'info' && (
          <AnimeDetailInfoTab
            anime={anime}
            isDonghua={isDonghua}
            isMovie={isMovie}
            navigate={navigate}
          />
        )}

        {activeTab === 'episodes' && (
          <AnimeDetailDownloadTab
            anime={anime}
            downloads={downloads}
            mediaTags={mediaTags}
            statusKey={statusKey}
            showAlert={showAlert}
            openTelegramLink={openTelegramLink}
            openLink={openLink}
          />
        )}

        {activeTab === 'similar' && (
          <AnimeDetailSimilarTab
            similarAnime={similarAnime}
            similarLoading={similarLoading}
            hasGenres={anime.genres.length > 0}
          />
        )}

        {activeTab === 'comments' && showCommentsTab ? (
          <AnimeDetailCommentsTab animeId={anime.id} />
        ) : null}

        {activeTab === 'translators' && (
          <AnimeDetailTranslatorsTab
            links={translatorLinks}
            pending={translatorLinksPending}
          />
        )}
      </div>
    </div>
  )
}

export default AnimeDetail
