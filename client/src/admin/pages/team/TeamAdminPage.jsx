// src/admin/pages/team/TeamAdminPage.jsx
import { useState } from "react";
import { Plus } from "lucide-react";
import { adminApi } from "../../../lib/api";
import { useFeedback } from "../../../panel/context";
import { useAsync } from "../../../panel/hooks";
import { Button, PageHeader } from "../../../panel/ui";
import TeamMemberForm from "./TeamMemberForm";
import TeamMembersList from "./TeamMembersList";

function normalizeMember(m) {
  return {
    id: Number(m.id),
    name: m.name ?? "",
    position: m.position ?? "",
    bio: m.bio ?? "",
    shortDesc: m.shortDesc ?? m.short_desc ?? "",
    email: m.email ?? "",
    phone: m.phone ?? "",
    photoUrl: m.photoUrl ?? m.photo_url ?? "",
    photo_url: m.photo_url ?? "",
    linkedinUrl: m.linkedinUrl ?? m.linkedin_url ?? "",
    linkedin_url: m.linkedin_url ?? "",
    twitterUrl: m.twitterUrl ?? m.twitter_url ?? "",
    twitter_url: m.twitter_url ?? "",
    websiteUrl: m.websiteUrl ?? m.website_url ?? "",
    website_url: m.website_url ?? "",
    resumeUrl: m.resumeUrl ?? m.resume_url ?? "",
    resume_url: m.resume_url ?? "",
    short_desc: m.short_desc ?? "",
    signature: m.signature ?? "",
    createdAt: m.createdAt ?? m.created_at ?? "",
    created_at: m.created_at ?? "",
  };
}

export default function TeamAdminPage() {
  const { toast, confirm } = useFeedback();
  const [view, setView] = useState("list"); // "list" | "edit" | "new"
  const [editingMember, setEditingMember] = useState(null);

  const { data: members = [], loading, error, reload } = useAsync(async () => {
    const json = await adminApi.getTeam();
    return (json?.data ?? json ?? []).map(normalizeMember);
  });

  async function handleFormSubmit(data, photoFile, signatureFile) {
    try {
      const formDataObj = new FormData();

      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
          formDataObj.append(key, String(value));
        }
      });

      if (photoFile) {
        formDataObj.append("photo", photoFile);
      }

      if (signatureFile) {
        formDataObj.append("signature", signatureFile);
      }

      const isEdit = view === "edit" && editingMember;

      if (isEdit) {
        await adminApi.updateTeamMember(editingMember.id, formDataObj);
      } else {
        await adminApi.createTeamMember(formDataObj);
      }

      toast.success(isEdit ? "Team member updated." : "Team member added.");
      showList();
      await reload();
    } catch (err) {
      console.error("Failed to submit form:", err);
      toast.error(err.message || "Failed to save team member.");
    }
  }

  async function handleDelete(member) {
    const ok = await confirm({
      title: "Delete this team member?",
      body: `${member.name} will be removed from the team page for good.`,
      confirmLabel: "Delete member",
      danger: true,
    });
    if (!ok) return;

    try {
      await adminApi.deleteTeamMember(member.id);
      toast.success("Team member deleted.");
      await reload();
    } catch (err) {
      console.error("Failed to delete team member:", err);
      toast.error(err.message || "Failed to delete team member.");
    }
  }

  function openForm(member) {
    setEditingMember(member);
    setView(member ? "edit" : "new");
    window.scrollTo(0, 0);
  }

  function showList() {
    setView("list");
    setEditingMember(null);
  }

  if (view !== "list") {
    return (
      <div className="dm-stack is-narrow">
        <PageHeader slim title={view === "new" ? "New team member" : `Edit ${editingMember.name}`} />
        <TeamMemberForm initialData={editingMember} onSubmit={handleFormSubmit} onCancel={showList} isEdit={view === "edit"} />
      </div>
    );
  }

  return (
    <div className="dm-stack">
      <PageHeader
        title="Team"
        description="People shown on the public team page."
        actions={<Button variant="primary" icon={Plus} onClick={() => openForm(null)}>Add member</Button>}
      />
      <TeamMembersList members={members} loading={loading} error={error} onRetry={reload} onEdit={openForm} onDelete={handleDelete} />
    </div>
  );
}
