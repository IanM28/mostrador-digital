import type { Session } from '@supabase/supabase-js'
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { shopConfig } from '../config/shopConfig'
import type { Database } from '../lib/database.types'
import { supabase } from '../lib/supabase'

type MemberRole = Database['public']['Enums']['member_role']
type AuthStatus = 'loading' | 'unauthenticated' | 'authenticated' | 'unauthorized' | 'error'

interface AuthUser {
  id: string
  fullName: string
  role: MemberRole
  shopId: string
  today: string
}

interface AuthResult {
  error: string | null
}

interface SignInInput {
  email: string
  password: string
}

interface AuthContextValue {
  status: AuthStatus
  user: AuthUser | null
  errorMessage: string | null
  signIn: (input: SignInInput) => Promise<AuthResult>
  signOut: () => Promise<AuthResult>
  retry: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<AuthUser | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [reloadCount, setReloadCount] = useState(0)

  useEffect(() => {
    let isMounted = true
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (isMounted) setSession(nextSession)
    })

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!isMounted) return

      if (error) {
        console.error('No se pudo recuperar la sesión inicial.', error)
        setErrorMessage('No pudimos recuperar la sesión. Revisá internet e intentá de nuevo.')
        setStatus('error')
        return
      }

      setSession(data.session)
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    if (session === undefined) return

    if (!session) {
      setUser(null)
      setErrorMessage(null)
      setStatus('unauthenticated')
      return
    }

    let isCurrent = true

    async function loadAuthenticatedUser() {
      setUser(null)
      setErrorMessage(null)
      setStatus('loading')

      const [profileResult, membershipResult] = await Promise.all([
        supabase
          .from('profiles')
          .select('full_name')
          .eq('id', session!.user.id)
          .maybeSingle(),
        supabase
          .from('shop_members')
          .select('role')
          .eq('shop_id', shopConfig.shopId)
          .eq('user_id', session!.user.id)
          .maybeSingle(),
      ])

      if (!isCurrent) return

      if (membershipResult.error) {
        handleLoadError('No se pudo consultar la membresía.', membershipResult.error)
        return
      }

      if (!membershipResult.data) {
        setStatus('unauthorized')
        return
      }

      if (profileResult.error || !profileResult.data) {
        handleLoadError(
          'No se pudo consultar el perfil.',
          profileResult.error ?? new Error('El perfil no existe.'),
        )
        return
      }

      const { data: today, error: todayError } = await supabase.rpc('today_art')

      if (!isCurrent) return

      if (todayError || !today) {
        handleLoadError(
          'No se pudo consultar la fecha del local.',
          todayError ?? new Error('La base no devolvió una fecha.'),
        )
        return
      }

      setUser({
        id: session!.user.id,
        fullName: profileResult.data.full_name,
        role: membershipResult.data.role,
        shopId: shopConfig.shopId,
        today,
      })
      setStatus('authenticated')
    }

    function handleLoadError(message: string, error: unknown) {
      console.error(message, error)
      setErrorMessage('No pudimos cargar tu acceso al local. Revisá internet e intentá de nuevo.')
      setStatus('error')
    }

    void loadAuthenticatedUser()

    return () => {
      isCurrent = false
    }
  }, [reloadCount, session])

  async function signIn({ email, password }: SignInInput): Promise<AuthResult> {
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    })

    if (!error) return { error: null }

    console.error('No se pudo iniciar sesión.', error)

    if (error.message.toLowerCase().includes('invalid login credentials'))
      return { error: 'El email o la contraseña no son correctos.' }

    if (error.message.toLowerCase().includes('email not confirmed'))
      return { error: 'La cuenta todavía no fue confirmada.' }

    return { error: 'No pudimos iniciar sesión. Revisá internet e intentá de nuevo.' }
  }

  async function signOut(): Promise<AuthResult> {
    const { error } = await supabase.auth.signOut()

    if (!error) {
      setSession(null)
      return { error: null }
    }

    console.error('No se pudo cerrar la sesión.', error)
    return { error: 'No pudimos cerrar la sesión. Intentá de nuevo.' }
  }

  async function retry() {
    setErrorMessage(null)
    setStatus('loading')

    if (session) {
      setReloadCount((currentCount) => currentCount + 1)
      return
    }

    const { data, error } = await supabase.auth.getSession()

    if (error) {
      console.error('No se pudo recuperar la sesión.', error)
      setErrorMessage('No pudimos recuperar la sesión. Revisá internet e intentá de nuevo.')
      setStatus('error')
      return
    }

    setSession(data.session)
  }

  const value = useMemo(
    () => ({ status, user, errorMessage, signIn, signOut, retry }),
    [errorMessage, status, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)

  if (!context) throw new Error('useAuth debe usarse dentro de AuthProvider.')

  return context
}
