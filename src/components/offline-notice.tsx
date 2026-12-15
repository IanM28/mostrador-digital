import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { shopConfig } from '../config/shopConfig'

interface OperationNoticeContextValue {
  clearOperationFailure: () => void
  reportOperationFailure: (message?: string) => void
}

const OperationNoticeContext =
  createContext<OperationNoticeContextValue | null>(null)

export function OperationNoticeProvider({
  children,
}: {
  children: ReactNode
}) {
  const [isOffline, setIsOffline] = useState(
    typeof navigator !== 'undefined' && !navigator.onLine,
  )
  const [operationError, setOperationError] = useState<string | null>(null)

  useEffect(() => {
    function handleOnline() {
      setIsOffline(false)
    }

    function handleOffline() {
      setIsOffline(true)
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [])

  const contextValue = useMemo(
    () => ({
      clearOperationFailure: () => setOperationError(null),
      reportOperationFailure: (
        message: string = shopConfig.copy.operationFailed,
      ) => setOperationError(message),
    }),
    [],
  )

  return (
    <OperationNoticeContext.Provider value={contextValue}>
      {children}
      <OfflineNotice
        isOffline={isOffline}
        message={operationError}
        onDismiss={
          operationError ? contextValue.clearOperationFailure : undefined
        }
      />
    </OperationNoticeContext.Provider>
  )
}

export function useOperationNotice(): OperationNoticeContextValue {
  const context = useContext(OperationNoticeContext)

  if (!context)
    throw new Error(
      'useOperationNotice debe usarse dentro de OperationNoticeProvider.',
    )

  return context
}

export function OfflineNotice({
  isOffline,
  message,
  onDismiss,
}: {
  isOffline: boolean
  message: string | null
  onDismiss?: () => void
}) {
  if (!isOffline && !message) return null

  return (
    <aside
      className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-2xl rounded-2xl border border-red-300 bg-red-50 px-5 py-4 text-red-950 shadow-lg"
      role="alert"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="font-black">
            {isOffline ? 'Sin conexión' : 'No se pudo guardar'}
          </p>
          <p className="mt-1 text-sm leading-6">
            {message ??
              'No hay internet. Tus datos siguen en pantalla; reconectate y volvé a intentar.'}
          </p>
        </div>
        {onDismiss ? (
          <button
            className="min-h-11 shrink-0 self-start rounded-xl border border-red-300 bg-white px-4 text-sm font-bold transition hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-800 sm:self-auto"
            onClick={onDismiss}
            type="button"
          >
            Entendido
          </button>
        ) : null}
      </div>
    </aside>
  )
}
