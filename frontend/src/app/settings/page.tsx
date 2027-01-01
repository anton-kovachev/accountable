import { SettingsForm } from "@/presentation/settings/settings-form";

export default function SettingsPage() {
  return (
    <>
      <div className="page-head">
        <h1>Settings</h1>
      </div>
      <section className="panel">
        <SettingsForm />
      </section>
    </>
  );
}
