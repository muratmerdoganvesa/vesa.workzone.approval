import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActionDialog, type ActionMode } from '../components/ActionDialog';
import {
  ApprovalHistory,
  getItemProcessName,
  getItemTitle,
  getWorkflowHeadId,
} from '../components/ApprovalHistory';
import { Icon } from '../components/Icon';
import { DetailRow, EmptyState, Kpi, Spinner, StatusTag } from '../components/ui';
import { formatDateTime, t } from '../i18n';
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
  { status: ApproverStatus.Pending, labelKey: 'inbox.pending', tone: { fg: 'var(--apr-orange)', bg: 'var(--apr-orange-soft)' } },
  { status: ApproverStatus.Approve, labelKey: 'inbox.approved', tone: { fg: 'var(--apr-green)', bg: 'var(--apr-green-soft)' } },
  { status: ApproverStatus.Reject, labelKey: 'inbox.rejected', tone: { fg: 'var(--apr-red)', bg: 'var(--apr-red-soft)' } },
  { status: ApproverStatus.Send, labelKey: 'inbox.sent', tone: { fg: 'var(--apr-blue)', bg: 'var(--apr-blue-soft)' } },
] as const;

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
  const [processTypes, setProcessTypes] = useState<WorkFlowDefinationListDto[]>([]);
  const [counts, setCounts] = useState({ pending: 0, approved: 0, rejected: 0, sent: 0 });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<ActionMode>('approve');

  const selectedItem = useMemo(
    () => items.find((item) => item.id === selectedId) ?? null,
    [items, selectedId],
  );

  const filteredItems = useMemo(() => {
    if (!search.trim()) return items;
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const title = getItemTitle(item).toLowerCase();
      const process = getItemProcessName(item).toLowerCase();
      const approver = (item.approveUserNameSurname ?? '').toLowerCase();
      const shortId = (item.shortId ?? '').toLowerCase();
      return title.includes(q) || process.includes(q) || approver.includes(q) || shortId.includes(q);
    });
  }, [items, search]);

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

  const loadItems = useCallback(async (nextStatus: ApproverStatus, nextPage: number, processId: string) => {
    setLoading(true);
    try {
      const result = await fetchApprovals(nextStatus, nextPage * PAGE_SIZE, PAGE_SIZE, processId);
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
  }, []);

  useEffect(() => {
    void loadHeadInfo();
    void fetchWorkflowDefinitions()
      .then(setProcessTypes)
      .catch(() => setProcessTypes([]));
  }, [loadHeadInfo]);

  useEffect(() => {
    void loadItems(status, page, processFilter);
  }, [status, page, processFilter, loadItems]);

  const handleStatusChange = (next: ApproverStatus) => {
    setStatus(next);
    setPage(0);
  };

  const handleProcessChange = (value: string) => {
    setProcessFilter(value);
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
      await loadItems(status, page, processFilter);
    } catch {
      showAlert(t('inbox.actionError'), 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenTicket = async () => {
    const headId = selectedItem ? getWorkflowHeadId(selectedItem) : undefined;
    if (!headId) return;
    try {
      const ticketId = await fetchTicketId(headId);
      if (ticketId) {
        window.open(`/support#/support/my-tickets?ticket=${ticketId}`, '_blank');
      }
    } catch {
      showAlert(t('inbox.actionError'), 'error');
    }
  };

  const handleOpenDetail = async () => {
    const headId = selectedItem ? getWorkflowHeadId(selectedItem) : undefined;
    if (!headId) return;
    try {
      const url = await fetchOpenDetailUrl(headId);
      if (url) window.open(url, '_blank');
    } catch {
      showAlert(t('inbox.actionError'), 'error');
    }
  };

  const pageCount = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const head = selectedItem?.workFlowItem?.workflowHead ?? selectedItem?.workFlowHead;
  const canAct = status === ApproverStatus.Pending && selectedItem?.approverStatus === ApproverStatus.Pending;

  return (
    <>
      <div className="apr-toolbar">
        <div className="apr-kpi-row">
          {STATUS_TABS.map((tab) => {
            const count =
              tab.status === ApproverStatus.Pending
                ? counts.pending
                : tab.status === ApproverStatus.Approve
                  ? counts.approved
                  : tab.status === ApproverStatus.Reject
                    ? counts.rejected
                    : counts.sent;
            return (
              <Kpi
                key={tab.status}
                value={String(count)}
                label={t(tab.labelKey)}
                tone={tab.tone}
                active={status === tab.status}
                onClick={() => handleStatusChange(tab.status)}
              />
            );
          })}
        </div>

        <div className="apr-toolbar__filters">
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

          <div className="apr-search">
            <Icon name="search" size={15} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('common.search')}
            />
          </div>
        </div>
      </div>

      <div className="apr-split">
        <aside className="apr-list-panel">
          <div className="apr-list-panel__header">
            {t(`inbox.${status === ApproverStatus.Pending ? 'pending' : status === ApproverStatus.Approve ? 'approved' : status === ApproverStatus.Reject ? 'rejected' : 'sent'}`)}
            {' · '}
            {t('inbox.subtitle', { count: filteredItems.length })}
          </div>

          <div className="apr-list">
            {loading ? (
              <Spinner />
            ) : filteredItems.length === 0 ? (
              <EmptyState />
            ) : (
              filteredItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`apr-list-item${selectedId === item.id ? ' is-selected' : ''}`}
                  onClick={() => setSelectedId(item.id)}
                >
                  <div className="apr-list-item__top">
                    <span className="apr-list-item__title">{getItemTitle(item)}</span>
                    <StatusTag status={item.approverStatus} />
                  </div>
                  <div className="apr-list-item__meta">
                    <span>
                      <Icon name="workflow" size={12} />
                      {getItemProcessName(item)}
                    </span>
                    {item.shortId && <span>#{item.shortId}</span>}
                    <span>
                      <Icon name="clock" size={12} />
                      {formatDateTime(item.createdDate)}
                    </span>
                  </div>
                </button>
              ))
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
                <h2>{getItemTitle(selectedItem)}</h2>
                <div className="apr-detail__header-sub">
                  {getItemProcessName(selectedItem)}
                  {selectedItem.shortId ? ` · #${selectedItem.shortId}` : ''}
                </div>
              </header>

              <div className="apr-detail__body">
                <div className="apr-card">
                  <div className="apr-card__title">{t('detail.info')}</div>
                  <div className="apr-card__body">
                    <DetailRow label={t('detail.requestNo')}>
                      {head?.uniqNumber ?? selectedItem.uniqNumber ?? '—'}
                    </DetailRow>
                    <DetailRow label={t('detail.process')}>{getItemProcessName(selectedItem)}</DetailRow>
                    <DetailRow label={t('detail.step')}>
                      {selectedItem.workFlowItem?.nodeName ?? head?.currentNodeName ?? '—'}
                    </DetailRow>
                    <DetailRow label={t('detail.requester')}>
                      {head?.createUser ?? '—'}
                    </DetailRow>
                    <DetailRow label={t('detail.approver')}>
                      {selectedItem.approveUserNameSurname ?? '—'}
                    </DetailRow>
                    <DetailRow label={t('detail.status')}>
                      <StatusTag status={selectedItem.approverStatus} />
                    </DetailRow>
                    <DetailRow label={t('detail.created')}>
                      {formatDateTime(head?.createdDate ?? selectedItem.createdDate)}
                    </DetailRow>
                    <DetailRow label={t('detail.updated')}>
                      {formatDateTime(selectedItem.updatedDate)}
                    </DetailRow>
                    {head?.workFlowInfo && (
                      <DetailRow label={t('detail.info')}>{head.workFlowInfo}</DetailRow>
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
                <button type="button" className="apr-btn" onClick={() => void handleOpenTicket()}>
                  <Icon name="external" size={14} />
                  {t('inbox.openTicket')}
                </button>
                <button type="button" className="apr-btn" onClick={() => void handleOpenDetail()}>
                  <Icon name="external" size={14} />
                  {t('inbox.openDetail')}
                </button>
                {canAct && (
                  <>
                    <span style={{ flex: 1 }} />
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
        loading={actionLoading}
        onClose={() => setDialogOpen(false)}
        onConfirm={(note, manDay) => void handleAction(note, manDay)}
      />
    </>
  );
}
