import { adminApi } from "../../lib/api";

/** Uploads a newly chosen cover image, if any, and returns the payload the API expects. */
export async function withCoverImage({ _imageFile, ...rest }) {
  let cover = rest.cover_image || rest.featured_image || "";

  if (_imageFile) {
    const fd = new FormData();
    fd.append("file", _imageFile);
    const res = await adminApi.uploadMedia(fd);
    const uploaded = res?.data ?? res ?? {};
    cover = uploaded.filePath || uploaded.url || uploaded.path || uploaded.key || cover;
  }

  return { ...rest, cover_image: cover, featured_image: cover, featuredImage: cover };
}
