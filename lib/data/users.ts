export type DonationTier = 'None' | 'Bronze' | 'Silver' | 'Gold'

export type UserRole =
  | 'Administrator'
  | 'Moderator'
  | 'Support'
  | 'Community Friend'
  | 'Developer'
  | 'Member'

export interface StoredUser {
  id: string
  name: string
  email: string
  password: string
  role: UserRole
  donationTier: DonationTier
}

const users: StoredUser[] = [
  {
    id: '1',
    name: 'Admin User',
    email: 'admin@otv.dev',
    // password: admin123
    password: '$2a$10$JdOLwObEWYedeq6h4EaKy.BvLEr90xHZUKEvZYGp2zRklLkiE8mdq',
    role: 'Administrator',
    donationTier: 'Gold',
  },
  {
    id: '2',
    name: 'Community Friend',
    email: 'friend@otv.dev',
    // password: friend123
    password: '$2a$10$I5taM60JxQikCxAjakDRxor1qiAqfQSZQBMTg.Z972UPHOT2SeWrm',
    role: 'Community Friend',
    donationTier: 'Silver',
  },
]

export function getUsers() {
  return users
}

export function addUser(user: StoredUser) {
  users.push(user)
}

export function findUserByEmail(email: string) {
  return users.find((user) => user.email.toLowerCase() === email.toLowerCase())
}

export function findUserById(id: string) {
  return users.find((user) => user.id === id)
}

