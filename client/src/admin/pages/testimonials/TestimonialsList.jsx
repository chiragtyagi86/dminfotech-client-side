// src/admin/pages/testimonials/TestimonialsList.jsx
import { Pencil, Star, Trash2 } from "lucide-react";
import { mediaUrl } from "../../../panel/format";
import { paginate, useFilters, usePager } from "../../../panel/hooks";
import { Button, Card, Cell, EmptyState, FilterBar, IconButton, Pagination, PanelLoading } from "../../../panel/ui";

export default function TestimonialsList({ testimonials, loading, error, onRetry, onEdit, onDelete, onToggleFeatured }) {
  const filters = useFilters(testimonials, {
    search: (t) => `${t.clientName} ${t.clientCompany} ${t.quote}`,
    selects: [
      { key: "rating", label: "All ratings", get: (t) => t.rating, options: [5, 4, 3, 2, 1].map((n) => [n, `${n} star${n > 1 ? "s" : ""}`]) },
      { key: "featured", label: "Featured or not", get: (t) => (t.featured ? "Featured" : "Not featured"), options: ["Featured", "Not featured"] },
    ],
  });
  const pager = usePager(filters.key, 12);
  const { rows: shown, pagination } = paginate(filters.rows, pager);
  // Wide cards only stand out, and only tile well, when there are few of them.
  const fewFeatured = shown.filter((t) => t.featured).length <= shown.length / 3;

  return (
    <>
      <FilterBar {...filters.bar} placeholder="Search testimonials" />
      {loading && !testimonials.length ? (
        <PanelLoading />
      ) : error ? (
        <Card><EmptyState title="Could not load testimonials" action={<Button size="sm" onClick={onRetry}>Try again</Button>}>{error}</EmptyState></Card>
      ) : !shown.length ? (
        <Card><EmptyState title={testimonials.length ? "No testimonials match" : "No testimonials yet"}>{testimonials.length ? "Try another search or filter." : "Add the first client quote."}</EmptyState></Card>
      ) : (
        <>
          <div className="dm-gallery">
            {shown.map((t) => (
              <article key={t.id} className={`dm-gcard ${t.featured && fewFeatured ? "is-featured" : ""}`}>
                <div className="dm-gcard-body">
                  <div className="dm-stars" role="img" aria-label={`${t.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={15} className={n <= t.rating ? "is-on" : ""} />)}
                  </div>
                  <blockquote className="dm-quote">“{t.quote}”</blockquote>
                  {t.shortHighlight && <p>{t.shortHighlight}</p>}
                </div>
                <div className="dm-gcard-foot">
                  <div className="dm-person">
                    <span className="dm-person-photo">
                      {t.clientPhoto ? <img src={mediaUrl(t.clientPhoto)} alt="" loading="lazy" /> : t.clientName.charAt(0)}
                    </span>
                    <Cell title={t.clientName} sub={[t.clientRole, t.clientCompany].filter(Boolean).join(", ")} />
                  </div>
                  <div className="dm-row">
                    <IconButton
                      label={t.featured ? "Remove from featured" : "Feature on home page"}
                      icon={Star}
                      className={t.featured ? "is-on" : ""}
                      aria-pressed={t.featured}
                      onClick={() => onToggleFeatured(t)}
                    />
                    <IconButton label={`Edit ${t.clientName}`} icon={Pencil} onClick={() => onEdit(t)} />
                    <IconButton label={`Delete ${t.clientName}`} icon={Trash2} onClick={() => onDelete(t)} />
                  </div>
                </div>
              </article>
            ))}
          </div>
          <Pagination {...pagination} sizes={[12, 24, 48]} />
        </>
      )}
    </>
  );
}
