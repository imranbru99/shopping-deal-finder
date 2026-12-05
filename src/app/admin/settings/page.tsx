import type { Metadata } from "next";
import { saveWorkspaceSettings } from "@/server/actions/admin";
import { ActionForm } from "@/components/action-form";
import { CheckField, Field, PageHeader } from "@/components/ui";
import { getFlags } from "@/lib/flags";
import { requirePermission } from "@/lib/guard";

export const metadata: Metadata = { title: "Workspace settings" };

export default async function AdminSettingsPage() {
  await requirePermission("settings.write");
  const flags = await getFlags();
  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow="Flags"
        title="Workspace settings"
        description="dealWatchEnabled controls whether a qualifying offer writes a notification and whether new offers enqueue a price check. Saved offers and the best-price math stay either way."
      />
      <section className="card max-w-xl p-5">
        <ActionForm action={saveWorkspaceSettings} submitLabel="Save settings">
          <Field label="Workspace name" name="workspaceName" defaultValue={flags.workspaceName} required />
          <Field label="Support email" name="supportEmail" type="email" defaultValue={flags.supportEmail} required />
          <CheckField label="Write price alerts (dealWatchEnabled)" name="dealWatchEnabled" value="true" defaultChecked={flags.dealWatchEnabled} />
        </ActionForm>
      </section>
    </div>
  );
}
