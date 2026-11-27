import { AppShell } from '@/components/AppShell'
import { SettingsForm } from '@/features/settings/SettingsForm'

export default function ParametresPage() {
  return (
    <AppShell>
      <h1 className="mb-6 text-xl font-semibold text-brand-900">Paramètres</h1>
      <SettingsForm />
    </AppShell>
  )
}
