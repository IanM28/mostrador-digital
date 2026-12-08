import { useAuth } from '../auth/auth-context'
import { PlaceholderPage } from '../components/placeholder-page'

export function CashDayPage() {
  const { user } = useAuth()

  if (!user) return null

  const formattedDate = new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'full',
    timeZone: 'UTC',
  }).format(new Date(`${user.today}T00:00:00Z`))

  return (
    <PlaceholderPage
      description="Este espacio queda preparado para registrar y consultar la actividad diaria en la próxima fase."
      eyebrow={formattedDate}
      title="Caja del día"
    >
      <div className="mt-8 rounded-2xl border border-dashed border-stone-300 bg-stone-50 px-5 py-10 text-center text-sm font-medium text-stone-500">
        Sin movimientos para mostrar en esta fase.
      </div>
    </PlaceholderPage>
  )
}
