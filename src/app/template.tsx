/** Se vuelve a montar en cada navegación: cada página entra con una animación corta. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
