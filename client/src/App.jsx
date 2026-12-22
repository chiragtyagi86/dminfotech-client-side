// src/App.jsx
import { BrowserRouter, Routes, Route, useLocation, Navigate } from "react-router-dom";
import { Suspense, lazy, useEffect } from "react";
import Header from "./components/layout/Header";
import Footer from "./components/layout/Footer";
// Site-wide JSON-LD (Organization/LocalBusiness/WebSite/FAQ) is injected
// server-side in frontendRenderer.service.ts so it's crawler-visible.

// Public pages
import HomePage            from "./pages/HomePage";
import AboutPage           from "./pages/AboutPage";
import ServicesPage        from "./pages/ServicesPage";
import ServiceDetailPage   from "./pages/ServiceDetailPage";
import PortfolioPage       from "./pages/PortfolioPage";
import PortfolioDetailPage from "./pages/PortfolioDetailPage";
import BlogPage            from "./pages/blog/BlogPage";
import BlogArticlePage     from "./pages/blog/BlogArticlePage";
import BlogCategoryPage    from "./pages/blog/BlogCategoryPage";
import ContactPageWrapper  from "./pages/ContactPageWrapper";
import CareersPage         from "./pages/CareersPage";
import CareerDetailPage    from "./pages/CareerDetailPage";
import TestimonialsPage    from "./pages/TestimonialsPage";
import TeamPage            from "./pages/TeamPage";
import TeamDetailPage      from "./pages/TeamDetailPage";
import DynamicPage         from "./pages/DynamicPage";

import VerifyCertificatePage from "./pages/VerifyCertificatePage";

// Admin and intern panels are loaded on demand, so public visitors never download them.
const PanelRoot             = lazy(() => import("./panel/PanelRoot"));
const ProtectedRoute        = lazy(() => import("./components/ProtectedRoute"));
const InternProtectedRoute  = lazy(() => import("./components/InternProtectedRoute"));
const AdminLoginPage        = lazy(() => import("./admin/login"));
const DashboardPage         = lazy(() => import("./admin/dashboard"));
const AdminBlogPage         = lazy(() => import("./admin/blog"));
const NewBlogPage           = lazy(() => import("./admin/blog/new"));
const BlogEditor            = lazy(() => import("./admin/blog/edit"));
const AdminPortfolioPage    = lazy(() => import("./admin/portfolio"));
const NewPortfolioPage      = lazy(() => import("./admin/portfolio/new"));
const EditPortfolioPage     = lazy(() => import("./admin/portfolio/edit"));
const AdminServicesPage     = lazy(() => import("./admin/services"));
const NewServicePage        = lazy(() => import("./admin/services/new"));
const EditServicePage       = lazy(() => import("./admin/services/edit"));
const AdminCareersPage      = lazy(() => import("./admin/careers"));
const AdminCareerEditor     = lazy(() => import("./admin/careers/editor"));
const ApplicationsPage      = lazy(() => import("./admin/careers/applications"));
const InternshipsPage       = lazy(() => import("./admin/internships"));
const LeadsPage             = lazy(() => import("./admin/leads"));
const TeamAdminPage         = lazy(() => import("./admin/pages/team/TeamAdminPage"));
const TestimonialsAdminPage = lazy(() => import("./admin/pages/testimonials/TestimonialsAdminPage"));
const SeoPage               = lazy(() => import("./admin/seo"));
const SiteSettingsPage      = lazy(() => import("./admin/settings"));
const AdminPagesPage        = lazy(() => import("./admin/pages/pages/AdminPagesPage"));
const HomePageEditor        = lazy(() => import("./admin/pages/pages/HomePageEditor"));
const AboutPageEditor       = lazy(() => import("./admin/pages/pages/AboutPageEditor"));
const ContactPageEditor     = lazy(() => import("./admin/pages/pages/ContactPageEditor"));
const PageEditor            = lazy(() => import("./admin/pages/pages/PageEditor"));
const InternLoginPage       = lazy(() => import("./pages/intern/InternLoginPage"));
const InternDashboardPage   = lazy(() => import("./pages/intern/InternDashboardPage"));
const InternProfilePage     = lazy(() => import("./pages/intern/InternProfilePage"));
const InternReportsPage     = lazy(() => import("./pages/intern/InternReportsPage"));
const InternTasksPage       = lazy(() => import("./pages/intern/InternTasksPage"));
const InternAttendancePage  = lazy(() => import("./pages/intern/InternAttendancePage"));
const InternCertificatesPage = lazy(() => import("./pages/intern/InternCertificatesPage"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

// Send a GA4 page_view on every client-side route change (SPA navigation
// doesn't reload the page, so gtag only auto-counts the first load).
function AnalyticsTracker() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    if (typeof window.gtag === "function") {
      window.gtag("event", "page_view", {
        page_path: pathname + search,
        page_location: window.location.href,
        page_title: document.title,
      });
    }
  }, [pathname, search]);
  return null;
}

