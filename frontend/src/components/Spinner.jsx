export default function Spinner({ fullScreen = false }) {
  const ring = <div className="w-10 h-10 border-4 border-line border-t-brand rounded-full animate-spin" />
  return fullScreen
    ? <div className="min-h-screen flex items-center justify-center bg-surface">{ring}</div>
    : <div className="flex justify-center py-12">{ring}</div>
}