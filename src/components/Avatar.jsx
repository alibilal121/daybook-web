export default function Avatar({ name = '?', size = 40, color = 'bg-pine/10 text-pine' }) {
  const initial = name?.[0]?.toUpperCase() || '?';
  return (
    <div
      className={`flex items-center justify-center font-bold rounded-full ${color}`}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {initial}
    </div>
  );
}
