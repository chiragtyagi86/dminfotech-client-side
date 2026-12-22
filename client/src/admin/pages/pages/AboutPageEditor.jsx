// src/admin/pages/pages/AboutPageEditor.jsx
import FormPage from "../../../panel/FormPage";
import { Card, EditorLayout, FormGrid, SeoFields, SubmitButton, TextField } from "../../../panel/ui";
import usePageContent from "./usePageContent";

const EMPTY_CONTENT = {
  heroEyebrow:   "About Dhanamitra Infotech LLP",
  heroHeadline:  "Digital excellence, built on trust",
  heroSub:       "We are an ISO 9001:2015 certified digital solutions company helping businesses grow through technology, design and strategy.",
  introHeadline: "We build digital businesses",
  introBody:     "Dhanamitra Infotech LLP is a full-service digital solutions company delivering websites, software, IT placements, research publishing and financial education. We work with businesses that want to grow with technology.",
  introCert:     "ISO 9001:2015 Certified",
  missionLabel:  "Our Mission",
  missionText:   "To empower businesses with reliable, high-quality digital solutions that drive measurable growth and long-term success.",
  visionLabel:   "Our Vision",
  visionText:    "To become the most trusted digital solutions partner for modern businesses across India and beyond.",
  trustHeadline: "Why businesses trust us",
  trustSub:      "Our credentials, certifications and track record speak for the quality we deliver.",
  trustBadge1:    "ISO 9001:2015",
  trustBadge1Sub: "Quality Management Certified",
  trustBadge2:    "5+ Years",
  trustBadge2Sub: "Delivering digital excellence",
  trustBadge3:    "Multi-domain",
  trustBadge3Sub: "Web, Software, Finance, Publishing",
  philoHeadline:  "How we work",
  philoBody:      "We believe great digital work comes from clarity, craftsmanship and collaboration. Every project begins with understanding your business — not just your brief.",
  seoTitle:       "About Dhanamitra Infotech LLP | ISO Certified Digital Solutions",
  seoDescription: "Dhanamitra Infotech LLP is an ISO 9001:2015 certified digital solutions company delivering website development, custom software and business growth services.",
};

export default function AboutPageEditor() {
  const { content, loading, error, saving, dirty, set, save } = usePageContent("about", EMPTY_CONTENT);
  const bind = (key) => ({ value: content[key], onChange: (value) => set(key, value) });

  return (
    <FormPage back={{ to: "/admin/pages", label: "Pages" }} title="About page" badge="/about" loading={loading} error={error} missing={!content && "Page unavailable"}>
      {content && (
        <EditorLayout
          publish={<><span role="status">{dirty ? "Unsaved changes" : "No unsaved changes"}</span><SubmitButton type="button" saving={saving} onClick={save} label="Save changes" /></>}
          side={
              <Card title="Search engines">
                <SeoFields
                  title={content.seoTitle}
                  description={content.seoDescription}
                  onTitle={(v) => set("seoTitle", v)}
                  onDescription={(v) => set("seoDescription", v)}
                  url="/about"
                />
              </Card>
          }
        >
          <Card title="Hero">
            <TextField label="Eyebrow" {...bind("heroEyebrow")} />
            <TextField label="Headline" {...bind("heroHeadline")} />
            <TextField multiline label="Subheading" {...bind("heroSub")} />
          </Card>
          <Card title="Introduction">
            <TextField label="Headline" {...bind("introHeadline")} />
            <TextField multiline label="Body" rows={5} {...bind("introBody")} />
            <TextField label="Certification badge" {...bind("introCert")} />
          </Card>
          <Card title="Mission and vision">
            <TextField label="Mission label" {...bind("missionLabel")} />
            <TextField multiline label="Mission statement" {...bind("missionText")} />
            <TextField label="Vision label" {...bind("visionLabel")} />
            <TextField multiline label="Vision statement" {...bind("visionText")} />
          </Card>
          <Card title="Trust and credentials">
            <TextField label="Headline" {...bind("trustHeadline")} />
            <TextField multiline label="Subheading" {...bind("trustSub")} />
            <FormGrid>
              {[1, 2, 3].flatMap((n) => [
                <TextField key={`t${n}`} label={`Badge ${n} title`} {...bind(`trustBadge${n}`)} />,
                <TextField key={`s${n}`} label={`Badge ${n} subtitle`} {...bind(`trustBadge${n}Sub`)} />,
              ])}
            </FormGrid>
          </Card>
        </EditorLayout>
      )}
    </FormPage>
  );
}
