import type { Metadata } from "next";
import { savePreferences } from "@/server/actions/profile";
import { ActionForm } from "@/components/action-form";
import { TimezoneSelect } from "@/components/desk/product-form";
import { CheckField, PageHeader } from "@/components/ui";
import { getFlags } from "@/lib/flags";
import { requireUser } from "@/lib/guard";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const ctx = await requireUser();
  const flags = await getFlags();
  return (
    <div className="grid max-w-xl gap-6">
      <PageHeader
        eyebrow={flags.workspaceName}
        title="Settings"
        description="Choose whether this account receives a notification when an offer meets a target. Admins control the workspace flag separately."
      />
      <section className="card p-5">
        <p className="text-sm text-muted">
          Workspace deal watch is {flags.dealWatchEnabled ? "on" : "off"}. Support mail is {flags.supportEmail}.
        </p>
        <div className="mt-4">
          <ActionForm action={savePreferences} submitLabel="Save settings">
            <TimezoneSelect value={ctx.user.timezone} />
            <CheckField label="Notify me when an in-stock offer hits my target" name="notifyPriceDrop" value="true" defaultChecked={ctx.user.notifyPriceDrop} />
          </ActionForm>
        </div>
      </section>
    </div>
  );
}
