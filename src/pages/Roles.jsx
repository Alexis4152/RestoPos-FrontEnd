import { useEffect, useState } from 'react'
import { getRoles, updateRole } from '../api/roles'
import { SECTIONS } from '../config/sections'
import { ACCIONES, MODULOS_GESTION, ROLES_ACCESO_TOTAL, nombreRol, rangoRol } from '../config/acciones'
import { useAuth } from '../context/AuthContext'
import { useNotify } from '../context/NotifyContext'

/**
 * "Roles y permisos": qué módulos ve cada rol y qué acciones hace dentro de cada uno.
 *
 * Jerarquía: mesero, cajero → admin → supervisor → super admin. Cada quien se ve a sí mismo
 * en solo lectura y edita a los de abajo:
 *  - Super admin y supervisor: acceso total fijo (no se editan). Editan al admin y a los roles
 *    de la tienda con todo el catálogo.
 *  - Admin: ve sus permisos (los pone el supervisor) y edita a los roles de la tienda, pero solo
 *    puede dar lo que él tiene.
 *  - Lo que se le quita al admin se les quita también a los roles de la tienda (lo hace el backend).
 *  - El admin siempre conserva Usuarios y Roles; los roles de la tienda nunca los tienen.
 * Roles nuevos solo se crean desde código.
 */
