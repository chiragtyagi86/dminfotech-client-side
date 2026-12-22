// src/admin/pages/team/TeamMembersList.jsx
import { Pencil, Trash2 } from "lucide-react";
import { paginate, useFilters, usePager } from "../../../panel/hooks";
import { Button, Card, EmptyState, FilterBar, GalleryCard, IconButton, Pagination, PanelLoading } from "../../../panel/ui";

export default function TeamMembersList({ members, loading, error, onRetry, onEdit, onDelete }) {
  const filters = useFilters(members, {
    search: (m) => `${m.name} ${m.position} ${m.email}`,
    selects: [{ key: "position", label: "All positions", get: (m) => m.position }],
  });
  const pager = usePager(filters.key, 12);
  const { rows: shown, pagination } = paginate(filters.rows, pager);

  return (
    <>
      <FilterBar {...filters.bar} placeholder="Search name or position" />
      {loading && !members.length ? (
        <PanelLoading />
      ) : error ? (
        <Card><EmptyState title="Could not load the team" action={<Button size="sm" onClick={onRetry}>Try again</Button>}>{error}</EmptyState></Card>
      ) : !shown.length ? (
        <Card><EmptyState title={members.length ? "No one matches" : "No team members yet"}>{members.length ? "Try another search or filter." : "Add the first person to show them on the site."}</EmptyState></Card>
      ) : (
        <>
          <div className="dm-gallery">
            {shown.map((member) => (
              <GalleryCard
                key={member.id}
                portrait
                image={member.photoUrl}
                title={member.name}
                meta={member.position}
                actions={
                  <>
                    <Button size="sm" icon={Pencil} onClick={() => onEdit(member)}>Edit</Button>
                    <IconButton label={`Delete ${member.name}`} icon={Trash2} onClick={() => onDelete(member)} />
                  </>
                }
              >
                {(member.shortDesc || member.bio) && <p className="dm-clamp">{member.shortDesc || member.bio}</p>}
                {member.email && <p>{member.email}</p>}
                {member.phone && <p>{member.phone}</p>}
              </GalleryCard>
            ))}
          </div>
          <Pagination {...pagination} sizes={[12, 24, 48]} />
        </>
      )}
    </>
  );
}
