const STAFF_TOKEN_KEY = "care_access_token";
const BASE_PATH = "/api/vg_care_qgov";

export type ChangeRequestStatus =
  "pending" | "approved" | "rejected" | "withdrawn" | "superseded";

export const STATUSES: ChangeRequestStatus[] = [
  "pending",
  "approved",
  "rejected",
  "withdrawn",
  "superseded",
];

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

/** DRF errors are `{detail}`; CARE validation errors are `{errors: [{msg}]}`. */
function readErrorMessage(status: number, data: unknown): string {
  const body = data as {
    detail?: unknown;
    errors?: { msg?: unknown }[];
  } | null;
  if (typeof body?.detail === "string") return body.detail;
  const msg = body?.errors?.[0]?.msg;
  return typeof msg === "string" ? msg : `Request failed with status ${status}`;
}

async function request<T>(
  path: string,
  method: "GET" | "POST" = "GET",
  body?: unknown,
  query?: Record<string, string | number | undefined>,
): Promise<T> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined) search.append(key, String(value));
  }
  const qs = search.toString();
  const token = localStorage.getItem(STAFF_TOKEN_KEY);
  const response = await fetch(
    `${window.CARE_API_URL}${path}${qs ? `?${qs}` : ""}`,
    {
      method,
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
  );
  // Text first so empty bodies do not throw.
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (!response.ok) {
    throw new ApiError(
      response.status,
      readErrorMessage(response.status, data),
    );
  }
  return data as T;
}

export interface UserRef {
  id: string;
  username: string;
  first_name: string;
  last_name: string;
}

export interface QuestionBrief {
  link_id: string;
  text: string | null;
  type: string | null;
}

export interface FieldChange {
  from: unknown;
  to: unknown;
}

export interface QuestionnaireDiff {
  fields: Record<string, FieldChange>;
  questions: {
    added: QuestionBrief[];
    removed: QuestionBrief[];
    changed: {
      link_id: string;
      text: string | null;
      fields: Record<string, FieldChange>;
    }[];
    reordered: boolean;
  };
}

export interface ChangeRequest {
  id: string;
  questionnaire: string;
  questionnaire_title: string;
  facility: string;
  status: ChangeRequestStatus;
  base_revision: number;
  current_revision: number;
  requested_by: UserRef;
  reviewed_by: UserRef | null;
  review_comment: string;
  reviewed_at: string | null;
  created_date: string;
  modified_date: string;
}

export interface ChangeRequestDetail extends ChangeRequest {
  diff: QuestionnaireDiff;
  can: { approve: boolean; reject: boolean; withdraw: boolean };
}

export interface Capabilities {
  governed: boolean;
  can_edit: boolean;
  can_publish: boolean;
}

export const API = {
  list: (
    facility: string,
    status: ChangeRequestStatus,
    limit: number,
    offset: number,
  ) =>
    request<{ count: number; results: ChangeRequest[] }>(
      `${BASE_PATH}/change-requests/`,
      "GET",
      undefined,
      { facility, status, limit, offset },
    ),
  get: (id: string) =>
    request<ChangeRequestDetail>(`${BASE_PATH}/change-requests/${id}/`),
  /** `proposed` is the exact PUT body the studio would have sent. */
  submit: (body: {
    questionnaire: string;
    proposed: unknown;
    base_revision: number;
  }) =>
    request<ChangeRequestDetail>(`${BASE_PATH}/change-requests/`, "POST", body),
  review: (id: string, action: "approve" | "reject", comment: string) =>
    request<ChangeRequestDetail>(
      `${BASE_PATH}/change-requests/${id}/${action}/`,
      "POST",
      { comment },
    ),
  withdraw: (id: string) =>
    request<ChangeRequestDetail>(
      `${BASE_PATH}/change-requests/${id}/withdraw/`,
      "POST",
      {},
    ),
  capabilities: (questionnaireId: string) =>
    request<Capabilities>(
      `${BASE_PATH}/questionnaires/${questionnaireId}/capabilities/`,
    ),
  publish: (questionnaireId: string) =>
    request<{ id: string; status: string }>(
      `${BASE_PATH}/questionnaires/${questionnaireId}/publish/`,
      "POST",
      {},
    ),
};
