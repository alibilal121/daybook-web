export default function LoadingView({ message = 'Loading…' }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      <div className="w-10 h-10 border-4 border-line border-t-pine rounded-full animate-spin" />
      {message && <p className="mt-4 text-sm font-semibold text-slate">{message}</p>}
    </div>
  );
}
