/** ¿El sitio está adentro de otra página (por ejemplo itch.io)? Ahí no se puede iniciar sesión, instalar ni recibir notificaciones. */
export function embedded(): boolean {
  if (typeof window === "undefined") return false;
  try { return window.top !== window.self; } catch { return true; }
}