function NotFoundPage() {
  return (
    <div style={{ minHeight: "80vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "var(--color-bg)", textAlign: "center", padding: 40 }}>
      <h1 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: 72, fontWeight: 300, color: "var(--color-primary)", margin: "0 0 16px", lineHeight: 1 }}>404</h1>
      <p style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 16, fontWeight: 300, color: "var(--color-text-soft)", margin: "0 0 32px" }}>The page you're looking for doesn't exist.</p>
      <a href="/" style={{ fontFamily: "'DM Sans', sans-serif", fontSize: 12.5, fontWeight: 500, letterSpacing: "0.09em", textTransform: "uppercase", color: "var(--color-primary)", textDecoration: "none", borderBottom: "1px solid rgba(104,80,68,0.22)", paddingBottom: 2 }}>← Back to Home</a>
    </div>
  );
}

// Splits public layout (Header/Footer) from admin layout
function AppShell() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith("/admin");
  const isIntern = pathname.startsWith("/intern");

  return (
    <>
      {!isAdmin && !isIntern && <Header />}
      <Suspense fallback={<div style={{ minHeight: "100vh" }} />}>
      <Routes>

        {/* ── Public routes ── */}
        <Route path="/"                    element={<HomePage />} />
        <Route path="/home"                element={<HomePage />} />
        <Route path="/about"               element={<AboutPage />} />
        <Route path="/services"            element={<ServicesPage />} />
        <Route path="/services/:slug"      element={<ServiceDetailPage />} />
        <Route path="/portfolio"           element={<PortfolioPage />} />
        <Route path="/portfolio/:slug"     element={<PortfolioDetailPage />} />
        <Route path="/blog"                element={<BlogPage />} />
        <Route path="/blog/:slug"          element={<BlogArticlePage />} />
        <Route path="/blog/category/:slug" element={<BlogCategoryPage />} />
        <Route path="/contact"             element={<ContactPageWrapper />} />
        <Route path="/verify-certificate"  element={<VerifyCertificatePage />} />
        <Route path="/verify"              element={<VerifyCertificatePage />} />
        <Route path="/careers"             element={<CareersPage />} />
        <Route path="/careers/:slug"       element={<CareerDetailPage />} />
        <Route path="/testimonials"        element={<TestimonialsPage />} />
        <Route path="/team"                element={<TeamPage />} />
        <Route path="/team/:slug"          element={<TeamDetailPage />} />
        <Route path="/:slug"         element={<DynamicPage />} />

        <Route path="/intern" element={<Navigate to="/intern/login" replace />} />

        {/* ── Panels: PanelRoot holds theme and styles; the guards render the shell once ── */}
        <Route element={<PanelRoot />}>
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/intern/login" element={<InternLoginPage />} />

          <Route element={<InternProtectedRoute />}>
            <Route path="/intern/dashboard"      element={<InternDashboardPage />} />
            <Route path="/intern/profile"        element={<InternProfilePage />} />
            <Route path="/intern/reports"        element={<InternReportsPage />} />
            <Route path="/intern/tasks"          element={<InternTasksPage />} />
            <Route path="/intern/attendance"     element={<InternAttendancePage />} />
            <Route path="/intern/certificates"   element={<InternCertificatesPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route path="/admin"                         element={<DashboardPage />} />
            <Route path="/admin/blog"                    element={<AdminBlogPage />} />
            <Route path="/admin/blog/new"                element={<NewBlogPage />} />
            <Route path="/admin/blog/:slug"              element={<BlogEditor />} />
            <Route path="/admin/portfolio"               element={<AdminPortfolioPage />} />
            <Route path="/admin/portfolio/new"           element={<NewPortfolioPage />} />
            <Route path="/admin/portfolio/edit/:slug"    element={<EditPortfolioPage />} />
            <Route path="/admin/services"                element={<AdminServicesPage />} />
            <Route path="/admin/services/new"            element={<NewServicePage />} />
            <Route path="/admin/services/edit/:slug"     element={<EditServicePage />} />
            <Route path="/admin/careers"                 element={<AdminCareersPage />} />
            <Route path="/admin/careers/new"             element={<AdminCareerEditor />} />
            <Route path="/admin/careers/:id"             element={<AdminCareerEditor />} />
            <Route path="/admin/careers/:id/applications" element={<ApplicationsPage />} />
            <Route path="/admin/internships"             element={<InternshipsPage />} />
            <Route path="/admin/leads"                   element={<LeadsPage />} />
            <Route path="/admin/team"                    element={<TeamAdminPage />} />
            <Route path="/admin/testimonials"            element={<TestimonialsAdminPage />} />
            <Route path="/admin/seo"                     element={<SeoPage />} />
            <Route path="/admin/settings"                element={<SiteSettingsPage />} />
            <Route path="/admin/pages"                   element={<AdminPagesPage />} />
            <Route path="/admin/pages/home"              element={<HomePageEditor />} />
            <Route path="/admin/pages/about"             element={<AboutPageEditor />} />
            <Route path="/admin/pages/contact"           element={<ContactPageEditor />} />
            <Route path="/admin/pages/:slug"             element={<PageEditor />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
      </Suspense>
      {!isAdmin && !isIntern && <Footer />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <AnalyticsTracker />
      <AppShell />
    </BrowserRouter>
  );
}
