'use client'

interface DiscordWidgetProps {
  serverId: string
  className?: string
}

export default function DiscordWidget({ serverId, className = '' }: DiscordWidgetProps) {
  if (!serverId) {
    return (
      <div className={`bg-gray-100 dark:bg-gray-800 rounded-lg p-8 text-center ${className}`}>
        <p className="text-gray-600 dark:text-gray-400">
          Discord server widget not configured. Add NEXT_PUBLIC_DISCORD_SERVER_ID to your environment variables.
        </p>
      </div>
    )
  }

  return (
    <div className={`discord-widget ${className}`}>
      <iframe
        src={`https://discord.com/widget?id=${serverId}&theme=dark`}
        width="100%"
        height="500"
        allowTransparency={true}
        frameBorder="0"
        sandbox="allow-popups allow-popups-to-escape-sandbox allow-same-origin allow-scripts"
        className="rounded-lg shadow-lg"
        title="Discord Server Widget"
      />
    </div>
  )
}

