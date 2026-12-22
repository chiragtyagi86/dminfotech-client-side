import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { useAsync } from "../../panel/hooks";
import FormPage from "../../panel/FormPage";
import BlogForm from "./components/BlogForm";
import { withCoverImage } from "./savePost";

export default function BlogEditor() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const { data: post, loading, error } = useAsync(async () => {
    const res = await adminApi.getBlogPost(slug);
    return res.data ?? res;
  }, slug);

  async function handleSubmit(data) {
    setSaving(true);
    setSaveError("");
    try {
      await adminApi.updateBlogPost(post.slug, await withCoverImage(data));
      toast.success("Post updated.");
      navigate("/admin/blog");
    } catch (err) {
      console.error(err);
      setSaveError(err?.message || "Failed to save.");
      window.scrollTo(0, 0);
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormPage
      back={{ to: "/admin/blog", label: "Blog" }}
      title="Edit post"
      error={saveError || error}
      loading={loading}
      missing={!post && "Post not found"}
    >
      <BlogForm key={slug} initialData={post} onSubmit={handleSubmit} isSaving={saving} />
    </FormPage>
  );
}
