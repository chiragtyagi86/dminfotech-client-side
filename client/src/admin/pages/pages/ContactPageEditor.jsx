// src/admin/pages/pages/ContactPageEditor.jsx
import FormPage from "../../../panel/FormPage";
import { Card, EditorLayout, FormGrid, SeoFields, SubmitButton, TextField } from "../../../panel/ui";
import usePageContent from "./usePageContent";

const EMPTY_CONTENT = {
  eyebrow:          "Get in Touch",
  headline:         "Let's build something great together",
  subheading:       "Reach out for website development, custom software, IT placements, journal publishing, stock market training or any digital solution. We respond within 1 business day.",
  ctaText:          "Book Free Consultation",
  formNameLabel:    "Your Name",
  formEmailLabel:   "Email Address",
  formPhoneLabel:   "Phone Number",
  formMessageLabel: "Your Message",
  formSubmitLabel:  "Send Message",
  formSuccessMsg:   "Thank you! We'll get back to you within 1 business day.",
  phone:            "+91 XXXXX XXXXX",
  email:            "hello@dhanamitra.com",
  address:          "Dhanamitra Infotech LLP, India",
  hours:            "Mon – Sat, 9:00 AM – 6:00 PM IST",
  responseTime:     "We respond within 1 business day",
  seoTitle:         "Contact Dhanamitra Infotech LLP | Get a Free Consultation",
  seoDescription:   "Reach out for website development, custom software, IT placements, journal publishing or any digital solution. We respond within 1 business day.",
};

export default function ContactPageEditor() {
  const { content, loading, error, saving, dirty, set, save } = usePageContent("contact", EMPTY_CONTENT);
  const bind = (key) => ({ value: content[key], onChange: (value) => set(key, value) });

  return (
    <FormPage back={{ to: "/admin/pages", label: "Pages" }} title="Contact page" badge="/contact" loading={loading} error={error} missing={!content && "Page unavailable"}>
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
                  url="/contact"
                />
              </Card>
          }
        >
          <Card title="Header">
            <TextField label="Eyebrow" {...bind("eyebrow")} />
            <TextField label="Headline" {...bind("headline")} />
            <TextField multiline label="Subheading" {...bind("subheading")} />
          </Card>
          <Card title="Contact details">
            <FormGrid>
              <TextField label="Phone" {...bind("phone")} />
              <TextField label="Email" {...bind("email")} />
              <TextField full label="Business hours" {...bind("hours")} />
              <TextField multiline label="Address" {...bind("address")} />
            </FormGrid>
          </Card>
          <Card title="Form text">
            <FormGrid>
              <TextField label="Name label" {...bind("formNameLabel")} />
              <TextField label="Email label" {...bind("formEmailLabel")} />
              <TextField label="Phone label" {...bind("formPhoneLabel")} />
              <TextField label="Message label" {...bind("formMessageLabel")} />
              <TextField label="Submit button" {...bind("formSubmitLabel")} />
              <TextField label="Call-to-action button" {...bind("ctaText")} />
              <TextField full label="Response time" {...bind("responseTime")} />
              <TextField full label="Success message" {...bind("formSuccessMsg")} />
            </FormGrid>
          </Card>
        </EditorLayout>
      )}
    </FormPage>
  );
}
