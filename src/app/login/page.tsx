import { redirect } from 'next/navigation'

/** The login form lives at the site root; keep old /login links working. */
export default function LoginRedirectPage() {
  redirect('/')
}
