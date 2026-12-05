import { notFound } from "next/navigation";
import { deleteAlert, saveAlert } from "@/server/actions/alerts";
import { deleteNote, draftNote, saveNote } from "@/server/actions/notes";
import { deleteOffer, saveOffer } from "@/server/actions/offers";
import { deleteProduct } from "@/server/actions/products";
import { ActionForm } from "@/components/action-form";
import { ConfirmForm } from "@/components/confirm-form";
import { ProductForm } from "@/components/desk/product-form";
import { CheckField, DealBadge, Field, Flash, PageHeader, TextArea } from "@/components/ui";
import { canSeeProduct } from "@/lib/access";
import { bestOffer, dropFromPeak, isUnderTarget } from "@/lib/deals";
import { formatMoney, formatWhen, toDatetimeLocal } from "@/lib/format";
import { getFlags } from "@/lib/flags";
import { requirePermission } from "@/lib/guard";
import { prisma } from "@/lib/prisma";

export async function ProductDesk({
  id,
  ok,
  error,
}: {
  id: string;
  ok?: string;
  error?: string;
}) {
  const ctx = await requirePermission("products.read");
  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      offers: { orderBy: [{ inStock: "desc" }, { priceCents: "asc" }] },
      alerts: { orderBy: { createdAt: "desc" } },
      dealNotes: { orderBy: { createdAt: "desc" }, include: { author: true } },
      user: true,
    },
  });
  if (!product || !canSeeProduct(ctx, product)) notFound();

  const flags = await getFlags();
  const best = bestOffer(product.offers);
  const drop = dropFromPeak(product.offers, best?.priceCents ?? null);
  const under = isUnderTarget(best?.priceCents ?? null, product.targetPriceCents);
  const owners = ctx.permissions.has("users.write")
    ? await prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, email: true } })
    : [];
  const canWriteOffers = ctx.permissions.has("offers.write");
  const canWriteAlerts = ctx.permissions.has("alerts.write");
  const canWriteNotes = ctx.permissions.has("notes.write");

  return (
    <div className="grid gap-6">
      <PageHeader
        eyebrow={product.category}
        title={product.name}
        description={`Owned by ${product.user.name}. Target ${formatMoney(product.targetPriceCents)}. Prices you enter are compared on the server. Out-of-stock rows stay as history and never win.`}
        action={
          ctx.permissions.has("products.delete") ? (
            <ConfirmForm action={deleteProduct} message="Delete this product and its offers, watches, and notes?" label="Delete product" hidden={{ id: product.id }} />
          ) : null
        }
      />
      <Flash ok={ok} error={error} />
      {!flags.dealWatchEnabled ? (
        <p className="banner-error">Deal watch is off. The best price still updates, and notifications stay quiet until an admin turns the flag on.</p>
      ) : null}

      <section className="grid gap-4 md:grid-cols-3">
        <article className="card p-5">
          <p className="text-sm text-muted">Best in-stock price</p>
          <p className="font-serif text-4xl">{best ? formatMoney(best.priceCents) : "—"}</p>
          <p className="mt-2 text-sm text-muted">{best ? best.store : "No in-stock offer yet."}</p>
        </article>
        <article className="card p-5">
          <p className="text-sm text-muted">Versus target</p>
          <div className="mt-2">
            <DealBadge under={under} hasStock={Boolean(best)} />
          </div>
          <p className="mt-3 text-sm text-muted">
            {best
              ? under
                ? `${formatMoney(product.targetPriceCents - best.priceCents)} under ${formatMoney(product.targetPriceCents)}.`
                : `${formatMoney(best.priceCents - product.targetPriceCents)} above ${formatMoney(product.targetPriceCents)}.`
              : "Add an in-stock offer to compare."}
          </p>
        </article>
        <article className="card p-5">
          <p className="text-sm text-muted">Drop from the highest saved price</p>
          <p className="font-serif text-4xl">{formatMoney(drop)}</p>
          <p className="mt-2 text-sm text-muted">Peak minus the current lowest in-stock price. Out-of-stock prices count toward the peak only.</p>
        </article>
      </section>

      {best ? (
        <p className="text-sm">
          Listing:{" "}
          <a className="font-semibold underline-offset-2 hover:underline" href={best.url} rel="noreferrer" target="_blank">
            {best.url}
          </a>
        </p>
      ) : null}

      <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <article className="card p-5">
          <h2 className="font-serif text-2xl">Offers</h2>
          <p className="mt-1 text-sm text-muted">Enter the store, the price, and the URL yourself. Nothing is scraped.</p>
          {product.offers.length === 0 ? <p className="mt-4 text-sm text-muted">No offers yet.</p> : null}
          <div className="table-wrap mt-4">
            <table>
              <thead>
                <tr>
                  <th className="th">Store</th>
                  <th className="th">Price</th>
                  <th className="th">Stock</th>
                  <th className="th">Seen</th>
                </tr>
              </thead>
              <tbody>
                {product.offers.map((offer) => {
                  const winner = best?.id === offer.id;
                  return (
                    <tr key={offer.id}>
                      <td className="td">
                        <p className="font-semibold">
                          {offer.store}
                          {winner ? " · best" : ""}
                        </p>
                        <a className="text-sm text-muted underline-offset-2 hover:underline" href={offer.url} rel="noreferrer" target="_blank">
                          Open listing
                        </a>
                        {canWriteOffers ? (
                          <details className="mt-2">
                            <summary className="text-sm font-semibold">Edit</summary>
                            <div className="mt-3">
                              <ActionForm action={saveOffer} submitLabel="Update offer">
                                <input type="hidden" name="id" value={offer.id} />
                                <input type="hidden" name="productId" value={product.id} />
                                <Field label="Store" name="store" defaultValue={offer.store} required />
                                <Field label="Price (USD)" name="price" inputMode="decimal" defaultValue={(offer.priceCents / 100).toFixed(2)} required />
                                <Field label="Listing URL" name="url" defaultValue={offer.url} required />
                                <Field label="Seen at" name="seenAt" type="datetime-local" defaultValue={toDatetimeLocal(offer.seenAt)} />
                                <CheckField label="In stock" name="inStock" value="true" defaultChecked={offer.inStock} />
                              </ActionForm>
                              {ctx.permissions.has("offers.delete") ? (
                                <div className="mt-3">
                                  <ConfirmForm action={deleteOffer} message="Delete this offer?" label="Delete offer" hidden={{ id: offer.id }} />
                                </div>
                              ) : null}
                            </div>
                          </details>
                        ) : null}
                      </td>
                      <td className="td">{formatMoney(offer.priceCents)}</td>
                      <td className="td">{offer.inStock ? "In stock" : "Out of stock"}</td>
                      <td className="td">{formatWhen(offer.seenAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {canWriteOffers ? (
            <div className="mt-6 border-t border-line pt-4">
              <h3 className="font-serif text-xl">Add an offer</h3>
              <div className="mt-3">
                <ActionForm action={saveOffer} submitLabel="Save offer">
                  <input type="hidden" name="productId" value={product.id} />
                  <Field label="Store" name="store" required maxLength={80} />
                  <Field label="Price (USD)" name="price" inputMode="decimal" required hint="Example: 41.50" />
                  <Field label="Listing URL" name="url" required placeholder="https://example.com/listing" />
                  <Field label="Seen at" name="seenAt" type="datetime-local" hint="Leave blank to use the current time." />
                  <CheckField label="In stock" name="inStock" value="true" defaultChecked />
                </ActionForm>
              </div>
            </div>
          ) : null}
        </article>

        <div className="grid gap-4">
          <article className="card p-5">
            <h2 className="font-serif text-2xl">Product</h2>
            {ctx.permissions.has("products.write") ? (
              <div className="mt-3">
                <ProductForm product={product} owners={owners} canAssign={ctx.permissions.has("users.write")} />
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted">{product.notes || "No notes."}</p>
            )}
          </article>
          <article className="card p-5">
            <h2 className="font-serif text-2xl">Price watches</h2>
            <p className="mt-1 text-sm text-muted">A notification is written when an in-stock offer is at or under the product target, or at or under an active threshold.</p>
            <ul className="mt-3 grid gap-3">
              {product.alerts.map((alert) => (
                <li key={alert.id} className="rounded-xl border border-line p-3 text-sm">
                  <p>
                    {formatMoney(alert.thresholdCents)} · {alert.active ? "Active" : "Paused"}
                  </p>
                  {canWriteAlerts ? (
                    <details className="mt-2">
                      <summary className="font-semibold">Edit watch</summary>
                      <div className="mt-3">
                        <ActionForm action={saveAlert} submitLabel="Update watch">
                          <input type="hidden" name="id" value={alert.id} />
                          <input type="hidden" name="productId" value={product.id} />
                          <Field label="Threshold (USD)" name="threshold" inputMode="decimal" defaultValue={(alert.thresholdCents / 100).toFixed(2)} required />
                          <CheckField label="Active" name="active" value="true" defaultChecked={alert.active} />
                        </ActionForm>
                        <div className="mt-3">
                          <ConfirmForm action={deleteAlert} message="Delete this watch?" label="Delete watch" hidden={{ id: alert.id }} />
                        </div>
                      </div>
                    </details>
                  ) : null}
                </li>
              ))}
            </ul>
            {canWriteAlerts ? (
              <div className="mt-4">
                <ActionForm action={saveAlert} submitLabel="Add watch">
                  <input type="hidden" name="productId" value={product.id} />
                  <Field label="Threshold (USD)" name="threshold" inputMode="decimal" required defaultValue={(product.targetPriceCents / 100).toFixed(2)} />
                  <CheckField label="Active" name="active" value="true" defaultChecked />
                </ActionForm>
              </div>
            ) : null}
          </article>
        </div>
      </section>

      <section id="notes" className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl">Buy notes</h2>
          {canWriteNotes ? (
            <form action={draftNote}>
              <input type="hidden" name="productId" value={product.id} />
              <button className="btn btn-secondary" type="submit">
                Draft from best offer
              </button>
            </form>
          ) : null}
        </div>
        <ul className="mt-4 grid gap-4">
          {product.dealNotes.map((note) => (
            <li key={note.id} className="rounded-xl border border-line p-4">
              <p className="text-xs text-muted">
                {note.author?.name ?? "Someone"} · {formatWhen(note.createdAt)}
              </p>
              <p className="mt-2 whitespace-pre-wrap text-sm">{note.body}</p>
              {canWriteNotes ? (
                <details className="mt-3">
                  <summary className="text-sm font-semibold">Edit note</summary>
                  <div className="mt-3">
                    <ActionForm action={saveNote} submitLabel="Save note">
                      <input type="hidden" name="id" value={note.id} />
                      <input type="hidden" name="productId" value={product.id} />
                      <TextArea label="Note" name="body" defaultValue={note.body} rows={6} />
                    </ActionForm>
                    <div className="mt-3">
                      <ConfirmForm action={deleteNote} message="Delete this buy note?" label="Delete note" hidden={{ id: note.id }} />
                    </div>
                  </div>
                </details>
              ) : null}
            </li>
          ))}
        </ul>
        {product.dealNotes.length === 0 ? <p className="mt-3 text-sm text-muted">No buy note yet. Draft one after an in-stock offer exists.</p> : null}
        {canWriteNotes ? (
          <div className="mt-4">
            <ActionForm action={saveNote} submitLabel="Save note">
              <input type="hidden" name="productId" value={product.id} />
              <TextArea label="Write a buy note" name="body" rows={4} />
            </ActionForm>
          </div>
        ) : null}
      </section>
    </div>
  );
}
