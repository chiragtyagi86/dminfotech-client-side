import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import FormPage from "../../panel/FormPage";
import BlogForm from "./components/BlogForm";
import { withCoverImage } from "./savePost";

export default function NewBlogPage() {
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(data) {
    setSaving(true);
    setError("");
    try {
      await adminApi.createBlogPost(await withCoverImage(data));
      toast.success("Post created.");
      navigate("/admin/blog");
    } catch (err) {
      console.error(err);
      setError(err?.message || "Failed to save.");
      window.scrollTo(0, 0);
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormPage back={{ to: "/admin/blog", label: "Blog" }} title="New blog post" error={error}>
      <BlogForm onSubmit={handleSubmit} isSaving={saving} />
    </FormPage>
  );
}
