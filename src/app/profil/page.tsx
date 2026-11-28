import { AppShell } from '@/components/AppShell'
import { ProfileForm } from '@/features/auth/ProfileForm'

export default function ProfilPage() {
  return (
    <AppShell>
      <h1 className="mb-6 text-xl font-semibold text-brand-900">Mon profil</h1>
      <ProfileForm />
    </AppShell>
  )
}
