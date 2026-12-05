import { CATEGORIES, TIMEZONES } from "@/lib/constants";
import { formatMoney } from "@/lib/format";
import { saveProduct } from "@/server/actions/products";
import { ActionForm } from "../action-form";
import { Field, SelectField, TextArea } from "../ui";

export function ProductForm({
  product,
  owners,
  canAssign,
}: {
  product?: { id: string; name: string; category: string; targetPriceCents: number; notes: string; userId: string };
  owners?: { id: string; name: string; email: string }[];
  canAssign?: boolean;
}) {
  const dollars = product ? (product.targetPriceCents / 100).toFixed(2) : "";
  return (
    <ActionForm action={saveProduct} submitLabel={product ? "Save product" : "Add to wish list"}>
      {product ? <input type="hidden" name="id" value={product.id} /> : null}
      <Field label="Product" name="name" defaultValue={product?.name} required maxLength={140} />
      <SelectField label="Category" name="category" defaultValue={product?.category ?? "Kitchen"} required>
        {CATEGORIES.map((category) => (
          <option key={category} value={category}>
            {category}
          </option>
        ))}
      </SelectField>
      <Field
        label="Target price (USD)"
        name="targetPrice"
        inputMode="decimal"
        defaultValue={dollars}
        required
        hint="Stored as integer cents. 45.00 becomes 4500."
      />
      <TextArea label="Notes" name="notes" defaultValue={product?.notes} rows={3} maxLength={2000} />
      {canAssign && owners ? (
        <SelectField label="Owner" name="userId" defaultValue={product?.userId} hint="Household staff can assign the item to another shopper.">
          {owners.map((owner) => (
            <option key={owner.id} value={owner.id}>
              {owner.name} ({owner.email})
            </option>
          ))}
        </SelectField>
      ) : null}
      {product ? <p className="text-sm text-muted">Current target {formatMoney(product.targetPriceCents)}.</p> : null}
    </ActionForm>
  );
}

export function TimezoneSelect({ value }: { value: string }) {
  return (
    <SelectField label="Timezone" name="timezone" defaultValue={value}>
      {TIMEZONES.map((zone) => (
        <option key={zone} value={zone}>
          {zone}
        </option>
      ))}
    </SelectField>
  );
}
