"use client";

import { useParams, useRouter } from "next/navigation";
import { useAdminData } from "@/hooks/useAdminData";
import { adminHttp } from "@/lib/api/admin";
import { errorText } from "@/lib/api/http";
import { useCan } from "@/store/admin";
import { toast } from "@/store/toast";
import type { AdminArticle, ArticleSection } from "@/types/admin";
import { CheckField, Form, ImageField, TextArea, TextField } from "../form";
import { ResourceList } from "../ResourceList";
import { Button, ButtonLink, Card, PageHeading, Pill, TextLink, Waiting } from "../ui";
import { yesNo } from "./products";

export function ArticlesScreen() {
  const can = useCan();
  return (
    <ResourceList<AdminArticle>
      title="Articles"
      noun="article"
      path="/admin/articles/"
      searchHint="Title or topic"
      filters={[{ name: "is_published", label: "Status", options: yesNo("Published", "Draft") }]}
      actions={can("pharmacy.add_article") && <ButtonLink href="/admin/articles/new">Write an article</ButtonLink>}
      columns={[
        { header: "Title", cell: (row) => <TextLink href={`/admin/articles/${row.id}`}>{row.title}</TextLink> },
        { header: "Topic", cell: (row) => row.topic },
        { header: "Reading time", cell: (row) => `${row.readingMinutes} min` },
        { header: "Position", numeric: true, cell: (row) => row.position },
        { header: "Status", cell: (row) => <Pill label={row.isPublished ? ["Published", "good"] : ["Draft", "quiet"]} /> },
      ]}
    />
  );
}

/** "## Heading", paragraphs, and "- points", in place of the JSON the API stores. */
function toText(sections: ArticleSection[]) {
  return sections
    .map(({ heading, paragraphs, points = [] }) => [`## ${heading}`, ...paragraphs, points.map((point) => `- ${point}`).join("\n")].filter(Boolean).join("\n\n"))
    .join("\n\n");
}

function toSections(text: string): ArticleSection[] {
  const sections: ArticleSection[] = [];
  for (const line of text.split("\n").map((item) => item.trim())) {
    if (!line) continue;
    if (line.startsWith("## ") || sections.length === 0) {
      sections.push({ heading: line.replace(/^##\s+/, ""), paragraphs: [], points: [] });
    } else if (line.startsWith("- ")) {
      sections[sections.length - 1].points?.push(line.slice(2).trim());
    } else {
      sections[sections.length - 1].paragraphs.push(line);
    }
  }
  return sections;
}

function ArticleForm({ article, onSave }: { article?: AdminArticle; onSave: (data: FormData) => Promise<void> }) {
  return (
    <Form
      submitLabel={article ? "Save changes" : "Save article"}
      onSubmit={(data) => {
        data.set("sections", JSON.stringify(toSections(String(data.get("sections")))));
        return onSave(data);
      }}
    >
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
        <Card title="Article">
          <div className="space-y-5">
            <TextField name="title" label="Title" defaultValue={article?.title} maxLength={200} required />
            <TextArea name="excerpt" label="Short introduction" rows={2} defaultValue={article?.excerpt} maxLength={300} required />
            <TextArea
              name="sections"
              label="Text"
              rows={18}
              hint="Start each section with “## ” and its heading. Each line is a paragraph. Start a list item with “- ”."
              defaultValue={article && toText(article.sections)}
              required
            />
          </div>
        </Card>
        <div className="space-y-5">
          <Card title="Publishing">
            <div className="space-y-5">
              <CheckField
                name="is_published"
                label="Published"
                hint="Publish health advice only after a qualified professional has checked it."
                defaultChecked={article?.isPublished}
              />
              <TextField name="topic" label="Topic" defaultValue={article?.topic} maxLength={60} required />
              <TextField name="reading_minutes" label="Reading time in minutes" type="number" min={1} max={120} defaultValue={article?.readingMinutes ?? 3} required />
              <TextField name="position" label="Position" type="number" min={0} max={65535} hint="Lower numbers are shown first." defaultValue={article?.position ?? 0} required />
            </div>
          </Card>
          <Card title="Picture">
            <div className="space-y-5">
              <ImageField name="image" label="Picture" current={article?.image} required />
              <TextField name="image_alt" label="Picture description" hint="Read aloud by screen readers." defaultValue={article?.imageAlt} maxLength={255} required />
            </div>
          </Card>
        </div>
      </div>
    </Form>
  );
}

const back = { href: "/admin/articles", label: "Articles" };

export function NewArticleScreen() {
  const router = useRouter();
  return (
    <>
      <PageHeading title="Write an article" back={back} />
      <ArticleForm
        onSave={async (data) => {
          const { id } = await adminHttp.post<AdminArticle>("/admin/articles/", data);
          toast.show("Article saved");
          router.replace(`/admin/articles/${id}`);
        }}
      />
    </>
  );
}

export function ArticleScreen() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const can = useCan();
  const { data: article, error, reload, setData } = useAdminData<AdminArticle>(`/admin/articles/${id}/`);

  if (!article) {
    return (
      <>
        <PageHeading title="Article" back={back} />
        <Waiting error={error} onRetry={reload} className="h-96" />
      </>
    );
  }

  const remove = async () => {
    if (!window.confirm(`Delete “${article.title}”? This cannot be undone.`)) return;
    try {
      await adminHttp.delete(`/admin/articles/${id}/`);
      toast.show("Article deleted");
      router.replace("/admin/articles");
    } catch (problem) {
      toast.show(errorText(problem));
    }
  };

  return (
    <>
      <PageHeading title={article.title} back={back} note={<Pill label={article.isPublished ? ["Published", "good"] : ["Draft", "quiet"]} />}>
        {can("pharmacy.delete_article") && (
          <Button variant="danger" onClick={remove}>
            Delete
          </Button>
        )}
      </PageHeading>
      {can("pharmacy.change_article") ? (
        <ArticleForm
          article={article}
          onSave={async (data) => {
            setData(await adminHttp.patch<AdminArticle>(`/admin/articles/${id}/`, data));
            toast.show("Article saved. The site shows it within a minute.");
          }}
        />
      ) : (
        <Card>
          <p className="font-semibold">{article.excerpt}</p>
          <p className="mt-3 whitespace-pre-line">{toText(article.sections)}</p>
        </Card>
      )}
    </>
  );
}
