import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionDialog, type ActionMode } from '../components/ActionDialog';
import { ApprovalHistory } from '../components/ApprovalHistory';
import { Icon, type IconName } from '../components/Icon';
import { EmptyState, Spinner, StatusTag } from '../components/ui';
import { formatDateTime, t } from '../i18n';
import {
  getInitials,
  getWaitingDays,
  isMsp,
} from '../lib/taskFormat';
import { showAlert } from '../luigi';
import { decideTask, fetchProviders, fetchSourceUrl, fetchTasks } from '../services/approvalService';
import type {
  ApprovalStatus,
  ApprovalTask,
  ProviderResult,
  ProviderSummary,
} from '../services/types';

const PAGE_SIZE = 25;
/** Birden çok kaynak birleştirilirken API'nin sayfalayabildiği kayıt sayısı. */
const MERGED_WINDOW = 200;

const STATUS_TABS: { status: ApprovalStatus; labelKey: string; icon: IconName }[] = [
  { status: 'pending', labelKey: 'inbox.pending', icon: 'clock' },
  { status: 'approved', labelKey: 'inbox.approved', icon: 'check' },
  { status: 'rejected', labelKey: 'inbox.rejected', icon: 'close' },
  { status: 'sent', labelKey: 'inbox.sent', icon: 'send' },
];

const taskKey = (task: ApprovalTask) => `${task.provider}:${task.id}`;

