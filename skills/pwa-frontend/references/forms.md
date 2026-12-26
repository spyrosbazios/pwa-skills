# Forms: TanStack Form + Zod + shadcn Field

Zod is the schema, TanStack Form holds the state, and shadcn's `Field` family draws it. The same Zod schema
validates the server's response in `core`, so a field's rule exists once.

Check `https://ui.shadcn.com/docs/forms/tanstack-form` for the current API before writing the first form.

```tsx
import { useForm } from "@tanstack/react-form";
import { z } from "zod";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";

const schema = z.object({ title: z.string().trim().min(1, "Give it a title"), due: z.string().optional() });

export function ItemForm({ onSaved }: { onSaved: () => void }) {
  const save = useSaveItem();
  const form = useForm({
    defaultValues: { title: "", due: "" },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => { await save.mutateAsync(schema.parse(value)); onSaved(); },
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); void form.handleSubmit(); }}>
      <FieldGroup>
        <form.Field name="title">
          {(f) => {
            const invalid = f.state.meta.isTouched && !f.state.meta.isValid;
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={f.name}>Title</FieldLabel>
                <Input id={f.name} value={f.state.value} onBlur={f.handleBlur}
                       onChange={(e) => f.handleChange(e.target.value)} aria-invalid={invalid} />
                {invalid && <FieldError errors={f.state.meta.errors} />}
              </Field>
            );
          }}
        </form.Field>
      </FieldGroup>
    </form>
  );
}
```

## Rules

- **Schemas live in `core`** when the server or another client shares the shape. Use form-only schemas (confirm
  password) locally.
- Validate `onSubmit` first, then `onBlur` for fields edited after a failed submit. Don't show errors on untouched
  fields.
- Server-side validation errors arrive as the typed `Invalid` error with its messages by field (`services/api.ts` maps
  them), and go back onto the fields with `form.setFieldMeta`, not into a toast.
- Submit buttons show the pending state from `form.state.isSubmitting` and stay disabled while it is true.
- **Where a form lives:** on the laptop, a `Dialog` or side pane; on the phone, a `Drawer` (or full-screen sheet) with the
  actions pinned at the bottom above the safe area and the keyboard.
- Inputs use `font-size` ≥ 16px (iOS zoom), plus the right `inputMode`, `autoComplete` and `enterKeyHint`.
- Long forms keep an unsent draft (`sessionStorage`, keyed by the route), so an accidental Back doesn't lose it.
- Quick inline edits (rename in place, a checkbox) don't need a form library. Use a controlled input and a mutation.
