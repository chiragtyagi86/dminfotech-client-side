import { useState } from "react";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { useAsync } from "../../panel/hooks";

const EMPTY = {
  stats: {}, interns: [], mentors: [], batches: [], reports: [], attendance: [], tasks: [],
  certificates: [], certificateSettings: {}, leaves: [], holidays: [], officeNetwork: {},
};

async function loadAll() {
  const [res, certificates, settings, leaves, holidays, officeNetwork] = await Promise.all([
    adminApi.getInternships(),
    adminApi.getInternCertificates(),
    adminApi.getInternCertificateSettings(),
    adminApi.getLeaves(),
    adminApi.getHolidays(),
    adminApi.getOfficeNetwork(),
  ]);
  return {
    stats: res.stats || {},
    interns: res.interns || [],
    mentors: res.mentors || [],
    batches: res.batches || [],
    reports: res.reports || [],
    attendance: res.attendance || [],
    tasks: res.tasks || [],
    certificates: certificates.certificates || [],
    certificateSettings: settings || {},
    leaves: leaves || [],
    holidays: holidays || [],
    officeNetwork: officeNetwork || {},
  };
}

/** Everything the internship tabs need, plus run() for changes. */
export default function useInternships() {
  const { toast } = useFeedback();
  const { data, loading, error, reload } = useAsync(loadAll);
  const [saving, setSaving] = useState(false);

  /** Runs a change, reports the outcome, then refreshes. Resolves to true on success. */
  async function run(action, success, failure) {
    setSaving(true);
    try {
      await action();
      toast.success(success);
      await reload();
      return true;
    } catch (err) {
      console.error(err);
      toast.error(err?.message || failure);
      return false;
    } finally {
      setSaving(false);
    }
  }

  return { data: data || EMPTY, loading, error, reload, saving, run };
}
