import { useState } from "react";
import { adminApi } from "../../../lib/api";
import { useFeedback } from "../../../panel/context";
import { useAsync } from "../../../panel/hooks";

/** Loads and saves the content JSON of one fixed page, filling gaps from `defaults`. */
export default function usePageContent(slug, defaults) {
  const { toast } = useFeedback();
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const { data, loading, error, setData } = useAsync(async () => {
    try {
      const json = await adminApi.getPage(slug);
      return { ...defaults, ...((json.data ?? json)?.content || {}) };
    } catch (err) {
      // A page that was never saved starts from the defaults. Anything else must
      // surface, or saving would overwrite real content with them.
      if (err.status === 404) return defaults;
      throw err;
    }
  }, slug);

  function set(field, value) {
    setData((prev) => ({ ...prev, [field]: value }));
    setDirty(true);
  }

  async function save() {
    try {
      setSaving(true);
      await adminApi.updatePage(slug, { content: data });
      setDirty(false);
      toast.success("Page saved.");
    } catch (err) {
      toast.error(err?.message || "Failed to save page.");
    } finally {
      setSaving(false);
    }
  }

  return { content: data, loading, error, saving, dirty, set, save };
}
