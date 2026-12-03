import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  API,
  type ChangeRequest,
  type ChangeRequestStatus,
  type FieldChange,
  STATUSES,
} from "@/utils/api";
import { formatValue, summarizeDiff } from "@/utils/diff";
import { formatDateTime, personName } from "@/utils/format";

const PAGE_SIZE = 20;

function FieldChanges({ fields }: { fields: Record<string, FieldChange> }) {
  return (
    <ul className="grid gap-1 text-sm">
      {Object.entries(fields).map(([name, change]) => (
        <li key={name} className="break-words">
          <span className="font-mono text-xs">{name}</span>:{" "}
          <span className="text-red-700 line-through">
            {formatValue(change.from)}
          </span>{" "}
          <span className="text-primary-800">{formatValue(change.to)}</span>
        </li>
      ))}
    </ul>
  );
}

function DiffView({ id }: { id: string }) {
  const { t } = useTranslation();
  const { data } = useQuery({
    queryKey: ["vg_care_qgov", "detail", id],
    queryFn: () => API.get(id),
  });
  if (!data) return <p role="status">{t("qgov__loading")}</p>;
  const { diff } = data;
  const summary = summarizeDiff(diff);
  return (
    <div className="grid gap-3">
      <p className="text-sm text-gray-600">
        {summary.empty
          ? t("qgov__diff_empty")
          : t("qgov__diff_summary", {
              fields: summary.fields,
              added: summary.added,
              removed: summary.removed,
              changed: summary.changed,
            })}
      </p>
      {summary.fields > 0 && <FieldChanges fields={diff.fields} />}
      {diff.questions.added.map((q) => (
        <p key={`a-${q.link_id}`} className="text-sm text-primary-800">
          + {q.link_id}: {formatValue(q.text)} ({q.type})
        </p>
      ))}
      {diff.questions.removed.map((q) => (
        <p key={`r-${q.link_id}`} className="text-sm text-red-700">
          - {q.link_id}: {formatValue(q.text)} ({q.type})
        </p>
      ))}
      {diff.questions.changed.map((q) => (
        <div key={`c-${q.link_id}`} className="grid gap-1">
          <p className="text-sm font-medium">
            ~ {q.link_id}: {formatValue(q.text)}
          </p>
          <div className="pl-3">
            <FieldChanges fields={q.fields} />
          </div>
        </div>
      ))}
      {diff.questions.reordered && (
        <p className="text-sm text-gray-600">{t("qgov__reordered")}</p>
      )}
      {data.status === "pending" &&
        data.base_revision !== data.current_revision && (
          <p role="alert" className="text-sm text-red-600">
            {t("qgov__stale")}
          </p>
        )}
    </div>
  );
}

const reviewSchema = z.object({ comment: z.string().max(2000) });
type ReviewValues = z.infer<typeof reviewSchema>;