export function Inbox() {
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [status, setStatus] = useState<ApprovalStatus>('pending');
  const [items, setItems] = useState<ApprovalTask[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [customerFilter, setCustomerFilter] = useState('');
  const [ticketNumberFilter, setTicketNumberFilter] = useState('');
  const [debouncedCustomer, setDebouncedCustomer] = useState('');
  const [debouncedTicketNumber, setDebouncedTicketNumber] = useState('');
  const [providers, setProviders] = useState<ProviderSummary[]>([]);
  const [results, setResults] = useState<ProviderResult[]>([]);
  const [counts, setCounts] = useState<Partial<Record<ApprovalStatus, number>>>({});
  const [dialogOpen, setDialogOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<ActionMode>('approve');
  // Geç dönen eski istek, yeni listeyi ezmesin.
  const requestRef = useRef(0);

  const selectedItem = useMemo(
    () => items.find((item) => taskKey(item) === selectedKey) ?? null,
    [items, selectedKey],
  );

  const providerName = useCallback(
    (key: string) => providers.find((p) => p.key === key)?.name ?? key,
    [providers],
  );

  const types = useMemo(() => {
    const set = new Set(items.map((item) => item.type).filter((type): type is string => !!type));
    if (typeFilter) set.add(typeFilter);
    return [...set].sort((a, b) => a.localeCompare(b, 'tr'));
  }, [items, typeFilter]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    return items.filter((item) => {
      if (typeFilter && item.type !== typeFilter) return false;
      if (!q) return true;
      return [
        item.title,
        item.type,
        item.description,
        item.step,
        item.requester,
        item.approver,
        item.company,
        item.referenceNo,
        item.attributes.requestNo,
      ]
        .join(' ')
        .toLocaleLowerCase('tr-TR')
        .includes(q);
    });
  }, [items, search, typeFilter]);

  const loadCounts = useCallback(async () => {
    const entries = await Promise.all(
      STATUS_TABS.map(async (tab) => {
        try {
          const result = await fetchTasks(tab.status, { top: 1 });
          return [tab.status, result.total] as const;
        } catch {
          return [tab.status, 0] as const; // sayaçlar opsiyonel
        }
      }),
    );
    setCounts(Object.fromEntries(entries));
  }, []);

  const loadItems = useCallback(async () => {
    const request = ++requestRef.current;
    setLoading(true);
    try {
      const result = await fetchTasks(status, {
        provider: providerFilter,
        company: debouncedCustomer,
        referenceNo: debouncedTicketNumber,
        skip: page * PAGE_SIZE,
        top: PAGE_SIZE,
      });
      if (request !== requestRef.current) return;
      setItems(result.items);
      setTotalCount(result.total);
      setResults(result.providers);
      setSelectedKey((prev) => {
        if (prev && result.items.some((item) => taskKey(item) === prev)) return prev;
        return result.items[0] ? taskKey(result.items[0]) : null;
      });
    } catch {
      if (request !== requestRef.current) return;
      setItems([]);
      setTotalCount(0);
      setResults([]);
      setSelectedKey(null);
      showAlert(t('common.error'), 'error');
    } finally {
      if (request === requestRef.current) setLoading(false);
    }
  }, [status, page, providerFilter, debouncedCustomer, debouncedTicketNumber]);

  useEffect(() => {
    void loadCounts();
    void fetchProviders()
      .then(setProviders)
      .catch(() => setProviders([]));
  }, [loadCounts]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (customerFilter === debouncedCustomer && ticketNumberFilter === debouncedTicketNumber) return;
      setDebouncedCustomer(customerFilter);
      setDebouncedTicketNumber(ticketNumberFilter);
      setPage(0);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [customerFilter, ticketNumberFilter, debouncedCustomer, debouncedTicketNumber]);

  useEffect(() => {
    void loadItems();
  }, [loadItems]);

  const handleStatusChange = (next: ApprovalStatus) => {
    setStatus(next);
    setPage(0);
  };

  const handleProviderChange = (value: string) => {
    setProviderFilter(value);
    setTypeFilter('');
    setPage(0);
  };

  const handleClearFilters = () => {
    setSearch('');
    setProviderFilter('');
    setTypeFilter('');
    setCustomerFilter('');
    setTicketNumberFilter('');
    setDebouncedCustomer('');
    setDebouncedTicketNumber('');
    setPage(0);
  };

  const openActionDialog = (mode: ActionMode) => {
    setDialogMode(mode);
    setDialogOpen(true);
  };

  const handleRefresh = () => {
    void loadCounts();
    void loadItems();
  };

  const handleAction = async (note: string, manDay?: number) => {
    if (!selectedItem) return;

    setActionLoading(true);
    try {
      await decideTask(
        selectedItem,
        dialogMode,
        note,
        manDay !== undefined ? { manDay: String(manDay) } : {},
      );
      showAlert(
        dialogMode === 'approve' ? t('inbox.approveSuccess') : t('inbox.rejectSuccess'),
        'success',
      );
      setDialogOpen(false);
      handleRefresh();
    } catch {
      showAlert(t('inbox.actionError'), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenSourceDetail = async () => {
    if (!selectedItem) return;
    try {
      const url = await fetchSourceUrl(selectedItem);
      if (!url) {
        showAlert(t('inbox.actionError'), 'error');
        return;
      }
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch {
      showAlert(t('inbox.actionError'), 'error');
    }
  };

  const reachable = results.length > 1 ? Math.min(totalCount, MERGED_WINDOW) : totalCount;
  const pageCount = Math.max(1, Math.ceil(reachable / PAGE_SIZE));
  const failed = results.filter((r) => !r.ok);
  const canApprove = selectedItem?.actions.includes('approve') ?? false;
  const canReject = selectedItem?.actions.includes('reject') ?? false;
  const selectedDays = getWaitingDays(selectedItem?.createdAt);
  const filterCount = [providerFilter, typeFilter, customerFilter.trim(), ticketNumberFilter.trim()]
    .filter(Boolean).length;

  const age = (days: number) =>
    days === 0 ? t('common.today') : t('common.daysWaiting', { days });

  const facts: [string, string | null | undefined][] = selectedItem
    ? [
        [t('detail.requester'), selectedItem.requester],
        [t('detail.approver'), selectedItem.approver],
        [t('detail.customer'), selectedItem.company],
        [t('detail.created'), selectedItem.createdAt && formatDateTime(selectedItem.createdAt)],
        [t('detail.requestNo'), selectedItem.attributes.requestNo ?? selectedItem.referenceNo],
        [t('detail.ticketNo'), selectedItem.attributes.ticketNo],
      ]
    : [];

  return (
    <div className="apr-page">
      <header className="apr-top">
        <h1>{t('inbox.title')}</h1>

        <nav className="apr-tabs" aria-label={t('detail.status')}>
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.status}
              type="button"
              className={`apr-tab${status === tab.status ? ' is-active' : ''}`}
              aria-pressed={status === tab.status}
              onClick={() => handleStatusChange(tab.status)}
            >
              {t(tab.labelKey)}
              {tab.status === 'pending' && (counts.pending ?? 0) > 0 && (
                <span className="apr-count">{counts.pending}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="apr-tools">
          <label className="apr-search">
            <Icon name="search" size={15} />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('common.search')}
              aria-label={t('common.search')}
            />
          </label>
          <button
            type="button"
            className={`apr-icon-btn${filtersOpen || filterCount > 0 ? ' is-active' : ''}`}
            onClick={() => setFiltersOpen((open) => !open)}
            aria-expanded={filtersOpen}
            aria-label={t('inbox.filters')}
            title={t('inbox.filters')}
          >
            <Icon name="filter" size={15} />
            {filterCount > 0 && <span className="apr-count">{filterCount}</span>}
          </button>
          <button
            type="button"
            className="apr-icon-btn"
            onClick={handleRefresh}
            aria-label={t('common.refresh')}
            title={t('common.refresh')}
          >
            <Icon name="refresh" size={15} />
          </button>
          {providers.some((p) => p.baseUrl !== undefined) && (
            <a
              className="apr-icon-btn"
              href="#/approval/providers"
              aria-label={t('providers.title')}
              title={t('providers.title')}
            >
              <Icon name="layers" size={15} />
            </a>
          )}
        </div>
      </header>

      {filtersOpen && (
        <div className="apr-filters">
          <select
            value={providerFilter}
            onChange={(e) => handleProviderChange(e.target.value)}
            aria-label={t('inbox.source')}
          >
            <option value="">{t('inbox.allSources')}</option>
            {providers.filter((p) => p.enabled !== false).map((provider) => (
              <option key={provider.key} value={provider.key}>
                {provider.name}
              </option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label={t('inbox.processKind')}
          >
            <option value="">{t('inbox.allTypes')}</option>
            {types.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
          <input
            value={customerFilter}
            onChange={(e) => setCustomerFilter(e.target.value)}
            placeholder={t('inbox.customer')}
            aria-label={t('inbox.customer')}
          />
          <input
            inputMode="numeric"
            value={ticketNumberFilter}
            onChange={(e) => setTicketNumberFilter(e.target.value)}
            placeholder={t('inbox.ticketNumber')}
            aria-label={t('inbox.ticketNumber')}
          />
          {filterCount > 0 && (
            <button type="button" className="apr-link" onClick={handleClearFilters}>
              {t('common.clearFilters')}
            </button>
          )}
        </div>
      )}

      {failed.length > 0 && (
        <div className="apr-notice" role="alert">
          {t('inbox.sourceFailed')}: {failed.map((r) => `${r.name} (${r.error})`).join(', ')}
        </div>
      )}

      <div className={`apr-split${detailOpen ? ' is-detail' : ''}`}>
        <aside className="apr-list-panel">
          <div className="apr-list">
            {loading ? (
              <Spinner />
            ) : filteredItems.length === 0 ? (
              <EmptyState />
            ) : (
              filteredItems.map((item) => {
                const key = taskKey(item);
                const days = getWaitingDays(item.createdAt);
                return (
                  <button
                    key={key}
                    type="button"
                    className={`apr-list-item${selectedKey === key ? ' is-selected' : ''}`}
                    onClick={() => {
                      setSelectedKey(key);
                      setDetailOpen(true);
                    }}
                    aria-pressed={selectedKey === key}
                  >
                    <span className="apr-avatar" aria-hidden>
                      {getInitials(item.requester)}
                    </span>
                    <span className="apr-list-item__main">
                      <span className="apr-list-item__title">{item.title}</span>
                      <span className="apr-list-item__sub">
                        {[item.requester, item.type ?? providerName(item.provider)]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <span className="apr-list-item__side">
                      {days !== null && (
                        <span className={days >= 7 && status === 'pending' ? 'is-late' : undefined}>
                          {age(days)}
                        </span>
                      )}
                      {isMsp(item.attributes) && <span className="apr-pill">MSP</span>}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {pageCount > 1 && (
            <div className="apr-pagination">
              <button
                type="button"
                className="apr-icon-btn"
                disabled={page === 0 || loading}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                aria-label={t('common.prev')}
              >
                <Icon name="chevronLeft" size={14} />
              </button>
              <span>
                {page + 1} / {pageCount}
              </span>
              <button
                type="button"
                className="apr-icon-btn"
                disabled={page >= pageCount - 1 || loading}
                onClick={() => setPage((p) => p + 1)}
                aria-label={t('common.next')}
              >
                <Icon name="chevronRight" size={14} />
              </button>
            </div>
          )}
        </aside>

        <section className="apr-detail-panel">
          {!selectedItem ? (
            <EmptyState message={t('common.selectItem')} />
          ) : (
            <>
              <div className="apr-detail">
                <button type="button" className="apr-link apr-back" onClick={() => setDetailOpen(false)}>
                  <Icon name="chevronLeft" size={14} />
                  {t('common.back')}
                </button>

                <div className="apr-detail__crumbs">
                  {[providerName(selectedItem.provider), selectedItem.type, selectedItem.step]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
                <h2>{selectedItem.title}</h2>
                <div className="apr-detail__state">
                  <StatusTag status={selectedItem.status} />
                  {selectedDays !== null && selectedItem.status === 'pending' && (
                    <span>{age(selectedDays)}</span>
                  )}
                </div>

                {isMsp(selectedItem.attributes) && (
                  <div className="apr-notice">
                    <strong>{t('dialog.mspBanner')}</strong>
                    {[selectedItem.company, selectedItem.attributes.mspClientId].filter(Boolean).join(' · ')}
                  </div>
                )}

                {selectedItem.description && selectedItem.description !== selectedItem.title && (
                  <p className="apr-detail__text">{selectedItem.description}</p>
                )}

                <dl className="apr-facts">
                  {facts
                    .filter(([, value]) => value)
                    .map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                </dl>

                <h3>{t('inbox.history')}</h3>
                <ApprovalHistory task={selectedItem} />
              </div>

              <footer className="apr-detail__footer">
                <button type="button" className="apr-link" onClick={() => void handleOpenSourceDetail()}>
                  <Icon name="external" size={14} />
                  {t('inbox.openDetail')}
                </button>
                {canReject && (
                  <button
                    type="button"
                    className="apr-btn apr-btn--danger"
                    onClick={() => openActionDialog('reject')}
                    disabled={actionLoading}
                  >
                    {t('common.reject')}
                  </button>
                )}
                {canApprove && (
                  <button
                    type="button"
                    className="apr-btn apr-btn--success"
                    onClick={() => openActionDialog('approve')}
                    disabled={actionLoading}
                  >
                    <Icon name="check" size={14} />
                    {t('common.confirm')}
                  </button>
                )}
              </footer>
            </>
          )}
        </section>
      </div>

      <ActionDialog
        open={dialogOpen}
        mode={dialogMode}
        item={selectedItem}
        loading={actionLoading}
        onClose={() => setDialogOpen(false)}
        onConfirm={(note, manDay) => void handleAction(note, manDay)}
      />
    </div>
  );
}
