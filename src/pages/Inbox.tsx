import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActionDialog, type ActionMode } from '../components/ActionDialog';
import {
  ApprovalHistory,
  getWorkflowHeadId,
} from '../components/ApprovalHistory';
import { Icon, type IconName } from '../components/Icon';
import { DetailRow, EmptyState, Spinner, StatusTag } from '../components/ui';
import { formatDateTime, t } from '../i18n';
import {
  APPROVAL_TYPE_CONFIGS,
  PROCESS_KIND_ORDER,
  getInitials,
  getWaitingDaysToneClass,
  resolveApprovalMeta,
  type ApprovalProcessKind,
} from '../lib/approvalTypes';
import { getContext, showAlert } from '../luigi';
import {
  continueWorkflow,
  fetchApprovalHeadInfo,
  fetchApprovals,
  fetchOpenDetailUrl,
  fetchTicketId,
  fetchWorkflowDefinitions,
} from '../services/approvalService';
import {
  ApproverStatus,
  type ApproveItemsDto,
  type WorkFlowDefinationListDto,
} from '../services/types';

const PAGE_SIZE = 25;

const STATUS_TABS = [
  {
    status: ApproverStatus.Pending,
    labelKey: 'inbox.pending',
    icon: 'clock' as IconName,
    tone: 'pending',
  },
  {
    status: ApproverStatus.Approve,
    labelKey: 'inbox.approved',
    icon: 'check' as IconName,
    tone: 'approved',
  },
  {
    status: ApproverStatus.Reject,
    labelKey: 'inbox.rejected',
    icon: 'close' as IconName,
    tone: 'rejected',
  },
  {
    status: ApproverStatus.Send,
    labelKey: 'inbox.sent',
    icon: 'send' as IconName,
    tone: 'sent',
  },
] as const;

const KIND_ICONS: Record<ApprovalProcessKind, IconName> = {
  ticket: 'ticket',
  msp_ticket: 'shield',
  effort: 'effort',
  leave: 'leave',
  performance: 'performance',
  form: 'form',
  generic: 'workflow',
};

function sortByDate(items: ApproveItemsDto[]): ApproveItemsDto[] {
  return [...items].sort((a, b) => {
    const headA = a.workFlowItem?.workflowHead;
    const headB = b.workFlowItem?.workflowHead;
    const dateA = headA?.createdDate ? new Date(headA.createdDate).getTime() : 0;
    const dateB = headB?.createdDate ? new Date(headB.createdDate).getTime() : 0;
    return dateB - dateA;
  });
}

