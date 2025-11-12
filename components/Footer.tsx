import Link from 'next/link'

export default function Footer() {
  return (
    <footer className="bg-gray-100 dark:bg-gray-900 border-t border-gray-200 dark:border-gray-800 mt-auto">
      <div className="container mx-auto px-4 py-8">
        <div className="grid md:grid-cols-4 gap-8">
          <div>
            <h3 className="text-xl font-bold mb-4">OTV Community</h3>
            <p className="text-gray-600 dark:text-gray-400 text-sm mb-4">
              Free Tibia scripts, maps, tools, and resources. Marketplace, forum, and server ads for the Tibia development community.
            </p>
            <p className="text-gray-500 dark:text-gray-500 text-xs">
              Compatible with TFS, OTX, OTServ, and all major Tibia engines.
            </p>
          </div>
          <div>
            <h4 className="font-semibold mb-4">Resources</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/resources" className="text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">Free Scripts & Maps</Link></li>
              <li><Link href="/marketplace" className="text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">Marketplace</Link></li>
              <li><Link href="/forum" className="text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">Forum</Link></li>
              <li><Link href="/server-ads" className="text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">Server Ads</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-4">Account</h4>
            <ul className="space-y-2 text-sm">
              <li><Link href="/auth/login" className="text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">Login</Link></li>
              <li><Link href="/auth/register" className="text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400">Register</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold mb-4">About</h4>
            <p className="text-gray-600 dark:text-gray-400 text-sm">
              Connecting Tibia developers and game developers worldwide. 
              Providing tools, resources, and a marketplace for the community.
            </p>
          </div>
        </div>
        <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-800 text-center text-sm text-gray-600 dark:text-gray-400">
          <p>&copy; {new Date().getFullYear()} OTV Community. All rights reserved.</p>
        </div>
      </div>
    </footer>
  )
}