function ReviewForm({ id, onDone }: { id: string; onDone: () => void }) {
  const { t } = useTranslation();
  const { data } = useQuery({
    queryKey: ["vg_care_qgov", "detail", id],
    queryFn: () => API.get(id),
  });
  const [error, setError] = useState<string | null>(null);
  const {
    register,
    getValues,
    setError: setFieldError,
  } = useForm<ReviewValues>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { comment: "" },
  });
  const act = useMutation({
    mutationFn: (variables: {
      action: "approve" | "reject" | "withdraw";
      comment: string;
    }) =>
      variables.action === "withdraw"
        ? API.withdraw(id)
        : API.review(id, variables.action, variables.comment),
    onSuccess: onDone,
    onError: (e: Error) => setError(e.message),
  });
  if (!data) return null;
  const { can } = data;
  if (!can.approve && !can.reject && !can.withdraw) return null;

  const run = (action: "approve" | "reject" | "withdraw") => {
    setError(null);
    const comment = getValues("comment").trim();
    if (action === "reject" && !comment) {
      setFieldError("comment", { message: t("qgov__comment_required") });
      setError(t("qgov__comment_required"));
      return;
    }
    act.mutate({ action, comment });
  };

  return (
    <div className="grid gap-2">
      {(can.approve || can.reject) && (
        <label className="grid gap-1 text-sm">
          {t("qgov__comment")}
          <textarea
            className="min-h-16 rounded-md border border-gray-400 p-2 text-sm"
            {...register("comment")}
          />
        </label>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {can.approve && (
          <Button
            size="sm"
            disabled={act.isPending}
            onClick={() => run("approve")}
          >
            {t("qgov__approve")}
          </Button>
        )}
        {can.reject && (
          <Button
            size="sm"
            variant="destructive"
            disabled={act.isPending}
            onClick={() => run("reject")}
          >
            {t("qgov__reject")}
          </Button>
        )}
        {can.withdraw && (
          <Button
            size="sm"
            variant="outline"
            disabled={act.isPending}
            onClick={() => run("withdraw")}
          >
            {t("qgov__withdraw")}
          </Button>
        )}
      </div>
    </div>
  );
}

function Row({
  item,
  open,
  onToggle,
  onChanged,
}: {
  item: ChangeRequest;
  open: boolean;
  onToggle: () => void;
  onChanged: () => void;
}) {
  const { t, i18n } = useTranslation();
  return (
    <li className="grid gap-3 rounded-md border p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <button
          type="button"
          className="text-left font-medium underline"
          aria-expanded={open}
          onClick={onToggle}
        >
          {item.questionnaire_title}
        </button>
        <span className="text-xs text-gray-600">
          {t(`qgov__status__${item.status}`)}
        </span>
      </div>
      <p className="text-xs text-gray-600">
        {t("qgov__requested_by", {
          name: personName(item.requested_by),
          date: formatDateTime(item.created_date, i18n.language),
        })}
        {item.reviewed_by &&
          ` · ${t("qgov__reviewed_by", { name: personName(item.reviewed_by) })}`}
      </p>
      {item.review_comment && (
        <p className="text-sm">&ldquo;{item.review_comment}&rdquo;</p>
      )}
      {open && (
        <>
          <DiffView id={item.id} />
          <ReviewForm id={item.id} onDone={onChanged} />
        </>
      )}
    </li>
  );
}

/** Change requests the user submitted, plus those they can approve. */
export default function ChangeRequests({ facilityId }: { facilityId: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<ChangeRequestStatus>("pending");
  const [page, setPage] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const { data, isLoading, isError } = useQuery({
    queryKey: ["vg_care_qgov", "list", facilityId, status, page],
    queryFn: () => API.list(facilityId, status, PAGE_SIZE, page * PAGE_SIZE),
  });
  const count = data?.count ?? 0;

  return (
    <div className="mx-auto grid max-w-4xl gap-4 p-4">
      <h1 className="text-xl font-semibold">{t("qgov__title")}</h1>
      <div className="flex flex-wrap gap-2" role="tablist">
        {STATUSES.map((s) => (
          <Button
            key={s}
            role="tab"
            aria-selected={s === status}
            size="sm"
            variant={s === status ? "primary" : "outline"}
            onClick={() => {
              setStatus(s);
              setPage(0);
              setOpenId(null);
            }}
          >
            {t(`qgov__status__${s}`)}
          </Button>
        ))}
      </div>
      {isLoading && <p role="status">{t("qgov__loading")}</p>}
      {isError && (
        <p role="alert" className="text-sm text-red-600">
          {t("qgov__error")}
        </p>
      )}
      {data && data.results.length === 0 && (
        <p className="text-sm text-gray-600">{t("qgov__empty")}</p>
      )}
      <ul className="grid gap-3">
        {data?.results.map((item) => (
          <Row
            key={item.id}
            item={item}
            open={openId === item.id}
            onToggle={() => setOpenId(openId === item.id ? null : item.id)}
            onChanged={() => {
              void queryClient.invalidateQueries({
                queryKey: ["vg_care_qgov"],
              });
            }}
          />
        ))}
      </ul>
      {count > PAGE_SIZE && (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            {t("qgov__previous")}
          </Button>
          <span className="text-sm">
            {t("qgov__page", {
              page: page + 1,
              pages: Math.ceil(count / PAGE_SIZE),
            })}
          </span>
          <Button
            size="sm"
            variant="outline"
            disabled={(page + 1) * PAGE_SIZE >= count}
            onClick={() => setPage(page + 1)}
          >
            {t("qgov__next")}
          </Button>
        </div>
      )}
    </div>
  );
}
