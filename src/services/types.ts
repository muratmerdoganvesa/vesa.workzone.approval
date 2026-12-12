/** Onay durumu — vesa.core.Models.ApproverStatus ile uyumlu */
export enum ApproverStatus {
  Pending = 0,
  Approve = 1,
  Reject = 2,
  Send = 3,
}

export interface WorkFlowDefinationListDto {
  id: string;
  workflowName?: string;
  defination?: string;
  isActive?: boolean;
  revision?: number;
}

export interface WorkFlowHeadDto {
  id?: string;
  workflowName?: string;
  currentNodeId?: string;
  currentNodeName?: string;
  workFlowStatus?: number;
  createUser?: string;
  workFlowDefinationId?: string;
  workFlowInfo?: string;
  uniqNumber?: number;
  createdDate?: string;
  workFlowDefination?: {
    workflowName?: string;
  };
}

export interface WorkFlowItemDto {
  workflowHead?: WorkFlowHeadDto;
  nodeId?: string;
  nodeName?: string;
  nodeType?: string;
  nodeDescription?: string;
  workFlowNodeStatus?: number;
}

export interface ApproveItemsDto {
  id: string;
  workflowItemId: string;
  shortId?: string;
  shortWorkflowItemId?: string;
  approveUser?: string;
  approvedUser_Runtime?: string;
  approvedUser_RuntimeNote?: string;
  approvedUser_RuntimeNumberManDay?: string;
  approveUserNameSurname?: string;
  approvedUser_RuntimeNameSurname?: string;
  approverStatus: ApproverStatus;
  workFlowItem?: WorkFlowItemDto;
  createdDate?: string;
  updatedDate?: string;
  uniqNumber?: number;
  workFlowHead?: WorkFlowHeadDto;
  /** Support talep başlığı — Support Server ApproveItems DTO */
  ticketTitle?: string | null;
  ticketNumber?: number | null;
  isMsp?: boolean | null;
  mspClientId?: string | null;
  customerRefName?: string | null;
}

export interface ApproveHeadInfo {
  pendingCount?: number;
  rejectCount?: number;
  approveCount?: number;
  sendCount?: number;
  items?: ApproveItemsDto[];
}

export interface ApproveItemsDtoResult {
  count?: number;
  approveItemsDtoList?: ApproveItemsDto[];
}

export interface WorkFlowContiuneApiDto {
  approveItem: string;
  workFlowItemId: string;
  userName?: string;
  input?: 'yes' | 'no';
  note?: string;
  numberManDay?: string;
}

export interface WorkFlowItemDtoWithApproveItems {
  nodeId?: string;
  nodeName?: string;
  nodeType?: string;
  nodeDescription?: string;
  workFlowNodeStatus?: number;
  approveItems?: ApproveItemsDto[];
}
