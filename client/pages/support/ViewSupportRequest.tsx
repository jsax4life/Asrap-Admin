import { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Send, User } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useTranslation } from 'react-i18next';

import { useAuth } from '@/hooks/useAuth';
import { LanguageToggle } from '@/components/common/LanguageToggle';
import { MAX_REPLY_LENGTH, replyLink, supportService, SupportRequest, SupportStatus, SUPPORT_STATUSES } from '@/services/supportService';
import { SupportStatusBadge } from './SupportStatusBadge';

const ViewSupportRequest = () => {
  const { t, i18n } = useTranslation('support');
  const { user } = useAuth();
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [request, setRequest] = useState<SupportRequest | null>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      setRequest(await supportService.get(id, t('helpSupport.loadFailed')));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [id, t]);

  useEffect(() => {
    load();
  }, [load]);

  const changeStatus = async (status: SupportStatus) => {
    setSaving(true);
    try {
      setRequest(await supportService.setStatus(id, status, t('viewSupportRequest.saveFailed')));
      toast.success(t('viewSupportRequest.statusSaved'));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const sendReply = async () => {
    setSending(true);
    try {
      setRequest(await supportService.reply(id, reply.trim(), t('viewSupportRequest.replyFailed')));
      setReply('');
      toast.success(t('viewSupportRequest.replySent'));
    } catch (e) {
      toast.error((e as Error).message, { duration: 8000 });
      load();
    } finally {
      setSending(false);
    }
  };

  const formatDate = (value: string) =>
    new Date(value).toLocaleString(i18n.language === 'en' ? 'en-GB' : 'fr-FR', { dateStyle: 'long', timeStyle: 'short' });

  const details: [string, string | undefined][] = request
    ? [
        ['subject', request.subject],
        ['userName', request.username],
        ['email', request.userEmail],
        ['phone', request.phoneNumber],
        ['category', request.category],
        ['dateSent', formatDate(request.createdAt)],
        ['ticket', request.ticketId],
      ]
    : [];

  return (
    <div className="min-h-screen bg-asra-dark text-white">
      {/* Header */}
      <div className="bg-asra-dark border-b border-asra-gray-800 px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Left side - Back button and Title */}
          <div className="flex items-center space-x-4">
            <button
              onClick={() => navigate('/help-support')}
              className="text-asra-red hover:text-red-400 text-sm font-medium flex items-center space-x-2"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t('viewSupportRequest.backButton')}</span>
            </button>
            <h1 className="text-2xl font-bold text-white">{t('viewSupportRequest.title')}</h1>
          </div>

          {/* Right side - Profile */}
          <LanguageToggle />
          <div
            onClick={() => navigate('/settings')}
            className="flex items-center space-x-2 cursor-pointer hover:opacity-80 transition-opacity"
          >
            <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
              <User className="w-4 h-4 text-white" />
            </div>
            <span className="text-white text-sm">{user?.name || t('viewSupportRequest.defaultUserName')}</span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="p-6 max-w-4xl mx-auto">
        {!request ? (
          <div className="bg-asra-gray-900 rounded-lg p-12 text-center text-asra-gray-400">
            {error || t('helpSupport.loading')}
            {error && (
              <button onClick={load} className="block mx-auto mt-4 text-white underline">
                {t('helpSupport.retry')}
              </button>
            )}
          </div>
        ) : (
          <div className="bg-asra-gray-900 rounded-lg p-8">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
              {details.map(([label, value]) => (
                <div key={label}>
                  <dt className="text-asra-gray-400 text-sm font-medium mb-1">{t(`viewSupportRequest.labels.${label}`)}</dt>
                  <dd className="text-white text-base font-semibold break-words">{value || '–'}</dd>
                </div>
              ))}
            </dl>

            <div className="border-t border-asra-gray-700 pt-8 mb-8">
              <h2 className="text-xl font-semibold text-white mb-4">{t('viewSupportRequest.messageTitle')}</h2>
              <p className="bg-asra-gray-800 p-6 rounded-lg text-white text-base leading-relaxed whitespace-pre-wrap break-words">{request.message}</p>
            </div>

            {!!request.replies?.length && (
              <div className="mb-8">
                <h2 className="text-xl font-semibold text-white mb-4">{t('viewSupportRequest.historyTitle')}</h2>
                <ul className="space-y-4">
                  {request.replies.map((item) => (
                    <li key={item._id} className="bg-asra-gray-800 p-6 rounded-lg">
                      <p className="text-asra-gray-400 text-sm mb-2">
                        {item.adminName && `${item.adminName}, `}{formatDate(item.createdAt)}
                        <span className={`ml-3 font-medium ${item.delivery === 'sent' ? 'text-green-500' : 'text-red-400'}`}>
                          {t(`viewSupportRequest.delivery.${item.delivery}`)}
                        </span>
                      </p>
                      <p className="text-white text-base leading-relaxed whitespace-pre-wrap break-words">{item.message}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mb-8">
              <label htmlFor="support-reply" className="block text-xl font-semibold text-white mb-4">{t('viewSupportRequest.replyTitle')}</label>
              <textarea
                id="support-reply"
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                maxLength={MAX_REPLY_LENGTH}
                rows={6}
                disabled={sending}
                placeholder={t('viewSupportRequest.replyPlaceholder')}
                className="w-full bg-asra-gray-800 border border-asra-gray-700 rounded-lg p-4 text-white placeholder:text-asra-gray-400 focus:outline-none focus:border-asra-red disabled:opacity-50"
              />
              <div className="flex flex-wrap items-center gap-5 mt-3">
                <button
                  onClick={sendReply}
                  disabled={sending || reply.trim().length < 2}
                  className="inline-flex items-center gap-2 bg-asra-red hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed text-white px-5 py-3 rounded-lg font-medium transition-colors"
                >
                  <Send className="w-4 h-4" />
                  {t(sending ? 'viewSupportRequest.sending' : 'viewSupportRequest.sendButton')}
                </button>
                <a
                  href={replyLink(request, t('viewSupportRequest.replyGreeting', { name: request.username || '', interpolation: { escapeValue: false } }).replace(' ,', ','))}
                  className="inline-flex items-center gap-2 text-white underline text-sm"
                >
                  <Mail className="w-4 h-4" />
                  {t('viewSupportRequest.replyButton')}
                </a>
              </div>
              <p className="text-asra-gray-400 text-sm mt-3">{t('viewSupportRequest.replyHint')}</p>
            </div>

            <div>
              <label htmlFor="support-status" className="block text-xl font-semibold text-white mb-4">{t('viewSupportRequest.statusTitle')}</label>
              <div className="flex items-center gap-4">
                <select
                  id="support-status"
                  value={request.status}
                  disabled={saving}
                  onChange={(e) => changeStatus(e.target.value as SupportStatus)}
                  className="bg-asra-gray-800 border border-asra-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-asra-red disabled:opacity-50"
                >
                  {SUPPORT_STATUSES.map((status) => (
                    <option key={status} value={status}>{t(`helpSupport.status.${status}`)}</option>
                  ))}
                </select>
                <SupportStatusBadge status={request.status} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ViewSupportRequest;
