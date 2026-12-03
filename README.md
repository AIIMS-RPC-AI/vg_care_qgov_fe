# vg_care_qgov_fe

Frontend for the `vg_care_qgov` backend plug (questionnaire governance). A
[care_fe](https://github.com/ohcnetwork/care_fe) plugin loaded through Vite Module Federation; it
never imports from `care_fe`.

## What it adds

| Where | What |
| --- | --- |
| `components.QuestionnaireStudioActions` | Replaces the studio's Save button. Editing a **live** questionnaire without publish rights: "Submit for approval" (POST change request, no PUT). Publisher opening a **draft**: Save plus "Publish". Otherwise the host's Save |
| route `/facility/:facilityId/questionnaire-change-requests` + sidebar link | Change requests: status tabs, diff against the live revision, approve / reject with a comment, withdraw |

Which button to show comes from the backend (`questionnaires/{id}/capabilities/`), not from the
client's permission list, because Form Publisher is granted per department.

## Host changes (care_fe)

- `src/pluginTypes.ts`: slot type `QuestionnaireStudioActions` (+ `QuestionnaireRead` / `QuestionnaireUpdate` imports).
- `StudioTopBar.tsx`: renders the slot in place of Save when a plugin provides it; `QuestionnaireStudioPage.tsx`
  and `useStudioDraft.ts`: `handleSave(submit?)` / `saveDraft(meta, submit?)` run the same validation and hand the
  PUT body to `submit` instead of saving.
- `src/common/Permissions.tsx` and `useCanWriteQuestionnaire.ts`: `can_edit_questionnaire_draft` and
  `can_publish_questionnaire` also open the studio for writing.

## Develop

```bash
npm install
npm run dev        # build, preview on :5276, rebuild on change
npm test           # node --test (pure diff helpers)
npx tsc --noEmit
npm run build
```

Enable in the host: add `ohcnetwork/vg_care_qgov_fe@localhost:5276/assets/remoteEntry.js` to
`REACT_ENABLED_APPS`. Hard-reload care_fe after a rebuild.

Translations are `qgov__*` keys in `public/locale/en.json`. The sidebar link name is a literal string
because the host does not translate plugin nav names.

## Not done

Organization-access changes made in the studio are not part of a change request (they use their own endpoints).
After "Publish" the page reloads rather than invalidating the host's query cache.
