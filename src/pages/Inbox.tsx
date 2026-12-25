import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActionDialog, type ActionMode } from '../components/ActionDialog';
import { ApprovalHistory } from '../components/ApprovalHistory';
import { Icon, type IconName } from '../components/Icon';
import { DetailRow, EmptyState, Spinner, StatusTag } from '../components/ui';
import { formatDateTime, t } from '../i18n';
import {
  getInitials,
  getWaitingDays,
  getWaitingDaysToneClass,
  isMsp,
  truncate,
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

  const typeCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of items) {
      if (item.type) map.set(item.type, (map.get(item.type) ?? 0) + 1);
    }
    if (typeFilter && !map.has(typeFilter)) map.set(typeFilter, 0);
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0], 'tr'));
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
      .then((list) => setProviders(list.filter((p) => p.enabled !== false)))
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
  const activeFilterCount = [
    providerFilter !== '',
    typeFilter !== '',
    customerFilter.trim() !== '',
    ticketNumberFilter.trim() !== '',
    search.trim() !== '',
  ].filter(Boolean).length;

  const statusLabel = t(`inbox.${status}`);

  return (
    <>
      <div className="apr-control-card">
        <div className="apr-control-card__top">
          <div className="apr-control-card__intro">
            <div className="apr-control-card__icon" aria-hidden>
              <Icon name="workflow" size={18} />
            </div>
            <div>
              <h1 className="apr-control-card__title">{t('inbox.title')}</h1>
              <p className="apr-control-card__subtitle">{t('inbox.sourceModules')}</p>
            </div>
          </div>

          <div className="apr-status-tabs" role="group" aria-label={t('inbox.title')}>
            {STATUS_TABS.map((tab) => {
              const count = counts[tab.status] ?? 0;
              const active = status === tab.status;
              return (
                <button
                  key={tab.status}
                  type="button"
                  className={`apr-status-tab apr-status-tab--${tab.status}${active ? ' is-active' : ''}`}
                  aria-pressed={active}
                  onClick={() => handleStatusChange(tab.status)}
                >
                  <Icon name={tab.icon} size={14} />
                  <span>{t(tab.labelKey)}</span>
                  {count > 0 && <span className="apr-status-tab__count">{count}</span>}
                </button>
              );
            })}
            <button
              type="button"
              className="apr-icon-btn"
              onClick={handleRefresh}
              aria-label={t('common.refresh')}
              title={t('common.refresh')}
            >
              <Icon name="refresh" size={15} />
            </button>
          </div>
        </div>

        <div className="apr-filter-grid">
          <label className="apr-field-block">
            <span>
              <Icon name="layers" size={12} />
              {t('inbox.source')}
            </span>
            <select
              className="apr-select"
              value={providerFilter}
              onChange={(e) => handleProviderChange(e.target.value)}
              aria-label={t('inbox.source')}
            >
              <option value="">{t('inbox.allSources')}</option>
              {providers.map((provider) => (
                <option key={provider.key} value={provider.key}>
                  {provider.name}
                </option>
              ))}
            </select>
          </label>

          <label className="apr-field-block">
            <span>
              <Icon name="building" size={12} />
              {t('inbox.customer')}
            </span>
            <input
              className="apr-input"
              value={customerFilter}
              onChange={(e) => setCustomerFilter(e.target.value)}
              placeholder={t('inbox.customerPlaceholder')}
              aria-label={t('inbox.customer')}
            />
          </label>

          <label className="apr-field-block">
            <span>
              <Icon name="hash" size={12} />
              {t('inbox.ticketNumber')}
            </span>
            <input
              className="apr-input"
              inputMode="numeric"
              value={ticketNumberFilter}
              onChange={(e) => setTicketNumberFilter(e.target.value)}
              placeholder={t('inbox.ticketNumberPlaceholder')}
              aria-label={t('inbox.ticketNumber')}
            />
          </label>

          <label className="apr-field-block apr-field-block--grow">
            <span>
              <Icon name="search" size={12} />
              {t('common.search')}
            </span>
            <div className="apr-search">
              <Icon name="search" size={15} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('common.search')}
                aria-label={t('common.search')}
              />
            </div>
          </label>

          {activeFilterCount > 0 && (
            <button
              type="button"
              className="apr-btn apr-btn--ghost apr-clear-filters"
              onClick={handleClearFilters}
            >
              <Icon name="close" size={14} />
              {t('common.clearFilters')}
            </button>
          )}
        </div>

        <div className="apr-kind-rail" role="group" aria-label={t('inbox.processKind')}>
          <span className="apr-kind-rail__label">
            <Icon name="filter" size={13} />
            {statusLabel}:
          </span>
          <button
            type="button"
            className={`apr-kind-chip${typeFilter === '' ? ' is-active' : ''}`}
            aria-pressed={typeFilter === ''}
            onClick={() => setTypeFilter('')}
          >
            {t('inbox.allKinds')}
            <span className="apr-kind-chip__count">{items.length}</span>
          </button>
          {typeCounts.map(([type, count]) => (
            <button
              key={type}
              type="button"
              className={`apr-kind-chip apr-kind--generic${typeFilter === type ? ' is-active' : ''}`}
              aria-pressed={typeFilter === type}
              onClick={() => setTypeFilter(type)}
            >
              <Icon name="workflow" size={12} />
              {type}
              <span className="apr-kind-chip__count">{count}</span>
            </button>
          ))}
        </div>
      </div>

      {failed.length > 0 && (
        <div className="apr-msp-banner apr-msp-banner--inline" role="alert">
          <Icon name="shield" size={15} />
          <strong>{t('inbox.sourceFailed')}</strong>
          <span>{failed.map((r) => `${r.name}: ${r.error}`).join(' · ')}</span>
        </div>
      )}

      <div className="apr-split">
        <aside className="apr-list-panel">
          <div className="apr-list-panel__header">
            <span>
              {statusLabel}
              {' · '}
              {t('inbox.subtitle', { count: filteredItems.length })}
            </span>
          </div>

          <div className="apr-list">
            {loading ? (
              <Spinner />
            ) : filteredItems.length === 0 ? (
              <EmptyState />
            ) : (
              filteredItems.map((item) => {
                const key = taskKey(item);
                const requester = item.requester || '—';
                const days = getWaitingDays(item.createdAt);
                return (
                  <button
                    key={key}
                    type="button"
                    className={`apr-list-item${selectedKey === key ? ' is-selected' : ''}`}
                    onClick={() => setSelectedKey(key)}
                    aria-pressed={selectedKey === key}
                  >
                    <div className="apr-list-item__top">
                      <span className="apr-kind-badge apr-kind--generic">
                        <span className="apr-kind-badge__dot" aria-hidden />
                        {item.type ?? providerName(item.provider)}
                      </span>
                      <StatusTag status={item.status} />
                    </div>

                    <div className="apr-list-item__title">{truncate(item.title)}</div>

                    <div className="apr-list-item__ids">
                      {item.referenceNo && <span className="apr-mono-chip">#{item.referenceNo}</span>}
                      <span className="apr-mono-chip apr-mono-chip--muted">
                        {providerName(item.provider)}
                      </span>
                      {isMsp(item.attributes) && (
                        <span className="apr-msp-pill">
                          <Icon name="shield" size={11} />
                          MSP
                        </span>
                      )}
                    </div>

                    <div className="apr-list-item__meta">
                      <span>
                        <span className="apr-avatar apr-avatar--xs" aria-hidden>
                          {getInitials(requester)}
                        </span>
                        {requester}
                      </span>
                      {item.company && (
                        <span>
                          <Icon name="building" size={12} />
                          {item.company}
                        </span>
                      )}
                      <span>
                        <Icon name="clock" size={12} />
                        {formatDateTime(item.createdAt ?? undefined)}
                      </span>
                      {days !== null && status === 'pending' && (
                        <span className={`apr-wait-badge ${getWaitingDaysToneClass(days)}`}>
                          {days === 0 ? t('common.today') : t('common.daysWaiting', { days })}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {pageCount > 1 && (
            <div className="apr-pagination">
              <button
                type="button"
                className="apr-btn apr-btn--ghost"
                disabled={page === 0 || loading}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                <Icon name="chevronLeft" size={14} />
                {t('common.prev')}
              </button>
              <span className="apr-pagination__info">
                {page + 1} / {pageCount}
              </span>
              <button
                type="button"
                className="apr-btn apr-btn--ghost"
                disabled={page >= pageCount - 1 || loading}
                onClick={() => setPage((p) => p + 1)}
              >
                {t('common.next')}
                <Icon name="chevronRight" size={14} />
              </button>
            </div>
          )}
        </aside>

        <section className="apr-detail-panel">
          {!selectedItem ? (
            <div className="apr-detail-empty">
              <Icon name="inbox" />
              <p>{t('common.selectItem')}</p>
            </div>
          ) : (
            <div className="apr-detail">
              <header className="apr-detail__header">
                <div className="apr-detail__header-main">
                  <div className="apr-detail__badges">
                    <span className="apr-kind-badge apr-kind--generic">
                      <span className="apr-kind-badge__dot" aria-hidden />
                      {providerName(selectedItem.provider)}
                    </span>
                    <StatusTag status={selectedItem.status} />
                    {selectedDays !== null && (
                      <span className={`apr-wait-badge ${getWaitingDaysToneClass(selectedDays)}`}>
                        <Icon name="clock" size={12} />
                        {selectedDays === 0
                          ? t('common.today')
                          : t('common.daysWaiting', { days: selectedDays })}
                      </span>
                    )}
                  </div>
                  <h2>{truncate(selectedItem.title)}</h2>
                  <div className="apr-detail__header-sub">
                    {[selectedItem.type, selectedItem.step].filter(Boolean).join(' · ')}
                  </div>
                </div>
                <div className="apr-detail__header-people">
                  <div className="apr-person">
                    <span className="apr-avatar" aria-hidden>
                      {getInitials(selectedItem.requester)}
                    </span>
                    <div>
                      <div className="apr-person__label">{t('detail.requester')}</div>
                      <div className="apr-person__name">{selectedItem.requester ?? '—'}</div>
                    </div>
                  </div>
                  <div className="apr-person">
                    <span className="apr-avatar apr-avatar--accent" aria-hidden>
                      {getInitials(selectedItem.approver)}
                    </span>
                    <div>
                      <div className="apr-person__label">{t('detail.approver')}</div>
                      <div className="apr-person__name">{selectedItem.approver ?? '—'}</div>
                    </div>
                  </div>
                </div>
              </header>

              {isMsp(selectedItem.attributes) && (
                <div className="apr-msp-banner apr-msp-banner--inline" role="status">
                  <Icon name="shield" size={15} />
                  <strong>{t('dialog.mspBanner')}</strong>
                  {selectedItem.company && <span>{selectedItem.company}</span>}
                  {selectedItem.attributes.mspClientId && (
                    <code>Client ID: {selectedItem.attributes.mspClientId}</code>
                  )}
                </div>
              )}

              <div className="apr-detail__body">
                <div className="apr-card">
                  <div className="apr-card__title">{t('detail.summary')}</div>
                  <div className="apr-card__body">
                    <DetailRow label={t('detail.requestNo')}>
                      {selectedItem.attributes.requestNo ?? selectedItem.referenceNo ?? '—'}
                    </DetailRow>
                    {selectedItem.attributes.ticketNo && (
                      <DetailRow label={t('detail.ticketNo')}>
                        #{selectedItem.attributes.ticketNo}
                      </DetailRow>
                    )}
                    <DetailRow label={t('inbox.source')}>
                      {providerName(selectedItem.provider)}
                    </DetailRow>
                    <DetailRow label={t('detail.process')}>{selectedItem.type ?? '—'}</DetailRow>
                    <DetailRow label={t('detail.step')}>{selectedItem.step ?? '—'}</DetailRow>
                    {selectedItem.company && (
                      <DetailRow label={t('detail.customer')}>{selectedItem.company}</DetailRow>
                    )}
                    <DetailRow label={t('detail.created')}>
                      {formatDateTime(selectedItem.createdAt ?? undefined)}
                    </DetailRow>
                    {selectedItem.description && (
                      <DetailRow label={t('detail.info')}>{selectedItem.description}</DetailRow>
                    )}
                  </div>
                </div>

                <div className="apr-card apr-history-card">
                  <div className="apr-card__title">{t('inbox.history')}</div>
                  <div className="apr-card__body">
                    <ApprovalHistory task={selectedItem} />
                  </div>
                </div>
              </div>

              <footer className="apr-detail__footer">
                <button
                  type="button"
                  className="apr-btn"
                  onClick={() => void handleOpenSourceDetail()}
                >
                  <Icon name="external" size={14} />
                  {t('inbox.openDetail')}
                </button>
                {(canApprove || canReject) && <span className="apr-footer-spacer" />}
                {canReject && (
                  <button
                    type="button"
                    className="apr-btn apr-btn--danger"
                    onClick={() => openActionDialog('reject')}
                    disabled={actionLoading}
                  >
                    <Icon name="close" size={14} />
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
            </div>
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
    </>
  );
}
