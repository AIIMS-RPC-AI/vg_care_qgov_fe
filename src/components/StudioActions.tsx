import { useMutation, useQuery } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import Page from "@/components/Page";
import { Button } from "@/components/ui/button";
import { API } from "@/utils/api";

/**
 * Structural mirror of the host's `QuestionnaireStudioActions` props.
 * Plugins are separate builds, so `care_fe` types cannot be imported.
 * Verify against `care_fe/src/pluginTypes.ts`.
 */
interface Props {
  questionnaireId: string;
  status: "draft" | "active" | "retired";
  internalRevision: number;
  dirty: boolean;
  isSaving: boolean;
  saveButton: ReactNode;
  submitBody: (submit: (body: unknown) => void | Promise<void>) => void;
  onSubmitted: () => void;
}

/**
 * Takes the place of the studio's Save button.
 * - Live questionnaire, user cannot publish: "Submit for approval" (a change request, no PUT).
 * - Draft, user can publish: Save plus "Publish".
 * - Ungoverned (personal) form, or anything else: the host's Save.
 */
function StudioActionsInner({
  questionnaireId,
  status,
  internalRevision,
  dirty,
  isSaving,
  saveButton,
  submitBody,
  onSubmitted,
}: Props) {
  const { t } = useTranslation();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const capabilities = useQuery({
    queryKey: ["vg_care_qgov", "capabilities", questionnaireId],
    queryFn: () => API.capabilities(questionnaireId),
    staleTime: 60_000,
  });
  const canPublish = capabilities.data?.can_publish ?? false;

  const submit = useMutation({
    mutationFn: (body: unknown) =>
      API.submit({
        questionnaire: questionnaireId,
        proposed: body,
        base_revision: internalRevision,
      }),
  });
  const publish = useMutation({
    mutationFn: () => API.publish(questionnaireId),
    // ponytail: reload instead of invalidating the host's query keys, which a plugin cannot import.
    onSuccess: () => window.location.reload(),
    onError: (e: Error) => setError(e.message),
  });

  // Personal forms are outside governance: the host's Save, as for any ungoverned form.
  if (capabilities.data && !capabilities.data.governed)
    return <>{saveButton}</>;

  if (status === "active" && !capabilities.isError && !canPublish) {
    const onClick = () => {
      setError(null);
      setMessage(null);
      submitBody(async (body) => {
        try {
          await submit.mutateAsync(body);
          setMessage(t("qgov__submitted"));
          onSubmitted();
        } catch (e) {
          setError(e instanceof Error ? e.message : t("qgov__error"));
        }
      });
    };
    return (
      <>
        {error && (
          <span role="alert" className="max-w-xs text-xs text-red-600">
            {error}
          </span>
        )}
        {message && (
          <span role="status" className="max-w-xs text-xs text-gray-600">
            {message}
          </span>
        )}
        <Button
          type="button"
          onClick={onClick}
          disabled={
            !dirty ||
            isSaving ||
            submit.isPending ||
            (capabilities.isLoading && !capabilities.data)
          }
        >
          {t("qgov__submit_for_approval")}
        </Button>
      </>
    );
  }

  return (
    <>
      {error && (
        <span role="alert" className="max-w-xs text-xs text-red-600">
          {error}
        </span>
      )}
      {saveButton}
      {status === "draft" && canPublish && (
        <Button
          type="button"
          variant="outline_primary"
          // Publishing makes the saved draft live: unsaved edits would be left behind.
          disabled={dirty || isSaving || publish.isPending}
          title={dirty ? t("qgov__save_before_publish") : undefined}
          onClick={() => {
            setError(null);
            publish.mutate();
          }}
        >
          {t("qgov__publish")}
        </Button>
      )}
    </>
  );
}

export default function StudioActions(props: Props) {
  return (
    <Page>
      <StudioActionsInner {...props} />
    </Page>
  );
}