export function Inbox() {
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [status, setStatus] = useState<ApproverStatus>(ApproverStatus.Pending);
  const [items, setItems] = useState<ApproveItemsDto[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [processFilter, setProcessFilter] = useState('');
  const [kindFilter, setKindFilter] = useState<ApprovalProcessKind | 'all'>('all');
  const [customerFilter, setCustomerFilter] = useState('');
  const [ticketNumberFilter, setTicketNumberFilter] = useState('');
  const [debouncedCustomer, setDebouncedCustomer] = useState('');
  const [debouncedTicketNumber, setDebouncedTicketNumber] = useState('');
  const [processTypes, setProcessTypes] = useState<WorkFlowDefinationListDto[]>([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0, sent: 0 });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<ActionMode>('approve');

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) ?? null,
    [items, selectedId],
  );

  const selectedMeta = useMemo(
    () => (selectedItem ? resolveApprovalMeta(selectedItem) : null),
    [selectedItem],
  );

  const resolvedItems = useMemo(
    () =>
      items.map((item) => ({
        item,
        meta: resolveApprovalMeta(item),
      })),
    [items],
  );

  const kindCounts = useMemo(() => {
    const map: Partial<Record<ApprovalProcessKind, number>> = {};
    for (const entry of resolvedItems) {
      map[entry.meta.kind] = (map[entry.meta.kind] ?? 0) + 1;
    }
    return map;
  }, [resolvedItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return resolvedItems.filter(({ item, meta }) => {
      if (kindFilter !== 'all' && meta.kind !== kindFilter) return false;
      if (!q) return true;
      const haystack = [
        meta.displayTitle,
        meta.processName,
        meta.detailText,
        meta.stepName ?? '',
        item.approveUserNameSurname ?? '',
        item.shortId ?? '',
        item.ticketTitle ?? '',
        item.customerRefName ?? '',
        item.ticketNumber != null ? String(item.ticketNumber) : '',
        String(item.uniqNumber ?? item.workFlowItem?.workflowHead?.uniqNumber ?? ''),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [resolvedItems, search, kindFilter]);

  const loadHeadInfo = useCallback(async () => {
    try {
      const head = await fetchApprovalHeadInfo();
      setCounts({
        pending: head.pendingCount ?? 0,
        approved: head.approveCount ?? 0,
        rejected: head.rejectCount ?? 0,
        sent: head.sendCount ?? 0,
      });
    } catch {
      // sayaçlar opsiyonel
    }
  }, []);

  const loadItems = useCallback(
    async (
      nextStatus: ApproverStatus,
      nextPage: number,
      processId: string,
      customer: string,
      ticketNumber: string,
    ) => {
      setLoading(true);
      try {
        const result = await fetchApprovals(nextStatus, nextPage * PAGE_SIZE, PAGE_SIZE, {
          workFlowDefinationId: processId,
          customer,
          ticketNumber,
        });
        const list = sortByDate(result.approveItemsDtoList ?? []);
        setItems(list);
        setTotalCount(result.count ?? list.length);
        setSelectedId((prev) => {
          if (prev && list.some((item) => item.id === prev)) return prev;
          return list[0]?.id ?? null;
        });
      } catch {
        setItems([]);
        setTotalCount(0);
        setSelectedId(null);
        showAlert(t('common.error'), 'error');
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    void loadHeadInfo();
    void fetchWorkflowDefinitions()
      .then(setProcessTypes)
      .catch(() => setProcessTypes([]));
  }, [loadHeadInfo]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedCustomer(customerFilter);
      setDebouncedTicketNumber(ticketNumberFilter);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [customerFilter, ticketNumberFilter]);

  useEffect(() => {
    setPage(0);
  }, [debouncedCustomer, debouncedTicketNumber]);

  useEffect(() => {
    void loadItems(status, page, processFilter, debouncedCustomer, debouncedTicketNumber);
  }, [status, page, processFilter, debouncedCustomer, debouncedTicketNumber, loadItems]);

  const handleStatusChange = (next: ApproverStatus) => {
    setStatus(next);
    setPage(0);
  };

  const handleProcessChange = (value: string) => {
    setProcessFilter(value);
    setPage(0);
  };

  const handleClearFilters = () => {
    setSearch('');
    setProcessFilter('');
    setKindFilter('all');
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

  const handleAction = async (note: string, manDay?: number) => {
    if (!selectedItem) return;

    setActionLoading(true);
    try {
      const ctx = getContext();
      await continueWorkflow({
        approveItem: selectedItem.id,
        workFlowItemId: selectedItem.workflowItemId,
        userName: ctx.email,
        input: dialogMode === 'approve' ? 'yes' : 'no',
        note,
        numberManDay: manDay !== undefined ? String(manDay) : undefined,
      });

      showAlert(
        dialogMode === 'approve' ? t('inbox.approveSuccess') : t('inbox.rejectSuccess'),
        'success',
      );
      setDialogOpen(false);
      await loadHeadInfo();
      await loadItems(status, page, processFilter, debouncedCustomer, debouncedTicketNumber);
    } catch {
      showAlert(t('inbox.actionError'), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const openTicketInSupport = async (headId: string) => {
    const ticketId = await fetchTicketId(headId);
    if (!ticketId) return false;
    window.open(`/support#/support/my-tickets?ticket=${ticketId}`, '_blank', 'noopener,noreferrer');
    return true;
  };

  const openExternalDetail = async (headId: string) => {
    const url = await fetchOpenDetailUrl(headId);
    if (!url) return false;
    window.open(url, '_blank', 'noopener,noreferrer');
    return true;
  };

  const handleOpenSourceDetail = async () => {
    if (!selectedItem || !selectedMeta) return;
    const headId = getWorkflowHeadId(selectedItem);
    if (!headId) {
      showAlert(t('inbox.actionError'), 'error');
      return;
    }

    try {
      const strategy = selectedMeta.config.detailStrategy;
      if (strategy === 'ticket_detail' || strategy === 'effort_tab') {
        const opened = await openTicketInSupport(headId);
        if (opened) return;
        const fallback = await openExternalDetail(headId);
        if (!fallback) showAlert(t('inbox.actionError'), 'error');
        return;
      }

      const opened = await openExternalDetail(headId);
      if (!opened) {
        const ticketFallback = await openTicketInSupport(headId);
        if (!ticketFallback) showAlert(t('inbox.actionError'), 'error');
      }
    } catch {
      showAlert(t('inbox.actionError'), 'error');
    }
  };

  const handleRefresh = () => {
    void loadHeadInfo();
    void loadItems(status, page, processFilter, debouncedCustomer, debouncedTicketNumber);
  };

  const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const head = selectedItem?.workFlowItem?.workflowHead ?? selectedItem?.workFlowHead;
  const canAct =
    status === ApproverStatus.Pending && selectedItem?.approverStatus === ApproverStatus.Pending;
  const activeFilterCount = [
    processFilter !== '',
    kindFilter !== 'all',
    customerFilter.trim() !== '',
    ticketNumberFilter.trim() !== '',
    search.trim() !== '',
  ].filter(Boolean).length;

  const statusLabel =
    status === ApproverStatus.Pending
      ? t('inbox.pending')
      : status === ApproverStatus.Approve
        ? t('inbox.approved')
        : status === ApproverStatus.Reject
          ? t('inbox.rejected')
          : t('inbox.sent');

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
              const count =
                tab.status === ApproverStatus.Pending
                  ? counts.pending
                  : tab.status === ApproverStatus.Approve
                    ? counts.approved
                    : tab.status === ApproverStatus.Reject
                      ? counts.rejected
                      : counts.sent;
              const active = status === tab.status;
              return (
                <button
                  key={tab.status}
                  type="button"
                  className={`apr-status-tab apr-status-tab--${tab.tone}${active ? ' is-active' : ''}`}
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
              {t('inbox.processType')}
            </span>
            <select
              className="apr-select"
              value={processFilter}
              onChange={(e) => handleProcessChange(e.target.value)}
              aria-label={t('inbox.processType')}
            >
              <option value="">{t('inbox.allProcesses')}</option>
              {processTypes.map((pt) => (
                <option key={pt.id} value={pt.id}>
                  {pt.workflowName ?? pt.id}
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
            className={`apr-kind-chip${kindFilter === 'all' ? ' is-active' : ''}`}
            aria-pressed={kindFilter === 'all'}
            onClick={() => setKindFilter('all')}
          >
            {t('inbox.allKinds')}
            <span className="apr-kind-chip__count">{resolvedItems.length}</span>
          </button>
          {PROCESS_KIND_ORDER.map((kind) => {
            const config = APPROVAL_TYPE_CONFIGS[kind];
            const count = kindCounts[kind] ?? 0;
            if (count === 0 && kindFilter !== kind) return null;
            return (
              <button
                key={kind}
                type="button"
                className={`apr-kind-chip ${config.toneClass}${kindFilter === kind ? ' is-active' : ''}`}
                aria-pressed={kindFilter === kind}
                onClick={() => setKindFilter(kind)}
              >
                <Icon name={KIND_ICONS[kind]} size={12} />
                {t(config.shortLabelKey)}
                <span className="apr-kind-chip__count">{count}</span>
              </button>
            );
          })}
        </div>
      </div>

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
              filteredItems.map(({ item, meta }) => {
                const itemHead = item.workFlowItem?.workflowHead ?? item.workFlowHead;
                const requester = itemHead?.createUser?.trim() || '—';
                const uniq = itemHead?.uniqNumber ?? item.uniqNumber;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`apr-list-item${selectedId === item.id ? ' is-selected' : ''}`}
                    onClick={() => setSelectedId(item.id)}
                    aria-pressed={selectedId === item.id}
                  >
                    <div className="apr-list-item__top">
                      <span className={`apr-kind-badge ${meta.config.toneClass}`}>
                        <span className="apr-kind-badge__dot" aria-hidden />
                        {t(meta.config.shortLabelKey)}
                      </span>
                      <StatusTag status={item.approverStatus} />
                    </div>

                    <div className="apr-list-item__title">{meta.displayTitle}</div>

                    <div className="apr-list-item__ids">
                      {uniq != null && <span className="apr-mono-chip">#{uniq}</span>}
                      {meta.hasTicket && (
                        <span className="apr-mono-chip apr-mono-chip--muted">
                          {t('detail.ticketNo')} #{item.ticketNumber}
                        </span>
                      )}
                      {item.isMsp && (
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
                      {item.customerRefName?.trim() && (
                        <span>
                          <Icon name="building" size={12} />
                          {item.customerRefName}
                        </span>
                      )}
                      <span>
                        <Icon name="clock" size={12} />
                        {formatDateTime(item.createdDate)}
                      </span>
                      {meta.waitingDays !== null && status === ApproverStatus.Pending && (
                        <span className={`apr-wait-badge ${getWaitingDaysToneClass(meta.waitingDays)}`}>
                          {meta.waitingDays === 0
                            ? t('common.today')
                            : t('common.daysWaiting', { days: meta.waitingDays })}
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
          {!selectedItem || !selectedMeta ? (
            <div className="apr-detail-empty">
              <Icon name="inbox" />
              <p>{t('common.selectItem')}</p>
            </div>
          ) : (
            <div className="apr-detail">
              <header className="apr-detail__header">
                <div className="apr-detail__header-main">
                  <div className="apr-detail__badges">
                    <span className={`apr-kind-badge ${selectedMeta.config.toneClass}`}>
                      <span className="apr-kind-badge__dot" aria-hidden />
                      {t(selectedMeta.config.labelKey)}
                    </span>
                    <StatusTag status={selectedItem.approverStatus} />
                    {selectedMeta.waitingDays !== null && (
                      <span
                        className={`apr-wait-badge ${getWaitingDaysToneClass(selectedMeta.waitingDays)}`}
                      >
                        <Icon name="clock" size={12} />
                        {selectedMeta.waitingDays === 0
                          ? t('common.today')
                          : t('common.daysWaiting', { days: selectedMeta.waitingDays })}
                      </span>
                    )}
                  </div>
                  <h2>{selectedMeta.displayTitle}</h2>
                  <div className="apr-detail__header-sub">
                    {selectedMeta.processName}
                    {selectedMeta.stepName ? ` · ${selectedMeta.stepName}` : ''}
                    {selectedItem.shortId ? ` · #${selectedItem.shortId}` : ''}
                  </div>
                </div>
                <div className="apr-detail__header-people">
                  <div className="apr-person">
                    <span className="apr-avatar" aria-hidden>
                      {getInitials(head?.createUser)}
                    </span>
                    <div>
                      <div className="apr-person__label">{t('detail.requester')}</div>
                      <div className="apr-person__name">{head?.createUser ?? '—'}</div>
                    </div>
                  </div>
                  <div className="apr-person">
                    <span className="apr-avatar apr-avatar--accent" aria-hidden>
                      {getInitials(selectedItem.approveUserNameSurname)}
                    </span>
                    <div>
                      <div className="apr-person__label">{t('detail.approver')}</div>
                      <div className="apr-person__name">
                        {selectedItem.approveUserNameSurname ?? '—'}
                      </div>
                    </div>
                  </div>
                </div>
              </header>

              {selectedItem.isMsp && (
                <div className="apr-msp-banner apr-msp-banner--inline" role="status">
                  <Icon name="shield" size={15} />
                  <strong>{t('dialog.mspBanner')}</strong>
                  {selectedItem.customerRefName?.trim() && (
                    <span>{selectedItem.customerRefName}</span>
                  )}
                  {selectedItem.mspClientId?.trim() && (
                    <code>Client ID: {selectedItem.mspClientId}</code>
                  )}
                </div>
              )}

              <div className="apr-detail__body">
                <div className="apr-card">
                  <div className="apr-card__title">{t('detail.summary')}</div>
                  <div className="apr-card__body">
                    <DetailRow label={t('detail.requestNo')}>
                      {head?.uniqNumber ?? selectedItem.uniqNumber ?? '—'}
                    </DetailRow>
                    {selectedMeta.hasTicket && (
                      <DetailRow label={t('detail.ticketNo')}>
                        #{selectedItem.ticketNumber}
                      </DetailRow>
                    )}
                    <DetailRow label={t('detail.processKind')}>
                      <span className={`apr-kind-badge ${selectedMeta.config.toneClass}`}>
                        <span className="apr-kind-badge__dot" aria-hidden />
                        {t(selectedMeta.config.labelKey)}
                      </span>
                    </DetailRow>
                    <DetailRow label={t('detail.process')}>{selectedMeta.processName}</DetailRow>
                    <DetailRow label={t('detail.step')}>
                      {selectedMeta.stepName ?? '—'}
                    </DetailRow>
                    {selectedItem.customerRefName?.trim() && (
                      <DetailRow label={t('detail.customer')}>
                        {selectedItem.customerRefName}
                      </DetailRow>
                    )}
                    <DetailRow label={t('detail.created')}>
                      {formatDateTime(head?.createdDate ?? selectedItem.createdDate)}
                    </DetailRow>
                    <DetailRow label={t('detail.updated')}>
                      {formatDateTime(selectedItem.updatedDate)}
                    </DetailRow>
                    {selectedMeta.detailText !== '—' && (
                      <DetailRow label={t('detail.info')}>{selectedMeta.detailText}</DetailRow>
                    )}
                  </div>
                </div>

                <div className="apr-card apr-history-card">
                  <div className="apr-card__title">{t('inbox.history')}</div>
                  <div className="apr-card__body">
                    <ApprovalHistory workFlowHeadId={getWorkflowHeadId(selectedItem)} />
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
                  {t(selectedMeta.config.detailActionKey)}
                </button>
                {canAct && (
                  <>
                    <span className="apr-footer-spacer" />
                    <button
                      type="button"
                      className="apr-btn apr-btn--danger"
                      onClick={() => openActionDialog('reject')}
                      disabled={actionLoading}
                    >
                      <Icon name="close" size={14} />
                      {t('common.reject')}
                    </button>
                    <button
                      type="button"
                      className="apr-btn apr-btn--success"
                      onClick={() => openActionDialog('approve')}
                      disabled={actionLoading}
                    >
                      <Icon name="check" size={14} />
                      {t('common.confirm')}
                    </button>
                  </>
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
