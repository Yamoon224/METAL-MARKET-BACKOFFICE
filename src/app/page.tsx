import { Suspense } from 'react'
import { Card } from '@/components/ui/Card'
import { LoginForm } from '@/features/auth/LoginForm'

const HIGHLIGHTS = [
  'Catalogue, produits et stocks',
  'Commandes et demandes de devis',
  'Ventes flash et bannières',
  'Équipe, rôles et paramètres',
]

export default function LoginPage() {
  return (
    <main className="grid min-h-screen grid-cols-1 lg:grid-cols-12">
      <section className="relative hidden overflow-hidden bg-brand-900 text-white lg:col-span-7 lg:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/login-hero.jpg"
          alt="Employée d’un entrepôt de matériaux métalliques vérifiant le stock"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900 via-brand-900/60 to-brand-900/20" />

        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <p className="text-lg font-extrabold leading-none tracking-tight">
            METAL<span className="text-accent-500"> MARKET</span>
          </p>

          <div className="max-w-xl">
            <h2 className="text-3xl font-extrabold leading-tight xl:text-4xl">
              Pilotez votre boutique de matériaux, de l’entrepôt à la livraison.
            </h2>
            <p className="mt-3 text-white/80">
              Gérez votre catalogue, suivez les commandes reçues par WhatsApp et répondez aux demandes de devis depuis
              un seul espace.
            </p>
            <ul className="mt-6 grid gap-2 text-sm sm:grid-cols-2">
              {HIGHLIGHTS.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span aria-hidden className="h-2 w-2 flex-none rounded-full bg-accent-500" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="flex items-center justify-center bg-surface px-4 py-10 lg:col-span-5">
        <Card className="w-full max-w-md rounded-3xl p-8 shadow-xl sm:p-10">
          <div className="mb-6 flex flex-col items-center text-center">
            <span aria-hidden className="grid h-16 w-16 place-items-center rounded-2xl bg-accent-500 text-2xl font-extrabold text-white shadow-md">
              MM
            </span>
            <p className="mt-3 text-xl font-extrabold leading-none tracking-tight text-brand-900">
              METAL<span className="text-accent-500"> MARKET</span>
            </p>
            <p className="mt-1.5 text-[11px] text-brand-700">Matériaux métalliques, au meilleur prix</p>
          </div>
          <h1 className="title-gradient mb-6 w-full! text-center text-2xl font-bold text-brand-900 after:w-full!">Connexion équipe</h1>
          <Suspense fallback={null}>
            <LoginForm />
          </Suspense>
        </Card>
      </section>
    </main>
  )
}
