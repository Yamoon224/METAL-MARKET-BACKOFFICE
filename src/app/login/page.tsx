import { Suspense } from 'react'
import { Card } from '@/components/ui/Card'
import { LoginForm } from '@/features/auth/LoginForm'

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-surface px-4">
      <Card className="w-full max-w-sm">
        <h1 className="mb-1 text-xl font-semibold text-brand-900">METAL MARKET</h1>
        <p className="mb-6 text-sm text-brand-700">Espace administration</p>
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </Card>
    </main>
  )
}
