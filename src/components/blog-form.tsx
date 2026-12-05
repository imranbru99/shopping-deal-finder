import { saveBlog } from "@/server/actions/admin";
import { ActionForm } from "./action-form";
import { CheckField, Field, TextArea } from "./ui";

export function BlogForm({
  post,
}: {
  post?: { id: string; title: string; slug: string; excerpt: string; content: string; published: boolean };
}) {
  return (
    <ActionForm action={saveBlog} submitLabel={post ? "Save post" : "Create post"}>
      {post ? <input type="hidden" name="id" value={post.id} /> : null}
      <Field label="Title" name="title" defaultValue={post?.title} required maxLength={160} />
      <Field label="Slug" name="slug" defaultValue={post?.slug} required hint="Lowercase words separated by hyphens." maxLength={160} />
      <TextArea label="Excerpt" name="excerpt" defaultValue={post?.excerpt} required maxLength={300} rows={3} />
      <TextArea label="Content" name="content" defaultValue={post?.content} required rows={14} hint="Separate paragraphs with a blank line. Start a line with ## for a heading or - for a list." />
      <CheckField label="Published" name="published" value="true" defaultChecked={post?.published ?? false} />
    </ActionForm>
  );
}
