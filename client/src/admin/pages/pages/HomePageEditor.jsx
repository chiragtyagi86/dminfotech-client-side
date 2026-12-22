// src/admin/pages/pages/HomePageEditor.jsx
// The public home page is hardcoded in src/components/home, and nothing reads this
// content yet. Saving stays disabled so the screen does not claim otherwise.
import { useState } from "react";
import FormPage from "../../../panel/FormPage";
import { Card, EditorLayout, FormGrid, Notice, SeoFields, SubmitButton, TextField } from "../../../panel/ui";

const defaultContent = {
  eyebrow: "Premium Digital Solutions",
  headlinePart1: "Build",
  headlineItalic: "Powerful",
  headlinePart2: "Websites,",
  headlinePart3: "Software &",
  headlineBold: "Growth Systems",
  headlinePart4: "for Modern Brands",
  subheading: "Dhanamitra Infotech LLP helps businesses grow with modern websites, software solutions, digital strategy, and performance-focused user experiences.",
  ctaPrimary:   "Get Free Consultation",
  ctaSecondary: "Explore Services",
  stat1Top:    "ISO",
  stat1Bottom: "9001:2015 Certified\nProcess Standards",
  stat2Top:    "UI/UX",
  stat2Bottom: "Modern, responsive &\nconversion-ready design",
  stat3Top:    "SEO",
  stat3Bottom: "Architecture built for\nvisibility & growth",
  seoTitle:       "Dhanamitra Infotech LLP — Digital Solutions, Website Development & Software",
  seoDescription: "Dhanamitra Infotech LLP helps businesses grow with modern websites, software solutions, digital strategy, and performance-focused user experiences.",
};

export default function HomePageEditor() {
  const [content, setContent] = useState(defaultContent);
  const set = (field, value) => setContent((c) => ({ ...c, [field]: value }));
  const bind = (key) => ({ value: content[key], onChange: (value) => set(key, value) });

  return (
    <FormPage back={{ to: "/admin/pages", label: "Pages" }} title="Home page" badge="/">
      <EditorLayout
        publish={<><span role="status">Not connected to the website</span><SubmitButton type="button" disabled label="Save changes" /></>}
        side={
            <Card title="Search engines">
              <SeoFields
                title={content.seoTitle}
                description={content.seoDescription}
                onTitle={(v) => set("seoTitle", v)}
                onDescription={(v) => set("seoDescription", v)}
                url="/"
              />
            </Card>
        }
      >
        <Notice tone="warning" title="Changes here cannot be saved yet">
          The home page text is fixed in the website code. This editor needs to be connected before edits can go live.
        </Notice>
        <Card title="Preview">
          <p className="dm-muted">{content.eyebrow}</p>
          <h2 className="dm-hero-preview">
            {content.headlinePart1} <em>{content.headlineItalic}</em> {content.headlinePart2}
            <br />
            {content.headlinePart3} <strong>{content.headlineBold}</strong>
            <br />
            {content.headlinePart4}
          </h2>
          <p className="dm-text">{content.subheading}</p>
        </Card>
        <Card title="Hero">
          <TextField label="Eyebrow" {...bind("eyebrow")} />
          <FormGrid>
            <TextField label="Headline, part 1" {...bind("headlinePart1")} />
            <TextField label="Italic word" {...bind("headlineItalic")} />
            <TextField label="Headline, part 2" {...bind("headlinePart2")} />
            <TextField label="Headline, part 3" {...bind("headlinePart3")} />
            <TextField label="Bold phrase" {...bind("headlineBold")} />
            <TextField label="Last line" {...bind("headlinePart4")} />
            <TextField multiline label="Subheading" {...bind("subheading")} />
            <TextField label="Primary button" {...bind("ctaPrimary")} />
            <TextField label="Secondary button" {...bind("ctaSecondary")} />
          </FormGrid>
        </Card>
        <Card title="Stat cards">
          <FormGrid>
            {[1, 2, 3].flatMap((n) => [
              <TextField key={`t${n}`} full label={`Card ${n} label`} {...bind(`stat${n}Top`)} />,
              <TextField key={`b${n}`} multiline rows={2} label={`Card ${n} text`} {...bind(`stat${n}Bottom`)} />,
            ])}
          </FormGrid>
        </Card>
      </EditorLayout>
    </FormPage>
  );
}
