import 'next-auth'
import { DefaultSession } from 'next-auth'

declare module 'next-auth' {
  interface Session {
    user?: DefaultSession['user'] & {
      id: string
      role: string
      donationTier: string
    }
  }

  interface User {
    id: string
    name: string
    email: string
    role: string
    donationTier: string
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    role: string
    donationTier: string
  }
}

