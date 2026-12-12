import { getApiClient } from './apiClient';
import type {
  ApproveHeadInfo,
  ApproveItemsDtoResult,
  ApproverStatus,
  WorkFlowContiuneApiDto,
  WorkFlowDefinationListDto,
  WorkFlowItemDtoWithApproveItems,
} from './types';

export async function fetchApprovalHeadInfo(): Promise<ApproveHeadInfo> {
  return getApiClient().get<ApproveHeadInfo>('/api/ApproveItems/All');
}

export interface FetchApprovalsOptions {
  workFlowDefinationId?: string;
  createUser?: string;
  customer?: string;
  ticketNumber?: string;
}

export async function fetchApprovals(
  status: ApproverStatus,
  skip = 0,
  top = 50,
  workFlowDefinationIdOrOptions: string | FetchApprovalsOptions = '',
  createUser = '',
): Promise<ApproveItemsDtoResult> {
  const options: FetchApprovalsOptions =
    typeof workFlowDefinationIdOrOptions === 'string'
      ? { workFlowDefinationId: workFlowDefinationIdOrOptions, createUser }
      : workFlowDefinationIdOrOptions;

  const params = new URLSearchParams({
    type: String(status),
    skip: String(skip),
    top: String(top),
    WorkFlowDefinationId: options.workFlowDefinationId ?? '',
    createUser: options.createUser ?? '',
  });

  if (options.customer?.trim()) {
    params.set('customer', options.customer.trim());
  }
  if (options.ticketNumber?.trim()) {
    params.set('ticketNumber', options.ticketNumber.trim());
  }

  return getApiClient().get<ApproveItemsDtoResult>(`/api/ApproveItems/GetApproves?${params}`);
}

export async function fetchWorkflowDefinitions(): Promise<WorkFlowDefinationListDto[]> {
  return getApiClient().get<WorkFlowDefinationListDto[]>('/api/WorkFlowDefination');
}

export async function continueWorkflow(dto: WorkFlowContiuneApiDto): Promise<void> {
  await getApiClient().post('/api/WorkFlow/Contiune', dto);
}

export async function fetchApprovalHistory(workFlowHeadId: string): Promise<WorkFlowItemDtoWithApproveItems[]> {
  return getApiClient().get<WorkFlowItemDtoWithApproveItems[]>(
    `/api/WorkFlowItem/GetApproveItems/${workFlowHeadId}`,
  );
}

export async function fetchTicketId(workflowHeadId: string): Promise<string> {
  const params = new URLSearchParams({ workflowHeadId });
  return getApiClient().get<string>(`/api/ApproveItems/GetTicketId?${params}`);
}

export async function fetchOpenDetailUrl(workFlowId: string): Promise<string> {
  const params = new URLSearchParams({ workFlowId });
  return getApiClient().get<string>(`/api/ApproveItems/GetOpenDetail?${params}`);
}

export async function fetchPendingCount(): Promise<number> {
  return getApiClient().get<number>('/api/ApproveItems/GetPendingCount');
}
