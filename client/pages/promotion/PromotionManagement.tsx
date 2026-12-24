import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'react-hot-toast';
import { Edit, Eye, Megaphone, MousePointerClick, Pause, Play, Plus, Trash2, User } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { LanguageToggle } from '@/components/common/LanguageToggle';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { isBannerTaken, isNotReady, parseDate, Promotion, PromotionForm, promotionService, promotionStatus, PromotionStatus } from '@/services/promotionService';
import { PromotionFormDialog } from './PromotionFormDialog';

const STATUS_COLORS: Record<PromotionStatus, string> = {
  live: 'bg-green-600',
  scheduled: 'bg-blue-600',
  paused: 'bg-amber-600',
  ended: 'bg-gray-600',
};
const TABS = ['all', 'live', 'scheduled', 'paused', 'ended'] as const;

const PromotionManagement = () => {
  const { t, i18n } = useTranslation('promotion');
  const { user } = useAuth();
  const navigate = useNavigate();
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<'loadFailed' | 'notReady' | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>('all');
  /** 'new' : création ; une promotion : modification. */
  const [editing, setEditing] = useState<Promotion | 'new' | null>(null);
  const [deleting, setDeleting] = useState<Promotion | null>(null);
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setPromotions(await promotionService.list());
    } catch (e) {
      setError(isNotReady(e) ? 'notReady' : 'loadFailed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const replace = (updated: Promotion) =>
    setPromotions((list) => list.map((item) => (item._id === updated._id ? updated : item)));

  const save = async (form: PromotionForm) => {
    try {
      if (editing === 'new') {
        const created = await promotionService.create(form);
        setPromotions((list) => [created, ...list]);
        toast.success(t('done.created'));
      } else if (editing) {
        replace(await promotionService.update(editing._id, form));
        toast.success(t('done.updated'));
      }
      setEditing(null);
    } catch (e) {
      toast.error(t(isBannerTaken(e) ? 'bannerTaken' : 'saveFailed'));
    }
  };

  const toggle = async (promotion: Promotion) => {
    const isActive = promotion.isActive === false;
    setBusyId(promotion._id);
    try {
      replace(await promotionService.setActive(promotion._id, isActive));
      toast.success(t(isActive ? 'done.resumed' : 'done.paused'));
    } catch (e) {
      toast.error(t(isBannerTaken(e) ? 'bannerTaken' : 'saveFailed'));
    } finally {
      setBusyId('');
    }
  };

  const remove = async (promotion: Promotion) => {
    setBusyId(promotion._id);
    try {
      await promotionService.remove(promotion._id);
      setPromotions((list) => list.filter((item) => item._id !== promotion._id));
      toast.success(t('done.deleted'));
    } catch {
      toast.error(t('saveFailed'));
    } finally {
      setBusyId('');
    }
  };

  const day = (value: string) => {
    const date = parseDate(value);
    return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString(i18n.language === 'en' ? 'en-GB' : 'fr-FR');
  };
  const inTab = (name: (typeof TABS)[number]) => promotions.filter((p) => name === 'all' || promotionStatus(p) === name);
  const visible = inTab(tab);
  const iconButton = 'p-2 text-asra-gray-7 hover:text-white hover:bg-asra-gray-2 rounded-lg transition-colors disabled:opacity-40';

  return (
    <div className="min-h-screen bg-asra-dark text-white">
      <div className="border-b border-asra-gray-2 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-sm text-asra-gray-7">{t('intro')}</p>
        </div>
        <div className="flex items-center space-x-4">
          <LanguageToggle />
          <button onClick={() => navigate('/settings')} className="flex items-center space-x-2 hover:opacity-80 transition-opacity">
            <span className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center"><User className="w-4 h-4" /></span>
            <span className="text-sm">{user?.name || t('defaultAdminName')}</span>
          </button>
        </div>
      </div>

      <div className="p-6">
        {loading || error ? (
          <div className="bg-asra-gray-1 rounded-lg p-12 text-center text-asra-gray-7">
            {loading ? t('loading') : t(error ?? 'loadFailed')}
            {!loading && (
              <button onClick={load} className="block mx-auto mt-4 text-white underline">{t('retry')}</button>
            )}
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div className="flex flex-wrap gap-x-6 gap-y-2">
                {TABS.map((name) => (
                  <button
                    key={name}
                    onClick={() => setTab(name)}
                    className={`pb-1 font-medium transition-colors ${tab === name ? 'border-b-2 border-asra-red' : 'text-asra-gray-6 hover:text-white'}`}
                  >
                    {t(`tabs.${name}`)} ({inTab(name).length})
                  </button>
                ))}
              </div>
              <button onClick={() => setEditing('new')} className="bg-asra-red hover:bg-asra-red/90 px-5 py-2.5 rounded-lg font-medium transition-colors flex items-center gap-2">
                <Plus className="w-5 h-5" />
                {t('create')}
              </button>
            </div>

            {visible.length === 0 && (
              <div className="text-center py-12 text-asra-gray-7">
                <Megaphone className="w-16 h-16 mx-auto mb-4" />
                {t(promotions.length === 0 ? 'empty' : 'emptyFilter')}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {visible.map((promotion) => {
                const status = promotionStatus(promotion);
                const busy = busyId === promotion._id;
                return (
                  <article key={promotion._id} className="bg-asra-gray-1 rounded-lg overflow-hidden flex flex-col">
                    {promotion.coverPhotoUrl ? (
                      <img src={promotion.coverPhotoUrl} alt="" className="h-32 w-full object-cover" />
                    ) : (
                      <div className="h-32 flex items-center justify-center bg-asra-gray-2 text-sm text-asra-gray-7">{t('card.noImage')}</div>
                    )}
                    <div className="p-4 flex flex-1 flex-col gap-2">
                      <div className="flex items-start justify-between gap-3">
                        <h2 className="text-lg font-semibold break-words min-w-0">{promotion.title}</h2>
                        <span className={`${STATUS_COLORS[status]} px-2 py-1 rounded-full text-xs font-medium whitespace-nowrap`}>{t(`status.${status}`)}</span>
                      </div>
                      <p className="text-sm text-asra-gray-7">
                        {t(`types.${promotion.type}`)} · {t(`placements.${promotion.placement ?? 'carousel'}`)} · {t('card.period', { start: day(promotion.startDate), end: day(promotion.endDate) })}
                      </p>
                      <p className="text-sm text-asra-gray-7 line-clamp-3 break-words">{promotion.description}</p>
                      <a href={/^https:\/\//i.test(promotion.goToLink) ? promotion.goToLink : undefined} target="_blank" rel="noreferrer" className="text-sm text-asra-red truncate">{promotion.goToLink}</a>
                      <div className="mt-auto pt-2 flex items-center justify-between">
                        <span className="flex items-center gap-2 text-sm text-asra-gray-7">
                          <Eye className="w-4 h-4" />
                          {t('card.views')} : {promotion.views ?? 0}
                          <MousePointerClick className="w-4 h-4 ml-2" />
                          {t('card.clicks')} : {promotion.clicks ?? 0}
                        </span>
                        <div className="flex">
                          {status !== 'ended' && (
                            <button onClick={() => toggle(promotion)} disabled={busy} className={iconButton} title={t(promotion.isActive === false ? 'card.resume' : 'card.pause')} aria-label={t(promotion.isActive === false ? 'card.resume' : 'card.pause')}>
                              {promotion.isActive === false ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                            </button>
                          )}
                          <button onClick={() => setEditing(promotion)} disabled={busy} className={iconButton} title={t('card.edit')} aria-label={t('card.edit')}>
                            <Edit className="w-4 h-4" />
                          </button>
                          <button onClick={() => setDeleting(promotion)} disabled={busy} className={iconButton} title={t('card.delete')} aria-label={t('card.delete')}>
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </>
        )}
      </div>

      {editing && <PromotionFormDialog promotion={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSubmit={save} />}

      <AlertDialog open={Boolean(deleting)} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent className="bg-asra-gray-1 border-asra-gray-5 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>{t('delete.title')}</AlertDialogTitle>
            <AlertDialogDescription className="text-asra-gray-7">{t('delete.body', { title: deleting?.title ?? '', interpolation: { escapeValue: false } })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-asra-gray-2 border-0 text-white hover:bg-asra-gray-5 hover:text-white">{t('delete.cancel')}</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && remove(deleting)} className="bg-asra-red text-white hover:bg-asra-red/90">{t('delete.confirm')}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default PromotionManagement;
