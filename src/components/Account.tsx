"use client";
import { embedded } from "@/lib/embed";
import { SITE_URL } from "@/lib/site";
import { track } from "@/lib/metrics";
import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import * as C from "@/lib/cloud";
import { read, write, WRITE_EVENT } from "@/lib/storage";
import { play } from "@/lib/sound";

/** Logo de Google (los colores oficiales, como pide su guía de marca para el botón). */
const GoogleG = () => (
  <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden>
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.6l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.6 17.6 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
    <path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.8-6z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z" />
  </svg>
);

/** Montado una sola vez (layout): guarda en la nube después de cada cambio y al salir. */
export function CloudSync() {
  useEffect(() => {
    if (!C.cloudEnabled) return;
    let off = () => {};
    C.currentUser().then((u) => C.setSyncing(!!u && read<string>("cloud:user", "") === u.id));
    C.onAuth((u) => { if (!u) C.setSyncing(false); }).then((f) => { off = f; });
    const onWrite = () => C.scheduleSync();
    const onHide = () => { if (document.visibilityState === "hidden") C.flushSync(); };
    window.addEventListener(WRITE_EVENT, onWrite);
    document.addEventListener("visibilitychange", onHide);
    return () => { off(); window.removeEventListener(WRITE_EVENT, onWrite); document.removeEventListener("visibilitychange", onHide); };
  }, []);
  return null;
}

type Choice = { remote: C.Snapshot; updated: string };