export default function Roles() {
  const { user, hasSection } = useAuth()
  const { notify } = useNotify()
  const [roles, setRoles] = useState([])
  const [selId, setSelId] = useState(null)
  const [form, setForm] = useState(null) // { description, sections, actionGrants }
  const [sucio, setSucio] = useState(false)
  const [guardando, setGuardando] = useState(false)

  const miRango = rangoRol(user?.role)
  const soyPlataforma = miRango >= 2
  const editable = (r) => !!r && !ROLES_ACCESO_TOTAL.includes(r.name) && rangoRol(r.name) < miRango
  // El admin solo da lo que él tiene.
  const puedoDarModulo = (code) => soyPlataforma || hasSection(code)
  const puedoDarAccion = (key) => soyPlataforma || !!user?.actionGrants?.includes(key)

  function load(mantener) {
    getRoles().then((r) => {
      const lista = (r.data.data ?? []).slice()
        .sort((a, b) => rangoRol(b.name) - rangoRol(a.name) || nombreRol(a.name).localeCompare(nombreRol(b.name)))
      setRoles(lista)
      const id = mantener ?? lista.find((x) => editable(x))?.id ?? lista[0]?.id ?? null
      elegir(lista.find((x) => x.id === id) ?? null)
    })
  }
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function elegir(r) {
    setSelId(r?.id ?? null)
    setForm(r ? { description: r.description ?? '', sections: [...(r.sections ?? [])], actionGrants: [...(r.actionGrants ?? [])] } : null)
    setSucio(false)
  }

  const rol = roles.find((r) => r.id === selId)
  const esAdmin = rol?.name === 'ADMIN'

  function cambiar(fn) { setForm((f) => fn(f)); setSucio(true) }
  const toggleModulo = (code) => cambiar((f) => (f.sections.includes(code)
    ? { ...f, sections: f.sections.filter((c) => c !== code), actionGrants: f.actionGrants.filter((a) => !a.startsWith(`${code}:`)) }
    : { ...f, sections: [...f.sections, code] }))
  const toggleAccion = (key) => cambiar((f) => ({
    ...f, actionGrants: f.actionGrants.includes(key) ? f.actionGrants.filter((a) => a !== key) : [...f.actionGrants, key],
  }))
  const todas = (code) => cambiar((f) => ({
    ...f, actionGrants: [...new Set([...f.actionGrants, ...(ACCIONES[code] ?? []).map(([a]) => `${code}:${a}`).filter(puedoDarAccion)])],
  }))
  const ninguna = (code) => cambiar((f) => ({ ...f, actionGrants: f.actionGrants.filter((a) => !a.startsWith(`${code}:`)) }))

  async function guardar() {
    if (form.description.length > 200) { notify('La descripción no puede tener más de 200 caracteres', 'error'); return }
    if (form.sections.length === 0) { notify('Activa al menos un módulo', 'error'); return }
    setGuardando(true)
    try {
      const antes = roles
      await updateRole(rol.id, { name: rol.name, description: form.description, sections: form.sections, actionGrants: form.actionGrants })
      // Si se le quitó algo al admin, el backend también se lo quitó a los roles de la tienda.
      const r = await getRoles()
      const despues = r.data.data ?? []
      const tocados = esAdmin ? despues.filter((d) => {
        const a = antes.find((x) => x.id === d.id)
        return a && d.id !== rol.id && rangoRol(d.name) === 0
          && ((a.actionGrants ?? []).length !== (d.actionGrants ?? []).length || (a.sections ?? []).length !== (d.sections ?? []).length)
      }).map((d) => nombreRol(d.name)) : []
      notify(`${nombreRol(rol.name)}: permisos guardados${tocados.length ? `. También se quitó a: ${tocados.join(', ')}` : ''}`, 'success')
      load(rol.id)
    } catch (err) {
      notify(err.response?.data?.message ?? 'No se pudieron guardar los permisos', 'error')
    } finally { setGuardando(false) }
  }

  const gestion = roles.filter((r) => rangoRol(r.name) > 0)
  const tienda = roles.filter((r) => rangoRol(r.name) === 0)

  const filaRol = (r) => {
    const yo = r.name === user?.role
    const total = ROLES_ACCESO_TOTAL.includes(r.name)
    return (
      <button key={r.id} type="button" onClick={() => elegir(r)} aria-current={r.id === selId}
        className={`w-full text-left rounded-xl px-3 py-2.5 border ${r.id === selId ? 'border-purple-600 bg-purple-50' : 'border-transparent hover:bg-gray-50'}`}>
        <span className="flex flex-wrap items-center gap-2 font-extrabold text-gray-900">
          {nombreRol(r.name)}
          {total && <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-[#E7F3EC] text-[#22603C]">Acceso total</span>}
          {!total && yo && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">Tú · solo lectura</span>}
        </span>
        <span className="block text-xs text-gray-600">{r.description || 'Sin descripción'}</span>
      </button>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[28px] font-extrabold tracking-tight text-gray-900">Roles y permisos</h1>
        <p className="text-sm text-gray-600 mt-0.5">
          Elige qué módulos ve cada rol y qué puede hacer dentro de cada uno.{!soyPlataforma && ' Solo puedes dar lo que tú tienes.'}
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)] items-start">
        <nav className="card space-y-1 lg:sticky lg:top-4" aria-label="Roles">
          <p className="text-xs font-extrabold uppercase tracking-wider text-gray-500 px-1">Gestión</p>
          {gestion.map(filaRol)}
          <div className="h-px bg-gray-100 my-2" />
          <p className="text-xs font-extrabold uppercase tracking-wider text-gray-500 px-1">De la tienda</p>
          {tienda.map(filaRol)}
          {roles.length === 0 && <p className="text-sm text-gray-500 px-1">Sin roles</p>}
        </nav>

        <main className="card space-y-4 min-w-0">
          {!rol || !form ? <p className="text-sm text-gray-500">Elige un rol.</p> : ROLES_ACCESO_TOTAL.includes(rol.name) ? (
            <>
              <h2 className="text-xl font-extrabold">{nombreRol(rol.name)}</h2>
              <p className="rounded-xl bg-[#E7F3EC] text-[#22603C] px-4 py-3 text-sm">
                <b>Acceso total.</b> Ve todos los módulos y puede hacer todas las acciones. No se limita desde aquí.
              </p>
              <p className="text-sm text-gray-600">
                {rol.name === 'SUPER_ADMIN'
                  ? 'Además configura la plataforma: tiendas, horarios de corte, correo del sistema, quién imprime la cuenta, extras libres y seguimiento del repartidor.'
                  : 'El supervisor es el dueño: edita al admin y a todos los roles de la tienda.'}
              </p>
            </>
          ) : !editable(rol) ? (
            <>
              <div>
                <h2 className="text-xl font-extrabold">{nombreRol(rol.name)}{rol.name === user?.role ? ' (tú)' : ''}</h2>
                <p className="text-sm text-gray-600">{rol.description}</p>
              </div>
              <p className="rounded-xl bg-[#E7F3EC] text-[#22603C] px-4 py-3 text-sm">Estos son tus permisos. Los define el supervisor; tú no los puedes cambiar.</p>
              <div className="grid gap-3 xl:grid-cols-2">
                {SECTIONS.filter((s) => rol.sections?.includes(s.code)).map((s) => {
                  const acts = (ACCIONES[s.code] ?? []).filter(([a]) => rol.actionGrants?.includes(`${s.code}:${a}`))
                  return (
                    <section key={s.code} className="rounded-2xl border border-[#E4E1DA] p-3.5 space-y-1.5">
                      <p className="font-extrabold">{s.label}</p>
                      {acts.length ? acts.map(([a, label]) => <p key={a} className="text-sm text-gray-700">✓ {label}</p>)
                        : <p className="text-sm text-gray-600">Acceso al módulo.</p>}
                    </section>
                  )
                })}
              </div>
            </>
          ) : (
            <>
              <div className="grid gap-3 sm:grid-cols-[1fr_1.6fr]">
                <label className="text-xs font-bold text-gray-600">Nombre
                  <input className="input mt-1" value={nombreRol(rol.name)} disabled />
                </label>
                <label className="text-xs font-bold text-gray-600">Descripción
                  <input className="input mt-1" maxLength={200} value={form.description} onChange={(e) => cambiar((f) => ({ ...f, description: e.target.value }))} />
                </label>
              </div>
              {esAdmin && (
                <p className="rounded-xl border border-[#E2B76B] bg-[#FBF0DC] text-[#6B4100] px-4 py-3 text-sm">
                  <b>Lo que le quites al admin también se les quita a los roles de la tienda</b> (cajero, mesero, etc.). Usuarios y Roles y permisos siempre quedan activos.
                </p>
              )}
              {!soyPlataforma && <p className="text-sm text-gray-600">Solo aparecen los módulos y acciones que tú tienes.</p>}
              <div className="grid gap-3 xl:grid-cols-2">
                {SECTIONS.filter((s) => (esAdmin || !MODULOS_GESTION.includes(s.code)) && puedoDarModulo(s.code)).map((s) => {
                  const on = form.sections.includes(s.code)
                  const fijo = esAdmin && MODULOS_GESTION.includes(s.code)
                  const acts = (ACCIONES[s.code] ?? []).filter(([a]) => puedoDarAccion(`${s.code}:${a}`))
                  const marcadas = acts.filter(([a]) => form.actionGrants.includes(`${s.code}:${a}`)).length
                  return (
                    <section key={s.code} className={`rounded-2xl border p-3.5 space-y-2 ${on ? 'border-[#D9D5CC]' : 'border-[#E4E1DA]'}`}>
                      <div className="flex items-center gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="font-extrabold">{s.label}</p>
                          {fijo && <p className="text-xs text-gray-600">Siempre activo para el admin</p>}
                        </div>
                        <button type="button" role="switch" aria-checked={on} aria-label={`Ver ${s.label}`} disabled={fijo}
                          onClick={() => toggleModulo(s.code)}
                          className={`relative w-12 h-7 shrink-0 rounded-full transition-colors disabled:opacity-50 ${on ? 'bg-purple-600' : 'bg-gray-300'}`}>
                          <span className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : ''}`} />
                        </button>
                      </div>
                      {acts.length > 0 && (
                        <>
                          <div className={on ? '' : 'opacity-50'}>
                            {acts.map(([a, label, sensible]) => {
                              const key = `${s.code}:${a}`
                              return (
                                <label key={key} className={`flex items-center gap-2.5 min-h-[40px] px-1.5 rounded-lg ${on ? 'cursor-pointer hover:bg-gray-50' : 'cursor-not-allowed'}`}>
                                  <input type="checkbox" className="w-[18px] h-[18px] accent-purple-600" disabled={!on}
                                    checked={form.actionGrants.includes(key)} onChange={() => toggleAccion(key)} />
                                  <span className="flex-1 text-sm">{label}</span>
                                  {sensible && <span className="text-[11px] font-extrabold text-[#7A4A00]">Sensible</span>}
                                </label>
                              )
                            })}
                          </div>
                          <div className="flex items-center justify-between text-xs text-gray-600">
                            <span>{on ? `${marcadas} de ${acts.length}` : 'Activa el módulo para elegir acciones'}</span>
                            <span>
                              <button type="button" className="font-bold text-purple-700 disabled:text-gray-400 min-h-[32px]" disabled={!on} onClick={() => todas(s.code)}>Todas</button>
                              {' · '}
                              <button type="button" className="font-bold text-purple-700 disabled:text-gray-400 min-h-[32px]" disabled={!on} onClick={() => ninguna(s.code)}>Ninguna</button>
                            </span>
                          </div>
                        </>
                      )}
                    </section>
                  )
                })}
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                <span className="mr-auto text-sm text-gray-600">
                  <b className="text-gray-900">{form.sections.length}</b> módulos · <b className="text-gray-900">{form.actionGrants.length}</b> acciones{sucio && <> · <b className="text-gray-900">cambios sin guardar</b></>}
                </span>
                <button type="button" className="btn-secondary" disabled={!sucio || guardando} onClick={() => elegir(rol)}>Descartar</button>
                <button type="button" className="btn-primary" disabled={!sucio || guardando} onClick={guardar}>{guardando ? 'Guardando…' : 'Guardar'}</button>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  )
}