/** Tarjeta de cuenta para el perfil: iniciar sesión con Google y elegir qué progreso conservar. */
export function AccountCard() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [choice, setChoice] = useState<Choice | null>(null);
  const [newer, setNewer] = useState<Choice | null>(null);
  const [saved, setSaved] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!C.cloudEnabled) return;
    const sync = () => setSaved(read<number | null>("cloud:last", null));
    sync();
    window.addEventListener(C.CLOUD_EVENT, sync);
    C.currentUser().then(setUser);
    let off = () => {};
    C.onAuth(setUser).then((f) => { off = f; });
    return () => { off(); window.removeEventListener(C.CLOUD_EVENT, sync); };
  }, []);

  // Al iniciar sesión: ¿hay progreso en la cuenta? Si los dos tienen, la persona elige (nunca se pisa solo).
  useEffect(() => {
    if (!user) return;
    (async () => {
      const remote = await C.fetchRemote();
      const known = read<string>("cloud:user", "") === user.id;
      if (!known) track("login");
      const local = C.summary(C.localSnapshot());
      const localEmpty = !local.days && !local.stickers && !local.career;
      if (known) {
        C.setSyncing(true);
        // Otro dispositivo guardó algo más nuevo: lo ofrecemos (no lo cargamos solo).
        const last = read<number>("cloud:last", 0);
        if (remote && new Date(remote.updated).getTime() > last + 60_000) setNewer({ remote: remote.data, updated: remote.updated });
        return;
      }
      if (!remote) { write("cloud:user", user.id); C.setSyncing(true); await C.pushLocal(); setSaved(Date.now()); return; }
      if (localEmpty) { applyRemote(remote.data); return; }
      setChoice({ remote: remote.data, updated: remote.updated });
    })();
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const applyRemote = (data: C.Snapshot) => {
    C.restoreSnapshot(data);
    write("cloud:user", user!.id);
    write("cloud:last", Date.now());
    location.reload();
  };
  const useLocal = async () => {
    write("cloud:user", user!.id);
    C.setSyncing(true);
    setBusy(true); await C.pushLocal(); setBusy(false);
    setChoice(null); setNewer(null); setSaved(Date.now());
  };

  if (!C.cloudEnabled || user === undefined) return null;
  if (!user && embedded()) {
    // Adentro de itch.io (u otra página) Google no deja iniciar sesión: se ofrece abrir el sitio.
    return (
      <section className="card account">
        <div>
          <b>Guardá tu progreso</b>
          <p className="muted small">Para entrar con tu cuenta de Google, recibir notificaciones e instalar la app, abrí la versión completa.</p>
        </div>
        <a className="btn google-btn" href={`${SITE_URL}/perfil`} target="_blank" rel="noopener">Abrir Fútbol de Primera</a>
      </section>
    );
  }
  if (!user) {
    return (
      <section className="card account">
        <div>
          <b>Guardá tu progreso</b>
          <p className="muted small">Entrá con tu cuenta de Google y no pierdas tus rachas, tu álbum ni tu carrera si cambiás de celular. Es opcional.</p>
        </div>
        <button className="btn google-btn" onClick={() => { play("click"); track("login_start"); void C.signInWithGoogle(); }}><GoogleG /> Continuar con Google</button>
      </section>
    );
  }
  const name = (user.user_metadata?.full_name as string) || user.email;
  const sum = (s: C.Snapshot) => C.summary(s);
  const Opt = ({ s, title }: { s: C.Snapshot; title: string }) => {
    const x = sum(s);
    return <div className="acc-opt"><b>{title}</b><span>{x.days} días jugados · {x.reputation} de reputación · {x.stickers} figuritas</span>{x.career && <span>Carrera: {x.career}</span>}</div>;
  };
  return (
    <section className="card account">
      <div className="acc-row">
        {user.user_metadata?.avatar_url ? <img src={user.user_metadata.avatar_url as string} alt="" width={36} height={36} className="acc-avatar" referrerPolicy="no-referrer" /> : null}
        <div>
          <b>{name}</b>
          <p className="muted small">{saved ? `Progreso guardado en tu cuenta · ${new Date(saved).toLocaleString()}` : "Tu progreso se guarda en tu cuenta."}</p>
        </div>
        <button className="btn btn-ghost" onClick={async () => { await C.flushSync(); await C.signOut(); C.setSyncing(false); setUser(null); }}>Salir</button>
      </div>
      <details className="acc-delete">
        <summary>Borrar mi cuenta</summary>
        <p className="muted small">Se borra tu cuenta y el progreso guardado en la nube. Lo que tengas en este dispositivo no se toca. No se puede deshacer.</p>
        <button className="btn btn-ghost danger" disabled={busy} onClick={async () => {
          if (!confirm("¿Seguro? Se borra tu cuenta y tu progreso guardado en la nube.")) return;
          setBusy(true); C.setSyncing(false);
          const ok = await C.deleteAccount();
          setBusy(false);
          if (ok) { write("cloud:user", ""); write("cloud:last", 0); setUser(null); } else alert("No se pudo borrar. Probá de nuevo o escribinos.");
        }}>Borrar mi cuenta definitivamente</button>
      </details>
      {choice && (
        <div className="acc-choice">
          <p><b>Tenés progreso en este dispositivo y en tu cuenta.</b> ¿Con cuál te quedás? El otro se reemplaza.</p>
          <Opt s={choice.remote} title="En tu cuenta" />
          <Opt s={C.localSnapshot()} title="En este dispositivo" />
          <div className="row">
            <button className="btn btn-primary" disabled={busy} onClick={() => applyRemote(choice.remote)}>Usar el de la cuenta</button>
            <button className="btn" disabled={busy} onClick={useLocal}>Usar el de este dispositivo</button>
          </div>
        </div>
      )}
      {newer && !choice && (
        <div className="acc-choice">
          <p><b>Hay progreso más nuevo en tu cuenta</b> (guardado desde otro dispositivo).</p>
          <Opt s={newer.remote} title="En tu cuenta" />
          <div className="row">
            <button className="btn btn-primary" onClick={() => applyRemote(newer.remote)}>Cargarlo</button>
            <button className="btn" onClick={useLocal}>Quedarme con el de acá</button>
          </div>
        </div>
      )}
    </section>
  );
}
